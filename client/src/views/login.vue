<template>
  <!-- 登录页面主容器 -->
  <div class="login-container">
    <!-- 登录卡片组件 -->
    <el-card class="login-card">
      <!-- 登录头部区域 -->
      <div class="login-header">
        <h2>健康管理系统</h2>
        <p>请登录您的账户</p>
      </div>

      <!-- 登录表单：用户名和密码输入 -->
      <el-form :model="loginForm" :rules="loginRules" ref="loginFormRef" label-width="80px">
        <!-- 用户名输入框 -->
        <el-form-item label="用户名" prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入用户名"
            autocomplete="off"
          />
        </el-form-item>

        <!-- 密码输入框 -->
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="loginForm.password"
            placeholder="请输入密码"
            type="password"
            autocomplete="new-password"
            show-password
          />
        </el-form-item>

        <!-- 登录按钮 -->
        <el-form-item>
          <el-button
            type="primary"
            @click="login"
            style="width:100%"
          >
            登录
          </el-button>
        </el-form-item>
      </el-form>

      <!-- 登录页脚按钮区域：注册和找回密码 -->
      <div class="login-footer">
        <!-- 注册新账号按钮 -->
        <el-button
          @click="registerDialog=true"
          style="width:48%"
        >
          注册新账号
        </el-button>
        <!-- 找回密码按钮 -->
        <el-button
          type="warning"
          @click="openRecoverDialog"
          style="width:48%"
        >
          找回密码
        </el-button>
      </div>

      <!-- 切换到管理员登录入口链接 -->
      <div class="switch-link">
        <el-link type="info" @click="switchToAdminLogin">切换至管理员登录 →</el-link>
      </div>
    </el-card>

    <!-- 注册对话框 -->
    <el-dialog v-model="registerDialog" title="注册新账号">
      <el-form :model="registerForm" :rules="registerRules" ref="registerFormRef" label-width="80px">
        <!-- 注册用户名 -->
        <el-form-item label="用户名" prop="username">
          <el-input v-model="registerForm.username" placeholder="请输入用户名"/>
        </el-form-item>
        <!-- 注册密码 -->
        <el-form-item label="密码" prop="password">
          <el-input v-model="registerForm.password" placeholder="请输入密码" type="password" show-password/>
        </el-form-item>
        <!-- 提交注册 -->
        <el-form-item>
          <el-button type="primary" @click="register" style="width:100%">提交注册</el-button>
        </el-form-item>
      </el-form>
    </el-dialog>

    <!-- 找回密码对话框：分步骤验证 -->
    <el-dialog v-model="recoverDialog" title="找回密码">
      <el-form :model="recoverForm" :rules="recoverRules" ref="recoverFormRef" label-width="80px">
        <!-- 步骤1：输入用户名 -->
        <el-form-item label="用户名" prop="username" v-if="recoverStep === 1">
          <el-input v-model="recoverForm.username" placeholder="请输入用户名"/>
        </el-form-item>

        <!-- 步骤2：验证密保答案（显示密保问题） -->
        <el-form-item label="密保问题" v-if="recoverStep === 2">
          <el-input v-model="recoverForm.question" disabled/>
        </el-form-item>
        <el-form-item label="密保答案" prop="answer" v-if="recoverStep === 2">
          <el-input v-model="recoverForm.answer" placeholder="请输入密保答案"/>
        </el-form-item>

        <!-- 步骤3：设置新密码 -->
        <el-form-item label="新密码" prop="newPassword" v-if="recoverStep === 3">
          <el-input v-model="recoverForm.newPassword" type="password" placeholder="请输入新密码" show-password/>
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword" v-if="recoverStep === 3">
          <el-input v-model="recoverForm.confirmPassword" type="password" placeholder="请再次输入新密码" show-password/>
        </el-form-item>

        <!-- 操作按钮区域：根据步骤显示不同按钮 -->
        <el-form-item>
          <div style="display:flex;justify-content:center;gap:10px">
            <!-- 步骤1下一步 -->
            <el-button type="primary" v-if="recoverStep === 1" @click="prepareRecover">下一步</el-button>
            <!-- 步骤2验证答案 -->
            <el-button type="primary" v-if="recoverStep === 2" @click="verifyRecoverAnswer">验证答案</el-button>
            <!-- 步骤3重置密码 -->
            <el-button type="primary" v-if="recoverStep === 3" @click="resetPassword">重置密码</el-button>
            <!-- 取消按钮 -->
            <el-button @click="closeRecoverDialog">取消</el-button>
          </div>
        </el-form-item>
      </el-form>
    </el-dialog>
  </div>
</template>

<style scoped>
/* 登录容器：深蓝色渐变背景，水平垂直居中 */
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%);
  padding: 20px;
}

/* 登录卡片样式 */
.login-card {
  width: 100%;
  max-width: 420px;
  border-radius: var(--radius-lg);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  overflow: hidden;
  /* 页面加载动画：向上滑入 */
  animation: slideUp 0.5s ease;
}

/* 滑入动画：从透明和下方逐渐显示 */
@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 头部区域样式：蓝色渐变背景 */
.login-header {
  text-align: center;
  padding: 32px 24px;
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: #fff;
}

.login-header h2 {
  font-size: var(--font-size-2xl);
  font-weight: 600;
  color: #fff;
  margin: 0 0 8px 0;
}

.login-header p {
  font-size: var(--font-size-base);
  color: rgba(255, 255, 255, 0.85);
  margin: 0;
}

.el-form {
  padding: 32px 24px;
}

/* 底部按钮区域：Flexbox均匀分布 */
.login-footer {
  display: flex;
  justify-content: space-between;
  padding: 0 24px 24px 24px;
  gap: 12px;
}

/* 切换链接居中 */
.switch-link {
  text-align: center;
  padding: 0 24px 24px 24px;
}

/* 移动端响应式：小屏幕自适应 */
@media (max-width: 480px) {
  .login-card {
    margin: 0;
  }

  .el-form {
    padding: 24px 20px;
  }

  .login-footer {
    padding: 0 20px 20px 20px;
  }

  .login-header {
    padding: 28px 20px;
  }
}
</style>

<script setup>
/**
 * 用户登录页面组件
 *
 * 功能说明：
 * - 提供用户登录、注册、密码找回功能
 * - 普通用户登录入口，与管理员登录分离
 * - 支持通过密保问题找回密码
 *
 * 实现逻辑：
 * - 使用Element Plus UI组件库构建表单
 * - 登录成功后保存用户信息和JWT令牌到本地存储
 * - 找回密码分三步：用户名验证→密保验证→新密码设置
 */
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'

const router = useRouter()

/* ==================== 登录表单相关 ==================== */

// 登录表单数据对象
const loginForm = ref({ username: '', password: '' })
// 登录表单引用，用于表单验证
const loginFormRef = ref(null)

// 登录表单验证规则：用户名和密码必填
const loginRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' }
  ]
}

/**
 * 用户登录处理函数
 * 验证表单数据，调用登录API，成功则保存用户信息并跳转
 */
async function login() {
  if (!loginFormRef.value) return

  // 表单验证通过后才执行登录
  loginFormRef.value.validate(async (valid) => {
    if (!valid) return

    try {
      // 调用登录接口
      const res = await axios.post(`${API_BASE}/login`, {
        username: loginForm.value.username,
        password: loginForm.value.password
      })
      const user = res.data.user

      // 管理员账号引导至管理员入口
      if (user.role === 1) {
        alert('管理员账号请使用管理员登录入口')
        return
      }

      // 保存用户信息、用户名、Token到本地存储
      localStorage.setItem('user', JSON.stringify(user))
      localStorage.setItem('username', user.username)
      localStorage.setItem('token', res.data.token)

      // 登录成功跳转至仪表盘
      router.push('/dashboard')
    } catch (error) {
      // 提取错误消息并提示用户
      const message = error?.response?.data?.message || '登录失败，请稍后重试'
      alert(message)
    }
  })
}

/* ==================== 注册表单相关 ==================== */

// 注册对话框显示状态
const registerDialog = ref(false)
// 注册表单数据对象
const registerForm = ref({ username: '', password: '' })
// 注册表单引用
const registerFormRef = ref(null)

/**
 * 用户注册处理函数
 * 验证表单数据，调用注册API
 */
async function register() {
  if (!registerFormRef.value) return

  registerFormRef.value.validate(async (valid) => {
    if (!valid) return

    try {
      // 调用注册接口
      await axios.post(`${API_BASE}/register`, {
        username: registerForm.value.username,
        password: registerForm.value.password
      })
      alert('注册成功！请使用新账号登录')
      // 关闭注册对话框并清空表单
      registerDialog.value = false
      registerForm.value = { username: '', password: '' }
    } catch (error) {
      const message = error?.response?.data?.message || '注册失败，请稍后重试'
      alert(message)
    }
  })
}

/* ==================== 找回密码相关 ==================== */

// 找回密码对话框显示状态
const recoverDialog = ref(false)
// 当前找回密码步骤：1输入用户名，2验证密保，3设置新密码
const recoverStep = ref(1)
// 找回密码表单数据
const recoverForm = ref({
  username: '',
  question: '',
  answer: '',
  newPassword: '',
  confirmPassword: ''
})
// 找回密码表单引用
const recoverFormRef = ref(null)
// 找回密码时查询到的账户信息
const recoverAccount = ref(null)

// 找回密码表单验证规则
const recoverRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' }
  ],
  answer: [
    { required: true, message: '请输入密保答案', trigger: 'blur' }
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    // 自定义验证器：确认密码必须与新密码一致
    {
      validator: (rule, value, callback) => {
        if (value !== recoverForm.value.newPassword) {
          callback(new Error('两次输入密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

/**
 * 打开找回密码对话框
 * 重置所有状态为初始值
 */
function openRecoverDialog() {
  recoverDialog.value = true
  recoverStep.value = 1
  recoverForm.value = {
    username: '',
    question: '',
    answer: '',
    newPassword: '',
    confirmPassword: ''
  }
  recoverAccount.value = null
}

/**
 * 关闭找回密码对话框
 * 重置所有状态为初始值
 */
function closeRecoverDialog() {
  recoverDialog.value = false
  recoverStep.value = 1
  recoverForm.value = {
    username: '',
    question: '',
    answer: '',
    newPassword: '',
    confirmPassword: ''
  }
  recoverAccount.value = null
}

/**
 * 步骤1：验证用户名并获取密保问题
 * 用户名验证通过后显示密保问题，进入步骤2
 */
async function prepareRecover() {
  if (!recoverFormRef.value) return

  recoverFormRef.value.validate(async (valid) => {
    if (!valid) return

    try {
      // 根据用户名查询用户信息
      const res = await axios.get(`${API_BASE}/users/${recoverForm.value.username}`)
      const user = res.data

      // 检查是否设置了密保
      if (!user.security_question) {
        alert('该账号尚未设置密保，无法找回密码')
        return
      }

      // 保存账户信息，显示密保问题
      recoverAccount.value = user
      recoverForm.value.question = user.security_question
      recoverForm.value.answer = ''
      recoverStep.value = 2
    } catch (error) {
      const message = error?.response?.data?.message || '该账号不存在，请先注册'
      alert(message)
    }
  })
}

/**
 * 步骤2：验证密保答案
 * 密保答案验证通过后进入步骤3
 */
async function verifyRecoverAnswer() {
  if (!recoverFormRef.value) return

  recoverFormRef.value.validate(async (valid) => {
    if (!valid) return

    try {
      // 调用密保验证接口
      await axios.post(`${API_BASE}/users/security/verify`, {
        username: recoverForm.value.username,
        answer: recoverForm.value.answer
      })
      // 清空密码相关字段，进入步骤3
      recoverForm.value.newPassword = ''
      recoverForm.value.confirmPassword = ''
      recoverStep.value = 3
    } catch (error) {
      const message = error?.response?.data?.message || '密保验证失败'
      alert(message)
    }
  })
}

/**
 * 步骤3：重置密码
 * 调用密码修改接口，使用密保验证方式
 */
async function resetPassword() {
  if (!recoverFormRef.value) return

  recoverFormRef.value.validate(async (valid) => {
    if (!valid) return

    try {
      // 使用密保答案验证方式修改密码
      await axios.put(`${API_BASE}/users/password`, {
        username: recoverForm.value.username,
        answer: recoverForm.value.answer,
        newPassword: recoverForm.value.newPassword
      })
      alert('密码重置成功，请使用新密码登录')
      closeRecoverDialog()
    } catch (error) {
      const message = error?.response?.data?.message || '密码重置失败'
      alert(message)
    }
  })
}

/**
 * 切换到管理员登录页面
 */
function switchToAdminLogin() {
  router.push('/admin/login')
}

/* ==================== 常量定义 ==================== */

// API接口基础地址
const API_BASE = 'http://localhost:3000'
</script>
