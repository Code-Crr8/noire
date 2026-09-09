import { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from 'drizzle-orm'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(sql`
    ALTER TABLE "companies"
    ADD COLUMN IF NOT EXISTS "sendcloud_public_key" varchar,
    ADD COLUMN IF NOT EXISTS "sendcloud_secret_key" varchar;
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(sql`
    ALTER TABLE "companies"
    DROP COLUMN IF EXISTS "sendcloud_public_key",
    DROP COLUMN IF EXISTS "sendcloud_secret_key";
  `)
}
