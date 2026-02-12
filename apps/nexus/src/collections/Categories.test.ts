// This file contains unit tests for the Categories collection.
// The purpose of these tests is to ensure that the collection is configured correctly.
import { expect, describe, it } from 'vitest'
import { Categories } from './Categories'

// Test suite for the Categories collection
describe('Categories Collection', () => {
  // Test case 1: Check if the collection slug is 'categories'.
  // The slug is used to identify the collection in the database and API.
  it('should have the correct slug', () => {
    expect(Categories.slug).toBe('categories')
  })

  // Test case 2: Check if the admin UI uses the 'title' field as the title for documents.
  it('should use "title" as the admin title', () => {
    expect(Categories.admin).toBeDefined()
    expect(Categories.admin?.useAsTitle).toBe('title')
  })

  // Test case 3: Check if the collection has the expected fields.
  // This ensures that the 'title' and 'slug' fields are part of the collection.
  it('should have "title" and "slug" fields', () => {
    const fieldNames = Categories.fields.map(field => ('name' in field ? field.name : ''))
    expect(fieldNames).toContain('title')
    expect(fieldNames).toContain('slug')
  })

  // Test case 4: Check if the access control settings are defined.
  // This ensures that the collection has defined access control for create, read, update, and delete operations.
  it('should have access control defined', () => {
    expect(Categories.access).toBeDefined()
    expect(Categories.access?.create).toBeDefined()
    expect(Categories.access?.read).toBeDefined()
    expect(Categories.access?.update).toBeDefined()
    expect(Categories.access?.delete).toBeDefined()
  })
})