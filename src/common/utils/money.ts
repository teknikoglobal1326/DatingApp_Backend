/**
 * Money helpers for integer minor units (paise or coins).
 * TypeORM returns PostgreSQL bigint columns as strings.
 * Never use floating-point arithmetic for ledger or wallet calculations.
 */
export const Money = {
  fromString(value: string | number | bigint): bigint {
    return BigInt(value);
  },

  toString(value: bigint): string {
    return value.toString();
  },

  add(a: bigint, b: bigint): bigint {
    return a + b;
  },

  subtract(a: bigint, b: bigint): bigint {
    if (a < b) {
      throw new Error('Insufficient balance for subtraction');
    }
    return a - b;
  },

  /**
   * Deterministic integer percentage split where remainder goes to platform
   * so sum(parts) === total always holds.
   */
  splitByPercentage(
    total: bigint,
    hostPct: number,
    agencyPct: number,
    platformPct: number,
  ): { host: bigint; agency: bigint; platform: bigint } {
    if (hostPct + agencyPct + platformPct !== 100) {
      throw new Error('Commission split percentages must total 100');
    }
    const host = (total * BigInt(hostPct)) / 100n;
    const agency = (total * BigInt(agencyPct)) / 100n;
    const platform = total - host - agency;
    return { host, agency, platform };
  },
};
