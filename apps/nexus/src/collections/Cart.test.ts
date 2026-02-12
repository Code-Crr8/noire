// This file contains unit tests for the Cart collection.
// The purpose of these tests is to ensure that the collection is configured correctly.
import { expect, describe, it } from 'vitest'
import { Cart } from './Cart'

// Test suite for the Cart collection
describe('Cart Collection', () => {
  // Test case 1: Check if the collection slug is 'cart'.
it('should have the correct slug', () => {
    expect(Cart.slug).toBe('cart')
  })

  // Test case 2: Check if the admin group is 'Store Management'.
  it('should have the correct admin group', () => {
    expect(Cart.admin?.group).toBe('Store Management')
  })

  // Test case 3: Check if the access control settings are defined.
  it('should have access control defined', () => {
    expect(Cart.access).toBeDefined()
    expect(Cart.access?.create).toBeDefined()
    expect(Cart.access?.read).toBeDefined()
    expect(Cart.access?.update).toBeDefined()
    expect(Cart.access?.delete).toBeDefined()
  })

  // Test case 4: Check if the collection has the expected fields.
  it('should have "user", "company", "items", and "lastUpdated" fields', () => {
    const fieldNames = Cart.fields.map(field => ('name' in field ? field.name : ''))
    expect(fieldNames).toContain('user')
    expect(fieldNames).toContain('company')
    expect(fieldNames).toContain('items')
    expect(fieldNames).toContain('lastUpdated')
  })

  // Test case 5: Check the access control logic for create.
  it('should allow anyone to create a cart', () => {
    const createAccess = Cart.access?.create
    // @ts-expect-error: Access function expects PayloadRequest, but passing empty object for test
    const result = createAccess({})
    expect(result).toBe(true)
  })

  // Test case 6: Check the access control logic for delete.
  it('should not allow anyone to delete a cart', () => {
    const deleteAccess = Cart.access?.delete
    // @ts-expect-error: Access function expects PayloadRequest, but passing empty object for test
    const result = deleteAccess({})
    expect(result).toBe(false)
  })
})
