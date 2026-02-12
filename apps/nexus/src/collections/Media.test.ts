// This file contains unit tests for the Media collection.
// The purpose of these tests is to ensure that the collection is configured correctly.
import { expect, describe, it } from 'vitest'
import { Media } from './Media'

// Test suite for the Media collection
describe('Media Collection', () => {
  // Test case 1: Check if the collection slug is 'media'.
  it('should have the correct slug', () => {
    expect(Media.slug).toBe('media')
  })

  // Test case 2: Check if the admin group is 'Site Content'.
  it('should have the correct admin group', () => {
    expect(Media.admin?.group).toBe('Site Content')
  })

  // Test case 3: Check if the access control settings are defined.
  it('should have access control defined', () => {
    expect(Media.access).toBeDefined()
    expect(Media.access?.create).toBeDefined()
    expect(Media.access?.read).toBeDefined()
    expect(Media.access?.update).toBeDefined()
    expect(Media.access?.delete).toBeDefined()
  })

  // Test case 4: Check if the collection has the expected fields.
  it('should have "alt", "hashblur", and "company" fields', () => {
    const fieldNames = Media.fields.map(field => ('name' in field ? field.name : ''))
    expect(fieldNames).toContain('alt')
    expect(fieldNames).toContain('hashblur')
    expect(fieldNames).toContain('company')
  })

  // Test case 5: Check the upload settings.
  it('should have correct upload settings', () => {
    expect(Media.upload).toBeDefined()
    expect(Media.upload?.staticDir).toBeDefined()
    expect(Media.upload?.adminThumbnail).toBe('thumbnail')
    expect(Media.upload?.imageSizes).toBeDefined()
    expect(Media.upload?.imageSizes?.length).toBeGreaterThan(0)
  })

  // Test case 6: Check the hooks are defined.
  it('should have hooks defined', () => {
    expect(Media.hooks).toBeDefined()
    expect(Media.hooks?.beforeChange).toBeDefined()
    expect(Media.hooks?.beforeChange?.length).toBeGreaterThan(0)
  })

  // Test case 7: Check the access control logic for read.
  it('should allow anyone to read media', () => {
    const readAccess = Media.access?.read
    // @ts-expect-error
    const result = readAccess({})
    expect(result).toBe(true)
  })
})
