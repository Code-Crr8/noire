declare global {
  namespace NodeJS {
    interface ProcessEnv {
      PAYLOAD_SECRET: string
      DATABASE_URI: string
      NEXT_PUBLIC_SERVER_URL: string
      VERCEL_PROJECT_PRODUCTION_URL: string
      SHIPPO_API_TOKEN: string
      SHIPPO_FROM_NAME?: string
      SHIPPO_FROM_STREET?: string
      SHIPPO_FROM_CITY?: string
      SHIPPO_FROM_STATE?: string
      SHIPPO_FROM_POSTAL_CODE?: string
      SHIPPO_FROM_COUNTRY?: string
      SHIPPO_FROM_EMAIL?: string
      SHIPPO_FROM_PHONE?: string
      SHIPPO_PARCEL_LENGTH?: string
      SHIPPO_PARCEL_WIDTH?: string
      SHIPPO_PARCEL_HEIGHT?: string
      SHIPPO_PARCEL_WEIGHT?: string
    }
  }
}

// If this file has no import/export statements (i.e. is a script)
// convert it into a module by adding an empty export statement.
export {}
