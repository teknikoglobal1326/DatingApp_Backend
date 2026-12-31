import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes, randomInt, randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { AuthAudience } from '../../common/constants/error-codes';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { verifyPassword } from '../../common/utils/password';
import { AdminService } from '../admin/admin.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuthSessionEntity } from './entities/auth-session.entity';
import { OtpRequestEntity } from './entities/otp-request.entity';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly adminService: AdminService,
    private readonly auditLogs: AuditLogsService,
    @InjectRepository(AuthSessionEntity)
    private readonly sessionRepo: Repository<AuthSessionEntity>,
    @InjectRepository(OtpRequestEntity)
    private readonly otpRepo: Repository<OtpRequestEntity>,
  ) {}

  private sha256(val: string): string {
    return createHash('sha256').update(val).digest('hex');
  }

  private getSecret(audience: AuthAudience): string {
    if (audience === 'admin') {
      return this.configService.get<string>('jwt.adminSecret', '');
    }
    if (audience === 'agency') {
      return this.configService.get<string>('jwt.agencySecret', '');
    }
    return this.configService.get<string>('jwt.appSecret', '');
  }

  async adminLogin(email: string, password: string) {
    const member = await this.adminService.findByEmail(email);
    if (!member || !member.active) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await verifyPassword(password, member.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload: AuthenticatedUser = {
      sub: member.id,
      audience: 'admin',
      email: member.email,
      name: member.name,
      roleId: member.roleId,
      roleName: member.role?.name ?? 'Admin',
      permissions: member.role?.permissions ?? [],
    };

    const tokens = await this.issueTokenPair(payload);

    await this.auditLogs.log({
      actorId: member.id,
      actorName: member.name,
      actorRole: member.role?.name ?? 'Admin',
      module: 'Auth',
      action: 'ADMIN_LOGIN',
      target: member.email,
      details: 'Signed into Super Admin portal',
    });

    return {
      user: {
        id: member.id,
        name: member.name,
        email: member.email,
        role: member.role?.name,
        permissions: member.role?.permissions ?? [],
      },
      ...tokens,
    };
  }

  async sendOtp(phone: string) {
    const code = String(randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await this.otpRepo.save(
      this.otpRepo.create({
        phone,
        codeHash: this.sha256(code),
        expiresAt,
      }),
    );

    const isDev = this.configService.get<string>('app.nodeEnv') !== 'production';
    return {
      sent: true,
      expiresInSeconds: 300,
      ...(isDev ? { devOtp: code } : {}),
    };
  }

  async verifyOtp(phone: string, code: string, audience: 'customer' | 'host') {
    const latest = await this.otpRepo.findOne({
      where: { phone, verified: false },
      order: { createdAt: 'DESC' },
    });

    if (!latest || latest.expiresAt < new Date()) {
      throw new BadRequestException('OTP expired or not found');
    }
    if (latest.attempts >= 5) {
      throw new BadRequestException('Maximum OTP attempts exceeded');
    }

    if (latest.codeHash !== this.sha256(code)) {
      latest.attempts += 1;
      await this.otpRepo.save(latest);
      throw new BadRequestException('Invalid OTP code');
    }

    latest.verified = true;
    await this.otpRepo.save(latest);

    const payload: AuthenticatedUser = {
      sub: `${audience}:${phone}`,
      audience,
      phone,
      permissions: [],
    };
    return this.issueTokenPair(payload);
  }

  async issueTokenPair(payload: AuthenticatedUser) {
    const secret = this.getSecret(payload.audience);
    const accessToken = await this.jwtService.signAsync(payload, {
      secret,
      expiresIn: '15m',
    });

    const rawRefresh = randomBytes(48).toString('hex');
    const tokenFamily = randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await this.sessionRepo.save(
      this.sessionRepo.create({
        userId: payload.sub,
        audience: payload.audience,
        tokenFamily,
        refreshTokenHash: this.sha256(rawRefresh),
        expiresAt,
      }),
    );

    return { accessToken, refreshToken: rawRefresh };
  }

  async rotateRefreshToken(rawRefresh: string) {
    const hash = this.sha256(rawRefresh);
    const session = await this.sessionRepo.findOne({
      where: { refreshTokenHash: hash },
    });

    if (!session) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (session.revoked) {
      // Reuse detected: revoke entire family
      await this.sessionRepo.update(
        { tokenFamily: session.tokenFamily },
        { revoked: true },
      );
      throw new UnauthorizedException('Refresh token reuse detected');
    }

    if (session.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    session.revoked = true;
    await this.sessionRepo.save(session);

    let payload: AuthenticatedUser = {
      sub: session.userId,
      audience: session.audience,
      permissions: [],
    };

    if (session.audience === 'admin') {
      const member = await this.adminService.findById(session.userId);
      if (!member || !member.active) {
        throw new UnauthorizedException('Admin account inactive');
      }
      payload = {
        sub: member.id,
        audience: 'admin',
        email: member.email,
        name: member.name,
        roleId: member.roleId,
        roleName: member.role?.name ?? 'Admin',
        permissions: member.role?.permissions ?? [],
      };
    }

    const secret = this.getSecret(session.audience);
    const accessToken = await this.jwtService.signAsync(payload, {
      secret,
      expiresIn: '15m',
    });

    const nextRawRefresh = randomBytes(48).toString('hex');
    await this.sessionRepo.save(
      this.sessionRepo.create({
        userId: session.userId,
        audience: session.audience,
        tokenFamily: session.tokenFamily,
        refreshTokenHash: this.sha256(nextRawRefresh),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      }),
    );

    return { accessToken, refreshToken: nextRawRefresh };
  }

  async logout(rawRefresh?: string) {
    if (rawRefresh) {
      await this.sessionRepo.update(
        { refreshTokenHash: this.sha256(rawRefresh) },
        { revoked: true },
      );
    }
    return { loggedOut: true };
  }
}
