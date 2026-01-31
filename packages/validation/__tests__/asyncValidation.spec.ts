import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createNode } from '@formkit/core'
import { createValidationPlugin } from '../src/validation'
import { FormKitValidationRule } from '../src/validation'

// 模拟异步验证规则
const asyncRule: FormKitValidationRule = {
  async: true,
  debounce: 100,
  rule: async (node) => {
    const value = String(node.value || '')
    
    // 模拟 API 请求延迟
    await new Promise(resolve => setTimeout(resolve, 50))
    
    // 如果值是 "fail"，则验证失败
    return value !== 'fail'
  }
}

// 模拟带参数的异步验证规则
const asyncRuleWithParams: FormKitValidationRule = {
  async: true,
  debounce: 100,
  rule: async (node, param1: string) => {
    const value = String(node.value || '')
    
    // 模拟 API 请求延迟
    await new Promise(resolve => setTimeout(resolve, 50))
    
    // 如果值等于参数值，则验证失败
    return value !== param1
  }
}

// 模拟会抛出错误的异步验证规则
const asyncRuleWithError: FormKitValidationRule = {
  async: true,
  debounce: 100,
  rule: async (node) => {
    const value = String(node.value || '')
    
    // 模拟 API 请求延迟
    await new Promise(resolve => setTimeout(resolve, 50))
    
    // 如果值是 "error"，则抛出错误
    if (value === 'error') {
      throw new Error('Network error')
    }
    
    return true
  }
}

describe('异步验证测试', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  it('应该正确处理异步验证规则', async () => {
    const node = createNode({
      type: 'input',
      value: '',
      props: {
        validation: 'asyncRule',
        validationRules: { asyncRule },
      },
    })
    
    const plugin = createValidationPlugin()
    plugin(node)
    
    // 设置一个会通过验证的值
    node.input('pass')
    
    // 验证应该处于进行中状态
    expect(node.store.getState().validating).toBe(true)
    
    // 快进时间，完成防抖
    vi.advanceTimersByTime(100)
    
    // 等待异步验证完成
    await vi.runAllTimersAsync()
    
    // 验证应该完成且通过
    expect(node.store.getState().validating).toBe(false)
    expect(node.store.getState().valid).toBe(true)
  })

  it('应该正确处理异步验证失败', async () => {
    const node = createNode({
      type: 'input',
      value: '',
      props: {
        validation: 'asyncRule',
        validationRules: { asyncRule },
      },
    })
    
    const plugin = createValidationPlugin()
    plugin(node)
    
    // 设置一个会失败验证的值
    node.input('fail')
    
    // 验证应该处于进行中状态
    expect(node.store.getState().validating).toBe(true)
    
    // 快进时间，完成防抖
    vi.advanceTimersByTime(100)
    
    // 等待异步验证完成
    await vi.runAllTimersAsync()
    
    // 验证应该完成但失败
    expect(node.store.getState().validating).toBe(false)
    expect(node.store.getState().valid).toBe(false)
  })

  it('应该正确处理带参数的异步验证规则', async () => {
    const node = createNode({
      type: 'input',
      value: '',
      props: {
        validation: 'asyncRuleWithParams:forbidden',
        validationRules: { asyncRuleWithParams },
      },
    })
    
    const plugin = createValidationPlugin()
    plugin(node)
    
    // 设置一个会通过验证的值
    node.input('allowed')
    
    // 快进时间，完成防抖
    vi.advanceTimersByTime(100)
    
    // 等待异步验证完成
    await vi.runAllTimersAsync()
    
    // 验证应该完成且通过
    expect(node.store.getState().valid).toBe(true)
    
    // 设置一个会失败验证的值
    node.input('forbidden')
    
    // 快进时间，完成防抖
    vi.advanceTimersByTime(100)
    
    // 等待异步验证完成
    await vi.runAllTimersAsync()
    
    // 验证应该完成但失败
    expect(node.store.getState().valid).toBe(false)
  })

  it('应该正确处理异步验证错误', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    
    const node = createNode({
      type: 'input',
      value: '',
      props: {
        validation: 'asyncRuleWithError',
        validationRules: { asyncRuleWithError },
      },
    })
    
    const plugin = createValidationPlugin()
    plugin(node)
    
    // 设置一个会抛出错误的值
    node.input('error')
    
    // 快进时间，完成防抖
    vi.advanceTimersByTime(100)
    
    // 等待异步验证完成
    await vi.runAllTimersAsync()
    
    // 验证应该完成但失败
    expect(node.store.getState().valid).toBe(false)
    
    // 应该记录错误
    expect(consoleSpy).toHaveBeenCalledWith('Async validation error:', expect.any(Error))
    
    consoleSpy.mockRestore()
  })

  it('应该取消未完成的异步验证', async () => {
    const node = createNode({
      type: 'input',
      value: '',
      props: {
        validation: 'asyncRule',
        validationRules: { asyncRule },
      },
    })
    
    const plugin = createValidationPlugin()
    plugin(node)
    
    // 设置第一个值
    node.input('first')
    
    // 快进时间，但不完成所有计时器
    vi.advanceTimersByTime(50)
    
    // 在第一个验证完成前设置第二个值
    node.input('second')
    
    // 快进时间，完成防抖
    vi.advanceTimersByTime(100)
    
    // 等待异步验证完成
    await vi.runAllTimersAsync()
    
    // 验证应该完成且通过（只有第二个验证应该完成）
    expect(node.store.getState().valid).toBe(true)
  })

  it('应该自动检测异步验证规则', async () => {
    // 创建一个没有显式标记 async: true 的异步规则
    const implicitAsyncRule: FormKitValidationRule = {
      debounce: 100,
      rule: async (node) => {
        const value = String(node.value || '')
        
        // 模拟 API 请求延迟
        await new Promise(resolve => setTimeout(resolve, 50))
        
        // 如果值是 "fail"，则验证失败
        return value !== 'fail'
      }
    }
    
    const node = createNode({
      type: 'input',
      value: '',
      props: {
        validation: 'implicitAsyncRule',
        validationRules: { implicitAsyncRule },
      },
    })
    
    const plugin = createValidationPlugin()
    plugin(node)
    
    // 设置一个会通过验证的值
    node.input('pass')
    
    // 验证应该处于进行中状态
    expect(node.store.getState().validating).toBe(true)
    
    // 快进时间，完成防抖
    vi.advanceTimersByTime(100)
    
    // 等待异步验证完成
    await vi.runAllTimersAsync()
    
    // 验证应该完成且通过
    expect(node.store.getState().validating).toBe(false)
    expect(node.store.getState().valid).toBe(true)
  })
})