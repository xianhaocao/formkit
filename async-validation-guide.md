# FormKit 异步验证指南

FormKit 现在支持异步验证，允许您执行需要与服务器通信的验证，例如检查用户名是否已存在、验证邮箱是否可用等。

## 基本用法

### 创建异步验证规则

异步验证规则是一个返回 `Promise<boolean>` 的函数，您可以通过设置 `async: true` 来显式标记它为异步规则：

```typescript
import { FormKitValidationRule } from '@formkit/validation'

const username_available: FormKitValidationRule = {
  // 标记为异步验证规则
  async: true,
  
  // 设置防抖时间，避免频繁请求
  debounce: 500,
  
  // 验证函数，返回 Promise<boolean>
  rule: async (node): Promise<boolean> => {
    const username = String(node.value || '').trim()
    
    // 空值由 required 规则处理，这里直接返回 true
    if (!username) return true
    
    // 模拟 API 请求
    const response = await fetch(`/api/check-username?username=${encodeURIComponent(username)}`)
    const result = await response.json()
    
    // 返回验证结果
    return !result.exists
  }
}
```

### 在组件中使用异步验证

```vue
<template>
  <FormKit 
    type="text" 
    name="username" 
    label="用户名"
    placeholder="请输入用户名"
    validation="required|username_available"
    :validation-rules="{ username_available }"
    validation-messages="{ 
      username_available: '该用户名已被使用，请选择其他用户名' 
    }"
    help="用户名必须是唯一的"
  />
</template>

<script>
import { username_available } from './validation-rules'

export default {
  data() {
    return {
      username_available
    }
  }
}
</script>
```

## 高级用法

### 自动检测异步规则

FormKit 可以自动检测返回 Promise 的验证规则，即使您没有显式设置 `async: true`：

```typescript
// 这个规则会被自动检测为异步规则
const email_available: FormKitValidationRule = {
  debounce: 300,
  rule: async (node) => {
    const email = String(node.value || '').trim()
    
    if (!email) return true
    
    // 模拟 API 请求
    const response = await fetch(`/api/check-email?email=${encodeURIComponent(email)}`)
    const result = await response.json()
    
    return !result.exists
  }
}
```

### 带参数的异步验证规则

您可以创建接受参数的异步验证规则：

```typescript
const custom_async_validator = (apiEndpoint: string): FormKitValidationRule => {
  return {
    async: true,
    debounce: 500,
    
    rule: async (node, endpoint = apiEndpoint): Promise<boolean> => {
      const value = String(node.value || '').trim()
      
      if (!value) return true
      
      try {
        const response = await fetch(`${endpoint}?value=${encodeURIComponent(value)}`)
        const result = await response.json()
        
        return result.valid === true
      } catch (error) {
        console.error('Async validation error:', error)
        return false
      }
    }
  }
}

// 使用工厂函数创建规则
const coupon_validator = custom_async_validator('https://api.example.com/validate-coupon')
```

然后在组件中使用：

```vue
<FormKit 
  type="text" 
  name="couponCode" 
  label="优惠券代码"
  validation="coupon_validator"
  :validation-rules="{ coupon_validator }"
/>
```

### 错误处理

异步验证可能会遇到网络错误或其他问题。FormKit 会自动捕获这些错误并将验证结果视为失败：

```typescript
const robust_validator: FormKitValidationRule = {
  async: true,
  debounce: 300,
  
  rule: async (node): Promise<boolean> => {
    const value = String(node.value || '').trim()
    
    if (!value) return true
    
    try {
      const response = await fetch(`/api/validate?value=${encodeURIComponent(value)}`)
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      
      const result = await response.json()
      return result.valid === true
    } catch (error) {
      console.error('Validation error:', error)
      // 在网络错误情况下，可以选择返回 false（验证失败）或 true（允许通过）
      return false
    }
  }
}
```

## 最佳实践

### 1. 使用防抖

对于异步验证，特别是涉及网络请求的验证，始终设置适当的防抖时间：

```typescript
const username_available: FormKitValidationRule = {
  async: true,
  debounce: 500, // 500ms 防抖
  rule: async (node) => {
    // 验证逻辑
  }
}
```

### 2. 提供有意义的错误消息

为异步验证规则提供清晰的错误消息：

```vue
<FormKit 
  type="text" 
  name="username" 
  validation="required|username_available"
  :validation-rules="{ username_available }"
  :validation-messages="{ 
    username_available: '该用户名已被使用，请选择其他用户名' 
  }"
/>
```

### 3. 处理加载状态

FormKit 会自动显示验证状态，您可以通过 CSS 自定义加载状态的显示：

```css
/* 验证进行中时的样式 */
.formkit-outer[data-validating="true"] {
  position: relative;
}

.formkit-outer[data-validating="true"]::after {
  content: "";
  position: absolute;
  top: 0;
  right: 0;
  width: 16px;
  height: 16px;
  border: 2px solid #f3f3f3;
  border-top: 2px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
```

### 4. 取消未完成的请求

FormKit 会自动取消未完成的异步验证请求，当用户快速输入时，这可以防止过时的请求覆盖最新的验证结果。

## 示例：用户注册表单

下面是一个完整的用户注册表单示例，包含多个异步验证规则：

```vue
<template>
  <FormKit 
    type="form" 
    @submit="handleRegister"
    :incomplete-message="false"
  >
    <FormKit
      type="text"
      name="username"
      label="用户名"
      placeholder="请输入用户名"
      validation="required|username_available"
      :validation-rules="{ username_available }"
      :validation-messages="{
        required: '用户名不能为空',
        username_available: '该用户名已被使用，请选择其他用户名'
      }"
      help="用户名必须是唯一的"
    />
    
    <FormKit
      type="email"
      name="email"
      label="邮箱地址"
      placeholder="请输入邮箱地址"
      validation="required|email|email_available"
      :validation-rules="{ email_available }"
      :validation-messages="{
        required: '邮箱地址不能为空',
        email: '请输入有效的邮箱地址',
        email_available: '该邮箱已被注册，请使用其他邮箱'
      }"
      help="邮箱地址必须是唯一的"
    />
    
    <FormKit
      type="password"
      name="password"
      label="密码"
      placeholder="请输入密码"
      validation="required|password_strength"
      :validation-rules="{ password_strength }"
      :validation-messages="{
        required: '密码不能为空',
        password_strength: '密码强度不足，请包含大小写字母、数字和特殊字符'
      }"
      help="密码至少8位，包含大小写字母、数字和特殊字符"
    />
    
    <FormKit
      type="submit"
      label="注册"
    />
  </FormKit>
</template>

<script>
import { ref } from 'vue'
import { username_available, email_available, password_strength } from './async-validation-rules'

export default {
  setup() {
    const handleRegister = async (formData) => {
      try {
        // 提交注册请求
        const response = await fetch('/api/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(formData)
        })
        
        if (response.ok) {
          // 注册成功
          alert('注册成功！')
        } else {
          // 处理错误
          const error = await response.json()
          alert(`注册失败: ${error.message}`)
        }
      } catch (error) {
        console.error('Registration error:', error)
        alert('注册过程中发生错误，请稍后再试')
      }
    }
    
    return {
      handleRegister,
      username_available,
      email_available,
      password_strength
    }
  }
}
</script>
```

## 注意事项

1. **性能考虑**：异步验证会增加网络请求，请确保您的 API 能够高效处理这些请求。

2. **用户体验**：使用适当的防抖时间（通常 300-500ms）以避免在用户快速输入时发送过多请求。

3. **错误处理**：始终处理可能的网络错误，避免因网络问题导致表单无法提交。

4. **安全性**：不要在客户端验证中执行敏感的安全检查，始终在服务器端进行验证。

通过这些功能，FormKit 的异步验证可以帮助您创建更强大、更用户友好的表单验证体验。