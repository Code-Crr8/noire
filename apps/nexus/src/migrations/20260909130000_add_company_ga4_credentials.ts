import { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from 'drizzle-orm'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(sql`
    ALTER TABLE "companies"
    ADD COLUMN IF NOT EXISTS "ga4_service_account_email" varchar,
    ADD COLUMN IF NOT EXISTS "ga4_service_account_private_key" varchar,
    ADD COLUMN IF NOT EXISTS "next_public_ga_id" varchar;
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(sql`
    ALTER TABLE "companies"
    DROP COLUMN IF EXISTS "ga4_service_account_email",
    DROP COLUMN IF EXISTS "ga4_service_account_private_key",
    DROP COLUMN IF EXISTS "next_public_ga_id";
  `)
}
