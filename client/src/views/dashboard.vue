<template>
  <!-- 仪表盘主容器 -->
  <div class="dashboard-container">
    <!-- 欢迎区域：显示用户名和系统描述 -->
    <div class="welcome-section">
      <h3>欢迎你，{{username}}</h3>
      <p>健康管理系统为您提供全方位的健康数据管理服务</p>
    </div>

    <!-- 功能模块入口卡片区 -->
    <div class="stats-section">
      <h4>系统概览</h4>
      <!-- 四个主要功能模块卡片：健康记录、运动计划、饮食管理、个人中心 -->
      <div class="stats-cards">
        <!-- 健康记录卡片 -->
        <el-card class="stat-card">
          <div class="stat-icon health-icon">
            <el-icon><Document /></el-icon>
          </div>
          <div class="stat-content">
            <h5>健康记录</h5>
            <p>管理您的健康数据</p>
          </div>
        </el-card>
        <!-- 运动计划卡片 -->
        <el-card class="stat-card">
          <div class="stat-icon exercise-icon">
            <el-icon><Timer /></el-icon>
          </div>
          <div class="stat-content">
            <h5>运动计划</h5>
            <p>追踪您的运动情况</p>
          </div>
        </el-card>
        <!-- 饮食管理卡片 -->
        <el-card class="stat-card">
          <div class="stat-icon diet-icon">
            <el-icon><Food /></el-icon>
          </div>
          <div class="stat-content">
            <h5>饮食管理</h5>
            <p>监控您的饮食摄入</p>
          </div>
        </el-card>
        <!-- 个人中心卡片 -->
        <el-card class="stat-card">
          <div class="stat-icon profile-icon">
            <el-icon><UserFilled /></el-icon>
          </div>
          <div class="stat-content">
            <h5>个人中心</h5>
            <p>管理您的账户信息</p>
          </div>
        </el-card>
      </div>
    </div>

    <!-- 成就勋章馆区域 -->
    <div class="achievement-section">
      <h4>成就勋章馆</h4>
      <!-- 当前积分显示 -->
      <div class="achievement-info">
        <span>当前积分：{{ currentScore }}</span>
      </div>

      <!-- 勋章卡片网格布局 -->
      <el-row :gutter="20">
        <el-col :xs="24" :sm="12" :md="8" v-for="achievement in achievements" :key="achievement.id">
          <!-- 勋章卡片：点击可查看详情 -->
          <div
            class="achievement-card"
            :class="{ 'achievement-locked': currentScore < achievement.score }"
            @click="showAchievementDetail(achievement)"
          >
            <!-- 勋章图标：根据等级显示不同颜色 -->
            <div class="achievement-icon" :class="achievement.iconClass">
              <el-icon :size="50"><Trophy /></el-icon>
            </div>
            <!-- 勋章名称 -->
            <div class="achievement-name">{{ achievement.name }}</div>
            <!-- 解锁状态提示 -->
            <div class="achievement-score">
              <span v-if="currentScore >= achievement.score" class="unlocked">已解锁</span>
              <span v-else class="locked">还差 {{ achievement.score - currentScore }} 积分解锁</span>
            </div>
            <!-- 进度条显示 -->
            <div class="achievement-progress">
              <el-progress
                :percentage="getProgressPercentage(achievement.score)"
                :stroke-width="6"
                :color="getProgressColor(achievement.score)"
                :show-text="false"
              />
              <!-- 进度信息：当前积分/目标积分 + 鼓励文案 -->
              <div class="progress-info">
                <span class="progress-text">{{ currentScore }} / {{ achievement.score }}</span>
                <span class="progress-tip" :class="{ 'tip-green': currentScore >= achievement.score }">
                  {{ getEncourageText(achievement.score) }}
                </span>
              </div>
            </div>
          </div>
        </el-col>
      </el-row>
    </div>

    <!-- 勋章详情对话框 -->
    <el-dialog v-model="dialogVisible" :title="selectedAchievement?.name" width="400px" center>
      <div class="achievement-detail" v-if="selectedAchievement">
        <!-- 详情页图标 -->
        <div class="detail-icon" :class="selectedAchievement.iconClass">
          <el-icon :size="80"><Trophy /></el-icon>
        </div>
        <!-- 详情内容 -->
        <div class="detail-content">
          <!-- 勋章描述 -->
          <p class="detail-desc">{{ selectedAchievement.description }}</p>
          <!-- 解锁条件 -->
          <p class="detail-requirement">解锁条件：{{ selectedAchievement.score }} 积分</p>
          <!-- 当前状态 -->
          <p class="detail-status" :class="currentScore >= selectedAchievement.score ? 'status-unlocked' : 'status-locked'">
            {{ currentScore >= selectedAchievement.score ? '已解锁' : '未解锁' }}
          </p>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
/**
 * 用户仪表盘首页组件
 *
 * 功能说明：
 * - 作为用户登录后的首页，展示个人信息和系统功能入口
 * - 显示用户当前健康积分和成就勋章进度
 * - 提供四个主要功能模块的快速入口
 *
 * 实现逻辑：
 * - 页面加载时从本地存储获取用户名
 * - 调用API获取用户当前积分
 * - 勋章解锁状态根据积分实时计算
 * - 点击勋章卡片显示详情弹窗
 */
import { ref, onMounted } from 'vue'
import { Document, Timer, Food, UserFilled, Trophy } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'

// 当前登录用户名，默认"游客"（未登录状态）
const username = ref('游客')
// 用户当前健康积分
const currentScore = ref(0)
// 勋章详情对话框显示状态
const dialogVisible = ref(false)
// 当前选中的勋章详情
const selectedAchievement = ref(null)

// 勋章定义数据：id、名称、所需积分、图标样式、描述
const achievements = [
  {
    id: 1,
    name: '初出茅庐',
    score: 50,
    iconClass: 'bronze',
    description: '恭喜你获得了第一枚勋章！这代表你已经踏上了健康管理的道路。继续保持良好的习惯，迈向更健康的生活！'
  },
  {
    id: 2,
    name: '坚持不懈',
    score: 100,
    iconClass: 'silver',
    description: '能够坚持积累100积分，说明你已经养成了持续健康管理的习惯。这是非常可贵的品质，健康生活需要的就是坚持！'
  },
  {
    id: 3,
    name: '健康达人',
    score: 1000,
    iconClass: 'gold',
    description: '1000积分的成就令人惊叹！你已经成为真正的健康达人了。你的坚持和努力为自己和家人树立了最好的榜样！'
  }
]

// 从本地存储恢复用户登录信息
const userStr = localStorage.getItem('user')
if (userStr) {
  const user = JSON.parse(userStr)
  username.value = user.username || '游客'
}

/**
 * 获取用户当前积分
 * 调用API查询用户总积分
 */
async function fetchScore() {
  try {
    const res = await axios.get('http://localhost:3000/user/score', {
      params: { username: username.value }
    })
    currentScore.value = res.data.totalScore || 0
  } catch (error) {
    console.error('获取积分失败:', error)
  }
}

/**
 * 点击勋章卡片显示详情
 * 已解锁勋章可查看详情，未解锁则提示用户继续努力
 * @param {Object} achievement - 被点击的勋章对象
 */
function showAchievementDetail(achievement) {
  if (currentScore.value >= achievement.score) {
    selectedAchievement.value = achievement
    dialogVisible.value = true
  } else {
    ElMessage.warning('该勋章尚未解锁，继续努力吧！')
  }
}

/**
 * 计算解锁进度百分比
 * @param {number} targetScore - 勋章解锁所需积分
 * @returns {number} 进度百分比（0-100）
 */
function getProgressPercentage(targetScore) {
  if (currentScore.value >= targetScore) return 100
  return Math.round((currentScore.value / targetScore) * 100)
}

/**
 * 根据进度返回进度条颜色
 * 0-33%灰色，33-66%蓝色，66-100%绿色
 * @param {number} targetScore - 勋章解锁所需积分
 * @returns {string} 进度条颜色值
 */
function getProgressColor(targetScore) {
  const percentage = (currentScore.value / targetScore) * 100
  if (percentage < 33) return '#909399'
  if (percentage < 66) return '#409eff'
  return '#67c23a'
}

/**
 * 根据进度返回鼓励文案
 * 已解锁显示"已达成，待领取"，未解锁显示预计解锁时间
 * @param {number} targetScore - 勋章解锁所需积分
 * @returns {string} 鼓励文案
 */
function getEncourageText(targetScore) {
  if (currentScore.value >= targetScore) return '已达成，待领取'
  const remaining = targetScore - currentScore.value
  const days = Math.ceil(remaining / 10)
  return `再坚持 ${days} 天即可解锁`
}

// 组件挂载时获取用户积分
onMounted(() => {
  fetchScore()
})
</script>

<style scoped>
/* 仪表盘主容器，最大宽度1200px居中 */
.dashboard-container {
  max-width: 1200px;
  margin: 0 auto;
  animation: fadeIn 0.4s ease;
}

/* 页面淡入动画 */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* 欢迎区域样式：蓝色渐变背景 */
.welcome-section {
  margin-bottom: 32px;
  padding: 24px;
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  border-radius: var(--radius-lg);
  color: #fff;
  box-shadow: 0 8px 24px rgba(59, 130, 246, 0.25);
}

.welcome-section h3 {
  font-size: var(--font-size-2xl);
  font-weight: 600;
  margin-bottom: 8px;
  color: #fff;
}

.welcome-section p {
  font-size: var(--font-size-base);
  color: rgba(255, 255, 255, 0.9);
  margin: 0;
}

/* 功能模块区域 */
.stats-section {
  margin-bottom: 32px;
}

.stats-section h4 {
  font-size: var(--font-size-lg);
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: 16px;
}

/* 功能卡片网格布局：自适应列数 */
.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
}

/* 功能卡片样式 */
.stat-card {
  display: flex;
  align-items: center;
  padding: 20px 24px;
  border-radius: var(--radius-md);
  transition: all var(--transition-base);
  cursor: pointer;
  background: var(--color-bg-white);
  border: 1px solid var(--color-border-light);
}

/* 功能卡片悬停效果：上浮并显示阴影 */
.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-md);
  border-color: var(--color-primary);
}

/* 功能图标容器样式 */
.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
  font-size: 24px;
  flex-shrink: 0;
}

/* 健康记录图标：蓝色系 */
.health-icon {
  background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
  color: #3b82f6;
}

/* 运动计划图标：绿色系 */
.exercise-icon {
  background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
  color: #10b981;
}

/* 饮食管理图标：橙色系 */
.diet-icon {
  background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
  color: #f59e0b;
}

/* 个人中心图标：紫色系 */
.profile-icon {
  background: linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%);
  color: #8b5cf6;
}

/* 功能卡片标题 */
.stat-content h5 {
  font-size: var(--font-size-base);
  font-weight: 600;
  color: var(--color-text-primary);
  margin: 0 0 4px 0;
}

/* 功能卡片描述 */
.stat-content p {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin: 0;
}

/* 成就勋章区域 */
.achievement-section {
  margin-top: 32px;
}

.achievement-section h4 {
  font-size: var(--font-size-lg);
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: 16px;
}

/* 积分显示区域 */
.achievement-info {
  margin-bottom: 20px;
  font-size: var(--font-size-base);
  color: var(--color-text-secondary);
  padding: 12px 16px;
  background: var(--color-primary-bg);
  border-radius: var(--radius-base);
  display: inline-block;
}

/* 勋章卡片样式 */
.achievement-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: var(--radius-lg);
  padding: 28px 20px;
  text-align: center;
  color: #fff;
  cursor: pointer;
  transition: all var(--transition-base);
  margin-bottom: 20px;
  position: relative;
  overflow: hidden;
}

/* 勋章卡片伪元素：光晕效果 */
.achievement-card::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 60%);
  opacity: 0;
  transition: opacity var(--transition-base);
}

/* 勋章卡片悬停效果 */
.achievement-card:hover {
  transform: translateY(-6px) scale(1.02);
  box-shadow: 0 20px 40px rgba(102, 126, 234, 0.35);
}

.achievement-card:hover::before {
  opacity: 1;
}

/* 未解锁勋章卡片样式：灰色调 */
.achievement-card.achievement-locked {
  background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%);
}

.achievement-card.achievement-locked:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.15);
}

/* 勋章图标样式 */
.achievement-icon {
  margin-bottom: 12px;
  position: relative;
  z-index: 1;
}

/* 铜牌勋章颜色 */
.achievement-icon.bronze {
  color: #cd7f32;
}

/* 银牌勋章颜色 */
.achievement-icon.silver {
  color: #c0c0c0;
}

/* 金牌勋章颜色 */
.achievement-icon.gold {
  color: #ffd700;
}

/* 未解锁勋章图标灰显 */
.achievement-locked .achievement-icon {
  filter: grayscale(1);
  color: #9ca3af !important;
}

/* 勋章名称 */
.achievement-name {
  font-size: var(--font-size-lg);
  font-weight: 600;
  margin-bottom: 8px;
  position: relative;
  z-index: 1;
}

/* 勋章积分信息 */
.achievement-score {
  font-size: var(--font-size-xs);
  position: relative;
  z-index: 1;
}

.achievement-score .unlocked {
  color: #34d399;
  font-weight: 600;
}

.achievement-score .locked {
  color: rgba(255, 255, 255, 0.7);
}

/* 进度条容器 */
.achievement-progress {
  margin-top: 16px;
  position: relative;
  z-index: 1;
}

/* 进度信息行 */
.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
  font-size: var(--font-size-xs);
}

.progress-text {
  color: #fff;
  font-weight: 600;
}

.progress-tip {
  color: rgba(255, 255, 255, 0.8);
}

.progress-tip.tip-green {
  color: #34d399;
  font-weight: 600;
}

/* 勋章详情对话框内容 */
.achievement-detail {
  text-align: center;
  padding: 24px 0;
}

.detail-icon {
  margin-bottom: 20px;
}

/* 详情页勋章颜色 */
.detail-icon.bronze {
  color: #cd7f32;
}

.detail-icon.silver {
  color: #c0c0c0;
}

.detail-icon.gold {
  color: #ffd700;
}

.detail-content p {
  margin: 12px 0;
  color: var(--color-text-regular);
  line-height: 1.6;
}

.detail-requirement {
  font-weight: 600;
  color: var(--color-text-primary);
}

.detail-status {
  font-size: var(--font-size-lg);
  font-weight: 600;
}

.status-unlocked {
  color: var(--color-success);
}

.status-locked {
  color: var(--color-text-secondary);
}

/* 移动端响应式布局 */
@media (max-width: 768px) {
  .stats-cards {
    grid-template-columns: 1fr;
  }

  .welcome-section {
    padding: 20px;
  }

  .welcome-section h3 {
    font-size: var(--font-size-xl);
  }
}
</style>
