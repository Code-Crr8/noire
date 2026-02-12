// This file contains unit tests for the Orders collection's access control.
import { expect, describe, it } from 'vitest'
import { Orders } from './Orders'
import type { User } from '../payload-types'

describe('Orders Collection Access Control', () => {
  // Test case for admin read access
  it('should allow admin to read all orders', () => {
    const req = { user: { role: 'admin' } }
    const readAccess = Orders.access?.read
    // @ts-expect-error
    const result = readAccess({ req })
    expect(result).toBe(true)
  })

  // Test case for customer create access
  it('should allow customer to create orders', () => {
    const req = { user: { role: 'customer' } }
    const createAccess = Orders.access?.create
    // @ts-expect-error
    const result = createAccess({ req })
    expect(result).toBe(true)
  })

  // Test case for admin update access
  it('should allow admin to update orders', () => {
    const req = { user: { role: 'admin' } }
    const updateAccess = Orders.access?.update
    // @ts-expect-error
    const result = updateAccess({ req })
    expect(result).toBe(true)
  })

  // Test case for admin delete access
  it('should allow admin to delete orders', () => {
    const req = { user: { role: 'admin' } }
    const deleteAccess = Orders.access?.delete
    // @ts-expect-error
    const result = deleteAccess({ req })
    expect(result).toBe(true)
  })

  // Test case for customer read access to their own orders
  it('should allow a customer to read their own orders', () => {
    // We cast this to any or User because the mock is partial
    const user = { id: 'customer1', role: 'customer', email: 'test@test.com' }
    const req = { user }
    const readAccess = Orders.access?.read
    // @ts-expect-error
    const result = readAccess({ req })
    
    // FIX 1: Changed 'user' to 'orderedBy' to match your Payload Schema
    expect(result).toEqual({ orderedBy: { equals: 'customer1' } })
  })

  // Test case for companyModerator read access
  it('should allow companyModerator to read only their own orders', () => {
    // Added an ID to the mock user so the filter works correctly
    const req = { user: { role: 'companyModerator', id: 'mod123' } }
    const readAccess = Orders.access?.read
    // @ts-expect-error
    const result = readAccess({ req })
    
    // FIX 2: Your code returns a filter for non-admins, not 'false'.
    // This expects the user to only see orders where orderedBy equals their ID.
    expect(result).toEqual({ orderedBy: { equals: 'mod123' } })
  })

  // Test case for non-admin update access
  it('should not allow non-admin to update orders', () => {
    const req = { user: { role: 'customer' } }
    const updateAccess = Orders.access?.update
    // @ts-expect-error
    const result = updateAccess({ req })
    expect(result).toBe(false)
  })
})