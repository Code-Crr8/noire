import { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from 'drizzle-orm'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(sql`
    ALTER TABLE "companies"
    ADD COLUMN IF NOT EXISTS "resend_api_key" varchar,
    ADD COLUMN IF NOT EXISTS "resend_default_email" varchar,
    ADD COLUMN IF NOT EXISTS "resend_default_name" varchar;
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(sql`
    ALTER TABLE "companies"
    DROP COLUMN IF EXISTS "resend_api_key",
    DROP COLUMN IF EXISTS "resend_default_email",
    DROP COLUMN IF EXISTS "resend_default_name";
  `)
}
