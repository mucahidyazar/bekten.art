import {createHash} from 'node:crypto'

const expected = {
  schema: '98ac0a9b516f414a60b948b25565406c3f61113c36277db33a3959ee4e8bf3de',
  history: 'f46895dce676f686541fe74190a78b0232012b631d0692016a565431f21ab488',
}

function fingerprint(rows) {
  return createHash('sha256').update(JSON.stringify(rows)).digest('hex')
}

// Refuse an existing installation unless both the catalog and its successful migrations match.
export async function baselineMatches(pg) {
  const revisions =
    await pg`select migration_name,checksum from public._prisma_migrations
     where finished_at is not null and rolled_back_at is null order by migration_name`

  return (
    fingerprint(revisions) === expected.history &&
    (await schemaFingerprint(pg)) === expected.schema
  )
}

export async function schemaFingerprint(pg) {
  return fingerprint(await schemaObjects(pg))
}

export function schemaObjects(pg) {
  return pg`with tables as (
   select c.* from pg_class c join pg_namespace n on c.relnamespace=n.oid where n.nspname='public'
    and c.relkind in ('r','p') and c.relname <> '_prisma_migrations'
  )
  select section, subject, name, spec from (
   select 'column' as section, c.relname::text as subject, a.attname::text as name,
    concat_ws('|',format_type(a.atttypid,a.atttypmod), a.attnotnull,coalesce(pg_get_expr(d.adbin,d.adrelid),'')) as spec
    from tables c join pg_attribute a on a.attrelid=c.oid and a.attnum>0 and not a.attisdropped
    left join pg_attrdef d on d.adrelid=c.oid and d.adnum=a.attnum
   union all
   select 'constraint',c.relname::text,k.conname::text,pg_get_constraintdef(k.oid)
    from tables c join pg_constraint k on k.conrelid=c.oid
   union all
   select 'index',c.relname::text,i.relname::text,pg_get_indexdef(i.oid)
    from tables c join pg_index x on x.indrelid=c.oid join pg_class i on i.oid=x.indexrelid
   union all
   select 'enum', t.typname::text,e.enumlabel::text,row_number() over (partition by t.oid order by e.enumsortorder)::text
    from pg_type t join pg_namespace n on n.oid=t.typnamespace join pg_enum e on e.enumtypid=t.oid where n.nspname='public'
   union all
   select 'function', n.nspname::text, p.proname::text, pg_get_functiondef(p.oid)
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prokind='f'
   union all
   select 'trigger',c.relname::text,t.tgname::text,pg_get_triggerdef(t.oid)
    from tables c join pg_trigger t on t.tgrelid=c.oid and not t.tgisinternal
  ) snapshot order by section,subject,name`
}
