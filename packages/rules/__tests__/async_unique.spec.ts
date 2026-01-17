import { describe, expect, it, vi, beforeEach } from 'vitest'
import { createNode } from '@formkit/core'
import { createValidationPlugin } from '@formkit/validation'
import async_unique from '../src/async_unique'

describe('async_unique validation rule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should pass when value is empty', async () => {
    const checkFn = vi.fn().mockResolvedValue(false)
    async_unique.checkFn = checkFn
    const validationPlugin = createValidationPlugin({
      async_unique: async_unique,
    })

    const node = createNode({
      plugins: [validationPlugin],
      props: {
        validation: 'async_unique',
        validationRules: {
          async_unique,
        },
      },
      value: '',
    })

    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(node.store).not.toHaveProperty('rule_async_unique')
    expect(checkFn).not.toHaveBeenCalled()
  })

  it('should call checkFn and pass when value is unique', async () => {
    const checkFn = vi.fn().mockResolvedValue(true)
    async_unique.checkFn = checkFn
    const validationPlugin = createValidationPlugin({
      async_unique: async_unique,
    })

    const node = createNode({
      plugins: [validationPlugin],
      props: {
        validation: 'async_unique',
        validationRules: {
          async_unique,
        },
      },
      value: 'testuser',
    })

    await new Promise((resolve) => setTimeout(resolve, 350))

    expect(checkFn).toHaveBeenCalledWith('testuser')
    expect(node.store).not.toHaveProperty('rule_async_unique')
  })

  it('should call checkFn and fail when value is not unique', async () => {
    const checkFn = vi.fn().mockResolvedValue(false)
    async_unique.checkFn = checkFn
    const validationPlugin = createValidationPlugin({
      async_unique: async_unique,
    })

    const node = createNode({
      plugins: [validationPlugin],
      props: {
        validation: 'async_unique',
        validationRules: {
          async_unique,
        },
      },
      value: 'existinguser',
    })

    await new Promise((resolve) => setTimeout(resolve, 350))

    expect(checkFn).toHaveBeenCalledWith('existinguser')
    expect(node.store).toHaveProperty('rule_async_unique')
  })

  it('should debounce validation calls', async () => {
    const checkFn = vi.fn().mockResolvedValue(true)
    async_unique.checkFn = checkFn
    async_unique.debounce = 200
    const validationPlugin = createValidationPlugin({
      async_unique: async_unique,
    })

    const node = createNode({
      plugins: [validationPlugin],
      props: {
        validation: 'async_unique',
        validationRules: {
          async_unique,
        },
      },
      value: 'testuser',
    })

    node.input('testuser1', false)
    node.input('testuser2', false)
    node.input('testuser3', false)

    await new Promise((resolve) => setTimeout(resolve, 250))

    expect(checkFn).toHaveBeenCalledTimes(1)
    expect(checkFn).toHaveBeenCalledWith('testuser3')
  })

  it('should cache results for same value', async () => {
    const checkFn = vi.fn().mockResolvedValue(true)
    async_unique.checkFn = checkFn
    async_unique.debounce = 0
    const validationPlugin = createValidationPlugin({
      async_unique: async_unique,
    })

    const node = createNode({
      plugins: [validationPlugin],
      props: {
        validation: 'async_unique',
        validationRules: {
          async_unique,
        },
      },
      value: 'testuser',
    })

    await new Promise((resolve) => setTimeout(resolve, 50))

    node.input('testuser', false)
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(checkFn).toHaveBeenCalledTimes(1)
  })

  it('should handle errors from checkFn gracefully', async () => {
    const checkFn = vi.fn().mockRejectedValue(new Error('Network error'))
    async_unique.checkFn = checkFn
    async_unique.debounce = 0
    const validationPlugin = createValidationPlugin({
      async_unique: async_unique,
    })

    const node = createNode({
      plugins: [validationPlugin],
      props: {
        validation: 'async_unique',
        validationRules: {
          async_unique,
        },
      },
      value: 'testuser',
    })

    await new Promise((resolve) => setTimeout(resolve, 100))

    expect(node.store).toHaveProperty('rule_async_unique')
  })

  it('should work with other validation rules', async () => {
    const checkFn = vi.fn().mockResolvedValue(true)
    async_unique.checkFn = checkFn
    const required = (node) => !!node.value
    required.skipEmpty = false

    const validationPlugin = createValidationPlugin({
      async_unique: async_unique,
      required,
    })

    const node = createNode({
      plugins: [validationPlugin],
      props: {
        validation: 'required|async_unique',
        validationRules: {
          async_unique,
          required,
        },
      },
      value: 'testuser',
    })

    await new Promise((resolve) => setTimeout(resolve, 350))

    expect(checkFn).toHaveBeenCalledWith('testuser')
    expect(node.store).not.toHaveProperty('rule_required')
    expect(node.store).not.toHaveProperty('rule_async_unique')
  })

  it('should fail required rule before async_unique', async () => {
    const checkFn = vi.fn().mockResolvedValue(true)
    async_unique.checkFn = checkFn
    const required = (node) => !!node.value
    required.skipEmpty = false

    const validationPlugin = createValidationPlugin({
      async_unique: async_unique,
      required,
    })

    const node = createNode({
      plugins: [validationPlugin],
      props: {
        validation: 'required|async_unique',
        validationRules: {
          async_unique,
          required,
        },
      },
      value: '',
    })

    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(checkFn).not.toHaveBeenCalled()
    expect(node.store).toHaveProperty('rule_required')
    expect(node.store).not.toHaveProperty('rule_async_unique')
  })
})
