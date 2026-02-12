// This file contains unit tests for the Products collection.
// The purpose of these tests is to ensure that the collection is configured correctly.
import { expect, describe, it } from 'vitest'
import { Products } from './Products'

// Test suite for the Products collection
describe('Products Collection', () => {
  // Test case 1: Check if the collection slug is 'products'.
  it('should have the correct slug', () => {
    expect(Products.slug).toBe('products')
  })

  // Test case 2: Check if the admin settings are correct.
  it('should have the correct admin settings', () => {
    expect(Products.admin?.useAsTitle).toBe('name')
    expect(Products.admin?.group).toBe('Store Management')
  })

  // Test case 3: Check if the access control settings are defined.
  it('should have access control defined', () => {
    expect(Products.access).toBeDefined()
    expect(Products.access?.create).toBeDefined()
    expect(Products.access?.read).toBeDefined()
    expect(Products.access?.update).toBeDefined()
    expect(Products.access?.delete).toBeDefined()
  })

  // Test case 4: Check if the collection has the expected fields.
  it('should have the expected fields', () => {
    const fieldNames = Products.fields.map(field => ('name' in field ? field.name : ''))
    expect(fieldNames).toContain('name')
    expect(fieldNames).toContain('slug')
    expect(fieldNames).toContain('company')
    expect(fieldNames).toContain('description')
    expect(fieldNames).toContain('categories')
    expect(fieldNames).toContain('media')
    expect(fieldNames).toContain('status')
    expect(fieldNames).toContain('productType')
  })

  // Test case 5: Test the access control logic for admin.
  it('should allow admin to perform all actions', () => {
    const req = { user: { role: 'admin' } }
    // @ts-expect-error
    expect(Products.access?.create({ req })).toBe(true)
    // @ts-expect-error
    expect(Products.access?.read({ req })).toBe(true)
    // @ts-expect-error
    expect(Products.access?.update({ req })).toBe(true)
    // @ts-expect-error
    expect(Products.access?.delete({ req })).toBe(true)
  })
})
