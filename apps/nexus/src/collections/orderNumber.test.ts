// This file contains unit tests for the orderNumber field's beforeValidate hook.
// The purpose of these tests is to ensure that the order number generation logic is working correctly.
import { expect, test as _test, vi, describe, it, afterEach } from 'vitest'
import { Orders } from './Orders'

// Helper function to get the beforeValidate hook from the Orders collection definition.
// This makes the tests less brittle to changes in the collection definition.
const getOrderNumberBeforeValidateHook = () => {
  const orderNumberField = Orders.fields.find(field => 'name' in field && field.name === 'orderNumber')
  if (orderNumberField && 'hooks' in orderNumberField && orderNumberField.hooks?.beforeValidate) {
    return orderNumberField.hooks.beforeValidate[0]
  }
  throw new Error('orderNumber beforeValidate hook not found')
}

// The main test suite for the orderNumber beforeValidate hook.
describe('orderNumber beforeValidate hook', () => {
  // This hook runs after each test and restores all mocks.
  // This is important for test isolation, so that mocks in one test don't affect another.
  afterEach(() => {
    vi.restoreAllMocks()
  })

  // Test case 1: Check if a new order number is generated on create.
  it('should generate a unique number in the correct format on create', async () => {
    // We mock the Date object to ensure that the year is always 2023 for this test.
    const mockDate = new Date('2023-01-01T00:00:00Z')
    vi.spyOn(global, 'Date').mockImplementation(() => mockDate as any)

    // We mock Math.random to ensure that the random part of the order number is always the same.
    vi.spyOn(Math, 'random').mockReturnValue(0.12345) // This will result in 1000 + 9000 * 0.12345 = 2111.05

    const hook = getOrderNumberBeforeValidateHook()

    // We call the hook with a payload that simulates a new document creation.
    const generatedOrderNumber = await hook({
      value: undefined, // Simulate a new document where orderNumber is not yet set
      req: {} as any, // Mock request object
      operation: 'create',
      originalDoc: {} as any,
      context: {} as any,
      blockData: undefined,
      collection: undefined,
      field: undefined,
      global: undefined,
      data: {} as any,
      siblingData: {} as any,
      path: '',
      t: (() => '') as any,
    } as any) // Cast to any to bypass strict checking for now

    // We assert that the generated order number is in the expected format.
    expect(generatedOrderNumber).toBe('ORD-2023-2111')
  })

  // Test case 2: Check that the hook does not change an existing order number on update.
  it('should NOT change an existing orderNumber on update', async () => {
    const existingOrderNumber = 'ORD-2022-9876'
    const hook = getOrderNumberBeforeValidateHook()

    // We call the hook with a payload that simulates an update operation.
    const result = await hook({
      value: existingOrderNumber,
      req: {} as any,
      operation: 'update',
      originalDoc: {} as any,
      context: {} as any,
      blockData: undefined,
      collection: undefined,
      field: undefined,
      global: undefined,
      data: {} as any,
      siblingData: {} as any,
      path: '',
      t: (() => '') as any,
    } as any) // Cast to any to bypass strict checking for now

    // We assert that the order number is not changed.
    expect(result).toBe(existingOrderNumber)
  })

  // Test case 3: Check that the hook does not generate a new number if one is provided during create.
  it('should NOT generate a new number if one is somehow provided during create', async () => {
    // This is an edge case test. What if a value is passed in during create?
    // The hook should respect it and not overwrite it.
    const hook = getOrderNumberBeforeValidateHook()
    const result = await hook({
      value: 'MANUAL-ORDER-123',
      req: {} as any,
      operation: 'create',
      originalDoc: {} as any,
      context: {} as any,
      blockData: undefined,
      collection: undefined,
      field: undefined,
      global: undefined,
      data: {} as any,
      siblingData: {} as any,
      path: '',
      t: (() => '') as any,
    } as any) // Cast to any to bypass strict checking for now

    // We assert that the manually provided order number is not changed.
    expect(result).toBe('MANUAL-ORDER-123')
  })
})
