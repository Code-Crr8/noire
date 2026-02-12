// This file contains unit tests for the Discounts collection.
// The purpose of these tests is to ensure that the collection is configured correctly.
import { expect, describe, it } from 'vitest'
import { Discounts } from './Discounts'

// Test suite for the Discounts collection
describe('Discounts Collection', () => {
  // Test case 1: Check if the collection slug is 'discounts'.
  it('should have the correct slug', () => {
    expect(Discounts.slug).toBe('discounts')
  })

  // Test case 2: Check if the admin group is 'Store Management'.
  it('should have the correct admin group', () => {
    expect(Discounts.admin?.group).toBe('Store Management')
  })

  // Test case 3: Check if the access control settings are defined.
  it('should have access control defined', () => {
    expect(Discounts.access).toBeDefined()
    expect(Discounts.access?.create).toBeDefined()
    expect(Discounts.access?.read).toBeDefined()
    expect(Discounts.access?.update).toBeDefined()
    expect(Discounts.access?.delete).toBeDefined()
  })

  // Test case 4: Check if the collection has the expected fields.
  it('should have the expected fields', () => {
    const fieldNames = Discounts.fields.map(field => ('name' in field ? field.name : ''))
    expect(fieldNames).toContain('company')
    expect(fieldNames).toContain('code')
    expect(fieldNames).toContain('type')
    expect(fieldNames).toContain('value')
    expect(fieldNames).toContain('minOrderTotal')
    expect(fieldNames).toContain('startDate')
    expect(fieldNames).toContain('endDate')
    expect(fieldNames).toContain('usageLimit')
    expect(fieldNames).toContain('appliesTo')
  })

  // Test case 5: Check the access control logic for read.
  it('should allow anyone to read discounts', () => {
    const readAccess = Discounts.access?.read
    // @ts-expect-error: Access function expects PayloadRequest, but passing simplified req for test
    const result = readAccess({})
    expect(result).toBe(true)
  })

  // Test case 6: Test the access control logic for admin.
  it('should allow admin to create, update, and delete', () => {
    const req = { user: { role: 'admin' } }
    // @ts-expect-error: Access function expects PayloadRequest, but passing simplified req for test
    expect(Discounts.access?.create({ req })).toBe(true)
    // @ts-expect-error: Access function expects PayloadRequest, but passing simplified req for test
    expect(Discounts.access?.update({ req })).toBe(true)
    // @ts-expect-error: Access function expects PayloadRequest, but passing simplified req for test
    expect(Discounts.access?.delete({ req })).toBe(true)
  })
})
