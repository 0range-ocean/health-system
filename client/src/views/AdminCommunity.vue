<template>
  <!-- 管理员社区管理页面：使用管理员布局组件 -->
  <AdminLayout>
    <div class="admin-community">
      <!-- 页面头部 -->
      <div class="page-header">
        <h2>社区管理</h2>
      </div>

      <!-- 帖子列表卡片 -->
      <el-card class="table-card" shadow="hover">
        <template #header>
          <div class="card-header">
            <span>帖子列表</span>
            <!-- 帖子总数标签 -->
            <el-tag type="info">{{ posts.length }} 条帖子</el-tag>
          </div>
        </template>
        <!-- 帖子数据表格 -->
        <el-table :data="posts" stripe style="width: 100%" v-loading="loading">
          <!-- ID列 -->
          <el-table-column prop="id" label="ID" width="80" />
          <!-- 标题列 -->
          <el-table-column prop="title" label="标题" width="200" />
          <!-- 内容列：截断显示 -->
          <el-table-column prop="content" label="内容">
            <template #default="scope">
              <div class="content-preview">{{ scope.row.content }}</div>
            </template>
          </el-table-column>
          <!-- 分类列：根据分类显示不同颜色标签 -->
          <el-table-column prop="category" label="分类" width="120">
            <template #default="scope">
              <el-tag size="small" :type="getCategoryType(scope.row.category)">
                {{ scope.row.category || '其他' }}
              </el-tag>
            </template>
          </el-table-column>
          <!-- 作者列 -->
          <el-table-column prop="author_name" label="作者" width="120" />
          <!-- 发布时间列 -->
          <el-table-column prop="created_at" label="发布时间" width="160">
            <template #default="scope">
              {{ formatTime(scope.row.created_at) }}
            </template>
          </el-table-column>
          <!-- 评论数列 -->
          <el-table-column label="评论数" width="100" align="center">
            <template #default="scope">
              <el-badge :value="getCommentCount(scope.row.id)" type="primary" />
            </template>
          </el-table-column>
          <!-- 操作列：删除按钮 -->
          <el-table-column label="操作" width="120" align="center">
            <template #default="scope">
              <el-button type="danger" size="small" @click="deletePost(scope.row.id)">
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>

      <!-- 最新评论卡片 -->
      <el-card class="comments-card" shadow="hover">
        <template #header>
          <div class="card-header">
            <span>最新评论</span>
          </div>
        </template>
        <!-- 无评论时显示空状态 -->
        <div v-if="recentComments.length === 0" class="empty-comments">
          <el-empty description="暂无评论" />
        </div>
        <!-- 评论列表 -->
        <div v-else class="comments-list">
          <div v-for="comment in recentComments" :key="comment.id" class="comment-item">
            <!-- 评论头部：作者、所属帖子、时间 -->
            <div class="comment-header">
              <span class="comment-author">{{ comment.commentator }}</span>
              <span class="comment-post">评论了《{{ comment.postTitle }}》</span>
              <span class="comment-time">{{ formatTime(comment.created_at) }}</span>
            </div>
            <!-- 评论内容 -->
            <div class="comment-content">{{ comment.content }}</div>
            <!-- 评论操作：删除按钮 -->
            <div class="comment-actions">
              <el-button type="danger" size="small" text @click="deleteComment(comment.id)">
                删除评论
              </el-button>
            </div>
          </div>
        </div>
      </el-card>
    </div>
  </AdminLayout>
</template>

<script setup>
/**
 * 管理员社区管理页面组件
 *
 * 功能说明：
 * - 展示社区所有帖子和评论列表
 * - 管理员可删除违规帖子和评论
 * - 实时显示帖子数量和评论数量
 *
 * 实现逻辑：
 * - 调用后端API获取帖子列表和评论
 * - 删除操作需要JWT认证
 * - 评论关联帖子标题便于追踪
 */
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { ElMessage } from 'element-plus'
import AdminLayout from '@/components/AdminLayout.vue'

// 帖子列表数据
const posts = ref([])
// 评论数据：key为帖子ID，value为评论数组
const comments = ref({})
// 最新评论列表
const recentComments = ref([])
// 加载状态
const loading = ref(false)
// API基础地址
const API_BASE = 'http://localhost:3000/api'

/**
 * 获取JWT认证请求头
 * @returns {Object} 包含Authorization的请求头
 */
function getAuthHeader() {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

/**
 * 加载帖子列表
 * 获取所有帖子并为每个帖子加载评论
 */
async function loadPosts() {
  loading.value = true
  try {
    const res = await axios.get(`${API_BASE}/community/posts`)
    posts.value = res.data
    // 清空评论数据
    comments.value = {}
    recentComments.value = []
    
    // 为每个帖子加载评论
    for (const post of posts.value) {
      await loadComments(post.id)
    }
  } catch (error) {
    console.error('获取帖子失败:', error)
  } finally {
    loading.value = false
  }
}

/**
 * 加载指定帖子的评论
 * @param {number} postId - 帖子ID
 */
async function loadComments(postId) {
  try {
    // 使用 getPostById API 获取帖子详情和评论
    const res = await axios.get(`${API_BASE}/community/posts/${postId}`)
    if (res.data.comments) {
      comments.value[postId] = res.data.comments
      // 收集所有评论用于显示最新评论
      for (const c of res.data.comments) {
        const post = posts.value.find(p => p.id === postId)
        recentComments.value.push({
          ...c,
          postTitle: post ? post.title : '未知帖子'
        })
      }
    }
  } catch (error) {
    console.error('获取评论失败:', error)
  }
}

/**
 * 获取指定帖子的评论数量
 * @param {number} postId - 帖子ID
 * @returns {number} 评论数量
 */
function getCommentCount(postId) {
  return comments.value[postId]?.length || 0
}

/**
 * 根据分类返回对应的标签颜色类型
 * @param {string} category - 帖子分类
 * @returns {string} Element Plus标签类型
 */
function getCategoryType(category) {
  const typeMap = {
    '饮食咨询': 'success',
    '运动建议': 'primary',
    '健康常识': 'info',
    '心理健康': 'warning',
    '其他': ''
  }
  return typeMap[category] || ''
}

/**
 * 格式化时间显示
 * @param {string} time - ISO时间字符串
 * @returns {string} 格式化后的时间字符串 YYYY-MM-DD HH:mm
 */
function formatTime(time) {
  if (!time) return ''
  const date = new Date(time)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}`
}

/**
 * 删除帖子
 * @param {number} id - 帖子ID
 */
async function deletePost(id) {
  try {
    await axios.delete(`${API_BASE}/community/posts/${id}`, {
      headers: getAuthHeader()
    })
    ElMessage.success('删除成功')
    // 刷新帖子列表
    loadPosts()
  } catch (error) {
    ElMessage.error('删除失败')
  }
}

/**
 * 删除评论
 * @param {number} id - 评论ID
 */
async function deleteComment(id) {
  try {
    await axios.delete(`${API_BASE}/community/posts/comments/${id}`, {
      headers: getAuthHeader()
    })
    ElMessage.success('删除成功')
    // 刷新帖子列表和评论
    loadPosts()
  } catch (error) {
    ElMessage.error('删除失败')
  }
}

// 组件挂载时加载数据
onMounted(() => {
  loadPosts()
})
</script>

<style scoped>
/* 社区管理页面容器 */
.admin-community {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0;
  animation: fadeIn 0.4s ease;
}

/* 页面淡入动画 */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* 页面头部样式：深蓝色渐变背景 */
.page-header {
  background: linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%);
  padding: 28px 36px;
  border-radius: var(--radius-lg);
  color: #fff;
  margin-bottom: 24px;
  box-shadow: 0 8px 24px rgba(30, 58, 95, 0.2);
}

.page-header h2 {
  margin: 0;
  color: #fff;
  font-size: var(--font-size-xl);
  font-weight: 600;
}

/* 帖子列表卡片样式 */
.table-card {
  border-radius: var(--radius-lg);
  overflow: hidden;
  border: 1px solid var(--color-border-light);
  margin-bottom: 20px;
}

/* 卡片头部布局 */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header span {
  font-size: var(--font-size-base);
  font-weight: 600;
  color: var(--color-text-primary);
}

/* 内容预览样式：超出省略 */
.content-preview {
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}

/* 评论卡片样式 */
.comments-card {
  border-radius: var(--radius-lg);
  overflow: hidden;
  border: 1px solid var(--color-border-light);
}

/* 空评论状态 */
.empty-comments {
  padding: 40px 0;
}

/* 评论列表布局 */
.comments-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 单条评论样式 */
.comment-item {
  background: var(--color-bg-base);
  border-radius: var(--radius-base);
  padding: 14px 16px;
  border: 1px solid var(--color-border-light);
}

/* 评论头部布局 */
.comment-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
  font-size: var(--font-size-sm);
}

/* 评论作者样式 */
.comment-author {
  font-weight: 600;
  color: var(--color-primary);
}

/* 所属帖子样式 */
.comment-post {
  color: var(--color-text-secondary);
}

/* 评论时间样式 */
.comment-time {
  color: var(--color-text-secondary);
  margin-left: auto;
}

/* 评论内容样式 */
.comment-content {
  color: var(--color-text-regular);
  font-size: var(--font-size-base);
  line-height: 1.6;
  margin-bottom: 10px;
  padding: 10px;
  background: var(--color-bg-white);
  border-radius: var(--radius-base);
}

/* 评论操作区域 */
.comment-actions {
  display: flex;
  justify-content: flex-end;
}

/* 移动端响应式布局 */
@media (max-width: 768px) {
  .admin-community {
    padding: 0;
  }
}
</style>
