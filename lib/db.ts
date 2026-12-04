import { readFileSync } from "node:fs";
import path from "node:path";
import { Pool, type PoolClient, type QueryResultRow } from "pg";

type QueryExecutor = Pick<PoolClient, "query">;

type RunResult = {
  changes: number;
  lastInsertRowid?: number;
};

function postgresSql(source: string): string {
  const caseInsensitive = source
    .replace(
      /([a-zA-Z_][\w.]*)\s*=\s*\?\s+COLLATE\s+NOCASE/gi,
      "LOWER($1) = LOWER(?)"
    )
    .replace(/\bLIKE\b/gi, "ILIKE");

  let output = "";
  let parameter = 0;
  let quote: "'" | '"' | null = null;
  let lineComment = false;
  let blockComment = false;

  for (let index = 0; index < caseInsensitive.length; index += 1) {
    const character = caseInsensitive[index];
    const next = caseInsensitive[index + 1];

    if (lineComment) {
      output += character;
      if (character === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      output += character;
      if (character === "*" && next === "/") {
        output += next;
        index += 1;
        blockComment = false;
      }
      continue;
    }
    if (quote) {
      output += character;
      if (character === quote) {
        if (next === quote) {
          output += next;
          index += 1;
        } else {
          quote = null;
        }
      }
      continue;
    }
    if (character === "-" && next === "-") {
      output += "--";
      index += 1;
      lineComment = true;
      continue;
    }
    if (character === "/" && next === "*") {
      output += "/*";
      index += 1;
      blockComment = true;
      continue;
    }
    if (character === "'" || character === '"') {
      quote = character;
      output += character;
      continue;
    }
    if (character === "?") {
      output += `$${++parameter}`;
      continue;
    }
    output += character;
  }

  return output;
}

class PostgresDatabase {
  constructor(private readonly executor: QueryExecutor, private readonly pool?: Pool) {}

  prepare(source: string) {
    const text = postgresSql(source);
    return {
      get: async <T extends QueryResultRow = QueryResultRow>(
        ...values: unknown[]
      ): Promise<T | undefined> => {
        const result = await this.executor.query<T>(text, values);
        return result.rows[0];
      },
      all: async <T extends QueryResultRow = QueryResultRow>(
        ...values: unknown[]
      ): Promise<T[]> => {
        const result = await this.executor.query<T>(text, values);
        return result.rows;
      },
      run: async (...values: unknown[]): Promise<RunResult> => {
        const result = await this.executor.query(text, values);
        const insertedId = result.rows[0]?.id;
        return {
          changes: result.rowCount ?? 0,
          ...(insertedId === undefined
            ? {}
            : { lastInsertRowid: Number(insertedId) }),
        };
      },
    };
  }

  async transaction<T>(
    work: (transaction: PostgresDatabase) => Promise<T>
  ): Promise<T> {
    if (!this.pool) {
      throw new Error("Cannot start a nested database transaction.");
    }

    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await work(new PostgresDatabase(client));
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}

const globalForDb = globalThis as typeof globalThis & {
  __vibeloguePostgresPool?: Pool;
};

function getPool(): Pool {
  if (globalForDb.__vibeloguePostgresPool) {
    return globalForDb.__vibeloguePostgresPool;
  }

  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error("DATABASE_URL must be configured for Supabase Postgres.");
  }

  const pool = new Pool({
    connectionString,
    max: 1,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    ssl: {
      ca: readFileSync(path.join(process.cwd(), "supabase-ca.crt"), "utf8"),
      rejectUnauthorized: true,
    },
    application_name: "vibelogue",
  });
  globalForDb.__vibeloguePostgresPool = pool;
  return pool;
}

export function getDb(): PostgresDatabase {
  const pool = getPool();
  return new PostgresDatabase(pool, pool);
}

export function toPlainRow<T>(row: T | null | undefined): T | undefined {
  if (row == null) return undefined;
  return { ...(row as object) } as T;
}

export function toPlainRows<T>(rows: readonly T[]): T[] {
  return rows.map((row) => ({ ...(row as object) }) as T);
}
