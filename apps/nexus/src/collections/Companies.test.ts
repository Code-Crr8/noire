// This file contains unit tests for the Companies collection.
// The purpose of these tests is to ensure that the collection is configured correctly.
import { expect, describe, it } from 'vitest'
import { Companies } from './Companies'

// Test suite for the Companies collection
describe('Companies Collection', () => {
  // Test case 1: Check if the collection slug is 'companies'.
  it('should have the correct slug', () => {
    expect(Companies.slug).toBe('companies')
  })

  // Test case 2: Check if the admin settings are correct.
  it('should have the correct admin settings', () => {
    expect(Companies.admin?.useAsTitle).toBe('name')
    expect(Companies.admin?.group).toBe('System Administration')
  })

  // Test case 3: Check if the access control settings are defined.
  it('should have access control defined', () => {
    expect(Companies.access).toBeDefined()
    expect(Companies.access?.create).toBeDefined()
    expect(Companies.access?.read).toBeDefined()
    expect(Companies.access?.update).toBeDefined()
    expect(Companies.access?.delete).toBeDefined()
  })

  // Test case 4: Check if the collection has the expected fields.
  it('should have the expected fields', () => {
    const fieldNames = Companies.fields.map(field => ('name' in field ? field.name : ''))
    expect(fieldNames).toContain('name')
    expect(fieldNames).toContain('logo')
    expect(fieldNames).toContain('stripeCustomerId')
    expect(fieldNames).toContain('stripeSubscriptionId')
    expect(fieldNames).toContain('subscriptionStatus')
    expect(fieldNames).toContain('domain')
    expect(fieldNames).toContain('apiKey')
  })

  // Test case 5: Test the access control logic for create, update, delete for admin.
  it('should allow admin to create, update, and delete', () => {
    const req = { user: { role: 'admin' } }
    // @ts-expect-error: Access function expects PayloadRequest, but passing simplified req for test
    expect(Companies.access?.create({ req })).toBe(true)
    // @ts-expect-error: Access function expects PayloadRequest, but passing simplified req for test
    expect(Companies.access?.update({ req })).toBe(true)
    // @ts-expect-error: Access function expects PayloadRequest, but passing simplified req for test
    expect(Companies.access?.delete({ req })).toBe(true)
  })

  // Test case 6: Test the access control logic for create, update, delete for non-admin.
  it('should not allow non-admin to create, update, and delete', () => {
    const req = { user: { role: 'user' } }
    // @ts-expect-error: Access function expects PayloadRequest, but passing simplified req for test
    expect(Companies.access?.create({ req })).toBe(false)
    // @ts-expect-error: Access function expects PayloadRequest, but passing simplified req for test
    expect(Companies.access?.update({ req })).toBe(false)
    // @ts-expect-error: Access function expects PayloadRequest, but passing simplified req for test
    expect(Companies.access?.delete({ req })).toBe(false)
  })
})
