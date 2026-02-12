import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from 'drizzle-orm'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(sql`
    UPDATE "_pages_v_blocks_hero" SET "cta_corner_style" = 'round' WHERE "cta_corner_style" = 'Round button';
  `);
};

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(sql`
    UPDATE "_pages_v_blocks_hero" SET "cta_corner_style" = 'Round button' WHERE "cta_corner_style" = 'round';
  `);
};
