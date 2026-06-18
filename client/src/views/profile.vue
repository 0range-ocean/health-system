<template>
  <div class="profile-container">
    <el-card class="info-card">
      <template #header>
        <div class="card-header">
          <span>账户信息</span>
        </div>
      </template>
      <div class="account-info">
        <div class="info-item">
          <span class="label">用户名:</span>
          <span class="value">{{ currentUsername }}</span>
        </div>
        <div class="info-item">
          <span class="label">注册时间:</span>
          <span class="value">{{ registrationTime }}</span>
        </div>
      </div>
    </el-card>

    <!-- 修改密码功能 -->
    <el-card class="info-card" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>修改密码</span>
        </div>
      </template>
      <el-form 
        :model="passwordForm" 
        :rules="passwordRules" 
        ref="passwordFormRef" 
        label-width="100px"
      >
        <el-form-item label="原密码" prop="oldPassword">
          <el-input 
            v-model="passwordForm.oldPassword" 
            type="password" 
            placeholder="请输入原密码"
            show-password
          />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input 
            v-model="passwordForm.newPassword" 
            type="password" 
            placeholder="请输入新密码"
            show-password
          />
        </el-form-item>
        <el-form-item label="确认新密码" prop="confirmPassword">
          <el-input 
            v-model="passwordForm.confirmPassword" 
            type="password" 
            placeholder="请再次输入新密码"
            show-password
          />
        </el-form-item>
        <el-form-item>
          <el-button 
            type="primary" 
            @click="changePassword" 
            :loading="passwordLoading"
          >
            修改密码
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 密保问题设置功能 -->
    <el-card class="info-card" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>密保问题设置</span>
        </div>
      </template>
      <p style="color: #666; margin-bottom: 15px;">设置密保问题和答案，用于找回密码时验证身份</p>
      <el-form 
        :model="securityForm" 
        :rules="securityRules" 
        ref="securityFormRef"
        label-width="100px"
      >
        <el-form-item label="密保问题" prop="question">
          <el-select 
            v-model="securityForm.question" 
            placeholder="请选择密保问题" 
            clearable
          >
            <el-option label="您的出生城市是?" value="您的出生城市是?"/>
            <el-option label="您最喜欢的运动是?" value="您最喜欢的运动是?"/>
            <el-option label="您的宠物名字是?" value="您的宠物名字是?"/>
            <el-option label="您最喜欢的电影是?" value="您最喜欢的电影是?"/>
            <el-option label="您的初中名称是?" value="您的初中名称是?"/>
            <el-option label="您最好朋友的名字是?" value="您最好朋友的名字是?"/>
            <el-option label="您母亲的娘家姓氏是?" value="您母亲的娘家姓氏是?"/>
            <el-option label="您第一份工作的公司是?" value="您第一份工作的公司是?"/>
          </el-select>
        </el-form-item>
        <el-form-item label="密保答案" prop="answer">
          <el-input 
            v-model="securityForm.answer" 
            placeholder="请输入密保答案，仅限本人知道"
          />
        </el-form-item>
        <el-form-item>
          <el-button 
            type="primary" 
            @click="setSecurity" 
            :loading="securityLoading"
          >
            保存密保问题
          </el-button>
          <el-button 
            v-if="currentSecurityQuestion" 
            @click="resetSecurity" 
            style="margin-left: 10px;"
          >
            重置密保问题
          </el-button>
        </el-form-item>
      </el-form>
      <div v-if="currentSecurityQuestion" class="security-info">
        <p style="margin: 0;"><strong>当前密保问题:</strong> {{ currentSecurityQuestion }}</p>
      </div>
    </el-card>

    <!-- 账号安全提示 -->
    <el-card class="info-card warning-card" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>账号安全提示</span>
        </div>
      </template>
      <ul class="security-tips">
        <li>定期修改密码，确保账户安全</li>
        <li>密保问题答案应为只有您本人知道的信息</li>
        <li>不要与他人分享密码和密保答案</li>
        <li>忘记密码时，可通过验证密保答案进行重置</li>
      </ul>
    </el-card>
  </div>
</template>

<style scoped>
.profile-container {
  max-width: 800px;
  margin: 0 auto;
  animation: fadeIn 0.4s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.info-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header span {
  font-size: var(--font-size-lg);
  font-weight: 600;
  color: var(--color-text-primary);
}

.account-info {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  padding: 20px 0;
}

.info-item {
  display: flex;
  flex-direction: column;
}

.info-item .label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: 6px;
}

.info-item .value {
  font-size: var(--font-size-base);
  font-weight: 600;
  color: var(--color-text-primary);
}

.security-info {
  margin-top: 16px;
  padding: 14px 16px;
  background: var(--color-primary-bg);
  border-left: 4px solid var(--color-primary);
  border-radius: var(--radius-base);
}

.security-info p {
  margin: 0;
  color: var(--color-text-regular);
}

.security-tips {
  margin: 0;
  padding-left: 20px;
}

.security-tips li {
  margin: 10px 0;
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.warning-card {
  background: var(--color-danger-bg) !important;
  border-color: var(--color-danger) !important;
}

@media (max-width: 768px) {
  .account-info {
    grid-template-columns: 1fr;
  }
}
</style>

<script setup>
import { ref, onMounted } from "vue"
import { ElMessage, ElMessageBox } from 'element-plus'
import axios from 'axios'

const API_BASE = 'http://localhost:3000'

// ==================== 基础数据 ====================
const currentUsername = ref('')
const registrationTime = ref('未知')
const currentSecurityQuestion = ref('')

const passwordFormRef = ref(null)
const securityFormRef = ref(null)

const passwordLoading = ref(false)
const securityLoading = ref(false)

const passwordForm = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const securityForm = ref({
  question: '',
  answer: ''
})

// ==================== 验证规则 ====================
const validateOldPassword = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请输入原密码'))
  } else {
    callback()
  }
}

const validateNewPassword = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请输入新密码'))
  } else if (value.length < 6) {
    callback(new Error('密码长度至少6位'))
  } else {
    callback()
  }
}

const validateConfirmPassword = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请确认新密码'))
  } else if (value !== passwordForm.value.newPassword) {
    callback(new Error('两次输入密码不一致'))
  } else {
    callback()
  }
}

const validateQuestion = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请选择密保问题'))
  } else {
    callback()
  }
}

const validateAnswer = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请输入密保答案'))
  } else if (value.length < 2) {
    callback(new Error('答案长度至少2个字符'))
  } else {
    callback()
  }
}

const passwordRules = {
  oldPassword: [
    { validator: validateOldPassword, trigger: 'blur' }
  ],
  newPassword: [
    { validator: validateNewPassword, trigger: 'blur' }
  ],
  confirmPassword: [
    { validator: validateConfirmPassword, trigger: 'blur' }
  ]
}

const securityRules = {
  question: [
    { validator: validateQuestion, trigger: 'change' }
  ],
  answer: [
    { validator: validateAnswer, trigger: 'blur' }
  ]
}

function getLoggedInUsername() {
  return localStorage.getItem('username')
}

async function loadUserData() {
  const username = getLoggedInUsername()

  if (!username) {
    ElMessage.error('未检测到登录状态，请重新登录')
    setTimeout(() => {
      window.location.href = '/login'
    }, 1500)
    return
  }

  currentUsername.value = username

  try {
    const res = await axios.get(`${API_BASE}/users/${username}`)
    const userData = res.data

    registrationTime.value = userData.created_at
      ? new Date(userData.created_at).toLocaleDateString()
      : '未知'

    currentSecurityQuestion.value = userData.security_question || ''

    if (currentSecurityQuestion.value) {
      securityForm.value.question = currentSecurityQuestion.value
    }
  } catch (error) {
    const message = error?.response?.data?.message || '加载用户信息失败'
    ElMessage.error(message)
  }
}

async function changePassword() {
  if (!passwordFormRef.value) {
    ElMessage.error('表单未初始化')
    return
  }

  passwordFormRef.value.validate(async (valid) => {
    if (!valid) {
      return
    }

    if (passwordForm.value.newPassword === passwordForm.value.oldPassword) {
      ElMessage.error('新密码不能与原密码相同')
      return
    }

    const username = getLoggedInUsername()
    if (!username) {
      ElMessage.error('未检测到登录状态，请重新登录')
      return
    }

    passwordLoading.value = true

    try {
      await axios.put(`${API_BASE}/users/password`, {
        username,
        oldPassword: passwordForm.value.oldPassword,
        newPassword: passwordForm.value.newPassword
      })
      ElMessage.success('密码修改成功')
      passwordForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
      if (passwordFormRef.value) {
        passwordFormRef.value.resetFields()
      }
    } catch (error) {
      const message = error?.response?.data?.message || '密码修改失败'
      ElMessage.error(message)
    } finally {
      passwordLoading.value = false
    }
  })
}

async function setSecurity() {
  if (!securityFormRef.value) {
    ElMessage.error('表单未初始化')
    return
  }

  securityFormRef.value.validate(async (valid) => {
    if (!valid) {
      return
    }

    const username = getLoggedInUsername()
    if (!username) {
      ElMessage.error('未检测到登录状态，请重新登录')
      return
    }

    securityLoading.value = true

    try {
      await axios.put(`${API_BASE}/users/security`, {
        username,
        question: securityForm.value.question,
        answer: securityForm.value.answer
      })
      currentSecurityQuestion.value = securityForm.value.question
      ElMessage.success('密保问题已保存')
      securityForm.value.answer = ''
      if (securityFormRef.value) {
        securityFormRef.value.resetFields()
      }
      securityForm.value.question = currentSecurityQuestion.value
    } catch (error) {
      const message = error?.response?.data?.message || '密保设置失败'
      ElMessage.error(message)
    } finally {
      securityLoading.value = false
    }
  })
}

async function resetSecurity() {
  const username = getLoggedInUsername()
  if (!username) {
    ElMessage.error('未检测到登录状态，请重新登录')
    return
  }

  try {
    await ElMessageBox.confirm(
      '确定要重置密保问题吗？',
      '警告',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await axios.put(`${API_BASE}/users/security`, {
      username,
      question: '',
      answer: ''
    })

    currentSecurityQuestion.value = ''
    securityForm.value = { question: '', answer: '' }
    if (securityFormRef.value) {
      securityFormRef.value.resetFields()
    }
    ElMessage.success('密保问题已重置')
  } catch (error) {
    if (error === 'cancel' || error?.message?.includes('cancel')) {
      ElMessage.info('已取消')
      return
    }
    const message = error?.response?.data?.message || '密保重置失败'
    ElMessage.error(message)
  }
}

// ==================== 生命周期 ====================
onMounted(() => {
  console.log('=== 个人中心页面加载 ===')
  console.log('当前登录用户:', getLoggedInUsername())
  loadUserData()
})
</script>

<style scoped>
.profile-container {
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

h2 {
  margin-bottom: 20px;
  font-size: 24px;
  font-weight: 600;
  color: #333;
}

h3 {
  margin-bottom: 15px;
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.info-card {
  margin-bottom: 30px;
  border: 1px solid #ddd;
  padding: 20px;
  border-radius: 5px;
  background-color: #fff;
}

.warning-card {
  background-color: #fef0f0;
}

p {
  margin: 8px 0;
  color: #666;
  line-height: 1.6;
}

ul {
  margin: 0;
  padding-left: 20px;
}

ul li {
  margin: 8px 0;
  color: #666;
  line-height: 1.6;
}

.security-info {
  margin-top: 15px;
  padding: 10px;
  background-color: #f0f9ff;
  border-left: 4px solid #409eff;
  border-radius: 2px;
}

:deep(.el-form) {
  max-width: 500px;
}

:deep(.el-input) {
  width: 100%;
}

:deep(.el-select) {
  width: 100%;
}

:deep(.el-alert) {
  margin-bottom: 20px;
}
</style>