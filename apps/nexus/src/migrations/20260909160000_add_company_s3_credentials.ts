import { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from 'drizzle-orm'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(sql`
    ALTER TABLE "companies"
    ADD COLUMN IF NOT EXISTS "s3_bucket_name" varchar,
    ADD COLUMN IF NOT EXISTS "s3_region" varchar,
    ADD COLUMN IF NOT EXISTS "s3_access_key_id" varchar,
    ADD COLUMN IF NOT EXISTS "s3_secret_access_key" varchar;
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(sql`
    ALTER TABLE "companies"
    DROP COLUMN IF EXISTS "s3_bucket_name",
    DROP COLUMN IF EXISTS "s3_region",
    DROP COLUMN IF EXISTS "s3_access_key_id",
    DROP COLUMN IF EXISTS "s3_secret_access_key";
  `)
}
