import * as migration_20250905_112216_my_migration_name from './20250905_112216_my_migration_name';
import * as migration_20250905_112225_added_pages_collection from './20250905_112225_added_pages_collection';
import * as migration_20250905_134216_update_corner_style_enum from './20250905_134216_update_corner_style_enum';
import * as migration_20260909123000_add_company_ga4_property_id from './20260909123000_add_company_ga4_property_id';
import * as migration_20260909130000_add_company_ga4_credentials from './20260909130000_add_company_ga4_credentials';

export const migrations = [
  {
    up: migration_20250905_112216_my_migration_name.up,
    down: migration_20250905_112216_my_migration_name.down,
    name: '20250905_112216_my_migration_name',
  },
  {
    up: migration_20250905_112225_added_pages_collection.up,
    down: migration_20250905_112225_added_pages_collection.down,
    name: '20250905_112225_added_pages_collection',
  },
  {
    up: migration_20250905_134216_update_corner_style_enum.up,
    down: migration_20250905_134216_update_corner_style_enum.down,
    name: '20250905_134216_update_corner_style_enum'
  },
  {
    up: migration_20260909123000_add_company_ga4_property_id.up,
    down: migration_20260909123000_add_company_ga4_property_id.down,
    name: '20260909123000_add_company_ga4_property_id',
  },
  {
    up: migration_20260909130000_add_company_ga4_credentials.up,
    down: migration_20260909130000_add_company_ga4_credentials.down,
    name: '20260909130000_add_company_ga4_credentials',
  },
];
