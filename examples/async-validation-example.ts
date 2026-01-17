// FormKit 异步验证规则示例
// 这个文件展示了如何创建和使用异步验证规则

import { FormKitValidationRule } from '@formkit/validation'

/**
 * 异步检查用户名是否已存在
 * @example
 * // 在 Vue 组件中使用
 * <FormKit
 *   type="text"
 *   name="username"
 *   :validation="[isUsernameAvailable, 'required', 'min:3']"
 * />
 */
export const isUsernameAvailable: FormKitValidationRule = async (node) => {
  const username = node.value
  
  // 如果值为空，跳过验证（可通过 skipEmpty: false 修改此行为）
  if (!username) return true
  
  try {
    // 模拟 API 请求（实际应用中替换为真实的 API 调用）
    const response = await fetch(
      `/api/users/check-availability?username=${encodeURIComponent(username as string)}`
    )
    
    if (!response.ok) {
      throw new Error('请求失败')
    }
    
    const data = await response.json()
    return data.available // true 表示用户名可用，false 表示已存在
  } catch (error) {
    console.error('用户名验证失败:', error)
    // 验证失败时返回 false
    return false
  }
}

// 设置规则元数据
isUsernameAvailable.ruleName = 'isUsernameAvailable'
isUsernameAvailable.debounce = 500 // 500ms 防抖
isUsernameAvailable.skipEmpty = true // 空值时跳过验证

/**
 * 异步检查邮箱是否已注册
 */
export const isEmailAvailable: FormKitValidationRule = async (node) => {
  const email = node.value
  
  if (!email) return true
  
  try {
    const response = await fetch(
      `/api/users/check-email?email=${encodeURIComponent(email as string)}`
    )
    
    if (!response.ok) {
      throw new Error('请求失败')
    }
    
    const data = await response.json()
    return data.available
  } catch (error) {
    console.error('邮箱验证失败:', error)
    return false
  }
}

isEmailAvailable.ruleName = 'isEmailAvailable'
isEmailAvailable.debounce = 500

/**
 * 验证邮箱域名是否有效（检查 MX 记录）
 */
export const isValidEmailDomain: FormKitValidationRule = async (node) => {
  const email = node.value as string
  
  if (!email) return true
  
  // 提取邮箱域名
  const domain = email.split('@')[1]
  
  if (!domain) return false
  
  try {
    const response = await fetch(
      `/api/email/validate-domain?domain=${encodeURIComponent(domain)}`
    )
    
    if (!response.ok) {
      throw new Error('域名验证失败')
    }
    
    const data = await response.json()
    return data.valid
  } catch (error) {
    console.error('域名验证失败:', error)
    return false
  }
}

isValidEmailDomain.ruleName = 'isValidEmailDomain'
isValidEmailDomain.debounce = 300

/**
 * 检查验证码是否正确
 */
export const isCaptchaValid: FormKitValidationRule = async (node) => {
  const captcha = node.value
  
  if (!captcha) return false // 验证码不能为空
  
  try {
    const response = await fetch('/api/captcha/validate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ code: captcha })
    })
    
    if (!response.ok) {
      return false
    }
    
    const data = await response.json()
    return data.valid
  } catch (error) {
    console.error('验证码验证失败:', error)
    return false
  }
}

isCaptchaValid.ruleName = 'isCaptchaValid'
isCaptchaValid.skipEmpty = false // 验证码不能为空

/**
 * 高级示例：带缓存的异步验证
 * 避免对相同的值重复发起请求
 */
const validationCache = new Map<string, boolean>()

/**
 * 检查用户名是否可用（带缓存）
 */
export const isUsernameAvailableCached: FormKitValidationRule = async (node) => {
  const username = node.value as string
  
  if (!username) return true
  
  // 检查缓存
  if (validationCache.has(username)) {
    return validationCache.get(username)!
  }
  
  try {
    const response = await fetch(
      `/api/users/check-username?username=${encodeURIComponent(username)}`
    )
    
    if (!response.ok) {
      throw new Error('请求失败')
    }
    
    const data = await response.json()
    
    // 缓存结果，有效期 5 分钟
    validationCache.set(username, data.available)
    setTimeout(() => {
      validationCache.delete(username)
    }, 5 * 60 * 1000)
    
    return data.available
  } catch (error) {
    console.error('用户名验证失败:', error)
    return false
  }
}

isUsernameAvailableCached.ruleName = 'isUsernameAvailableCached'
isUsernameAvailableCached.debounce = 500

/**
 * 组合验证规则示例
 * 可以在验证规则中访问表单其他字段的值
 */
export const isPasswordStrong: FormKitValidationRule = async (node) => {
  const password = node.value as string
  
  if (!password) return true
  
  try {
    // 调用密码强度检测 API
    const response = await fetch('/api/password/strength', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ password })
    })
    
    if (!response.ok) {
      throw new Error('密码强度检测失败')
    }
    
    const data = await response.json()
    return data.strength >= 3 // 强度 >= 3 才通过
  } catch (error) {
    console.error('密码强度检测失败:', error)
    return false
  }
}

isPasswordStrong.ruleName = 'isPasswordStrong'
isPasswordStrong.debounce = 300

// 导出所有验证规则，方便在应用中全局注册
export const asyncValidationRules = {
  isUsernameAvailable,
  isEmailAvailable,
  isValidEmailDomain,
  isCaptchaValid,
  isUsernameAvailableCached,
  isPasswordStrong,
}
