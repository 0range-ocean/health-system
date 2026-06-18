<template>
  <!-- 每日打卡页面主容器 -->
  <div class="clock-in-container">
    <!-- 标签页切换：当日打卡/打卡历史/连续打卡/积分明细 -->
    <el-tabs v-model="activeTab" type="border-card">
      <!-- 当日打卡Tab -->
      <el-tab-pane label="当日打卡" name="today">
        <el-card class="clock-in-card">
          <template #header>
            <div class="card-header">
              <span>今日打卡</span>
              <span class="date">{{ today }}</span>
            </div>
          </template>

          <!-- 未打卡时显示打卡状态和规则 -->
          <div class="clock-in-status" v-if="!isClockedIn">
            <!-- 运动记录状态 -->
            <div class="status-item">
              <span class="status-label">运动记录:</span>
              <span class="status-value" :class="{ 'status-success': hasExercise }">
                {{ hasExercise ? '已完成' : '未完成' }}
              </span>
            </div>
            <!-- 饮食记录状态 -->
            <div class="status-item">
              <span class="status-label">饮食记录:</span>
              <span class="status-value" :class="{ 'status-success': hasDiet }">
                {{ hasDiet ? '已完成' : '未完成' }}
              </span>
            </div>
            <!-- 打卡规则说明 -->
            <div class="clock-in-tips">
              <p>💡 打卡规则：</p>
              <p>• 同一天必须同时存在当日运动记录和饮食记录</p>
              <p>• 每天只能打卡一次，禁止重复打卡</p>
              <p>• 打卡成功后自动发放10积分</p>
            </div>
            <!-- 打卡按钮：运动和饮食都完成才能打卡 -->
            <el-button
              type="primary"
              @click="clockIn"
              :disabled="!canClockIn"
              :loading="clockInLoading"
            >
              {{ clockInLoading ? '打卡中...' : '立即打卡' }}
            </el-button>
          </div>

          <!-- 已打卡时显示打卡成功信息 -->
          <div class="clocked-in" v-else>
            <el-icon class="success-icon"><Check /></el-icon>
            <h3>今日已打卡</h3>
            <p>获得积分：10分</p>
            <p>连续打卡：{{ streak }}天</p>
          </div>
        </el-card>
      </el-tab-pane>

      <!-- 打卡历史Tab -->
      <el-tab-pane label="打卡历史" name="history">
        <el-card class="history-card">
          <template #header>
            <div class="card-header">
              <span>打卡历史记录</span>
            </div>
          </template>

          <el-table :data="historyData" style="width: 100%">
            <!-- 打卡日期 -->
            <el-table-column prop="clock_date" label="打卡日期">
              <template #default="scope">
                {{ formatDate(scope.row.clock_date) }}
              </template>
            </el-table-column>
            <!-- 打卡状态 -->
            <el-table-column prop="is_finish" label="状态">
              <template #default="scope">
                <el-tag type="success" v-if="scope.row.is_finish">已完成</el-tag>
                <el-tag type="info" v-else>未完成</el-tag>
              </template>
            </el-table-column>
            <!-- 创建时间 -->
            <el-table-column prop="created_at" label="创建时间">
              <template #default="scope">
                {{ formatDate(scope.row.created_at) }}
              </template>
            </el-table-column>
          </el-table>

          <!-- 无数据时显示空状态 -->
          <div v-if="historyData.length === 0" class="empty-data">
            <el-empty description="暂无打卡记录" />
          </div>
        </el-card>
      </el-tab-pane>

      <!-- 连续打卡统计Tab -->
      <el-tab-pane label="连续打卡统计" name="streak">
        <el-card class="streak-card">
          <template #header>
            <div class="card-header">
              <span>连续打卡统计</span>
            </div>
          </template>

          <div class="streak-info">
            <!-- 连续打卡天数大数字展示 -->
            <div class="streak-number">
              <span class="number">{{ streak }}</span>
              <span class="unit">天</span>
            </div>
            <div class="streak-label">当前连续打卡</div>
            <!-- 激励文案 -->
            <div class="streak-tips">
              <p>🎉 坚持打卡，养成健康好习惯！</p>
              <p>🔥 连续打卡30天可获得额外奖励</p>
            </div>
          </div>
        </el-card>
      </el-tab-pane>

      <!-- 个人积分明细Tab -->
      <el-tab-pane label="个人积分明细" name="score">
        <el-card class="score-card">
          <template #header>
            <div class="card-header">
              <span>个人积分明细</span>
              <span class="total-score">总积分：{{ totalScore }}</span>
            </div>
          </template>

          <el-table :data="scoreData" style="width: 100%">
            <!-- 积分变化数量 -->
            <el-table-column prop="score" label="积分" />
            <!-- 积分来源说明 -->
            <el-table-column prop="source" label="来源" />
            <!-- 获取时间 -->
            <el-table-column prop="created_at" label="获取时间">
              <template #default="scope">
                {{ formatDate(scope.row.created_at) }}
              </template>
            </el-table-column>
          </el-table>

          <!-- 无数据时显示空状态 -->
          <div v-if="scoreData.length === 0" class="empty-data">
            <el-empty description="暂无积分记录" />
          </div>
        </el-card>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
/**
 * 每日打卡页面组件
 *
 * 功能说明：
 * - 提供每日健康打卡功能，只有当天有运动和饮食记录才能打卡
 * - 打卡成功后获得10健康积分
 * - 展示打卡历史、连续打卡天数、积分明细
 *
 * 实现逻辑：
 * - 打卡条件检查：当天必须有运动记录 AND 饮食记录 AND 未打过卡
 * - 调用后端API执行打卡，自动发放积分
 * - 连续打卡天数从今天往前计算连续的自然天数
 */
import { ref, computed, onMounted } from 'vue'
import { Check, Timer } from '@element-plus/icons-vue'
import axios from 'axios'

// 当前激活的标签页
const activeTab = ref('today')
// 今日日期字符串
const today = ref('')
// 是否已打卡
const isClockedIn = ref(false)
// 是否有今日运动记录
const hasExercise = ref(false)
// 是否有今日饮食记录
const hasDiet = ref(false)
// 打卡按钮加载状态
const clockInLoading = ref(false)
// 连续打卡天数
const streak = ref(0)
// 总积分
const totalScore = ref(0)
// 打卡历史记录
const historyData = ref([])
// 积分明细记录
const scoreData = ref([])

// API基础地址
const API_BASE = 'http://localhost:3000'
// 当前登录用户名
const username = localStorage.getItem('username') || ''
// 用户ID
let userId = ref(null)

/**
 * 获取当前用户ID
 * @returns {number|null} 用户ID
 */
async function getCurrentUserId() {
  try {
    const res = await axios.get(`${API_BASE}/users/${username}`)
    userId.value = res.data.id
    return res.data.id
  } catch (error) {
    console.error('获取用户ID失败:', error)
    return null
  }
}

// 是否可以打卡：必须有运动+饮食+未打卡
const canClockIn = computed(() => {
  return hasExercise.value && hasDiet.value && !isClockedIn.value
})

/**
 * 格式化日期为 YYYY-MM-DD
 * @param {string} date - ISO日期字符串
 * @returns {string} 格式化后的日期字符串
 */
function formatDate(date) {
  const d = new Date(date)
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0')
}

/**
 * 检查今天是否已经打卡
 */
async function checkTodayClockIn() {
  try {
    const res = await axios.get(`${API_BASE}/clock-in/history`, {
      params: { username }
    })
    const todayStr = formatDate(new Date())
    // 查找今天是否有打卡记录
    const todayRecord = res.data.find(item => item.clock_date === todayStr)
    isClockedIn.value = !!todayRecord
  } catch (error) {
    console.error('检查打卡状态失败:', error)
  }
}

/**
 * 检查今天是否有运动记录
 */
async function checkTodayExercise() {
  try {
    const res = await axios.get(`${API_BASE}/exercises`)
    const todayStr = formatDate(new Date())
    // 查找当前用户今天的运动记录
    const todayExercise = res.data.find(item =>
      item.user_id == userId.value && formatDate(item.date) === todayStr
    )
    hasExercise.value = !!todayExercise
  } catch (error) {
    console.error('检查运动记录失败:', error)
  }
}

/**
 * 检查今天是否有饮食记录
 */
async function checkTodayDiet() {
  try {
    const res = await axios.get(`${API_BASE}/diets`)
    const todayStr = formatDate(new Date())
    // 查找当前用户今天的饮食记录
    const todayDiet = res.data.find(item =>
      item.user_id == userId.value && formatDate(item.date) === todayStr
    )
    hasDiet.value = !!todayDiet
  } catch (error) {
    console.error('检查饮食记录失败:', error)
  }
}

/**
 * 获取连续打卡天数
 */
async function getStreak() {
  try {
    console.log('获取连续打卡，传递的用户名:', username)
    const res = await axios.get(`${API_BASE}/clock-in/streak`, {
      params: { username }
    })
    streak.value = res.data.streak
  } catch (error) {
    console.error('获取连续打卡天数失败:', error)
  }
}

/**
 * 获取总积分
 */
async function getTotalScore() {
  try {
    const res = await axios.get(`${API_BASE}/user/score`, {
      params: { username }
    })
    totalScore.value = res.data.totalScore
  } catch (error) {
    console.error('获取总积分失败:', error)
  }
}

/**
 * 获取打卡历史记录
 */
async function getHistory() {
  try {
    const res = await axios.get(`${API_BASE}/clock-in/history`, {
      params: { username }
    })
    historyData.value = res.data
  } catch (error) {
    console.error('获取打卡历史失败:', error)
  }
}

/**
 * 获取积分明细记录
 */
async function getScoreRecords() {
  try {
    const res = await axios.get(`${API_BASE}/score-records`, {
      params: { username }
    })
    scoreData.value = res.data
  } catch (error) {
    console.error('获取积分明细失败:', error)
  }
}

/**
 * 执行打卡操作
 * 成功后刷新所有相关数据
 */
async function clockIn() {
  if (!canClockIn.value) return

  clockInLoading.value = true
  try {
    const res = await axios.post(`${API_BASE}/clock-in`, {
      username
    })

    // 刷新打卡状态和相关数据
    await checkTodayClockIn()
    await getStreak()
    await getTotalScore()
    await getScoreRecords()

    // 显示成功消息
    alert(res.data.message)
  } catch (error) {
    const message = error?.response?.data?.message || '打卡失败，请稍后重试'
    alert(message)
  } finally {
    clockInLoading.value = false
  }
}

// 组件挂载时初始化数据
onMounted(async () => {
  // 设置今日日期
  today.value = formatDate(new Date())

  // 先获取用户ID
  await getCurrentUserId()

  // 初始化所有数据
  checkTodayClockIn()
  checkTodayExercise()
  checkTodayDiet()
  getStreak()
  getTotalScore()
  getHistory()
  getScoreRecords()
})
</script>

<style scoped>
/* 打卡页面主容器 */
.clock-in-container {
  max-width: 1200px;
  margin: 0 auto;
  animation: fadeIn 0.4s ease;
}

/* 页面淡入动画 */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header .date {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.card-header .total-score {
  font-size: var(--font-size-sm);
  color: var(--color-primary);
  font-weight: 600;
}

/* 打卡状态区域 */
.clock-in-status {
  padding: 24px 0;
}

/* 状态项样式 */
.status-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding: 14px 16px;
  background: var(--color-bg-white);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border-light);
  transition: all var(--transition-fast);
}

.status-item:hover {
  border-color: var(--color-primary);
}

.status-label {
  font-size: var(--font-size-base);
  color: var(--color-text-regular);
  font-weight: 500;
}

.status-value {
  font-size: var(--font-size-base);
  font-weight: 600;
}

/* 已完成状态：绿色 */
.status-success {
  color: var(--color-success);
}

/* 打卡提示区域 */
.clock-in-tips {
  margin: 24px 0;
  padding: 16px;
  background: var(--color-primary-bg);
  border-left: 4px solid var(--color-primary);
  border-radius: var(--radius-base);
}

.clock-in-tips p {
  margin: 6px 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-regular);
}

/* 已打卡成功状态展示 */
.clocked-in {
  text-align: center;
  padding: 48px 0;
}

.success-icon {
  font-size: 56px;
  color: var(--color-success);
  margin-bottom: 20px;
}

.clocked-in h3 {
  font-size: var(--font-size-xl);
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: 12px;
}

.clocked-in p {
  font-size: var(--font-size-base);
  color: var(--color-text-secondary);
  margin: 8px 0;
}

/* 连续打卡统计展示 */
.streak-info {
  text-align: center;
  padding: 48px 0;
}

.streak-number {
  display: flex;
  align-items: baseline;
  justify-content: center;
  margin-bottom: 16px;
}

/* 天数大数字样式 */
.streak-number .number {
  font-size: 56px;
  font-weight: 700;
  color: var(--color-primary);
}

.streak-number .unit {
  font-size: var(--font-size-2xl);
  color: var(--color-text-secondary);
  margin-left: 12px;
}

.streak-label {
  font-size: var(--font-size-lg);
  color: var(--color-text-primary);
  font-weight: 500;
  margin-bottom: 24px;
}

.streak-tips {
  margin-top: 32px;
}

.streak-tips p {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin: 10px 0;
}

/* 空数据状态 */
.empty-data {
  padding: 48px 0;
}

/* 移动端响应式布局 */
@media (max-width: 768px) {
  .clock-in-container {
    padding: 0;
  }

  .status-item {
    flex-direction: column;
    align-items: flex-start;
  }

  .status-value {
    margin-top: 6px;
  }
}
</style>
