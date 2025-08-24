// This file contains unit tests for the Payments collection.
// The purpose of these tests is to ensure that the collection is configured correctly.
import { expect, describe, it } from 'vitest'
import { Payments } from './Payments'

// Test suite for the Payments collection
describe('Payments Collection', () => {
  // Test case 1: Check if the collection slug is 'payments'.
  it('should have the correct slug', () => {
    expect(Payments.slug).toBe('payments')
  })

  // Test case 2: Check if the admin group is 'Store Management'.
  it('should have the correct admin group', () => {
    expect(Payments.admin?.group).toBe('Store Management')
  })

  // Test case 3: Check if the access control settings are defined.
  it('should have access control defined', () => {
    expect(Payments.access).toBeDefined()
    expect(Payments.access?.create).toBeDefined()
    expect(Payments.access?.read).toBeDefined()
    expect(Payments.access?.update).toBeDefined()
    expect(Payments.access?.delete).toBeDefined()
  })

  // Test case 4: Check if the collection has the expected fields.
  it('should have the expected fields', () => {
    const fieldNames = Payments.fields.map(field => ('name' in field ? field.name : ''))
    expect(fieldNames).toContain('order')
    expect(fieldNames).toContain('amount')
    expect(fieldNames).toContain('currency')
    expect(fieldNames).toContain('provider')
    expect(fieldNames).toContain('transactionId')
    expect(fieldNames).toContain('status')
    expect(fieldNames).toContain('rawResponse')
  })

  // Test case 5: Check the access control logic for create.
  it('should not allow anyone to create a payment', () => {
    const createAccess = Payments.access?.create
    // @ts-expect-error
    const result = createAccess({})
    expect(result).toBe(false)
  })

  // Test case 6: Test the access control logic for admin delete.
  it('should allow admin to delete', () => {
    const req = { user: { role: 'admin' } }
    const deleteAccess = Payments.access?.delete
    // @ts-expect-error
    const result = deleteAccess({ req })
    expect(result).toBe(true)
  })

  // Test case 7: Test the access control logic for non-admin delete.
  it('should not allow non-admin to delete', () => {
    const req = { user: { role: 'user' } }
    const deleteAccess = Payments.access?.delete
    // @ts-expect-error
    const result = deleteAccess({ req })
    expect(result).toBe(false)
  })
})
