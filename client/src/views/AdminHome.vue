<template>
  <!-- 主布局容器，使用AdminLayout组件提供统一的后台管理界面结构 -->
  <AdminLayout>
    <div class="content-wrapper">
      <!-- 顶部欢迎信息区域，展示管理员后台标题和说明 -->
      <div class="welcome-header">
        <h2>欢迎进入管理员后台</h2>
        <p>这里是管理员专属管理界面</p>
      </div>
    </div>
  </AdminLayout>
</template>

<script setup>
/**
 * 管理员首页组件
 *
 * 功能说明：
 * - 作为管理员后台的入口页面，提供统一的视觉引导
 * - 采用AdminLayout布局组件，确保与后台其他页面风格一致
 * - 页面加载时带有淡入动画效果，提升用户体验
 *
 * 实现逻辑：
 * - 引入AdminLayout组件作为页面框架
 * - 仅展示欢迎信息，无其他复杂业务逻辑
 */
import AdminLayout from '@/components/AdminLayout.vue'
</script>

<style scoped>
/* 内容区域容器，最大宽度1200px水平居中显示 */
.content-wrapper {
  max-width: 1200px;
  margin: 0 auto;
  animation: fadeIn 0.4s ease;
}

/* 页面淡入动画，元素从下方滑入并逐渐显示 */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* 欢迎头部区域，深蓝色渐变背景，白色文字 */
.welcome-header {
  background: linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%);
  padding: 32px 40px;
  border-radius: var(--radius-lg);
  color: #fff;
  box-shadow: 0 8px 24px rgba(30, 58, 95, 0.25);
}

/* 欢迎标题样式，24px字号加粗 */
.welcome-header h2 {
  font-size: var(--font-size-2xl);
  font-weight: 600;
  margin: 0 0 12px 0;
  color: #fff;
}

/* 欢迎描述文字，基础字号半透明白色 */
.welcome-header p {
  font-size: var(--font-size-base);
  margin: 0;
  color: rgba(255, 255, 255, 0.9);
}
</style>
