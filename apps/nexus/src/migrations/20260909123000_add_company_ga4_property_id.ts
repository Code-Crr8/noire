import { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from 'drizzle-orm'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(sql`
    ALTER TABLE "companies"
    ADD COLUMN IF NOT EXISTS "ga4_property_id" varchar;

    CREATE INDEX IF NOT EXISTS "companies_ga4_property_id_idx"
    ON "companies" USING btree ("ga4_property_id");
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(sql`
    DROP INDEX IF EXISTS "companies_ga4_property_id_idx";
    ALTER TABLE "companies" DROP COLUMN IF EXISTS "ga4_property_id";
  `)
}
