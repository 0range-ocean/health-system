<template>
  <!-- 管理员后台布局主容器 -->
  <div class="admin-container">
    <!-- 顶部导航栏 -->
    <div class="admin-header">
      <div class="header-left">
        <!-- 系统图标 -->
        <el-icon class="header-icon"><Monitor /></el-icon>
        <h1>管理员后台</h1>
      </div>
      <!-- 右侧操作区域 -->
      <div class="admin-actions">
        <!-- 当前登录管理员信息 -->
        <div class="admin-user-info">
          <el-avatar :size="32" class="admin-avatar">
            <el-icon><User /></el-icon>
          </el-avatar>
          <span class="admin-username">{{ username }}</span>
        </div>
        <!-- 退出登录按钮 -->
        <el-button type="danger" plain @click="logout" :icon="SwitchButton">
          退出登录
        </el-button>
      </div>
    </div>

    <!-- 主体内容区域：侧边栏+主内容 -->
    <div class="admin-body">
      <!-- 左侧导航菜单 -->
      <div class="admin-sidebar">
        <el-menu
          :default-active="activeMenu"
          class="admin-menu"
          router
        >
          <!-- 控制台首页 -->
          <el-menu-item index="/admin/home">
            <el-icon><House /></el-icon>
            <span>控制台</span>
          </el-menu-item>
          <!-- 用户管理 -->
          <el-menu-item index="/admin/users">
            <el-icon><User /></el-icon>
            <span>用户管理</span>
          </el-menu-item>
          <!-- 用户预警管理 -->
          <el-menu-item index="/admin/warning">
            <el-icon><Warning /></el-icon>
            <span>用户预警管理</span>
          </el-menu-item>
          <!-- 社区管理 -->
          <el-menu-item index="/admin/community">
            <el-icon><ChatDotSquare /></el-icon>
            <span>社区管理</span>
          </el-menu-item>
          <!-- 修改密码 -->
          <el-menu-item index="/admin/settings">
            <el-icon><Setting /></el-icon>
            <span>修改密码</span>
          </el-menu-item>
        </el-menu>
      </div>

      <!-- 主内容区域：渲染子页面内容 -->
      <div class="admin-content">
        <slot></slot>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * 管理员后台布局组件
 *
 * 功能说明：
 * - 提供管理员后台统一的页面布局结构
 * - 包含顶部导航栏和左侧菜单栏
 * - 支持路由跳转和退出登录功能
 *
 * 实现逻辑：
 * - 顶部显示系统标题和当前登录管理员信息
 * - 左侧菜单提供后台各功能模块导航
 * - 退出登录清除本地存储并跳转登录页
 */
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { House, User, Warning, Setting, ChatDotSquare, Monitor, SwitchButton } from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()

/**
 * 获取当前登录管理员用户名
 * 从本地存储的user对象中读取
 */
const username = computed(() => {
  const user = localStorage.getItem('user')
  return user ? JSON.parse(user).username : '管理员'
})

/**
 * 计算当前激活的菜单项
 * 根据当前路由路径自动高亮对应菜单
 */
const activeMenu = computed(() => {
  return route.path
})

/**
 * 退出登录处理函数
 * 清除本地存储的用户信息并跳转至管理员登录页
 */
function logout() {
  localStorage.removeItem('user')
  localStorage.removeItem('token')
  router.push('/admin/login')
}
</script>

<style scoped>
/* 管理员布局容器：垂直排列，满屏高度 */
.admin-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: var(--color-bg-page);
}

/* 顶部导航栏样式：深蓝色渐变背景 */
.admin-header {
  background: linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%);
  color: #fff;
  padding: 0 32px;
  height: var(--header-height);
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

/* 左侧区域布局 */
.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* 系统图标样式 */
.header-icon {
  font-size: 28px;
  color: var(--color-danger-light);
}

/* 系统标题样式 */
.admin-header h1 {
  font-size: var(--font-size-xl);
  font-weight: 600;
  margin: 0;
  color: #fff;
}

/* 右侧操作区域布局 */
.admin-actions {
  display: flex;
  align-items: center;
  gap: 20px;
}

/* 用户信息区域布局 */
.admin-user-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* 管理员头像样式 */
.admin-avatar {
  background: linear-gradient(135deg, var(--color-danger) 0%, var(--color-danger-dark) 100%);
  color: #fff;
}

/* 用户名样式 */
.admin-username {
  font-size: var(--font-size-base);
  color: rgba(255, 255, 255, 0.9);
}

/* 主体区域布局：flex占满剩余高度 */
.admin-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}

/* 左侧边栏样式：固定宽度，深蓝渐变背景 */
.admin-sidebar {
  width: var(--sidebar-width);
  background: linear-gradient(180deg, #1e3a5f 0%, #0f2744 100%);
  color: #fff;
  flex-shrink: 0;
  box-shadow: 4px 0 20px rgba(0, 0, 0, 0.1);
}

/* 侧边栏菜单样式 */
.admin-menu {
  background-color: transparent !important;
  border-right: none !important;
  height: 100%;
  padding: 16px 12px;
}

/* 菜单项基础样式 */
.admin-menu .el-menu-item {
  color: rgba(255, 255, 255, 0.85);
  height: 48px;
  line-height: 48px;
  margin: 4px 0;
  border-radius: var(--radius-base);
  transition: all var(--transition-fast);
}

/* 菜单项悬停样式 */
.admin-menu .el-menu-item:hover {
  background-color: rgba(255, 255, 255, 0.1);
  color: #fff;
}

/* 当前激活菜单项样式：红色渐变背景 */
.admin-menu .el-menu-item.is-active {
  background: linear-gradient(90deg, var(--color-danger) 0%, #dc2626 100%);
  color: #fff;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
}

/* 主内容区域样式：flex占满剩余空间，可滚动 */
.admin-content {
  flex: 1;
  padding: 32px;
  overflow-y: auto;
  background-color: var(--color-bg-page);
}

/* 移动端响应式布局 */
@media (max-width: 768px) {
  .admin-sidebar {
    width: 200px;
  }

  .admin-content {
    padding: 20px 16px;
  }

  .admin-header {
    padding: 0 16px;
  }

  .admin-header h1 {
    font-size: var(--font-size-lg);
  }
}
</style>
