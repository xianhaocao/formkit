# 异步验证示例

FormKit 支持异步验证规则，这对于需要与后端 API 交互的验证场景非常有用，例如：

- 检查用户名是否已被占用
- 验证邮箱地址是否已注册
- 检查邀请码是否有效

## 基本用法

### 1. 使用 `async_unique` 规则检查用户名是否已存在

```typescript
import { createApp } from 'vue'
import { plugin, defaultConfig } from '@formkit/vue'
import { async_unique } from '@formkit/rules'

const app = createApp({
  template: `
    <FormKit
      type="text"
      label="用户名"
      name="username"
      validation="required|async_unique"
      :validation-rules="{
        async_unique: {
          ...async_unique,
          checkFn: checkUsernameExists,
          debounce: 500
        }
      }"
      validation-label="用户名"
      help="请输入唯一的用户名"
    />
  `,
  setup() {
    const checkUsernameExists = async (username: string) => {
      try {
        const response = await fetch(\`/api/check-username?username=\${username}\`)
        const data = await response.json()
        return data.available
      } catch (error) {
        console.error('检查用户名失败:', error)
        return false
      }
    }

    return { checkUsernameExists }
  }
})

app.use(plugin, defaultConfig({
  rules: { async_unique }
}))
app.mount('#app')
```

### 2. 自定义异步验证规则

你也可以创建自己的异步验证规则：

```typescript
import { FormKitValidationRule } from '@formkit/validation'

const checkEmailAvailable: FormKitValidationRule = async (node) => {
  const email = String(node.value || '')
  
  if (!email || !email.includes('@')) {
    return true
  }

  try {
    const response = await fetch(\`/api/check-email?email=\${encodeURIComponent(email)}\`)
    const data = await response.json()
    return data.available
  } catch (error) {
    console.error('检查邮箱失败:', error)
    return false
  }
}

checkEmailAvailable.debounce = 500
checkEmailAvailable.skipEmpty = true
```

然后在表单中使用：

```vue
<template>
  <FormKit
    type="email"
    label="邮箱地址"
    name="email"
    validation="required|email|checkEmailAvailable"
    :validation-rules="{ checkEmailAvailable }"
    validation-label="邮箱"
  />
</template>
```

## 高级用法

### 1. 结合多个异步规则

```vue
<template>
  <FormKit
    type="text"
    label="用户名"
    name="username"
    validation="required|min:3|async_unique|async_reserved"
    :validation-rules="{
      async_unique: {
        ...async_unique,
        checkFn: checkUsernameExists,
        debounce: 500
      },
      async_reserved: {
        ...async_unique,
        checkFn: checkUsernameReserved,
        debounce: 300
      }
    }"
  />
</template>
```

### 2. 使用全局配置

```typescript
import { plugin, defaultConfig } from '@formkit/vue'

const checkUsernameExists = async (username: string) => {
  const response = await fetch(\`/api/check-username?username=\${username}\`)
  const data = await response.json()
  return data.available
}

app.use(plugin, defaultConfig({
  rules: {
    async_unique: {
      ...async_unique,
      checkFn: checkUsernameExists,
      debounce: 500
    }
  }
}))
```

然后在组件中直接使用：

```vue
<template>
  <FormKit
    type="text"
    name="username"
    validation="required|async_unique"
  />
</template>
```

### 3. 处理验证状态

FormKit 会自动显示验证状态，包括：

- **验证中**: 当异步验证正在进行时，会显示加载状态
- **验证成功**: 验证通过后显示成功状态
- **验证失败**: 验证失败后显示错误消息

你可以通过 `validation-visibility` 属性控制何时显示验证：

```vue
<FormKit
  type="text"
  name="username"
  validation="required|async_unique"
  validation-visibility="live"
/>
```

## 最佳实践

1. **使用防抖**: 异步验证通常涉及网络请求，使用防抖可以避免频繁请求
   ```typescript
   checkEmailAvailable.debounce = 500
   ```

2. **缓存结果**: `async_unique` 规则已经内置了缓存机制，相同的值不会重复请求

3. **错误处理**: 始终在异步验证函数中处理错误，返回 `false` 以确保验证失败

4. **空值处理**: 设置 `skipEmpty = true` 避免在输入为空时触发验证
   ```typescript
   checkEmailAvailable.skipEmpty = true
   ```

5. **组合验证**: 将异步验证放在同步验证之后，先进行快速验证
   ```vue
   <FormKit
     validation="required|min:3|max:20|async_unique"
   />
   ```

## 完整示例

```vue
<template>
  <FormKit
    type="form"
    @submit="handleSubmit"
  >
    <FormKit
      type="text"
      label="用户名"
      name="username"
      validation="required|min:3|max:20|async_unique"
      :validation-rules="{
        async_unique: {
          ...async_unique,
          checkFn: checkUsernameExists,
          debounce: 500
        }
      }"
      validation-label="用户名"
      help="3-20 个字符，用户名必须唯一"
    />
    
    <FormKit
      type="email"
      label="邮箱"
      name="email"
      validation="required|email|checkEmailAvailable"
      :validation-rules="{ checkEmailAvailable }"
      validation-label="邮箱"
    />
  </FormKit>
</template>

<script setup lang="ts">
import { async_unique } from '@formkit/rules'
import type { FormKitValidationRule } from '@formkit/validation'

const checkUsernameExists = async (username: string) => {
  const response = await fetch(\`/api/check-username?username=\${username}\`)
  const data = await response.json()
  return data.available
}

const checkEmailAvailable: FormKitValidationRule = async (node) => {
  const email = String(node.value || '')
  
  if (!email || !email.includes('@')) {
    return true
  }

  const response = await fetch(\`/api/check-email?email=\${encodeURIComponent(email)}\`)
  const data = await response.json()
  return data.available
}

checkEmailAvailable.debounce = 500
checkEmailAvailable.skipEmpty = true

const handleSubmit = async (data: any) => {
  console.log('表单提交:', data)
}
</script>
```
