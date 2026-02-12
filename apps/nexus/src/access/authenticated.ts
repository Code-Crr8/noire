import type { User } from '@/payload-types'

/**
 * A type-safe access control function that ensures a user is authenticated.
 * It is compatible with both collection-level and field-level access controls
 * because it is guaranteed to return a boolean.
 */
type AuthenticatedAccess = (args: { req: { user?: User | null } }) => boolean

export const authenticated: AuthenticatedAccess = ({ req: { user } }) => {
  return Boolean(user)
}
