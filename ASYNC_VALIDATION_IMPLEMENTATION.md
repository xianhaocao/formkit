# FormKit 异步验证实现原理

## 概述

FormKit 已原生支持异步验证功能，无需额外开发。本文档说明 FormKit 异步验证的核心实现机制。

## 核心实现位置

### 1. 验证规则类型定义

**文件**: `packages/validation/src/validation.ts:103-106`

```typescript
export type FormKitValidationRule = {
  (node: FormKitNode, ...args: any[]): boolean | Promise<boolean>
  ruleName?: string
} & Partial<FormKitValidationHints>
```

关键设计：
- 验证规则可以返回 `boolean` 或 `Promise<boolean>`
- 支持通过规则函数属性设置 `debounce`、`force`、`skipEmpty`、`blocking` 等选项

### 2. 异步验证执行逻辑

**文件**: `packages/validation/src/validation.ts:357-361`

```typescript
if (validation.queued) {
  runRule(validation, node, (result: boolean | Promise<boolean>) => {
    result instanceof Promise
      ? result.then((r) => next(true, r))
      : next(false, result)
  })
}
```

执行流程：
1. 调用验证规则，获取结果
2. 检查结果是否为 Promise
3. 如果是 Promise，等待其 resolve，然后调用 `next(true, result)`（`true` 表示异步）
4. 如果是同步结果，直接调用 `next(false, result)`

### 3. 验证消息处理

**文件**: `packages/validation/src/validation.ts:459`

```typescript
/**
 * For messages that were created *by or after* a debounced or async
 * validation rule — we make note of it so we can immediately remove them
 * as soon as the next commit happens.
 */
removeImmediately,
```

异步验证消息会被标记为 `removeImmediately: true`，这意味着：
- 当下一次验证开始时，这些消息会被立即清除
- 提供更好的用户体验，避免旧验证消息显示过久

### 4. 验证状态管理

**文件**: `packages/validation/src/validation.ts:169-175`

```typescript
const validatingMessage = createMessage({
  type: 'state',
  blocking: true,
  visible: false,
  value: true,
  key: 'validating',
})
```

验证过程中：
- 开始验证时设置 `state.validating = true`
- 验证完成后移除 `validating` 状态
- 可通过 `$formkit.state.validating` 获取验证状态

**文件**: `packages/validation/src/validation.ts:262-273`

```typescript
if (validations.length) {
  node.store.set(validatingMessage)
  run(0, validations, state, false, () => {
    node.store.remove(validatingMessage.key)
    node.store.set(
      createMessage({
        key: 'failing',
        value: !state.isPassing,
        visible: false,
      })
    )
  })
}
```

### 5. 防抖功能实现

**文件**: `packages/validation/src/validation.ts:391-395`

```typescript
if (validation.debounce) {
  validation.timer = setTimeout(() => {
    node.observe()
    after(validation.rule(node, ...validation.args))
  }, validation.debounce) as unknown as number
}
```

防抖机制：
- 如果设置了 `debounce`，使用 `setTimeout` 延迟执行验证
- 每次新的验证请求会清除之前的定时器（`clearTimeout(validation.timer)`）
- 避免频繁触发昂贵的异步操作（如 API 请求）

## 异步验证工作流程

```
用户输入
    ↓
触发验证
    ↓
解析验证规则
    ↓
有防抖设置？
    ├─ 是 → 设置定时器
    │       ↓
    │  延迟后执行
    │       ↓
    └─ 否 → 立即执行
            ↓
执行验证规则
    ↓
设置 state.validating = true
    ↓
规则返回 Promise？
    ├─ 是 → 等待 resolve
    │       ↓
    │  获取异步结果
    │       ↓
    └─ 否 → 获取同步结果
            ↓
设置验证消息
    ↓
移除 state.validating
    ↓
设置 state.failing
```

## 关键特性

### 1. 原生 Promise 支持
- 验证规则可直接返回 Promise
- 无需额外的包装或适配器
- TypeScript 类型安全

### 2. 智能防抖
- 支持内联语法：`(500)ruleName`
- 支持函数属性：`rule.debounce = 500`
- 自动清除旧定时器，避免竞态条件

### 3. 状态管理
- `state.validating`：验证进行中
- `state.failing`：验证失败
- 可用于 UI 反馈（加载指示器、禁用按钮等）

### 4. 消息生命周期
- 异步验证消息会在下一次验证时立即清除
- 防止显示过时的验证结果

### 5. 依赖追踪
- 验证规则可以观察其他表单字段的变化
- 依赖变化时自动重新验证

## 验证提示语法

| 语法 | 作用 | 示例 |
|------|------|------|
| `(500)` | 防抖 500ms | `(500)checkUsername` |
| `*` | 强制运行 | `*checkUsername` |
| `+` | 不跳过空值 | `+checkUsername` |
| `?` | 非阻塞 | `?checkUsername` |

组合使用：
```
*(500)+checkUsername
```

## 与其他验证系统的对比

| 特性 | FormKit | VeeValidate | Vuelidate |
|------|---------|-------------|-----------|
| 原生异步支持 | ✅ | ✅ | ✅ |
| 内置防抖 | ✅ | ⚠️ 需手动实现 | ⚠️ 需手动实现 |
| 验证状态 | ✅ | ✅ | ✅ |
| 依赖追踪 | ✅ | ⚠️ 有限 | ⚠️ 有限 |
| 消息自动清理 | ✅ | ⚠️ 需手动 | ⚠️ 需手动 |
| TypeScript 支持 | ✅ | ✅ | ✅ |

## 最佳实践

### 1. 始终使用防抖
```typescript
const checkUsername = async (node) => { /* ... */ }
checkUsername.debounce = 500
```

### 2. 处理错误
```typescript
const checkUsername = async (node) => {
  try {
    const response = await fetch(/* ... */)
    const data = await response.json()
    return data.available
  } catch (error) {
    console.error('验证失败:', error)
    return false
  }
}
```

### 3. 使用验证状态反馈
```vue
<template>
  <FormKit type="text" name="username" />
  <div v-if="$formkit.state.validating">验证中...</div>
</template>
```

### 4. 添加自定义错误消息
```vue
<FormKit
  name="username"
  :validation-messages="{
    checkUsername: '用户名已存在'
  }"
/>
```

## 结论

FormKit 已经提供了完整的异步验证支持，包括：
- Promise 类型的验证规则返回值
- 内置的防抖机制
- 验证状态管理
- 智能的消息生命周期

用户可以直接使用这些功能实现：
- 用户名/邮箱唯一性检查
- 验证码验证
- 密码强度检测
- 域名有效性检查
- 其他需要服务器验证的场景

无需额外开发，FormKit 已经为异步验证做好了准备。
