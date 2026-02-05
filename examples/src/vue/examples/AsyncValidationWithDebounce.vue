<template>
  <div class="async-validation-debounce-example">
    <h2>异步验证 + 防抖示例</h2>
    <p class="description">
      此示例展示了如何使用防抖(debounce)来优化异步验证。当用户停止输入 500ms 后，
      才会触发验证请求，避免频繁发送请求。
    </p>

    <FormKit
      type="form"
      :value="formData"
      @submit="handleSubmit"
    >
      <!-- 使用 (500) 语法设置 500ms 的防抖延迟 -->
      <FormKit
        type="text"
        name="username"
        label="用户名"
        placeholder="请输入用户名"
        help="输入后等待 500ms 才会触发验证"
        validation="required|length:3,20|(500)username_exists"
        :validation-rules="{ username_exists: checkUsernameExists }"
        :validation-messages="{
          username_exists: '该用户名已被占用'
        }"
      />

      <FormKit
        type="email"
        name="email"
        label="邮箱"
        placeholder="请输入邮箱"
        help="邮箱验证使用 300ms 防抖"
        validation="required|email|(300)email_exists"
        :validation-rules="{ email_exists: checkEmailExists }"
        :validation-messages="{
          email_exists: '该邮箱已被注册'
        }"
      />

      <!-- 显示验证状态的自定义输入 -->
      <FormKit
        type="text"
        name="coupon"
        label="优惠券码"
        placeholder="输入优惠券码"
        help="实时验证优惠券有效性"
        validation="|(800)validate_coupon"
        :validation-rules="{ validate_coupon: validateCoupon }"
        :validation-messages="{
          validate_coupon: '无效的优惠券码'
        }"
      />

      <FormKit
        type="submit"
        label="提交"
      />
    </FormKit>

    <div class="status-panel">
      <h3>验证状态监控</h3>
      <div class="status-item">
        <span class="label">验证进行中:</span>
        <span class="value" :class="{ active: isValidating }">
          {{ isValidating ? '是' : '否' }}
        </span>
      </div>
      <div class="status-item">
        <span class="label">最后验证时间:</span>
        <span class="value">{{ lastValidationTime || '无' }}</span>
      </div>
      <div class="status-item">
        <span class="label">验证请求次数:</span>
        <span class="value">{{ validationRequestCount }}</span>
      </div>
    </div>

    <div class="info-box">
      <h3>已占用的用户名:</h3>
      <ul>
        <li v-for="user in existingUsers" :key="user">{{ user }}</li>
      </ul>
      <h3>有效的优惠券码:</h3>
      <ul>
        <li v-for="coupon in validCoupons" :key="coupon">{{ coupon }}</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import type { FormKitNode } from '@formkit/core'

// 模拟数据
const existingUsers = ['admin', 'user', 'test', 'root', 'guest', 'demo']
const existingEmails = ['admin@example.com', 'user@example.com', 'test@test.com']
const validCoupons = ['SAVE20', 'WELCOME50', 'SUMMER30', 'DISCOUNT10']

const formData = ref({
  username: '',
  email: '',
  coupon: ''
})

const isValidating = ref(false)
const lastValidationTime = ref('')
const validationRequestCount = ref(0)

/**
 * 异步验证用户名
 * 使用 500ms 防抖
 */
async function checkUsernameExists(node: FormKitNode): Promise<boolean> {
  const username = String(node.value || '').toLowerCase().trim()

  if (!username) {
    return true
  }

  // 记录验证开始
  isValidating.value = true

  // 模拟 API 请求延迟
  await simulateNetworkDelay(600)

  // 记录验证完成
  validationRequestCount.value++
  lastValidationTime.value = new Date().toLocaleTimeString()
  isValidating.value = false

  const exists = existingUsers.includes(username)
  return !exists
}

/**
 * 异步验证邮箱
 * 使用 300ms 防抖
 */
async function checkEmailExists(node: FormKitNode): Promise<boolean> {
  const email = String(node.value || '').toLowerCase().trim()

  if (!email) {
    return true
  }

  isValidating.value = true
  await simulateNetworkDelay(500)

  validationRequestCount.value++
  lastValidationTime.value = new Date().toLocaleTimeString()
  isValidating.value = false

  const exists = existingEmails.includes(email)
  return !exists
}

/**
 * 验证优惠券码
 * 使用 800ms 防抖
 */
async function validateCoupon(node: FormKitNode): Promise<boolean> {
  const coupon = String(node.value || '').toUpperCase().trim()

  if (!coupon) {
    return true
  }

  isValidating.value = true
  await simulateNetworkDelay(400)

  validationRequestCount.value++
  lastValidationTime.value = new Date().toLocaleTimeString()
  isValidating.value = false

  return validCoupons.includes(coupon)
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
  alert(`提交成功！\n用户名: ${data.username}\n邮箱: ${data.email}\n优惠券: ${data.coupon || '无'}`)
}
</script>

<style scoped>
.async-validation-debounce-example {
  max-width: 600px;
  margin: 0 auto;
  padding: 20px;
}

.description {
  color: #666;
  margin-bottom: 20px;
  line-height: 1.6;
}

.status-panel {
  margin-top: 30px;
  padding: 15px;
  background-color: #e3f2fd;
  border-radius: 8px;
  border: 1px solid #bbdefb;
}

.status-panel h3 {
  margin-top: 0;
  font-size: 16px;
  color: #1976d2;
}

.status-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #bbdefb;
}

.status-item:last-child {
  border-bottom: none;
}

.status-item .label {
  font-weight: 500;
  color: #555;
}

.status-item .value {
  color: #333;
}

.status-item .value.active {
  color: #4caf50;
  font-weight: bold;
}

.info-box {
  margin-top: 20px;
  padding: 15px;
  background-color: #f5f5f5;
  border-radius: 8px;
}

.info-box h3 {
  margin-top: 0;
  font-size: 14px;
  color: #333;
}

.info-box h3:not(:first-child) {
  margin-top: 15px;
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
