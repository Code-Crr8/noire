import type { CollectionConfig, CollectionBeforeChangeHook, Where } from 'payload'
import { authenticated } from '../../access/authenticated'

// --- 1. HELPER: Normalize Company IDs ---
function normalizeCompanyIds(input: unknown): number[] {
  const arr = Array.isArray(input) ? input : [input]
  return arr
    .map(item => {
      if (!item) return null
      if (typeof item === 'object' && 'id' in item) {
        return Number((item as { id: unknown }).id)
      }
      return Number(item)
    })
    .filter((id): id is number => Number.isFinite(id))
}

// --- 2. HOOK: Assign User to Shop via API Key ---
const assignUserToShop: CollectionBeforeChangeHook = async ({ data, req, operation }) => {
  if (operation === 'create' && !req.user) {
    
    // --- CHANGED: Read from URL Query Parameter instead of Header ---
    // Note: In Payload 3, req.searchParams is a URLSearchParams object
    let apiKey = null;
    
    if (req.searchParams && typeof req.searchParams.get === 'function') {
        apiKey = req.searchParams.get('shop_api_key');
    } 
    // Fallback for different Payload versions where query might be on the object
    else if ((req as any).query && (req as any).query.shop_api_key) {
        apiKey = (req as any).query.shop_api_key;
    }

    console.log(`[User Hook] API Key from URL: ${apiKey ? 'Found' : 'Missing'}`);

    if (apiKey) {
      try {
        const companyQuery = await req.payload.find({
          collection: 'companies',
          where: {
            apiKey: { equals: apiKey }
          },
          limit: 1,
          depth: 0, 
        });

        const company = companyQuery.docs[0];

        if (company) {
          console.log(`[User Hook] ✅ Found Company: ${company.name}`);
          data.company = [company.id];
          data.role = 'customer';
        }
      } catch (error) {
        console.error('[User Hook] ❌ Error:', error);
      }
    }
  }
  return data;
};
// --- 3. CONFIG ---
export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    cookies: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax', // Must be capital 'L' for Typescript
    },
  },
  
  hooks: {
    beforeChange: [assignUserToShop],
  },

  access: {
    // Public Registration
    create: () => true,

    admin: ({ req }) => {
      return ['admin', 'companyModerator', 'user'].includes(req.user?.role || '');
    },

    delete: authenticated,
    update: authenticated,

    read: ({ req }): boolean | Where => {
      if (!req.user) return false;

      if (req.user.role === 'admin') return true

      if (req.user.role === 'companyModerator') {
        const userCompanyIds = normalizeCompanyIds(req.user.company)
        if (userCompanyIds.length > 0) {
          return {
            company: { in: userCompanyIds },
          }
        }
        return false 
      }

      return {
        id: { equals: req.user.id },
      }
    },
  },
  
  admin: {
    defaultColumns: ['name', 'email', 'role', 'company'],
    useAsTitle: 'name',
    group: 'System Administration',
  },
  
  fields: [
    {
      name: 'name',
      type: 'text',
    },
    {
      name: 'company',
      type: 'relationship',
      relationTo: 'companies',
      hasMany: true,
      index: true,
      access: {
        create: ({ req }) => req.user?.role === 'admin',
        update: ({ req }) => req.user?.role === 'admin',
      },
    },
    {
      name: 'role',
      type: 'select',
      defaultValue: 'customer',
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Klant', value: 'customer' },
        { label: 'Manager', value: 'companyModerator' },
        { label: 'Shop bediende', value: 'user' },
      ],
      access: {
        read: authenticated,
        create: ({ req }) => req.user?.role === 'admin',
        update: ({ req }) => req.user?.role === 'admin',
      },
    },
  ],
  timestamps: true,
}