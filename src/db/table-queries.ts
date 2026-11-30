import {
  and,
  asc,
  desc,
  eq,
  getTableColumns,
  gt,
  gte,
  ilike,
  inArray,
  isNotNull,
  isNull,
  like,
  lt,
  lte,
  ne,
  notInArray,
  or,
  sql,
} from 'drizzle-orm'
import {alias} from 'drizzle-orm/pg-core'

import type {Database, Transaction} from './client'
import type {SQL} from 'drizzle-orm'
import type {PgColumn, PgTable, PgUpdateSetSource} from 'drizzle-orm/pg-core'

export type Conditions = Readonly<Record<string, unknown>>
export type Connection = Database | Transaction
type Columns = Record<string, PgColumn>
type Ordering = Readonly<Record<string, 'asc' | 'desc' | undefined>>

export type ReadOptions = Readonly<{
  where?: Conditions
  select?: Readonly<Record<string, boolean>>
  orderBy?: Ordering | readonly Ordering[]
  cursor?: {id: string}
  skip?: number
  take?: number
}>

type WriteOptions = Readonly<{
  data: unknown
  select?: ReadOptions['select']
  where?: Conditions
}>

function columnFor(columns: Columns, key: string): PgColumn {
  if (!Object.hasOwn(columns, key)) throw new Error('UNKNOWN_DATABASE_COLUMN')

  return columns[key]
}

function isRecord(value: unknown): value is Conditions {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    !(value instanceof Date)
  )
}

function escapeLike(value: unknown) {
  return String(value).replace(/[\\%_]/g, '\\$&')
}

function columnCondition(column: PgColumn, value: unknown): SQL | undefined {
  if (value === null) return isNull(column)
  if (!isRecord(value)) return eq(column, value)

  if (Array.isArray(value.path) && Object.hasOwn(value, 'equals')) {
    const path = sql.join(
      value.path.map(part => sql.param(part)),
      sql`, `,
    )

    return sql`jsonb_extract_path(${column}, ${path}) = ${sql.param(JSON.stringify(value.equals))}::jsonb`
  }

  return and(
    ...Object.entries(value).map(([operator, operand]) => {
      switch (operator) {
        case 'in':
          return inArray(column, operand as unknown[])
        case 'notIn':
          return notInArray(column, operand as unknown[])
        case 'not':
          return operand === null ? isNotNull(column) : ne(column, operand)
        case 'gte':
          return gte(column, operand)
        case 'lte':
          return lte(column, operand)
        case 'lt':
          return lt(column, operand)
        case 'startsWith':
          return like(column, `${escapeLike(operand)}%`)
        case 'contains': {
          const pattern = `%${escapeLike(operand)}%`

          return value.mode === 'insensitive'
            ? ilike(column, pattern)
            : like(column, pattern)
        }
        case 'mode':
          return undefined
        default:
          throw new Error('UNSUPPORTED_DATABASE_FILTER')
      }
    }),
  )
}

export function isUniqueViolation(error: unknown): boolean {
  if (!isRecord(error)) return false
  const code = 'code' in error ? error.code : undefined

  return (
    code === '23505' || (code === undefined && isUniqueViolation(error.cause))
  )
}

export function orderColumns(
  columns: Columns,
  orderBy: ReadOptions['orderBy'],
) {
  return orderEntries(orderBy).map(([key, direction]) => {
    const column = columnFor(columns, key)

    return direction === 'desc' ? desc(column) : asc(column)
  })
}

function orderEntries(
  orderBy: ReadOptions['orderBy'],
): [string, 'asc' | 'desc'][] {
  if (!orderBy) return []
  const entries: readonly Ordering[] = Array.isArray(orderBy)
    ? orderBy
    : [orderBy as Ordering]

  return entries.flatMap(entry =>
    Object.entries(entry).filter(
      (order): order is [string, 'asc' | 'desc'] => order[1] !== undefined,
    ),
  )
}

export function selectedColumns(
  columns: Columns,
  select?: ReadOptions['select'],
) {
  return select
    ? Object.fromEntries(
        Object.keys(select)
          .filter(key => select[key])
          .map(key => [key, columnFor(columns, key)]),
      )
    : columns
}

function requiredWhere(columns: Columns, where?: Conditions) {
  const condition = whereColumns(columns, where)

  if (!condition) throw new Error('MISSING_DATABASE_WRITE_FILTER')

  return condition
}

function updateValues<Table extends PgTable>(columns: Columns, data: unknown) {
  return Object.fromEntries(
    Object.entries(data as Conditions).map(([key, value]) => {
      const column = columnFor(columns, key)

      return [
        key,
        isRecord(value) && Object.hasOwn(value, 'increment')
          ? sql`${column} + ${value.increment}`
          : value,
      ]
    }),
  ) as PgUpdateSetSource<Table>
}

function present<Row>(rows: readonly Row[]) {
  if (rows.length === 0) throw new Error('DATABASE_ROW_NOT_FOUND')

  return rows[0]!
}

/** Bind the existing repository ports to a specific schema table. */
export function tableQueries<Table extends PgTable>(
  connect: () => Connection,
  table: Table,
) {
  type Row = Table['$inferSelect']
  const columns = getTableColumns(table)

  async function findMany(options: ReadOptions = {}): Promise<Row[]> {
    const database = connect()
    const query = database
      .select(selectedColumns(columns, options.select))
      .from(table as PgTable)
      .$dynamic()
    const order = orderEntries(options.orderBy)
    const cursor = options.cursor
    let afterCursor: SQL | undefined

    if (cursor) {
      // Compare the complete sort key, including the unique identifier tie-breaker.
      const previous = alias(table, 'page_cursor')
      const cursorColumns = getTableColumns(previous)
      const preceding: SQL[] = []

      afterCursor = or(
        ...order.map(([key, direction]) => {
          const column = columnFor(columns, key)
          const previousValue = database
            .select({value: columnFor(cursorColumns, key)})
            .from(previous as PgTable)
            .where(eq(columnFor(cursorColumns, 'id'), cursor.id))
          const later =
            direction === 'desc'
              ? lt(column, previousValue)
              : gt(column, previousValue)
          const condition = and(...preceding, later)

          preceding.push(eq(column, previousValue))

          return condition
        }),
      )
    }
    query.where(and(whereColumns(columns, options.where), afterCursor))
    if (order.length) query.orderBy(...orderColumns(columns, options.orderBy))
    if (options.take !== undefined) query.limit(options.take)
    if (options.skip && !cursor) query.offset(options.skip)

    return (await query) as Row[]
  }

  async function findFirst(options: ReadOptions = {}) {
    const [row] = await findMany({...options, take: 1})

    return row ?? null
  }

  return {
    findMany,
    findFirst,
    findUnique: findFirst,
    async count({where}: Pick<ReadOptions, 'where'> = {}) {
      return connect().$count(table, whereColumns(columns, where))
    },
    async create({data, select}: WriteOptions): Promise<Row> {
      const rows = await connect()
        .insert(table)
        .values(data as Table['$inferInsert'])
        .returning(selectedColumns(columns, select))

      return present(rows) as Row
    },
    async createMany({
      data,
      skipDuplicates,
    }: {
      data: readonly unknown[]
      skipDuplicates?: boolean
    }) {
      if (data.length === 0) return {count: 0}
      const query = connect()
        .insert(table)
        .values(data as Table['$inferInsert'][])
      const rows = await (skipDuplicates ? query.onConflictDoNothing() : query)

      return {count: rows.count}
    },
    async update({data, select, where}: WriteOptions): Promise<Row> {
      const rows = await connect()
        .update(table)
        .set(updateValues<Table>(columns, data))
        .where(requiredWhere(columns, where))
        .returning(selectedColumns(columns, select))

      return present(rows) as Row
    },
    async updateMany({data, where}: WriteOptions) {
      const rows = await connect()
        .update(table)
        .set(updateValues<Table>(columns, data))
        .where(requiredWhere(columns, where))

      return {count: rows.count}
    },
    async deleteMany({where}: Pick<WriteOptions, 'where'>) {
      const rows = await connect()
        .delete(table)
        .where(requiredWhere(columns, where))

      return {count: rows.count}
    },
    async upsert(input: {
      create: unknown
      update: Conditions
      where: Conditions
      select?: ReadOptions['select']
    }): Promise<Row> {
      const target = Object.keys(input.where).map(key =>
        columnFor(columns, key),
      )
      const insert = connect()
        .insert(table)
        .values(input.create as Table['$inferInsert'])

      if (Object.keys(input.update).length === 0) {
        const [created] = await insert
          .onConflictDoNothing({target})
          .returning(selectedColumns(columns, input.select))

        return (
          (created as Row | undefined) ??
          present(
            await findMany({where: input.where, select: input.select, take: 1}),
          )
        )
      }
      const rows = await insert
        .onConflictDoUpdate({
          target,
          set: updateValues<Table>(columns, input.update),
        })
        .returning(selectedColumns(columns, input.select))

      return present(rows) as Row
    },
  }
}

export function whereColumns(
  columns: Columns,
  conditions: Conditions = {},
): SQL | undefined {
  return and(
    ...Object.entries(conditions).map(([key, value]) => {
      if (value === undefined) return undefined
      if (key === 'OR' && Array.isArray(value)) {
        return value.length
          ? or(...value.map(child => whereColumns(columns, child)))
          : sql`false`
      }

      return columnCondition(columnFor(columns, key), value)
    }),
  )
}
