import { neon } from '@neondatabase/serverless';

function getDatabaseUrl(): string {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
}

export function hasCloudDb(): boolean {
  return Boolean(getDatabaseUrl());
}

let tableEnsured = false;

async function ensureStoreTable(url: string) {
  if (tableEnsured) return;
  const sql = neon(url);
  await sql`
    CREATE TABLE IF NOT EXISTS noodle_pos_store (
      key TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  tableEnsured = true;
}

async function runWithTable<T>(
  url: string,
  op: (sql: ReturnType<typeof neon<false, false>>) => Promise<T>
): Promise<T> {
  const sql = neon(url);
  try {
    const result = await op(sql);
    tableEnsured = true;
    return result;
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    const msg = err instanceof Error ? err.message : '';
    if (code === '42P01' || msg.includes('noodle_pos_store')) {
      await ensureStoreTable(url);
      return op(sql);
    }
    throw err;
  }
}

export async function cloudGet<T>(key: string): Promise<T | null> {
  const url = getDatabaseUrl();
  if (!url) return null;
  const rows = (await runWithTable(url, (sql) =>
    sql`SELECT data FROM noodle_pos_store WHERE key = ${key} LIMIT 1`
  )) as { data: T }[];
  if (!rows || rows.length === 0) return null;
  return rows[0].data;
}

export async function cloudSet<T>(key: string, value: T): Promise<void> {
  const url = getDatabaseUrl();
  if (!url) return;
  const jsonStr = JSON.stringify(value);
  await runWithTable(url, (sql) => sql`
    INSERT INTO noodle_pos_store (key, data, updated_at)
    VALUES (${key}, ${jsonStr}::jsonb, NOW())
    ON CONFLICT (key) DO UPDATE SET
      data = EXCLUDED.data,
      updated_at = NOW()
  `);
}
