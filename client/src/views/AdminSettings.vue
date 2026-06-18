<template>
  <!-- 管理员设置页面：使用管理员布局组件 -->
  <AdminLayout>
    <div class="content-wrapper">
      <div class="settings-section">
        <!-- 页面头部 -->
        <div class="settings-header">
          <h2>管理员设置</h2>
          <p class="settings-desc">管理您的账户安全设置，包括修改密码和密保问题</p>
        </div>

        <!-- 设置卡片区域：双列布局 -->
        <div class="settings-cards">
          <!-- 修改密码卡片 -->
          <el-card class="settings-card" shadow="hover">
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
              <!-- 原密码输入 -->
              <el-form-item label="原密码" prop="oldPassword">
                <el-input
                  v-model="passwordForm.oldPassword"
                  type="password"
                  placeholder="请输入原密码"
                  show-password
                />
              </el-form-item>
              <!-- 新密码输入 -->
              <el-form-item label="新密码" prop="newPassword">
                <el-input
                  v-model="passwordForm.newPassword"
                  type="password"
                  placeholder="请输入新密码"
                  show-password
                />
              </el-form-item>
              <!-- 确认新密码输入 -->
              <el-form-item label="确认新密码" prop="confirmPassword">
                <el-input
                  v-model="passwordForm.confirmPassword"
                  type="password"
                  placeholder="请再次输入新密码"
                  show-password
                />
              </el-form-item>
              <!-- 提交修改按钮 -->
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

          <!-- 密保问题设置卡片 -->
          <el-card class="settings-card" shadow="hover">
            <template #header>
              <div class="card-header">
                <span>密保问题设置</span>
              </div>
            </template>
            <!-- 密保设置说明 -->
            <p style="color: #666; margin-bottom: 18px; font-size: 14px;">设置密保问题和答案，用于找回密码时验证身份</p>
            <el-form
              :model="securityForm"
              :rules="securityRules"
              ref="securityFormRef"
              label-width="100px"
            >
              <!-- 密保问题选择 -->
              <el-form-item label="密保问题" prop="question">
                <el-select
                  v-model="securityForm.question"
                  placeholder="请选择密保问题"
                  clearable
                >
                  <!-- 预设的密保问题选项 -->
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
              <!-- 密保答案输入 -->
              <el-form-item label="密保答案" prop="answer">
                <el-input
                  v-model="securityForm.answer"
                  placeholder="请输入密保答案，仅限本人知道"
                />
              </el-form-item>
              <!-- 保存和重置按钮 -->
              <el-form-item>
                <el-button
                  type="primary"
                  @click="setSecurity"
                  :loading="securityLoading"
                >
                  保存密保问题
                </el-button>
                <!-- 仅当已有密保时显示重置按钮 -->
                <el-button
                  v-if="currentSecurityQuestion"
                  @click="resetSecurity"
                  style="margin-left: 10px;"
                >
                  重置密保问题
                </el-button>
              </el-form-item>
            </el-form>
            <!-- 当前密保问题显示 -->
            <div v-if="currentSecurityQuestion" class="security-info">
              <p><strong>当前密保问题:</strong> {{ currentSecurityQuestion }}</p>
            </div>
          </el-card>
        </div>

        <!-- 账号安全提示卡片 -->
        <el-card class="settings-card warning-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span>账号安全提示</span>
            </div>
          </template>
          <!-- 安全建议列表 -->
          <ul class="security-tips">
            <li>定期修改密码，确保账户安全</li>
            <li>密保问题答案应为只有您本人知道的信息</li>
            <li>不要与他人分享密码和密保答案</li>
            <li>忘记密码时，可通过验证密保答案进行重置</li>
          </ul>
        </el-card>
      </div>
    </div>
  </AdminLayout>
</template>

<script setup>
/**
 * 管理员设置页面组件
 *
 * 功能说明：
 * - 提供管理员账户安全设置功能
 * - 支持修改登录密码
 * - 支持设置和重置密保问题答案
 *
 * 实现逻辑：
 * - 修改密码需要验证原密码，新密码不能与原密码相同
 * - 密保问题从预设列表选择，答案由用户自定义
 * - 密保用于找回密码时的身份验证
 */
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import axios from 'axios'
import AdminLayout from '@/components/AdminLayout.vue'

// API基础地址
const API_BASE = 'http://localhost:3000'

// 当前已设置的密保问题
const currentSecurityQuestion = ref('')
// 表单引用
const passwordFormRef = ref(null)
const securityFormRef = ref(null)
// 加载状态
const passwordLoading = ref(false)
const securityLoading = ref(false)

// 修改密码表单数据
const passwordForm = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 密保设置表单数据
const securityForm = ref({
  question: '',
  answer: ''
})

/**
 * 验证原密码是否填写
 */
const validateOldPassword = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请输入原密码'))
  } else {
    callback()
  }
}

/**
 * 验证新密码：必填且至少6位
 */
const validateNewPassword = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请输入新密码'))
  } else if (value.length < 6) {
    callback(new Error('密码长度至少6位'))
  } else {
    callback()
  }
}

/**
 * 验证确认密码：必填且与新密码一致
 */
const validateConfirmPassword = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请确认新密码'))
  } else if (value !== passwordForm.value.newPassword) {
    callback(new Error('两次输入密码不一致'))
  } else {
    callback()
  }
}

/**
 * 验证密保问题是否选择
 */
const validateQuestion = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请选择密保问题'))
  } else {
    callback()
  }
}

/**
 * 验证密保答案：必填且至少2个字符
 */
const validateAnswer = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请输入密保答案'))
  } else if (value.length < 2) {
    callback(new Error('答案长度至少2个字符'))
  } else {
    callback()
  }
}

// 修改密码表单验证规则
const passwordRules = {
  oldPassword: [{ validator: validateOldPassword, trigger: 'blur' }],
  newPassword: [{ validator: validateNewPassword, trigger: 'blur' }],
  confirmPassword: [{ validator: validateConfirmPassword, trigger: 'blur' }]
}

// 密保设置表单验证规则
const securityRules = {
  question: [{ validator: validateQuestion, trigger: 'change' }],
  answer: [{ validator: validateAnswer, trigger: 'blur' }]
}

/**
 * 获取当前登录用户名
 * @returns {string} 用户名
 */
function getLoggedInUsername() {
  const user = localStorage.getItem('user')
  return user ? JSON.parse(user).username : ''
}

/**
 * 加载用户信息
 * 获取当前用户的密保问题设置状态
 */
async function loadUserData() {
  const username = getLoggedInUsername()
  if (!username) {
    ElMessage.error('未检测到登录状态，请重新登录')
    return
  }

  try {
    const res = await axios.get(`${API_BASE}/users/${username}`)
    currentSecurityQuestion.value = res.data.security_question || ''
    // 如果已有密保，预填充表单
    if (currentSecurityQuestion.value) {
      securityForm.value.question = currentSecurityQuestion.value
    }
  } catch (error) {
    console.error('加载用户信息失败:', error)
  }
}

/**
 * 修改密码处理函数
 * 验证原密码，确认新密码与原密码不同后提交修改
 */
async function changePassword() {
  if (!passwordFormRef.value) return

  passwordFormRef.value.validate(async (valid) => {
    if (!valid) return

    // 新密码不能与原密码相同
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
      // 重置表单
      passwordForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
      passwordFormRef.value.resetFields()
    } catch (error) {
      const message = error?.response?.data?.message || '密码修改失败'
      ElMessage.error(message)
    } finally {
      passwordLoading.value = false
    }
  })
}

/**
 * 保存密保问题设置
 */
async function setSecurity() {
  if (!securityFormRef.value) return

  securityFormRef.value.validate(async (valid) => {
    if (!valid) return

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
      // 清空答案字段，保留问题
      securityForm.value.answer = ''
      securityFormRef.value.resetFields()
      securityForm.value.question = currentSecurityQuestion.value
    } catch (error) {
      const message = error?.response?.data?.message || '密保设置失败'
      ElMessage.error(message)
    } finally {
      securityLoading.value = false
    }
  })
}

/**
 * 重置密保问题
 * 确认后清空密保问题和答案
 */
async function resetSecurity() {
  const username = getLoggedInUsername()
  if (!username) {
    ElMessage.error('未检测到登录状态，请重新登录')
    return
  }

  try {
    // 弹出确认对话框
    await ElMessageBox.confirm('确定要重置密保问题吗？', '警告', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    await axios.put(`${API_BASE}/users/security`, {
      username,
      question: '',
      answer: ''
    })

    currentSecurityQuestion.value = ''
    securityForm.value = { question: '', answer: '' }
    securityFormRef.value.resetFields()
    ElMessage.success('密保问题已重置')
  } catch (error) {
    // 用户取消操作
    if (error === 'cancel' || error?.message?.includes('cancel')) {
      ElMessage.info('已取消')
      return
    }
    const message = error?.response?.data?.message || '密保重置失败'
    ElMessage.error(message)
  }
}

// 组件挂载时加载用户数据
onMounted(() => {
  loadUserData()
})
</script>

<style scoped>
/* 内容区域容器 */
.content-wrapper {
  max-width: 1000px;
  margin: 0 auto;
  padding: 0;
  animation: fadeIn 0.4s ease;
}

/* 页面淡入动画 */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.settings-section {
  max-width: 1000px;
}

/* 设置页面头部样式 */
.settings-header {
  background: linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%);
  padding: 32px 40px;
  border-radius: var(--radius-lg);
  color: #fff;
  margin-bottom: 28px;
  box-shadow: 0 8px 24px rgba(30, 58, 95, 0.2);
}

.settings-header h2 {
  font-size: var(--font-size-xl);
  font-weight: 600;
  color: #fff;
  margin: 0 0 10px 0;
}

.settings-desc {
  font-size: var(--font-size-base);
  margin: 0;
  color: rgba(255, 255, 255, 0.85);
}

/* 设置卡片网格布局：双列显示 */
.settings-cards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin-bottom: 24px;
}

/* 设置卡片样式 */
.settings-card {
  border-radius: var(--radius-lg);
  overflow: hidden;
}

/* 卡片头部布局 */
.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* 卡片头部左侧竖线装饰 */
.card-header::before {
  content: '';
  width: 4px;
  height: 18px;
  background: linear-gradient(180deg, var(--color-primary) 0%, var(--color-primary-dark) 100%);
  border-radius: 2px;
}

.card-header span {
  font-size: var(--font-size-base);
  font-weight: 600;
  color: var(--color-text-primary);
}

/* 当前密保信息提示框 */
.security-info {
  margin-top: 18px;
  padding: 14px;
  background: var(--color-primary-bg);
  border-left: 4px solid var(--color-primary);
  border-radius: var(--radius-base);
}

.security-info p {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-regular);
}

/* 安全提示列表 */
.security-tips {
  margin: 0;
  padding-left: 20px;
}

.security-tips li {
  margin: 12px 0;
  color: var(--color-text-secondary);
  line-height: 1.6;
  font-size: var(--font-size-sm);
}

/* 警告卡片样式：浅红色背景 */
.warning-card {
  background-color: var(--color-danger-bg) !important;
}

/* 移动端响应式：单列布局 */
@media (max-width: 768px) {
  .settings-cards {
    grid-template-columns: 1fr;
  }
}
</style>
