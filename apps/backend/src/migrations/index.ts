import * as migration_20250821_074236 from './20250821_074236';
import * as migration_20250821_082752 from './20250821_082752';

export const migrations = [
  {
    up: migration_20250821_074236.up,
    down: migration_20250821_074236.down,
    name: '20250821_074236',
  },
  {
    up: migration_20250821_082752.up,
    down: migration_20250821_082752.down,
    name: '20250821_082752'
  },
];
