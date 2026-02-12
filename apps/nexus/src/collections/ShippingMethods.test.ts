// This file contains unit tests for the ShippingMethods collection.
// The purpose of these tests is to ensure that the collection is configured correctly.
import { expect, describe, it } from 'vitest'
import { ShippingMethods } from './ShippingMethods'

// Test suite for the ShippingMethods collection
describe('ShippingMethods Collection', () => {
  // Test case 1: Check if the collection slug is 'shippingMethods'.
  it('should have the correct slug', () => {
    expect(ShippingMethods.slug).toBe('shippingMethods')
  })

  // Test case 2: Check if the admin group is 'Store Management'.
  it('should have the correct admin group', () => {
    expect(ShippingMethods.admin?.group).toBe('Store Management')
  })

  // Test case 3: Check if the access control settings are defined.
  it('should have access control defined', () => {
    expect(ShippingMethods.access).toBeDefined()
    expect(ShippingMethods.access?.create).toBeDefined()
    expect(ShippingMethods.access?.read).toBeDefined()
    expect(ShippingMethods.access?.update).toBeDefined()
    expect(ShippingMethods.access?.delete).toBeDefined()
  })

  // Test case 4: Check if the collection has the expected fields.
  it('should have the expected fields', () => {
    const fieldNames = ShippingMethods.fields.map(field => ('name' in field ? field.name : ''))
    expect(fieldNames).toContain('company')
    expect(fieldNames).toContain('name')
    expect(fieldNames).toContain('price')
    expect(fieldNames).toContain('estimatedDelivery')
    expect(fieldNames).toContain('isDefault')
  })

  // Test case 5: Check the access control logic for read.
  it('should allow anyone to read shipping methods', () => {
    const readAccess = ShippingMethods.access?.read
    // @ts-expect-error
    const result = readAccess({})
    expect(result).toBe(true)
  })

  // Test case 6: Test the access control logic for admin.
  it('should allow admin to create, update, and delete', () => {
    const req = { user: { role: 'admin' } }
    // @ts-expect-error
    expect(ShippingMethods.access?.create({ req })).toBe(true)
    // @ts-expect-error
    expect(ShippingMethods.access?.update({ req })).toBe(true)
    // @ts-expect-error
    expect(ShippingMethods.access?.delete({ req })).toBe(true)
  })
})
