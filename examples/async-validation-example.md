# FormKit 异步验证示例

本文档展示如何在 FormKit 中使用异步验证功能，例如检查用户名是否已存在。

## 概述

FormKit 验证系统原生支持异步验证规则。验证规则可以返回 `boolean` 或 `Promise<boolean>`，系统会自动处理异步逻辑。

## 基本用法

### 创建异步验证规则

```typescript
import { createIsUnique } from '@formkit/rules'

// 创建一个检查用户名是否唯一的验证规则
const isUniqueUsername = createIsUnique(async (value, node) => {
  // 模拟 API 调用
  const response = await fetch(`/api/check-username?username=${value}`)
  const data = await response.json()
  return data.available
}, '用户名已被占用')
```

### 在 FormKit 配置中使用

```typescript
import { createInput } from '@formkit/vue'
import { isUniqueUsername } from './rules'

export default {
  components: {
    FormKit: createInput({
      rules: {
        is_unique_username: isUniqueUsername
      }
    })
  }
}
```

### 在模板中使用

```vue
<template>
  <FormKit
    type="text"
    label="用户名"
    validation="required|is_unique_username"
  />
</template>
```

## 手动实现异步验证规则

如果需要更复杂的逻辑，可以手动创建异步验证规则：

```typescript
import type { FormKitValidationRule } from '@formkit/validation'

const isUniqueEmail: FormKitValidationRule = async function isUnique(node) {
  const value = node.value
  
  // 空值跳过验证
  if (!value) return true
  
  // 模拟 API 调用
  const response = await fetch(`/api/check-email?email=${value}`)
  const data = await response.json()
  
  return data.available
}

// 设置规则名称和其他属性
isUniqueEmail.ruleName = 'is_unique_email'
isUniqueEmail.skipEmpty = false
isUniqueEmail.debounce = 300 // 防抖时间（毫秒）
isUniqueEmail.blocking = true // 是否阻塞其他验证
```

## 带防抖的异步验证

对于需要频繁调用 API 的场景（如实时用户名检查），可以使用防抖功能：

```typescript
const isUniqueUsername = createIsUnique(
  async (value, node) => {
    const response = await fetch(`/api/check-username?username=${value}`)
    const data = await response.json()
    return data.available
  },
  '用户名已被占用'
)

// 设置防抖时间为 500 毫秒
isUniqueUsername.debounce = 500
```

## 验证状态管理

当异步验证正在进行时，FormKit 会自动管理验证状态：

- **validating 状态**：正在验证时，节点会有 `validating` 属性
- **failing 状态**：验证失败时，节点会有 `failing` 属性
- **错误消息**：验证失败时，会显示自定义或默认的错误消息

### 显示验证中状态

在 Vue 组件中可以这样显示验证状态：

```vue
<template>
  <FormKit
    ref="usernameInput"
    type="text"
    label="用户名"
    validation="required|is_unique_username"
  />
  
  <!-- 显示验证中状态 -->
  <div v-if="usernameInput?.node?.store?.validating">
    正在检查用户名是否可用...
  </div>
</template>

<script setup>
import { ref } from 'vue'

const usernameInput = ref(null)
</script>
```

## 完整示例

```vue
<template>
  <FormKit
    type="form"
    :actions="false"
    @submit="handleSubmit"
  >
    <FormKit
      type="text"
      name="username"
      label="用户名"
      validation="required|is_unique_username"
      :validation-visibility="'live'"
    />
    
    <FormKit
      type="email"
      name="email"
      label="邮箱"
      validation="required|email|is_unique_email"
      :validation-visibility="'live'"
    />
    
    <FormKit type="submit" label="提交" />
  </FormKit>
</template>

<script setup>
import { createIsUnique } from '@formkit/rules'
import { createInput } from '@formkit/vue'

// 创建验证规则
const isUniqueUsername = createIsUnique(
  async (value) => {
    const response = await fetch(`/api/check-username?username=${value}`)
    const data = await response.json()
    return data.available
  },
  '用户名已被占用'
)

const isUniqueEmail = createIsUnique(
  async (value) => {
    const response = await fetch(`/api/check-email?email=${value}`)
    const data = await response.json()
    return data.available
  },
  '邮箱已被注册'
)

// 防抖设置
isUniqueUsername.debounce = 500
isUniqueEmail.debounce = 500

// 配置 FormKit
const FormKit = createInput({
  rules: {
    is_unique_username: isUniqueUsername,
    is_unique_email: isUniqueEmail
  }
})

const handleSubmit = async (data) => {
  // 处理表单提交
  console.log('表单数据:', data)
}
</script>
```

## 关键特性

1. **自动处理异步逻辑**：无需手动处理 Promise，系统会自动等待异步验证完成
2. **防抖支持**：通过设置 `debounce` 属性，可以减少 API 调用频率
3. **验证状态**：实时跟踪验证状态，提供更好的用户体验
4. **错误消息**：支持自定义错误消息，提供清晰的反馈
5. **阻塞模式**：可以设置 `blocking: true` 确保异步验证完成后再进行其他操作

## 注意事项

- 异步验证规则应始终设置 `ruleName`，以便在错误消息中正确显示
- 对于需要频繁验证的字段，建议使用防抖功能以提高性能
- 异步验证失败时，会自动阻止表单提交
- 可以通过 `validation-visibility` 属性控制验证消息的显示时机
