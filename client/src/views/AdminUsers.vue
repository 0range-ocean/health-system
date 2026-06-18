<template>
  <!-- 用户管理页面：使用管理员布局组件 -->
  <AdminLayout>
    <div class="content-wrapper">
      <!-- 页面头部区域 -->
      <div class="users-header">
        <h2>用户管理</h2>
        <p class="header-desc">管理系统用户账户，查看用户状态</p>
      </div>

      <!-- 用户列表卡片 -->
      <el-card class="users-card" shadow="hover">
        <template #header>
          <div class="card-header">
            <span class="card-title">用户列表</span>
          </div>
        </template>
        <!-- 用户数据表格 -->
        <el-table :data="users" stripe class="users-table">
          <!-- 用户ID列 -->
          <el-table-column prop="id" label="用户ID" width="100" align="center" />
          <!-- 用户名列 -->
          <el-table-column prop="username" label="用户名" />
          <!-- 角色列：管理员/普通用户 -->
          <el-table-column prop="role" label="角色" width="140" align="center">
            <template #default="scope">
              <el-tag :type="scope.row.role === 1 ? 'warning' : 'info'" effect="light">
                {{ scope.row.role === 1 ? '管理员' : '普通用户' }}
              </el-tag>
            </template>
          </el-table-column>
          <!-- 状态列：正常/已禁用 -->
          <el-table-column prop="status" label="状态" width="140" align="center">
            <template #default="scope">
              <el-tag :type="scope.row.status === 1 ? 'success' : 'danger'" effect="light">
                {{ scope.row.status === 1 ? '正常' : '已禁用' }}
              </el-tag>
            </template>
          </el-table-column>
          <!-- 操作列：启用/禁用、删除按钮 -->
          <el-table-column label="操作" width="220" align="center">
            <template #default="scope">
              <el-button
                type="primary"
                size="default"
                @click="toggleStatus(scope.row)"
                :disabled="scope.row.role === 1"
              >
                {{ scope.row.status === 1 ? '禁用' : '启用' }}
              </el-button>
              <!-- 删除用户按钮：管理员账户不可删除 -->
              <el-button
                type="danger"
                size="default"
                @click="confirmDelete(scope.row)"
                :disabled="scope.row.role === 1"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </div>
  </AdminLayout>
</template>

<script setup>
/**
 * 管理员用户管理页面组件
 *
 * 功能说明：
 * - 展示系统所有用户列表
 * - 管理员可查看用户角色和状态
 * - 支持启用/禁用普通用户账户（管理员账户不可操作）
 * - 支持删除普通用户账户（管理员账户不可删除）
 *
 * 实现逻辑：
 * - 调用后端API获取用户列表
 * - 禁用操作将用户status设为0，启用设为1
 * - 管理员账户(role=1)不允许被禁用或删除
 * - 删除用户前需要二次确认，防止误操作
 * - 删除成功后自动刷新用户列表
 */
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { ElMessageBox, ElMessage } from 'element-plus'
import AdminLayout from '@/components/AdminLayout.vue'

// 用户列表数据
const users = ref([])
// API基础地址
const API_BASE = 'http://localhost:3000'

/**
 * 获取用户列表数据
 * 调用API获取所有用户信息
 */
async function fetchUsers() {
  try {
    const res = await axios.get(`${API_BASE}/users`)
    users.value = res.data
  } catch (error) {
    console.error('获取用户列表失败:', error)
  }
}

/**
 * 切换用户账户状态
 * 在启用和禁用之间切换
 * @param {Object} user - 用户对象
 */
async function toggleStatus(user) {
  try {
    // 计算新的状态值：1启用 <-> 0禁用
    const newStatus = user.status === 1 ? 0 : 1
    // 调用API更新用户状态
    await axios.put(`${API_BASE}/users/status`, {
      id: user.id,
      status: newStatus
    })
    // 前端同步更新状态
    user.status = newStatus
  } catch (error) {
    console.error('修改用户状态失败:', error)
  }
}

/**
 * 删除指定用户账户
 * 仅允许删除普通用户，管理员账户(role=1)不可删除
 * @param {Object} user - 用户对象
 */
async function deleteUser(user) {
  try {
    // 调用后端API删除用户
    await axios.delete(`${API_BASE}/users/${user.id}`)
    // 显示删除成功提示
    ElMessage.success(`用户 ${user.username} 已成功删除`)
    // 删除成功后刷新用户列表，确保界面数据最新
    await fetchUsers()
  } catch (error) {
    console.error('删除用户失败:', error)
    ElMessage.error('删除用户失败，请稍后重试')
  }
}

/**
 * 确认删除用户对话框
 * 显示确认对话框，防止误操作
 * 用户确认后执行删除操作
 * @param {Object} user - 用户对象
 */
async function confirmDelete(user) {
  try {
    // 显示确认对话框，要求用户二次确认删除操作
    await ElMessageBox.confirm(
      `确定要删除用户"${user.username}"吗？此操作不可恢复！`,
      '删除确认',
      {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        type: 'warning',
        // 显示警告图标，增强警示效果
        icon: 'warning'
      }
    )
    // 用户确认后执行删除
    await deleteUser(user)
  } catch (error) {
    // 用户点击取消，错误信息为'cancel'，无需处理
    if (error !== 'cancel') {
      console.error('删除操作异常:', error)
    }
  }
}

// 组件挂载时获取用户列表
onMounted(() => {
  fetchUsers()
})
</script>

<style scoped>
/* 内容区域容器，最大宽度1200px水平居中 */
.content-wrapper {
  max-width: 1200px;
  margin: 0 auto;
  animation: fadeIn 0.4s ease;
}

/* 页面淡入动画 */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* 用户管理头部样式：深蓝色渐变背景 */
.users-header {
  background: linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%);
  padding: 28px 36px;
  border-radius: var(--radius-lg);
  color: #fff;
  margin-bottom: 28px;
  box-shadow: 0 8px 24px rgba(30, 58, 95, 0.2);
}

.users-header h2 {
  font-size: var(--font-size-xl);
  font-weight: 600;
  margin: 0 0 10px 0;
  color: #fff;
}

.header-desc {
  font-size: var(--font-size-base);
  margin: 0;
  color: rgba(255, 255, 255, 0.85);
}

/* 用户卡片样式 */
.users-card {
  border-radius: var(--radius-lg);
  overflow: hidden;
}

/* 卡片头部布局 */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-size: var(--font-size-lg);
  font-weight: 600;
  color: var(--color-text-primary);
}

/* 表格样式 */
.users-table {
  margin-top: 16px;
}
</style>
