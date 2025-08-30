import type { CollectionConfig, Field } from 'payload'
import { authenticated as _authenticated } from '../access/authenticated'

// 1. MAKE SURE THIS IMPORT PATH IS CORRECT FOR YOUR PROJECT
// If you use path aliases like '@/', you might need:
// import ColorPickerField from '@/admin/components/ColorPickerField'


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
  },
});

// Removed createColorFieldPair as it's no longer needed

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
    // Allow empty values
    if (!value) return true;

    // This regex now has two parts, separated by | (OR)
    // 1. `localhost(:\d+)?`: Matches 'localhost' followed by an optional port (e.g., :3001)
    // 2. A standard domain regex: Matches domains like 'example.com' or 'sub.example.co.uk'
    // The `^` and `$` ensure the entire string must match one of these patterns.
    const domainRegex = /^(localhost(:\d+)?|([a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.)+[a-zA-Z]{2,})$/;

    // Important: This validation assumes the field should NOT contain 'http://' or a trailing '/'.
    // It validates the hostname only.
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

    // --- START: NEW BRANDING FIELDS (INTEGRATED HERE) ---
    {
      type: 'collapsible',
      label: 'Branding & Theme',
      fields: [
        {
          name: 'font',
          type: 'text',
          label: 'Custom Font Family',
          admin: {
            description: "e.g., 'Inter', sans-serif"
          }
        },
        {
          type: 'collapsible',
          label: 'Light Theme Colors',
          fields: [
            createColorField('primaryColor', 'Primary Color'),
            createColorField('onPrimaryColor', 'On Primary Color (Text)'),
            createColorField('primaryContainerColor', 'Primary Container Color'),
            createColorField('onPrimaryContainerColor', 'On Primary Container Color (Text)'),
            createColorField('secondaryColor', 'Secondary Color'),
            createColorField('onSecondaryColor', 'On Secondary Color (Text)'),
            createColorField('secondaryContainerColor', 'Secondary Container Color'),
            createColorField('onSecondaryContainerColor', 'On Secondary Container Color (Text)'),
            createColorField('tertiaryColor', 'Tertiary Color'),
            createColorField('onTertiaryColor', 'On Tertiary Color (Text)'),
            createColorField('tertiaryContainerColor', 'Tertiary Container Color'),
            createColorField('onTertiaryContainerColor', 'On Tertiary Container Color (Text)'),
            createColorField('errorColor', 'Error Color'),
            createColorField('onErrorColor', 'On Error Color (Text)'),
            createColorField('errorContainerColor', 'Error Container Color'),
            createColorField('onErrorContainerColor', 'On Error Container Color (Text)'),
            createColorField('backgroundColor', 'Background Color'),
            createColorField('onBackgroundColor', 'On Background Color (Text)'),
            createColorField('surfaceColor', 'Surface Color'),
            createColorField('onSurfaceColor', 'On Surface Color (Text)'),
            createColorField('surfaceVariantColor', 'Surface Variant Color'),
            createColorField('onSurfaceVariantColor', 'On Surface Variant Color (Text)'),
            createColorField('outlineColor', 'Outline Color'),
            createColorField('outlineVariantColor', 'Outline Variant Color'),
            createColorField('shadowColor', 'Shadow Color'),
            createColorField('scrimColor', 'Scrim Color'),
            createColorField('inverseSurfaceColor', 'Inverse Surface Color'),
            createColorField('inverseOnSurfaceColor', 'Inverse On Surface Color (Text)'),
            createColorField('inversePrimaryColor', 'Inverse Primary Color'),
          ],
        },
        {
          type: 'collapsible',
          label: 'Dark Theme Colors',
          fields: [
            createColorField('primaryColorDark', 'Primary Color (Dark)'),
            createColorField('onPrimaryColorDark', 'On Primary Color (Text) (Dark)'),
            createColorField('primaryContainerColorDark', 'Primary Container Color (Dark)'),
            createColorField('onPrimaryContainerColorDark', 'On Primary Container Color (Text) (Dark)'),
            createColorField('secondaryColorDark', 'Secondary Color (Dark)'),
            createColorField('onSecondaryColorDark', 'On Secondary Color (Text) (Dark)'),
            createColorField('secondaryContainerColorDark', 'Secondary Container Color (Dark)'),
            createColorField('onSecondaryContainerColorDark', 'On Secondary Container Color (Text) (Dark)'),
            createColorField('tertiaryColorDark', 'Tertiary Color (Dark)'),
            createColorField('onTertiaryColorDark', 'On Tertiary Color (Text) (Dark)'),
            createColorField('tertiaryContainerColorDark', 'Tertiary Container Color (Dark)'),
            createColorField('onTertiaryContainerColorDark', 'On Tertiary Container Color (Text) (Dark)'),
            createColorField('errorColorDark', 'Error Color (Dark)'),
            createColorField('onErrorColorDark', 'On Error Color (Text) (Dark)'),
            createColorField('errorContainerColorDark', 'Error Container Color (Dark)'),
            createColorField('onErrorContainerColorDark', 'On Error Container Color (Text) (Dark)'),
            createColorField('backgroundColorDark', 'Background Color (Dark)'),
            createColorField('onBackgroundColorDark', 'On Background Color (Text) (Dark)'),
            createColorField('surfaceColorDark', 'Surface Color (Dark)'),
            createColorField('onSurfaceColorDark', 'On Surface Color (Text) (Dark)'),
            createColorField('surfaceVariantColorDark', 'Surface Variant Color (Dark)'),
            createColorField('onSurfaceVariantColorDark', 'On Surface Variant Color (Text) (Dark)'),
            createColorField('outlineColorDark', 'Outline Color (Dark)'),
            createColorField('outlineVariantColorDark', 'Outline Variant Color (Dark)'),
            createColorField('shadowColorDark', 'Shadow Color (Dark)'),
            createColorField('scrimColorDark', 'Scrim Color (Dark)'),
            createColorField('inverseSurfaceColorDark', 'Inverse Surface Color (Dark)'),
            createColorField('inverseOnSurfaceColorDark', 'Inverse On Surface Color (Text) (Dark)'),
            createColorField('inversePrimaryColorDark', 'Inverse Primary Color (Dark)'),
          ],
        },
      ],
    },
    // --- END: NEW BRANDING FIELDS ---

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