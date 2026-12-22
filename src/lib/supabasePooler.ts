// Ensures Supavisor transaction pooler params (port 6543, pgbouncer=true) for serverless writes.
export interface SupavisorPoolerConfig {
  connectionString: string;
  isTransactionPooler: boolean;
  maxConnectionsPerLambda: number;
  statementTimeoutMs: number;
}

export function getSupavisorPoolerConfig(): SupavisorPoolerConfig {
  const rawUrl =
    process.env.SUPABASE_POOLER_URL ||
    process.env.DATABASE_URL ||
    '';

  let normalized = rawUrl.trim();
  if (normalized && !normalized.includes('pgbouncer=true')) {
    const sep = normalized.includes('?') ? '&' : '?';
    normalized = `${normalized}${sep}pgbouncer=true&connection_limit=1`;
  }

  return {
    connectionString: normalized,
    isTransactionPooler: normalized.includes(':6543') || normalized.includes('pgbouncer=true'),
    maxConnectionsPerLambda: 1,
    statementTimeoutMs: 10000
  };
}
