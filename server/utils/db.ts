import { mkdirSync } from 'node:fs'
import { schemaSql } from '../database/schema'
import { seedDatabase } from '../database/seed'

export interface Queryable {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>
}

export interface Db extends Queryable {
  exec(sql: string): Promise<void>
  transaction<T>(fn: (tx: Queryable) => Promise<T>): Promise<T>
}

let connection: Promise<Db> | undefined

// настоящий PostgreSQL берётся из DATABASE_URL, без него работает встроенный PGlite
export function useDb() {
  connection ??= connect()
  return connection
}

async function connect(): Promise<Db> {
  const url = useRuntimeConfig().databaseUrl || process.env.DATABASE_URL

  if (url) {
    const { default: pg } = await import('pg')
    const pool = new pg.Pool({ connectionString: url })

    return {
      async query<T>(sql: string, params: unknown[] = []) {
        const result = await pool.query(sql, params)
        return result.rows as T[]
      },
      async exec(sql) {
        await pool.query(sql)
      },
      async transaction(fn) {
        const client = await pool.connect()
        try {
          await client.query('BEGIN')
          const result = await fn({
            async query<T>(sql: string, params: unknown[] = []) {
              return (await client.query(sql, params)).rows as T[]
            }
          })
          await client.query('COMMIT')
          return result
        } catch (error) {
          await client.query('ROLLBACK')
          throw error
        } finally {
          client.release()
        }
      }
    }
  }

  const { PGlite } = await import('@electric-sql/pglite')
  const dir = process.env.PGLITE_DIR || '.data/pglite'
  mkdirSync(dir, { recursive: true })
  const lite = new PGlite(dir)
  await lite.waitReady

  return {
    async query<T>(sql: string, params: unknown[] = []) {
      return (await lite.query<T>(sql, params)).rows
    },
    async exec(sql) {
      await lite.exec(sql)
    },
    async transaction(fn) {
      return lite.transaction((tx) =>
        fn({
          async query<T>(sql: string, params: unknown[] = []) {
            return (await tx.query<T>(sql, params)).rows
          }
        })
      )
    }
  }
}

export async function initDatabase() {
  const db = await useDb()
  await db.exec(schemaSql)
  const [row] = await db.query<{ count: number }>('SELECT count(*)::int AS count FROM users')
  if (!row || row.count === 0) await seedDatabase(db)
}
