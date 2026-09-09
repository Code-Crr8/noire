import type { CollectionConfig, Field, FieldAccess } from 'payload'

/**
 * Normalizes the `company` field from the user object into an array of valid numeric IDs.
 * This function handles cases where the input is a single value or an array,
 * and extracts the 'id' property if the input contains objects.
 * It ensures that the output is always an array of numbers.
 * @param input - The value to normalize, which can be a single ID, an object with an ID, or an array of these.
 * @returns An array of numeric company IDs.
 */
function normalizeCompanyIds(input: unknown): number[] {
  const arr = Array.isArray(input) ? input : [input]

  return arr
    .map(item => {
      if (!item) return null // null or undefined
      if (typeof item === 'object' && 'id' in item) {
        return Number((item as { id: unknown }).id)
      }
      return Number(item)
    })
    .filter((id): id is number => Number.isFinite(id)) // Keep only finite numbers
}

/**
 * Only admins may read or write the "Sensitive / Credentials" tab fields
 * (Stripe IDs, GA4 private key, inventory provider credentials, API key),
 * regardless of what the collection-level `read` access allows.
 * A companyModerator can still see/edit everything else on their own company.
 */
const isAdmin: FieldAccess = ({ req }) => req.user?.role === 'admin'

const adminOnly = {
  read: isAdmin,
  update: isAdmin,
}

/**
 * A reusable validator for hex color codes.
 * @param value The value to validate.
 * @returns True if valid, or an error message string if invalid.
 */
const hexColorValidator = (value: string | null | undefined): true | string => {
  if (!value) {
    return true; // Allow empty value
  }
  const hexColorRegex = /^#(?:[0-9a-fA-F]{3}){1,2}$/;
  if (!hexColorRegex.test(value)) {
    return 'Invalid hex color format. Please use #RRGGBB or #RGB format.';
  }
  return true;
}

/**
 * Helper function to create a color field configuration with a custom component.
 * This keeps our collection definition DRY (Don't Repeat Yourself).
 * @param name - The name of the field.
 * @param label - The user-facing label for the field.
 * @returns A Payload Field configuration object.
 */
const createColorField = (name: string, label: string): Field => ({
  name,
  label,
  type: 'text',
  validate: hexColorValidator,
  admin: {
    components: {
      // FIX: Use a string path for Payload 3's bundler (Vite) to find the component.
      Field: '@/admin/components/ColorPickerField',
    },
    width: '50%', // Make the fields more compact in the admin UI
  },
});

/**
 * Generates an array of Fields for a complete Material 3 color scheme.
 * This is used for both light and dark themes to avoid repetition.
 * @returns An array of Payload Field objects.
 */
const createSchemeFields = (): Field[] => {
  // Utility to convert camelCase to Title Case for labels
  const toLabel = (s: string) => s
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase());

  const colorRoles = [
    'primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer',
    'secondary', 'onSecondary', 'secondaryContainer', 'onSecondaryContainer',
    'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer',
    'error', 'onError', 'errorContainer', 'onErrorContainer',
    'background', 'onBackground', 'surface', 'onSurface', 'surfaceVariant', 'onSurfaceVariant',
    'outline', 'outlineVariant', 'shadow', 'scrim',
    'inverseSurface', 'inverseOnSurface', 'inversePrimary',
    // M3 Spec has extended these roles, which are in your JSON
    'surfaceTint', 'primaryFixed', 'onPrimaryFixed', 'primaryFixedDim', 'onPrimaryFixedVariant',
    'secondaryFixed', 'onSecondaryFixed', 'secondaryFixedDim', 'onSecondaryFixedVariant',
    'tertiaryFixed', 'onTertiaryFixed', 'tertiaryFixedDim', 'onTertiaryFixedVariant',
    'surfaceDim', 'surfaceBright',
    'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer', 'surfaceContainerHigh', 'surfaceContainerHighest',
  ];

  return colorRoles.map(role => createColorField(role, toLabel(role)));
};

export const Companies: CollectionConfig = {
  slug: 'companies',
  labels: {
    singular: 'Company',
    plural: 'Companies',
  },
  access: {
    create: ({ req }) => req.user?.role === 'admin',
    update: ({ req }) => req.user?.role === 'admin',
    delete: ({ req }) => req.user?.role === 'admin',
    read: ({ req }) => {
      const { user } = req
      if (!user) return false
      if (user.role === 'admin') return true
      if (user.role === 'companyModerator') {
        const companyIds = normalizeCompanyIds(user.company)
        if (companyIds.length === 0) return false
        return { id: { in: companyIds } }
      }
      return false
    },
  },

  admin: {
    useAsTitle: 'name',
    description: 'Configuration page on Company level. Each company has its own theme, GA4 property, and inventory provider.',
    hidden: ({ user }) => user?.role === 'user',
    group: 'System Administration',
  },

  fields: [
    {
      type: 'tabs',
      tabs: [
        // ============================================================
        // TAB 1 — General: everything non-sensitive
        // ============================================================
        {
          label: 'General',
          fields: [
            {
              type: 'collapsible',
              label: 'Company main defaults',
              fields: [
                {
                  name: 'name',
                  type: 'text',
                  required: true,
                  unique: true,
                  label: 'Company Name',
                },
                {
                  name: 'logo',
                  type: 'relationship',
                  relationTo: 'media',
                  hasMany: false,
                  label: 'Company Logo',
                },
                {
                  name: 'domain',
                  type: 'text',
                  unique: true,
                  index: true,
                  validate: (value: string | undefined | null): true | string => {
                    if (!value) return true;
                    const domainRegex = /^(localhost(:\d+)?|([a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.)+[a-zA-Z]{2,})$/;
                    if (!domainRegex.test(value)) {
                      return "Invalid format. Please enter a valid domain (e.g., 'example.com') or localhost with an optional port (e.g., 'localhost:3000').";
                    }
                    return true;
                  },
                  label: 'Domain',
                  admin: {
                    description: "The company's front-end domain. (e.g., 'acme.com' or 'localhost:3000' for development). Do not include http://.",
                  },
                },
              ],
            },

          

           

            {
              type: 'collapsible',
              label: 'Branding & Theme',
              fields: [
                {
                  name: 'theme',
                  label: 'Material 3 Theme',
                  type: 'group',
                  admin: {
                    description: 'Define the Material 3 color theme. You can use an online generator (like the Material Theme Builder) to create these values from a seed color.',
                  },
                  fields: [
                    {
                      name: 'themeImporter',
                      type: 'ui',
                      admin: {
                        components: {
                          Field: '@/admin/components/ThemeImporter',
                        },
                      },
                    },
                    {
                      type: 'row',
                      fields: [
                        createColorField('seed', 'Seed Color'),
                        {
                          name: 'font',
                          type: 'text',
                          label: 'Custom Font Family',
                          admin: {
                            description: "e.g., 'Inter', sans-serif",
                            width: '50%',
                          },
                        },
                      ],
                    },
                    {
                      type: 'tabs',
                      tabs: [
                        {
                          label: 'Light Scheme',
                          fields: [
                            {
                              name: 'lightScheme',
                              type: 'group',
                              label: ' ',
                              fields: createSchemeFields(),
                            },
                          ],
                        },
                        {
                          label: 'Dark Scheme',
                          fields: [
                            {
                              name: 'darkScheme',
                              type: 'group',
                              label: ' ',
                              fields: createSchemeFields(),
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },

        // ============================================================
        // TAB 2 — Sensitive / Credentials: IDs, keys, secrets
        // Field-level access restricts these to admins only, even
        // though a companyModerator can read/edit the General tab.
        // ============================================================
        {
          label: 'Sensitive / Credentials',
          fields: [
            {
              type: 'collapsible',
              label: 'Inventory Provider',
              fields: [
                {
                  name: 'inventoryProvider',
                  label: 'Inventory Provider',
                  type: 'select',
                  required: true,
                  defaultValue: 'manual',
                  access: adminOnly,
                  options: [
                    { label: 'Manual (Payload stock field)', value: 'manual' },
                    { label: 'Loyverse', value: 'loyverse' },
                    { label: 'Square', value: 'square' },
                    { label: 'Lightspeed Retail', value: 'lightspeed' },
                    { label: 'uniCenta oPOS (MySQL)', value: 'unicenta' },
                  ],
                  admin: {
                    description: 'Which system this company\'s stock levels are sourced from. Determines which InventoryProvider adapter Nexus loads for this tenant.',
                  },
                },

                // --- Loyverse credentials ---
                {
                  name: 'loyverseConfig',
                  type: 'group',
                  access: adminOnly,
                  admin: {
                    condition: (_, siblingData) => siblingData?.inventoryProvider === 'loyverse',
                    description: 'Loyverse API credentials for this company.',
                  },
                  fields: [
                    { name: 'apiToken', type: 'text', label: 'Loyverse API Access Token' },
                    { name: 'storeId', type: 'text', label: 'Loyverse Store ID' },
                  ],
                },

                // --- Square credentials ---
                {
                  name: 'squareConfig',
                  type: 'group',
                  access: adminOnly,
                  admin: {
                    condition: (_, siblingData) => siblingData?.inventoryProvider === 'square',
                    description: 'Square API credentials for this company.',
                  },
                  fields: [
                    { name: 'accessToken', type: 'text', label: 'Square Access Token' },
                    { name: 'locationId', type: 'text', label: 'Square Location ID' },
                    {
                      name: 'environment',
                      type: 'select',
                      label: 'Environment',
                      defaultValue: 'sandbox',
                      options: [
                        { label: 'Sandbox', value: 'sandbox' },
                        { label: 'Production', value: 'production' },
                      ],
                    },
                  ],
                },

                // --- Lightspeed credentials ---
                {
                  name: 'lightspeedConfig',
                  type: 'group',
                  access: adminOnly,
                  admin: {
                    condition: (_, siblingData) => siblingData?.inventoryProvider === 'lightspeed',
                    description: 'Lightspeed Retail (X-Series) OAuth credentials for this company.',
                  },
                  fields: [
                    { name: 'accountId', type: 'text', label: 'Lightspeed Account ID' },
                    { name: 'clientId', type: 'text', label: 'Client ID' },
                    { name: 'clientSecret', type: 'text', label: 'Client Secret' },
                    { name: 'refreshToken', type: 'text', label: 'Refresh Token' },
                  ],
                },

                // --- uniCenta credentials (direct DB, not HTTP) ---
                {
                  name: 'unicentaConfig',
                  type: 'group',
                  access: adminOnly,
                  admin: {
                    condition: (_, siblingData) => siblingData?.inventoryProvider === 'unicenta',
                    description: 'Direct MySQL connection to this company\'s uniCenta oPOS database. No public API exists for uniCenta — this connects straight to their schema.',
                  },
                  fields: [
                    { name: 'host', type: 'text', label: 'MySQL Host' },
                    { name: 'port', type: 'number', label: 'MySQL Port', defaultValue: 3306 },
                    { name: 'schema', type: 'text', label: 'Database / Schema Name' },
                    { name: 'user', type: 'text', label: 'MySQL User' },
                    { name: 'password', type: 'text', label: 'MySQL Password' },
                  ],
                },
              ],
            },

            {
              type: 'collapsible',
              label: 'Google Analytics',
              fields: [
                 {
                  name: 'ga4PropertyId',
                  type: 'text',
                  index: true,
                  label: 'GA4 Property ID',
                  admin: {
                    description: 'The Google Analytics 4 property ID for this company.',
                  },
                },
                {
                  name: 'ga4ServiceAccountEmail',
                  type: 'email',
                  label: 'GA4 Service Account Email',
                },
                {
                  name: 'nextPublicGaId',
                  type: 'text',
                  label: 'GA4 Measurement ID',
                  admin: {
                    description: 'The GA4 measurement ID used by the company storefront (for example G-XXXXXXXXXX).',
                  },
                },
                {
                  name: 'ga4ServiceAccountPrivateKey',
                  type: 'textarea',
                  label: 'GA4 Service Account Private Key',
                  access: adminOnly,
                  admin: {
                    description: 'Private key used only by the server to access this company\'s GA4 property.',
                  },
                },
              ],
            },
              {
              type: 'collapsible',
              label: 'Stripe payment provider',
              fields: [
                {
                  name: 'subscriptionStatus',
                  type: 'select',
                  options: ['trialing', 'active', 'past_due', 'cancelled'],
                  label: 'Subscription Status',
                },
                {
                  name: 'stripeCustomerId',
                  type: 'text',
                  unique: true,
                  index: true,
                  label: 'Stripe Customer ID',
                  admin: {
                    description: 'The ID of the customer in Stripe.',
                  },
                },
                {
                  name: 'stripeSubscriptionId',
                  type: 'text',
                  unique: true,
                  index: true,
                  label: 'Stripe Subscription ID',
                  admin: {
                    description: 'The ID of the subscription in Stripe.',
                  },
                },
                {
                  name: 'stripeWebhookSecret',
                  type: 'text',
                  access: adminOnly,
                  label: 'Stripe Webhook Secret',
                },
                {
                  name: 'stripeSecretKey',
                  type: 'text',
                  access: adminOnly,
                  label: 'Stripe Secret Key',
                },
                {
                  name: 'stripePublishableKey',
                  type: 'text',
                  label: 'Stripe Publishable Key',
                  admin: {
                    description: 'Public Stripe key used by this company storefront.',
                  },
                },
                  ],
            },
             {
              type: 'collapsible',
              label: 'Shipment provider',
              fields: [

                {
                  name: 'sendcloudPublicKey',
                  type: 'text',
                  access: adminOnly,
                  label: 'Sendcloud Public Key',
                },
                {
                  name: 'sendcloudSecretKey',
                  type: 'text',
                  access: adminOnly,
                  label: 'Sendcloud Secret Key',
                },
              
              ],
            },

             {
              type: 'collapsible',
              label: 'Email provider',
              fields: [
                
                 {
                  name: 'resendDefaultEmail',
                  type: 'email',
                  label: 'Resend Default Email',
                },
               
                {
                  name: 'resendDefaultName',
                  type: 'text',
                  label: 'Resend Default Name',
                },
                  {
                  name: 'resendApiKey',
                  type: 'text',
                  access: adminOnly,
                  label: 'Resend API Key',
                },
   ],
            },
             {
                 type: 'collapsible',
                 label: 'S3 storage provider',
                 fields: [
                   {
                     name: 's3BucketName',
                     type: 'text',
                     access: adminOnly,
                     label: 'S3 Bucket Name',
                   },
                   {
                     name: 's3Region',
                     type: 'text',
                     access: adminOnly,
                     label: 'S3 Region',
                   },
                   {
                     name: 's3Endpoint',
                     type: 'text',
                     access: adminOnly,
                     label: 'S3 Endpoint',
                     admin: {
                       description: 'For Backblaze B2, for example https://s3.eu-central-003.backblazeb2.com',
                     },
                   },
                   {
                     name: 's3AccessKeyId',
                     type: 'text',
                     access: adminOnly,
                     label: 'S3 Access Key ID',
                   },
                   {
                     name: 's3SecretAccessKey',
                     type: 'text',
                     access: adminOnly,
                     label: 'S3 Secret Access Key',
                   },
                 ],
                },

            {
              type: 'collapsible',
              label: 'Frontend API Key',
              fields: [
                {
                  name: 'apiKey',
                  type: 'text',
                  unique: true,
                  access: {
                    read: isAdmin,
                  },
                  admin: {
                    hidden: true,
                    components: {
                      Field: '@/admin/components/GenerateApiKeyButton#default',
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};