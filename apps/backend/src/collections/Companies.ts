import type { CollectionConfig, Field } from 'payload'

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
    description: 'Represents the SaaS tenants - the companies using the platform. It holds their branding and core SaaS subscription info.',
    hidden: ({ user }) => user?.role === 'user',
    group: 'System Administration',
  },

  // --- THIS IS THE CRITICAL SECTION ---
  // Ensure this `fields` array contains ALL of your fields.
  fields: [
    // --- START: ORIGINAL FIELDS (KEEP THESE) ---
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
      name: 'subscriptionStatus',
      type: 'select',
      options: ['trialing', 'active', 'past_due', 'cancelled'],
      label: 'Subscription Status',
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
        description: "The company's domain for multi-tenancy (e.g., 'acme.com' or 'localhost:3000' for development). Do not include http://.",
      },
    },
    // --- END: ORIGINAL FIELDS ---

    // --- START: NEW MATERIAL 3 THEME FIELDS (RESTRUCTURED) ---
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
                  }
                },
              ]
            },
            // Tabs for Light and Dark Schemes
            {
              type: 'tabs',
              tabs: [
                {
                  label: 'Light Scheme',
                  fields: [
                    {
                      name: 'lightScheme',
                      type: 'group',
                      label: ' ', // Hide the group label as the tab provides context
                      fields: createSchemeFields(),
                    },
                  ]
                },
                {
                  label: 'Dark Scheme',
                  fields: [
                    {
                      name: 'darkScheme',
                      type: 'group',
                      label: ' ', // Hide the group label
                      fields: createSchemeFields(),
                    }
                  ]
                }
              ]
            }
          ]
        }
      ],
    },
    // --- END: NEW THEME FIELDS ---

    // --- START: FINAL ORIGINAL FIELD (KEEP THIS) ---
    {
      name: 'apiKey',
      type: 'text',
      unique: true,
      access: {
        read: ({ req }) => req.user?.role === 'admin',
      },
      admin: {
        hidden: true,
        components: {
          Field: '@/admin/components/GenerateApiKeyButton#default',
        },
      },
    },
    // --- END: FINAL ORIGINAL FIELD ---
  ],
};