/**
 * 异步验证规则示例
 * 
 * 本文件展示了如何使用 FormKit 的异步验证功能，包括：
 * 1. 检查用户名是否已存在
 * 2. 验证邮箱是否可用
 * 3. 检查优惠券代码是否有效
 */

import { FormKitValidationRule } from '@formkit/validation'

// 模拟的已存在用户名列表
const existingUsernames = ['admin', 'user', 'test', 'formkit', 'example']

// 模拟的已注册邮箱列表
const existingEmails = ['admin@example.com', 'user@example.com', 'test@example.com']

// 模拟的优惠券代码列表
const validCouponCodes = {
  'SAVE10': { discount: 10, expires: '2024-12-31' },
  'SAVE20': { discount: 20, expires: '2024-06-30' },
  'WELCOME': { discount: 15, expires: '2024-12-31' }
}

/**
 * 检查用户名是否已存在的异步验证规则
 * 
 * 使用示例：
 * <FormKit 
 *   type="text" 
 *   name="username" 
 *   label="用户名"
 *   validation="required|username_available"
 *   validation-rules="{ username_available }"
 * />
 */
export const username_available: FormKitValidationRule = {
  // 标记为异步验证规则
  async: true,
  
  // 设置防抖时间，避免频繁请求
  debounce: 500,
  
  // 验证函数，返回 Promise<boolean>
  rule: async (node): Promise<boolean> => {
    const username = String(node.value || '').trim()
    
    // 空值由 required 规则处理，这里直接返回 true
    if (!username) return true
    
    // 模拟 API 请求延迟
    await new Promise(resolve => setTimeout(resolve, 800))
    
    // 检查用户名是否已存在
    return !existingUsernames.includes(username.toLowerCase())
  }
}

/**
 * 检查邮箱是否可用的异步验证规则
 * 
 * 使用示例：
 * <FormKit 
 *   type="email" 
 *   name="email" 
 *   label="邮箱地址"
 *   validation="required|email|email_available"
 *   validation-rules="{ email_available }"
 * />
 */
export const email_available: FormKitValidationRule = {
  async: true,
  debounce: 500,
  
  rule: async (node): Promise<boolean> => {
    const email = String(node.value || '').trim()
    
    if (!email) return true
    
    // 模拟 API 请求延迟
    await new Promise(resolve => setTimeout(resolve, 600))
    
    // 检查邮箱是否已存在
    return !existingEmails.includes(email.toLowerCase())
  }
}

/**
 * 验证优惠券代码是否有效的异步验证规则
 * 
 * 使用示例：
 * <FormKit 
 *   type="text" 
 *   name="couponCode" 
 *   label="优惠券代码"
 *   validation="coupon_valid"
 *   validation-rules="{ coupon_valid }"
 *   validation-messages="{ coupon_valid: '无效的优惠券代码或已过期' }"
 * />
 */
export const coupon_valid: FormKitValidationRule = {
  async: true,
  debounce: 300,
  
  rule: async (node): Promise<boolean> => {
    const code = String(node.value || '').trim().toUpperCase()
    
    if (!code) return true
    
    // 模拟 API 请求延迟
    await new Promise(resolve => setTimeout(resolve, 400))
    
    // 检查优惠券是否存在且未过期
    if (!validCouponCodes[code as keyof typeof validCouponCodes]) {
      return false
    }
    
    const coupon = validCouponCodes[code as keyof typeof validCouponCodes]
    const now = new Date()
    const expires = new Date(coupon.expires)
    
    return expires > now
  }
}

/**
 * 检查密码强度的异步验证规则
 * 
 * 使用示例：
 * <FormKit 
 *   type="password" 
 *   name="password" 
 *   label="密码"
 *   validation="required|password_strength"
 *   validation-rules="{ password_strength }"
 *   validation-messages="{ password_strength: '密码强度不足，请包含大小写字母、数字和特殊字符' }"
 * />
 */
export const password_strength: FormKitValidationRule = {
  async: true,
  debounce: 300,
  
  rule: async (node): Promise<boolean> => {
    const password = String(node.value || '')
    
    if (!password) return true
    
    // 模拟复杂的密码强度检查 API 请求
    await new Promise(resolve => setTimeout(resolve, 500))
    
    // 简单的密码强度检查（实际应用中可能需要更复杂的逻辑）
    const hasUpperCase = /[A-Z]/.test(password)
    const hasLowerCase = /[a-z]/.test(password)
    const hasNumbers = /\d/.test(password)
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password)
    
    return password.length >= 8 && hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar
  }
}

/**
 * 自定义异步验证规则示例
 * 
 * 这个示例展示了如何创建一个接受参数的异步验证规则
 * 
 * 使用示例：
 * <FormKit 
 *   type="text" 
 *   name="referralCode" 
 *   label="推荐码"
 *   validation="custom_async:https://api.example.com/check-referral"
 *   validation-rules="{ custom_async }"
 * />
 */
export function createAsyncValidator(apiEndpoint: string): FormKitValidationRule {
  return {
    async: true,
    debounce: 500,
    
    rule: async (node, endpoint = apiEndpoint): Promise<boolean> => {
      const value = String(node.value || '').trim()
      
      if (!value) return true
      
      try {
        // 模拟 API 请求
        const response = await fetch(`${endpoint}?value=${encodeURIComponent(value)}`)
        const result = await response.json()
        
        return result.valid === true
      } catch (error) {
        console.error('Async validation error:', error)
        // 在网络错误情况下，可以选择返回 false（验证失败）或 true（允许通过）
        return false
      }
    }
  }
}

// 导出一个预配置的验证规则对象，可以直接在 defaultConfig 中使用
export const asyncValidationRules = {
  username_available,
  email_available,
  coupon_valid,
  password_strength,
  // 可以添加更多异步验证规则
}