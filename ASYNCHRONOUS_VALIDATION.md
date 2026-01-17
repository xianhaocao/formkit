# FormKit 异步验证使用指南

FormKit 原生支持异步验证功能，可用于实现检查用户名是否已存在、邮箱是否已注册等需要服务器验证的场景。

## 核心特性

1. **原生支持 Promise 返回** - 验证规则可以返回 `Promise<boolean>`
2. **防抖支持** - 可以设置验证延迟，减少服务器请求
3. **验证状态指示** - 自动设置 `state.validating` 状态
4. **即时移除旧消息** - 异步验证结果会在下一次验证时立即移除

## 使用方法

### 1. 创建异步验证规则

```typescript
import { FormKitValidationRule } from '@formkit/validation'

// 异步检查用户名是否已存在
const isUsernameAvailable: FormKitValidationRule = async (node) => {
  const username = node.value
  if (!username) return true // 空值跳过验证（skipEmpty: true）
  
  try {
    const response = await fetch(`/api/check-username?username=${encodeURIComponent(username)}`)
    const data = await response.json()
    return data.available // 返回 true 表示可用，false 表示已存在
  } catch (error) {
    console.error('验证失败:', error)
    return false // 请求失败时视为验证失败
  }
}

// 设置规则名称
isUsernameAvailable.ruleName = 'isUsernameAvailable'

// 设置防抖时间（可选）
isUsernameAvailable.debounce = 500 // 500ms 防抖
```

### 2. 带防抖的内联语法

你也可以使用内联语法添加防抖：

```html
<FormKit
  type="text"
  name="username"
  label="用户名"
  validation="(500)isUsernameAvailable|required|min:3"
/>
```

### 3. 在 Vue 组件中使用

```vue
<template>
  <FormKit
    type="form"
    @submit="handleSubmit"
  >
    <FormKit
      type="text"
      name="username"
      label="用户名"
      :validation="[isUsernameAvailable, 'required', 'min:3']"
      :validation-messages="{
        isUsernameAvailable: '该用户名已被使用，请选择其他用户名',
        required: '用户名不能为空',
        min: '用户名至少需要 3 个字符'
      }"
    />
    
    <!-- 显示验证状态 -->
    <div v-if="$formkit.state.validating">验证中...</div>
    
    <FormKit type="submit" label="提交" />
  </FormKit>
</template>

<script setup lang="ts">
import { isUsernameAvailable } from './validation-rules'

const handleSubmit = async (values: any) => {
  console.log('表单数据:', values)
  // 提交表单
}
</script>
```

### 4. 全局注册异步规则

```typescript
// main.ts
import { createApp } from 'vue'
import App from './App.vue'
import { plugin, defaultConfig } from '@formkit/vue'
import { isUsernameAvailable } from './validation-rules'

const app = createApp(App)

app.use(plugin, defaultConfig({
  validationRules: {
    isUsernameAvailable
  }
}))

app.mount('#app')
```

然后在模板中使用：

```html
<FormKit
  type="text"
  name="username"
  validation="required|isUsernameAvailable"
/>
```

## 验证规则选项

你可以在验证规则上设置以下选项：

```typescript
const myAsyncRule: FormKitValidationRule = async (node) => {
  // 验证逻辑
  return true
}

myAsyncRule.ruleName = 'myRule'         // 规则名称
myAsyncRule.debounce = 500              // 防抖时间（毫秒）
myAsyncRule.blocking = true             // 是否阻止表单提交（默认 true）
myAsyncRule.force = false               // 是否强制运行（即使之前规则失败）
myAsyncRule.skipEmpty = true            // 空值时是否跳过验证（默认 true）
```

## 内联提示语法

| 语法 | 说明 | 示例 |
|------|------|------|
| `(500)` | 防抖时间 | `(500)myRule` |
| `*` | 强制运行 | `*myRule` |
| `+` | 不跳过空值 | `+myRule` |
| `?` | 非阻塞 | `?myRule` |

组合使用：
```html
<FormKit validation="*(500)+myRule" />
```

## 验证状态

FormKit 在异步验证期间会自动设置以下状态：

```typescript
$formkit.state.validating // 布尔值，表示是否正在验证
$formkit.state.failing    // 布尔值，表示是否验证失败
```

## 完整示例：注册表单

```vue
<template>
  <FormKit
    type="form"
    :actions="false"
    @submit="handleSubmit"
  >
    <div class="form-group">
      <FormKit
        type="text"
        name="username"
        label="用户名"
        placeholder="请输入用户名"
        :validation="[checkUsername, 'required', 'min:3', 'max:20']"
        :validation-messages="{
          checkUsername: '用户名已存在',
          required: '请输入用户名',
          min: '用户名至少 3 个字符',
          max: '用户名最多 20 个字符'
        }"
      />
    </div>
    
    <div class="form-group">
      <FormKit
        type="email"
        name="email"
        label="邮箱"
        placeholder="请输入邮箱"
        :validation="[checkEmail, 'required', 'email']"
        :validation-messages="{
          checkEmail: '邮箱已被注册',
          required: '请输入邮箱',
          email: '请输入有效的邮箱地址'
        }"
      />
    </div>
    
    <div class="form-group">
      <FormKit
        type="password"
        name="password"
        label="密码"
        placeholder="请输入密码"
        validation="required|min:8"
        :validation-messages="{
          required: '请输入密码',
          min: '密码至少 8 个字符'
        }"
      />
    </div>
    
    <div v-if="$formkit.state.validating" class="loading">
      <span>验证中...</span>
    </div>
    
    <div class="form-actions">
      <FormKit
        type="submit"
        label="注册"
        :disabled="$formkit.state.validating"
      />
    </div>
  </FormKit>
</template>

<script setup lang="ts">
import { FormKitValidationRule } from '@formkit/validation'

// 检查用户名
const checkUsername: FormKitValidationRule = async (node) => {
  const username = node.value
  if (!username) return true
  
  const response = await fetch(`/api/users/check-username?username=${encodeURIComponent(username)}`)
  const data = await response.json()
  return data.available
}
checkUsername.ruleName = 'checkUsername'
checkUsername.debounce = 500

// 检查邮箱
const checkEmail: FormKitValidationRule = async (node) => {
  const email = node.value
  if (!email) return true
  
  const response = await fetch(`/api/users/check-email?email=${encodeURIComponent(email)}`)
  const data = await response.json()
  return data.available
}
checkEmail.ruleName = 'checkEmail'
checkEmail.debounce = 500

const handleSubmit = async (values: any) => {
  try {
    const response = await fetch('/api/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(values)
    })
    
    if (response.ok) {
      alert('注册成功！')
    } else {
      alert('注册失败，请重试')
    }
  } catch (error) {
    console.error('注册失败:', error)
    alert('网络错误，请稍后重试')
  }
}
</script>

<style scoped>
.form-group {
  margin-bottom: 20px;
}

.loading {
  color: #666;
  padding: 10px;
  text-align: center;
}

.form-actions {
  margin-top: 20px;
}
</style>
```

## 注意事项

1. **错误处理** - 确保在异步验证中正确处理错误
2. **防抖设置** - 对于频繁触发的输入（如用户名），建议设置 300-500ms 防抖
3. **用户体验** - 利用 `state.validating` 状态向用户提供反馈
4. **性能优化** - 考虑添加请求缓存，避免重复验证相同的值
5. **取消请求** - 对于快速输入的用户，可以考虑实现请求取消逻辑

## 高级：带缓存的异步验证

```typescript
const validationCache = new Map()

const checkUsernameCached: FormKitValidationRule = async (node) => {
  const username = node.value
  
  if (!username) return true
  
  // 检查缓存
  if (validationCache.has(username)) {
    return validationCache.get(username)
  }
  
  try {
    const response = await fetch(`/api/check-username?username=${encodeURIComponent(username)}`)
    const data = await response.json()
    
    // 缓存结果，有效期 5 分钟
    validationCache.set(username, data.available)
    setTimeout(() => {
      validationCache.delete(username)
    }, 5 * 60 * 1000)
    
    return data.available
  } catch (error) {
    console.error('验证失败:', error)
    return false
  }
}

checkUsernameCached.ruleName = 'checkUsername'
checkUsernameCached.debounce = 500
```

FormKit 的异步验证功能强大且易于使用，能够满足大多数服务端验证场景的需求。
