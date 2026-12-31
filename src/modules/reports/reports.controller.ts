import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import {
  RequireAudience,
  RequirePermissions,
} from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';

@ApiTags('Admin Reports & Reconciliation')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequireAudience('admin')
@Controller('admin/reports')
export class ReportsController {
  constructor(private readonly dataSource: DataSource) {}

  @Get('trial-balance')
  @RequirePermissions('reports:view')
  async trialBalance() {
    const rows = await this.dataSource.query<
      Array<{ entryType: string; total: string }>
    >(
      `SELECT entryType, COALESCE(SUM(amountCoins), 0) AS total FROM ledger_entries GROUP BY entryType`,
    );
    const debits = rows.find((r) => r.entryType === 'debit')?.total ?? '0';
    const credits = rows.find((r) => r.entryType === 'credit')?.total ?? '0';
    return {
      debitsCoins: debits,
      creditsCoins: credits,
      balanced: BigInt(debits) === BigInt(credits),
      checkedAt: new Date().toISOString(),
    };
  }
}
