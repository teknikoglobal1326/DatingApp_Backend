import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac, randomUUID, timingSafeEqual } from 'crypto';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { TransactionManager } from '../../database/transaction-manager';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { BillingService } from '../billing/billing.service';
import { CoinPackageEntity } from './entities/coin-package.entity';
import { PaymentOrderEntity } from './entities/payment-order.entity';

@Injectable()
export class PaymentsService implements OnModuleInit {
  constructor(
    @InjectRepository(CoinPackageEntity)
    private readonly pkgRepo: Repository<CoinPackageEntity>,
    @InjectRepository(PaymentOrderEntity)
    private readonly orderRepo: Repository<PaymentOrderEntity>,
    private readonly configService: ConfigService,
    private readonly txManager: TransactionManager,
    private readonly billingService: BillingService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async onModuleInit() {
    if ((await this.pkgRepo.count()) === 0) {
      await this.pkgRepo.save([
        { name: 'Bronze Starter', coins: '500', bonusCoins: '0', priceInrPaise: '49900', badge: null, active: true },
        { name: 'Silver Pack', coins: '1000', bonusCoins: '0', priceInrPaise: '99900', badge: 'Popular', active: true },
        { name: 'Gold Value Pack', coins: '1500', bonusCoins: '50', priceInrPaise: '149900', badge: 'Best Value', active: true },
        { name: 'Diamond VIP Pack', coins: '5000', bonusCoins: '500', priceInrPaise: '449900', badge: 'VIP', active: true },
      ]);
    }
  }

  listPackages(activeOnly = false) {
    return this.pkgRepo.find({
      where: activeOnly ? { active: true } : {},
      order: { priceInrPaise: 'ASC' },
    });
  }

  async createPackage(
    dto: {
      name: string;
      coins: string;
      bonusCoins?: string;
      priceInrPaise: string;
      badge?: string;
    },
    actor: AuthenticatedUser,
  ) {
    const saved = await this.pkgRepo.save(
      this.pkgRepo.create({
        name: dto.name,
        coins: dto.coins,
        bonusCoins: dto.bonusCoins ?? '0',
        priceInrPaise: dto.priceInrPaise,
        badge: dto.badge ?? null,
        active: true,
      }),
    );
    await this.auditLogs.log({
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Coin Packages',
      action: 'CREATED_PACKAGE',
      target: saved.name,
      details: `${saved.coins} (+${saved.bonusCoins}) coins`,
    });
    return saved;
  }

  async deletePackage(id: string, reason: string, actor: AuthenticatedUser) {
    const pkg = await this.pkgRepo.findOne({ where: { id } });
    if (!pkg) throw new NotFoundException('Package not found');
    await this.pkgRepo.softDelete(id);
    await this.auditLogs.log({
      kind: 'Deletion',
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Coin Packages',
      action: 'DELETED_PACKAGE',
      target: pkg.name,
      details: `Reason: ${reason}`,
      severity: 'High',
    });
    return { deleted: true };
  }

  async createRazorpayOrder(customer: AuthenticatedUser, packageId: string) {
    const pkg = await this.pkgRepo.findOne({ where: { id: packageId, active: true } });
    if (!pkg) throw new NotFoundException('Coin package not found');

    const keyId = this.configService.get<string>('integrations.razorpayKeyId', '');
    const keySecret = this.configService.get<string>('integrations.razorpayKeySecret', '');
    let razorpayOrderId = `order_dev_${randomUUID().slice(0, 12)}`;

    if (keyId && keySecret) {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const res = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Number(pkg.priceInrPaise),
          currency: 'INR',
          receipt: `rcpt_${Date.now()}`,
          notes: { customerId: customer.sub, packageId: pkg.id },
        }),
      });
      if (!res.ok) {
        throw new BadRequestException('Failed to create Razorpay order');
      }
      const data = (await res.json()) as { id: string };
      razorpayOrderId = data.id;
    }

    const totalCoins = (BigInt(pkg.coins) + BigInt(pkg.bonusCoins)).toString();
    const order = await this.orderRepo.save(
      this.orderRepo.create({
        customerId: customer.sub,
        customerName: customer.name ?? customer.phone ?? 'Customer',
        packageId: pkg.id,
        coinsToCredit: totalCoins,
        amountInrPaise: pkg.priceInrPaise,
        razorpayOrderId,
        status: 'created',
      }),
    );

    return {
      orderId: order.id,
      razorpayOrderId: order.razorpayOrderId,
      razorpayKeyId: keyId || 'rzp_test_placeholder',
      amountInrPaise: order.amountInrPaise,
      coinsToCredit: order.coinsToCredit,
    };
  }

  async verifyRazorpayPayment(dto: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) {
    const keySecret = this.configService.get<string>('integrations.razorpayKeySecret', '');
    if (keySecret) {
      const expected = createHmac('sha256', keySecret)
        .update(`${dto.razorpayOrderId}|${dto.razorpayPaymentId}`)
        .digest('hex');
      const expectedBuf = Buffer.from(expected, 'utf8');
      const actualBuf = Buffer.from(dto.razorpaySignature, 'utf8');
      if (
        expectedBuf.length !== actualBuf.length ||
        !timingSafeEqual(expectedBuf, actualBuf)
      ) {
        throw new UnauthorizedException('Invalid Razorpay signature');
      }
    }

    return this.fulfillOrderOnce(dto.razorpayOrderId, dto.razorpayPaymentId);
  }

  async handleRazorpayWebhook(rawBody: string, signature: string, payload: Record<string, unknown>) {
    const webhookSecret = this.configService.get<string>(
      'integrations.razorpayWebhookSecret',
      '',
    );
    if (webhookSecret) {
      const expected = createHmac('sha256', webhookSecret)
        .update(rawBody)
        .digest('hex');
      const expectedBuf = Buffer.from(expected, 'utf8');
      const actualBuf = Buffer.from(signature || '', 'utf8');
      if (
        expectedBuf.length !== actualBuf.length ||
        !timingSafeEqual(expectedBuf, actualBuf)
      ) {
        throw new UnauthorizedException('Invalid Razorpay webhook signature');
      }
    }

    const event = payload.event as string | undefined;
    if (event === 'payment.captured') {
      const entity = (
        payload.payload as { payment?: { entity?: { id: string; order_id: string } } }
      )?.payment?.entity;
      if (entity?.order_id && entity?.id) {
        await this.fulfillOrderOnce(entity.order_id, entity.id);
      }
    }
    return { received: true };
  }

  private async fulfillOrderOnce(razorpayOrderId: string, razorpayPaymentId: string) {
    return this.txManager.run(async (manager) => {
      const orderRepo = manager.getRepository(PaymentOrderEntity);
      const order = await this.txManager.lockForUpdate(manager, PaymentOrderEntity, {
        razorpayOrderId,
      });
      if (!order) throw new NotFoundException('Payment order not found');

      if (order.status === 'success') {
        return order; // Idempotent: already credited
      }

      order.status = 'success';
      order.razorpayPaymentId = razorpayPaymentId;
      await orderRepo.save(order);

      await this.billingService.creditWalletBonus({
        userType: 'Customer',
        actorId: order.customerId,
        actorName: order.customerName,
        coins: BigInt(order.coinsToCredit),
        ref: `Razorpay ${razorpayPaymentId}`,
        type: 'coin_recharge',
      });

      return order;
    });
  }

  listOrders(status?: string) {
    return this.orderRepo.find({
      where: status && status !== 'all' ? { status: status as PaymentOrderEntity['status'] } : {},
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }
}
