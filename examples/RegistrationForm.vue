<template>
  <div class="registration-form">
    <h2>用户注册</h2>
    
    <FormKit
      type="form"
      :actions="false"
      @submit="handleSubmit"
      id="registration-form"
    >
      <!-- 用户名输入 -->
      <div class="form-group">
        <FormKit
          type="text"
          name="username"
          label="用户名"
          placeholder="请输入用户名（3-20个字符）"
          :validation="[
            { rule: isUsernameAvailable, debounce: 500 },
            'required',
            'min:3',
            'max:20',
            'regex:^[a-zA-Z0-9_]+$'
          ]"
          :validation-messages="{
            isUsernameAvailable: '用户名已被使用，请选择其他用户名',
            required: '用户名不能为空',
            min: '用户名至少需要 3 个字符',
            max: '用户名最多 20 个字符',
            regex: '用户名只能包含字母、数字和下划线'
          }"
        />
      </div>

      <!-- 邮箱输入 -->
      <div class="form-group">
        <FormKit
          type="email"
          name="email"
          label="邮箱地址"
          placeholder="请输入邮箱地址"
          :validation="[
            { rule: isEmailAvailable, debounce: 500 },
            'required',
            'email',
            { rule: isValidEmailDomain, debounce: 300 }
          ]"
          :validation-messages="{
            isEmailAvailable: '该邮箱已被注册',
            required: '邮箱不能为空',
            email: '请输入有效的邮箱地址',
            isValidEmailDomain: '邮箱域名无效'
          }"
        />
      </div>

      <!-- 密码输入 -->
      <div class="form-group">
        <FormKit
          type="password"
          name="password"
          label="密码"
          placeholder="请输入密码（至少8个字符）"
          :validation="[
            'required',
            'min:8',
            { rule: isPasswordStrong, debounce: 300 }
          ]"
          :validation-messages="{
            required: '密码不能为空',
            min: '密码至少需要 8 个字符',
            isPasswordStrong: '密码强度不足，请包含大小写字母、数字和特殊字符'
          }"
        />
      </div>

      <!-- 确认密码 -->
      <div class="form-group">
        <FormKit
          type="password"
          name="password_confirm"
          label="确认密码"
          placeholder="请再次输入密码"
          validation="required|confirm:password"
          :validation-messages="{
            required: '请确认密码',
            confirm: '两次输入的密码不一致'
          }"
        />
      </div>

      <!-- 验证码 -->
      <div class="form-group captcha-group">
        <div class="captcha-input">
          <FormKit
            type="text"
            name="captcha"
            label="验证码"
            placeholder="请输入验证码"
            :validation="[
              'required',
              { rule: isCaptchaValid, debounce: 0 }
            ]"
            :validation-messages="{
              required: '请输入验证码',
              isCaptchaValid: '验证码错误'
            }"
          />
        </div>
        <div class="captcha-image" @click="refreshCaptcha">
          <img :src="captchaUrl" alt="验证码" />
          <p>点击刷新</p>
        </div>
      </div>

      <!-- 同意条款 -->
      <div class="form-group checkbox-group">
        <FormKit
          type="checkbox"
          name="terms"
          label="我已阅读并同意 <a href='/terms' target='_blank'>服务条款</a> 和 <a href='/privacy' target='_blank'>隐私政策</a>"
          validation="required:true"
          :validation-messages="{
            required: '请先阅读并同意服务条款和隐私政策'
          }"
        />
      </div>

      <!-- 验证状态提示 -->
      <div v-if="$formkit.state.validating" class="validating-indicator">
        <span class="spinner"></span>
        <span>验证中...</span>
      </div>

      <!-- 提交按钮 -->
      <div class="form-actions">
        <FormKit
          type="submit"
          label="注册"
          :disabled="$formkit.state.validating || $formkit.state.failing"
          button-type="primary"
        />
      </div>

      <!-- 表单状态信息 -->
      <div class="form-status">
        <p v-if="$formkit.state.failing">请修正表单中的错误</p>
        <p v-else-if="$formkit.state.validating">正在验证信息...</p>
        <p v-else>请填写完整的注册信息</p>
      </div>
    </FormKit>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  isUsernameAvailable,
  isEmailAvailable,
  isValidEmailDomain,
  isCaptchaValid,
  isPasswordStrong,
} from './async-validation-example'

const captchaUrl = ref('')

const refreshCaptcha = () => {
  // 刷新验证码图片
  captchaUrl.value = `/api/captcha/image?t=${Date.now()}`
}

onMounted(() => {
  refreshCaptcha()
})

const handleSubmit = async (values: any) => {
  try {
    console.log('表单数据:', values)
    
    // 实际应用中的注册逻辑
    const response = await fetch('/api/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(values)
    })
    
    if (response.ok) {
      const data = await response.json()
      alert(`注册成功！欢迎，${data.username}！`)
      // 注册成功后的操作，如跳转到首页
      window.location.href = '/'
    } else {
      const error = await response.json()
      alert(`注册失败：${error.message}`)
    }
  } catch (error) {
    console.error('注册失败:', error)
    alert('网络错误，请稍后重试')
  }
}
</script>

<style scoped>
.registration-form {
  max-width: 500px;
  margin: 0 auto;
  padding: 2rem;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.registration-form h2 {
  text-align: center;
  margin-bottom: 2rem;
  color: #333;
}

.form-group {
  margin-bottom: 1.5rem;
}

.captcha-group {
  display: flex;
  gap: 1rem;
}

.captcha-input {
  flex: 1;
}

.captcha-image {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  user-select: none;
}

.captcha-image img {
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 0.5rem;
}

.captcha-image p {
  margin-top: 0.5rem;
  font-size: 0.875rem;
  color: #666;
}

.checkbox-group :deep(.formkit-outer) {
  display: flex;
  align-items: flex-start;
}

.checkbox-group :deep(.formkit-inner) {
  flex: 1;
}

.checkbox-group :deep(.formkit-label) {
  text-align: left;
  font-weight: normal;
  font-size: 0.875rem;
}

.checkbox-group :deep(.formkit-label a) {
  color: #007bff;
  text-decoration: none;
}

.checkbox-group :deep(.formkit-label a:hover) {
  text-decoration: underline;
}

.validating-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 1rem;
  color: #666;
}

.spinner {
  width: 1rem;
  height: 1rem;
  border: 2px solid #ddd;
  border-top: 2px solid #007bff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.form-actions {
  margin-top: 2rem;
}

.form-status {
  margin-top: 1rem;
  padding: 1rem;
  text-align: center;
  color: #666;
  font-size: 0.875rem;
}

/* 自定义 FormKit 样式 */
:deep(.formkit-outer) {
  margin-bottom: 0;
}

:deep(.formkit-messages) {
  margin-top: 0.25rem;
}

:deep(.formkit-message) {
  font-size: 0.875rem;
}

:deep(.formkit-input[data-disabled="true"]) {
  background-color: #f5f5f5;
  cursor: not-allowed;
}

:deep(.formkit-outer.is-disabled .formkit-label) {
  color: #999;
}
</style>
