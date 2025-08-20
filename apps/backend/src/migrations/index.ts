import * as migration_20250820_151154_fix_product_description_type from './20250820_151154_fix_product_description_type';

export const migrations = [
  {
    up: migration_20250820_151154_fix_product_description_type.up,
    down: migration_20250820_151154_fix_product_description_type.down,
    name: '20250820_151154_fix_product_description_type'
  },
];
