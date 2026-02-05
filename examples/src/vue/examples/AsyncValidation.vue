<template>
  <div class="async-validation-example">
    <h2>异步验证示例 - 检查用户名是否已存在</h2>
    <p class="description">
      此示例演示了如何使用 FormKit 的异步验证功能来检查用户名是否已被占用。
      输入用户名时，会模拟向服务器发送请求进行验证。
    </p>

    <FormKit
      type="form"
      :value="formData"
      @submit="handleSubmit"
    >
      <FormKit
        type="text"
        name="username"
        label="用户名"
        placeholder="请输入用户名"
        help="尝试输入 'admin', 'user', 'test' 等已存在的用户名"
        validation="required|length:3,20|username_exists"
        :validation-rules="{ username_exists: checkUsernameExists }"
        :validation-messages="{
          username_exists: '该用户名已被占用，请选择其他用户名'
        }"
      />

      <FormKit
        type="email"
        name="email"
        label="邮箱"
        placeholder="请输入邮箱"
        validation="required|email|email_exists"
        :validation-rules="{ email_exists: checkEmailExists }"
        :validation-messages="{
          email_exists: '该邮箱已被注册'
        }"
      />

      <FormKit
        type="password"
        name="password"
        label="密码"
        placeholder="请输入密码"
        validation="required|length:8"
      />

      <FormKit
        type="submit"
        label="注册"
      />
    </FormKit>

    <div class="info-box">
      <h3>已存在的用户名（用于测试）:</h3>
      <ul>
        <li v-for="user in existingUsers" :key="user">{{ user }}</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { FormKitNode } from '@formkit/core'

// 模拟已存在的用户
const existingUsers = ['admin', 'user', 'test', 'root', 'guest', 'demo']
const existingEmails = ['admin@example.com', 'user@example.com', 'test@test.com']

const formData = ref({
  username: '',
  email: '',
  password: ''
})

/**
 * 异步验证用户名是否已存在
 * 返回 Promise<boolean>，true 表示验证通过，false 表示验证失败
 */
async function checkUsernameExists(node: FormKitNode): Promise<boolean> {
  const username = String(node.value || '').toLowerCase().trim()

  // 如果为空，跳过验证（由 required 规则处理）
  if (!username) {
    return true
  }

  // 模拟 API 请求延迟
  await simulateNetworkDelay(800)

  // 检查用户名是否已存在
  const exists = existingUsers.includes(username)

  // 返回 true 表示验证通过（用户名可用），false 表示验证失败（用户名已存在）
  return !exists
}

/**
 * 异步验证邮箱是否已注册
 */
async function checkEmailExists(node: FormKitNode): Promise<boolean> {
  const email = String(node.value || '').toLowerCase().trim()

  if (!email) {
    return true
  }

  // 模拟 API 请求延迟
  await simulateNetworkDelay(600)

  const exists = existingEmails.includes(email)
  return !exists
}

/**
 * 模拟网络延迟
 */
function simulateNetworkDelay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * 处理表单提交
 */
function handleSubmit(data: typeof formData.value) {
  alert(`注册成功！\n用户名: ${data.username}\n邮箱: ${data.email}`)
}
</script>

<style scoped>
.async-validation-example {
  max-width: 500px;
  margin: 0 auto;
  padding: 20px;
}

.description {
  color: #666;
  margin-bottom: 20px;
  line-height: 1.6;
}

.info-box {
  margin-top: 30px;
  padding: 15px;
  background-color: #f5f5f5;
  border-radius: 8px;
}

.info-box h3 {
  margin-top: 0;
  font-size: 14px;
  color: #333;
}

.info-box ul {
  margin: 10px 0 0 0;
  padding-left: 20px;
}

.info-box li {
  color: #666;
  font-size: 14px;
  line-height: 1.8;
}
</style>
