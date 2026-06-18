<template>
  <!-- 健康预警管理页面：使用管理员布局组件 -->
  <AdminLayout>
    <div class="content-wrapper">
      <!-- 页面头部：标题和当前时间 -->
      <div class="welcome-banner">
        <div class="banner-content">
          <h2>全员健康数据统计看板</h2>
          <p>实时监控系统健康状态，全面掌握用户健康趋势</p>
        </div>
        <!-- 当前时间显示 -->
        <div class="banner-time">{{ currentDate }}</div>
      </div>

      <!-- 统计数据卡片行：4个核心指标 -->
      <el-row :gutter="20" class="stat-cards-row">
        <el-col :span="6">
          <!-- 用户总数卡片 -->
          <div class="stat-card stat-users">
            <div class="stat-icon-wrapper">
              <el-icon class="stat-icon"><User /></el-icon>
            </div>
            <div class="stat-info">
              <span class="stat-value">{{ statsData.totalUsers }}</span>
              <span class="stat-label">用户总数</span>
            </div>
          </div>
        </el-col>
        <el-col :span="6">
          <!-- 管理员数量卡片 -->
          <div class="stat-card stat-admins">
            <div class="stat-icon-wrapper">
              <el-icon class="stat-icon"><Setting /></el-icon>
            </div>
            <div class="stat-info">
              <span class="stat-value">{{ statsData.adminCount }}</span>
              <span class="stat-label">管理员数量</span>
            </div>
          </div>
        </el-col>
        <el-col :span="6">
          <!-- 今日打卡数卡片 -->
          <div class="stat-card stat-checkins">
            <div class="stat-icon-wrapper">
              <el-icon class="stat-icon"><TrendCharts /></el-icon>
            </div>
            <div class="stat-info">
              <span class="stat-value">{{ statsData.todayCheckins }}</span>
              <span class="stat-label">今日打卡数</span>
            </div>
          </div>
        </el-col>
      </el-row>

      <!-- 图表区域行：趋势图和饼图 -->
      <el-row :gutter="20" class="charts-row">
        <el-col :span="14">
          <!-- 近7天健康数据录入趋势折线图 -->
          <el-card class="chart-card" shadow="hover">
            <template #header>
              <div class="card-header">
                <span class="card-title">近7天健康数据录入趋势</span>
                <el-tag type="info" size="small">系统概览</el-tag>
              </div>
            </template>
            <div ref="lineChartRef" class="chart-container"></div>
          </el-card>
        </el-col>
        <el-col :span="10">
          <!-- 全员BMI健康等级分布饼图 -->
          <el-card class="chart-card" shadow="hover">
            <template #header>
              <div class="card-header">
                <span class="card-title">全员BMI健康等级分布</span>
                <el-tag type="info" size="small">健康分析</el-tag>
              </div>
            </template>
            <div ref="pieChartRef" class="chart-container"></div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 异常预警列表卡片 -->
      <el-card class="warning-list-card" shadow="hover">
        <template #header>
          <div class="card-header">
            <span class="card-title">最近异常预警</span>
            <!-- 刷新按钮 -->
            <el-button type="primary" text @click="handleRefresh">
              <el-icon><Refresh /></el-icon> 刷新
            </el-button>
          </div>
        </template>
        <!-- 预警时间线列表 -->
        <div class="warning-timeline" v-if="recentWarnings.length > 0">
          <div
            v-for="(warning, index) in recentWarnings"
            :key="index"
            class="timeline-item"
            @click="openIntervention(warning)"
          >
            <!-- 预警指示器：危险红色/警告黄色 -->
            <div class="timeline-indicator" :class="warning.level"></div>
            <!-- 预警详情内容 -->
            <div class="timeline-content">
              <div class="timeline-header">
                <span class="timeline-user">{{ warning.username }}</span>
                <el-tag :type="warning.level === 'danger' ? 'danger' : 'warning'" size="small">
                  {{ warning.bmiStatus }}
                </el-tag>
              </div>
              <div class="timeline-desc">{{ warning.description }}</div>
              <div class="timeline-time">{{ warning.time }}</div>
            </div>
            <!-- 处理按钮 -->
            <el-button type="primary" size="small" plain>
              <el-icon><Promotion /></el-icon> 处理
            </el-button>
          </div>
        </div>
        <!-- 无预警时显示空状态 -->
        <div v-else class="empty-state">
          <el-icon :size="48" color="#dcdfe6"><CircleCheck /></el-icon>
          <p>暂无异常预警</p>
        </div>
      </el-card>
    </div>

    <!-- 发送干预建议对话框 -->
    <el-dialog
      v-model="dialogVisible"
      title="发送干预建议"
      width="520px"
      :close-on-click-modal="false"
      class="advice-dialog"
    >
      <!-- 对话框头部：用户信息 -->
      <div class="dialog-header">
        <el-avatar :size="48" :style="{ backgroundColor: '#409eff' }">
          {{ currentUser?.charAt(0).toUpperCase() }}
        </el-avatar>
        <div class="dialog-header-info">
          <span class="dialog-title">向 <strong>{{ currentUser }}</strong> 发送建议</span>
          <span class="dialog-subtitle">选择合适的健康干预方案</span>
        </div>
      </div>
      <!-- 建议表单 -->
      <el-form :model="adviceForm" class="advice-form">
        <!-- 建议类型选择：饮食/运动 -->
        <el-form-item label="建议类型">
          <el-radio-group v-model="adviceForm.type" class="type-group">
            <el-radio label="diet">
              <span class="radio-label"><el-icon><Food /></el-icon> 饮食建议</span>
            </el-radio>
            <el-radio label="exercise">
              <span class="radio-label"><el-icon><Timer /></el-icon> 运动建议</span>
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <!-- 建议模板选择 -->
        <el-form-item label="选择模板">
          <el-select
            v-model="adviceForm.content"
            placeholder="请选择建议模板"
            style="width: 100%"
            clearable
          >
            <el-option
              v-for="item in filteredTemplates"
              :key="item.value"
              :label="item.label"
              :value="item.value"
              :disabled="item.type !== adviceForm.type"
            />
          </el-select>
        </el-form-item>
        <!-- 建议内容预览 -->
        <div class="preview-box" v-if="adviceForm.content">
          <p class="preview-label">建议预览：</p>
          <p class="preview-content">{{ adviceForm.content }}</p>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="sendAdvice" :disabled="!adviceForm.content">
          <el-icon><Promotion /></el-icon> 确认发送
        </el-button>
      </template>
    </el-dialog>
  </AdminLayout>
</template>

<script setup>
/**
 * 管理员健康预警页面组件
 *
 * 功能说明：
 * - 展示系统健康数据统计看板
 * - 显示用户BMI分布和健康趋势图表
 * - 列出BMI异常用户，支持发送干预建议
 *
 * 实现逻辑：
 * - 调用多个后端API获取统计数据、图表数据、预警列表
 * - 使用ECharts渲染折线图和饼图
 * - 点击预警项可发送饮食或运动建议给用户
 */
import { ref, computed, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import { User, Refresh, Promotion, Food, Timer, CircleCheck, Setting, TrendCharts } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'
import AdminLayout from '@/components/AdminLayout.vue'

// 图表DOM引用和实例
const lineChartRef = ref(null)
const pieChartRef = ref(null)
let lineChart = null
let pieChart = null

// 计算当前日期时间
const currentDate = computed(() => {
  const now = new Date()
  return now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日 ' +
    now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0')
})

// API基础地址
const API_BASE = 'http://localhost:3000'
// 干预建议对话框显示状态
const dialogVisible = ref(false)
// 当前选中发送建议的用户名和ID
const currentUser = ref('')
const currentUserId = ref(null)

// 统计数据对象
const statsData = ref({
  totalUsers: 0,
  adminCount: 0,
  todayCheckins: 0
})

// 最近预警列表
const recentWarnings = ref([])

// 干预建议表单数据
const adviceForm = ref({
  type: 'diet',
  content: ''
})

// 饮食建议模板列表
const dietTemplates = [
  { type: 'diet', label: '减少高热量食物摄入，增加蔬菜水果比例', value: '减少高热量食物摄入，增加蔬菜水果比例' },
  { type: 'diet', label: '控制每日摄入热量在1800千卡以内', value: '控制每日摄入热量在1800千卡以内' },
  { type: 'diet', label: '避免油炸食品和甜饮料', value: '避免油炸食品和甜饮料' },
  { type: 'diet', label: '早餐要吃好，晚餐要吃少', value: '早餐要吃好，晚餐要吃少' },
  { type: 'diet', label: '多喝水，饭前喝汤有助于控制食欲', value: '多喝水，饭前喝汤有助于控制食欲' }
]

// 运动建议模板列表
const exerciseTemplates = [
  { type: 'exercise', label: '建议每天快走30分钟以上', value: '建议每天快走30分钟以上' },
  { type: 'exercise', label: '每周进行3-5次有氧运动，如跑步、游泳', value: '每周进行3-5次有氧运动，如跑步、游泳' },
  { type: 'exercise', label: '增加力量训练，提高基础代谢率', value: '增加力量训练，提高基础代谢率' },
  { type: 'exercise', label: '运动前后要做好热身和拉伸', value: '运动前后要做好热身和拉伸' },
  { type: 'exercise', label: '避免久坐，每小时起身活动5分钟', value: '避免久坐，每小时起身活动5分钟' }
]

// 合并所有建议模板
const adviceTemplates = computed(() => {
  return [...dietTemplates, ...exerciseTemplates]
})

// 根据当前选择的类型过滤模板
const filteredTemplates = computed(() => {
  return adviceTemplates.value.filter(t => t.type === adviceForm.value.type)
})

/**
 * 初始化健康数据趋势折线图
 * @param {string[]} dates - 近7天日期数组
 * @param {number[]} dietData - 每日饮食记录数
 * @param {number[]} exerciseData - 每日运动记录数
 */
function initLineChart(dates, dietData, exerciseData) {
  if (!lineChartRef.value) return
  if (!lineChart) {
    lineChart = echarts.init(lineChartRef.value)
  }

  // ECharts配置
  const option = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      borderColor: '#e4e7ed',
      borderWidth: 1,
      textStyle: { color: '#303133' },
      axisPointer: {
        type: 'cross',
        crossStyle: { color: '#999' }
      }
    },
    legend: {
      data: ['饮食记录', '运动记录'],
      bottom: 0,
      textStyle: { color: '#606266' }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: dates,
      axisLine: { lineStyle: { color: '#e4e7ed' } },
      axisLabel: { color: '#606266' }
    },
    yAxis: {
      type: 'value',
      name: '记录数',
      nameTextStyle: { color: '#606266' },
      axisLine: { show: false },
      axisLabel: { color: '#606266' },
      splitLine: { lineStyle: { color: '#f0f0f0' } }
    },
    // 饮食记录折线（蓝色）
    series: [
      {
        name: '饮食记录',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        itemStyle: { color: '#409eff' },
        lineStyle: { width: 3 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(64, 158, 255, 0.3)' },
            { offset: 1, color: 'rgba(64, 158, 255, 0.05)' }
          ])
        },
        data: dietData
      },
      // 运动记录折线（绿色）
      {
        name: '运动记录',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        itemStyle: { color: '#67c23a' },
        lineStyle: { width: 3 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(103, 194, 58, 0.3)' },
            { offset: 1, color: 'rgba(103, 194, 58, 0.05)' }
          ])
        },
        data: exerciseData
      }
    ]
  }

  lineChart.setOption(option, true)
}

/**
 * 初始化BMI分布饼图
 * @param {Array} bmiData - BMI分布数据
 */
function initPieChart(bmiData) {
  if (!pieChartRef.value) return
  if (!pieChart) {
    pieChart = echarts.init(pieChartRef.value)
  }

  // ECharts配置
  const option = {
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      borderColor: '#e4e7ed',
      borderWidth: 1,
      textStyle: { color: '#303133' },
      formatter: '{b}: {c}人 ({d}%)'
    },
    legend: {
      orient: 'vertical',
      right: '5%',
      top: 'center',
      textStyle: { color: '#606266' },
      itemGap: 16
    },
    series: [
      {
        type: 'pie',
        radius: ['45%', '70%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: false,
        label: { show: false },
        emphasis: {
          label: { show: true, fontSize: 14, fontWeight: 'bold' }
        },
        labelLine: { show: false },
        data: bmiData
      }
    ]
  }

  pieChart.setOption(option, true)
}

/**
 * 响应窗口大小变化，调整图表尺寸
 */
function handleResize() {
  lineChart?.resize()
  pieChart?.resize()
}

/**
 * 打开干预建议对话框
 * @param {Object} user - 被选中的预警用户对象
 */
function openIntervention(user) {
  currentUser.value = user.username || user.user?.username || ''
  currentUserId.value = user.id || null
  adviceForm.value.type = 'diet'
  adviceForm.value.content = ''
  dialogVisible.value = true
}

/**
 * 发送干预建议
 * 调用API将建议内容推送给用户
 */
async function sendAdvice() {
  if (!adviceForm.value.content) {
    ElMessage.warning('请选择建议内容')
    return
  }

  try {
    // 查找选中模板的详细信息
    const selectedTemplate = adviceTemplates.value.find(t => t.value === adviceForm.value.content)
    const adviceType = adviceForm.value.type === 'diet' ? '饮食建议' : '运动建议'

    // 调用API发送消息
    await axios.post(`${API_BASE}/admin/message`, {
      userId: currentUserId.value,
      type: adviceType,
      content: selectedTemplate.label
    })

    ElMessage.success(`已向用户 ${currentUser.value} 发送${adviceType}：${selectedTemplate.label}`)

    dialogVisible.value = false
  } catch (error) {
    ElMessage.error('发送消息失败')
  }
}

/**
 * 刷新数据
 * 重新获取所有看板数据
 */
async function handleRefresh() {
  await fetchDashboardData()
}

/**
 * 获取仪表盘数据
 * 包括统计数据、图表数据、预警列表
 */
async function fetchDashboardData() {
  try {
    // 先同步BMI数据
    await axios.post(`${API_BASE}/admin/sync-bmi`)

    // 并行获取统计数据、BMI分布、预警列表
    const [statsRes, bmiRes, warningsRes] = await Promise.all([
      axios.get(`${API_BASE}/admin/dashboard/stats`),
      axios.get(`${API_BASE}/admin/dashboard/bmi-distribution`),
      axios.get(`${API_BASE}/admin/dashboard/recent-warnings`)
    ])

    // 更新统计数据
    statsData.value = {
      totalUsers: statsRes.data.totalUsers || 0,
      adminCount: statsRes.data.adminCount || 0,
      todayCheckins: statsRes.data.todayCheckins || 0
    }

    // 计算近7天日期用于图表
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)
    const dates = []
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo)
      d.setDate(d.getDate() + i)
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      dates.push(month + '-' + day)
    }

    // 初始化图表
    initLineChart(dates, statsRes.data.dietTrend || [], statsRes.data.exerciseTrend || [])
    initPieChart(bmiRes.data)

    // 更新预警列表
    recentWarnings.value = warningsRes.data

  } catch (error) {
    console.error('获取控制台数据失败:', error)
    ElMessage.error('获取控制台数据失败')
  }
}

// 组件挂载时初始化数据和监听窗口resize事件
onMounted(() => {
  fetchDashboardData()
  window.addEventListener('resize', handleResize)
})

// 组件卸载时清理图表实例和事件监听
onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  lineChart?.dispose()
  pieChart?.dispose()
})
</script>

<style scoped>
/* 内容区域容器 */
.content-wrapper {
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

/* 欢迎横幅样式：深蓝色渐变背景 */
.welcome-banner {
  background: linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%);
  padding: 32px 40px;
  border-radius: var(--radius-lg);
  color: #fff;
  margin-bottom: 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 8px 24px rgba(30, 58, 95, 0.25);
}

.banner-content h2 {
  font-size: var(--font-size-xl);
  font-weight: 600;
  margin: 0 0 8px 0;
  color: #fff;
}

.banner-content p {
  font-size: var(--font-size-base);
  margin: 0;
  color: rgba(255, 255, 255, 0.85);
}

/* 当前时间显示 */
.banner-time {
  font-size: var(--font-size-sm);
  background: rgba(255, 255, 255, 0.15);
  padding: 10px 18px;
  border-radius: var(--radius-base);
  color: rgba(255, 255, 255, 0.9);
}

/* 统计卡片行间距 */
.stat-cards-row {
  margin-bottom: 20px;
}

/* 统计卡片通用样式 */
.stat-card {
  background: var(--color-bg-white);
  border-radius: var(--radius-md);
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: var(--shadow-sm);
  transition: all var(--transition-base);
  border: 1px solid var(--color-border-light);
}

/* 统计卡片悬停效果 */
.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-base);
}

/* 统计卡片图标容器 */
.stat-icon-wrapper {
  width: 52px;
  height: 52px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon {
  font-size: 26px;
}

/* 用户总数卡片：蓝色系 */
.stat-users .stat-icon-wrapper {
  background: linear-gradient(135deg, var(--color-primary-bg) 0%, #dbeafe 100%);
}
.stat-users .stat-icon {
  color: var(--color-primary);
}

/* 管理员卡片：橙色系 */
.stat-admins .stat-icon-wrapper {
  background: linear-gradient(135deg, var(--color-warning-bg) 0%, #fef3c7 100%);
}
.stat-admins .stat-icon {
  color: var(--color-warning);
}

/* 打卡卡片：绿色系 */
.stat-checkins .stat-icon-wrapper {
  background: linear-gradient(135deg, var(--color-success-bg) 0%, #d1fae5 100%);
}
.stat-checkins .stat-icon {
  color: var(--color-success);
}

/* 统计信息布局 */
.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: var(--font-size-2xl);
  font-weight: 700;
  color: var(--color-text-primary);
  line-height: 1.2;
}

.stat-label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-top: 4px;
}

/* 图表区域行间距 */
.charts-row {
  margin-bottom: 20px;
}

/* 图表卡片样式 */
.chart-card {
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border-light);
}

/* 图表容器尺寸 */
.chart-container {
  height: 280px;
  width: 100%;
}

/* 卡片头部布局 */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-size: var(--font-size-base);
  font-weight: 600;
  color: var(--color-text-primary);
}

/* 预警列表卡片样式 */
.warning-list-card {
  border-radius: var(--radius-lg);
  margin-bottom: 20px;
  border: 1px solid var(--color-border-light);
}

/* 预警时间线布局 */
.warning-timeline {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 时间线单项样式 */
.timeline-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 14px 16px;
  background: var(--color-bg-white);
  border-radius: var(--radius-base);
  border: 1px solid var(--color-border-light);
  transition: all var(--transition-fast);
  cursor: pointer;
}

.timeline-item:hover {
  border-color: var(--color-primary);
  box-shadow: var(--shadow-sm);
}

/* 预警指示器样式 */
.timeline-indicator {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* 危险级别：红色 */
.timeline-indicator.danger {
  background: #f56c6c;
  box-shadow: 0 0 8px rgba(245, 108, 108, 0.5);
}

/* 警告级别：黄色 */
.timeline-indicator.warning {
  background: #e6a23c;
  box-shadow: 0 0 8px rgba(230, 162, 60, 0.5);
}

/* 时间线内容区 */
.timeline-content {
  flex: 1;
}

.timeline-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}

.timeline-user {
  font-weight: 600;
  color: #303133;
  font-size: 15px;
}

.timeline-desc {
  font-size: 14px;
  color: #606266;
  margin-bottom: 4px;
}

.timeline-time {
  font-size: 12px;
  color: #909399;
}

/* 空状态样式 */
.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #909399;
}

.empty-state p {
  font-size: 18px;
  margin: 24px 0 12px 0;
  color: #606266;
}

/* 对话框样式覆盖 */
.advice-dialog :deep(.el-dialog__header) {
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  padding: 20px 24px;
  margin: 0;
}

.advice-dialog :deep(.el-dialog__title) {
  color: #fff;
  font-weight: 600;
}

.advice-dialog :deep(.el-dialog__body) {
  padding: 28px;
}

/* 对话框头部布局 */
.dialog-header {
  display: flex;
  align-items: center;
  gap: 18px;
  padding-bottom: 24px;
  border-bottom: 1px solid #f0f0f0;
  margin-bottom: 24px;
}

.dialog-header-info {
  display: flex;
  flex-direction: column;
}

.dialog-title {
  font-size: 16px;
  color: #303133;
}

.dialog-title strong {
  color: #409eff;
}

.dialog-subtitle {
  font-size: 13px;
  color: #909399;
  margin-top: 6px;
}

.advice-form :deep(.el-form-item__label) {
  font-weight: 500;
}

.advice-form :deep(.el-form-item) {
  margin-bottom: 20px;
}

.type-group {
  display: flex;
  gap: 24px;
}

.radio-label {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 建议预览框样式 */
.preview-box {
  background: linear-gradient(135deg, #f5f7fa 0%, #fff 100%);
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 18px;
  margin-top: 18px;
}

.preview-label {
  font-size: 13px;
  color: #909399;
  margin: 0 0 10px 0;
}

.preview-content {
  font-size: 14px;
  color: #303133;
  margin: 0;
  line-height: 1.7;
}

/* 移动端响应式布局 */
@media (max-width: 768px) {
  .content-wrapper {
    padding: 0;
  }

  .welcome-banner {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
    padding: 24px;
  }

  .stat-cards-row .el-col {
    margin-bottom: 12px;
  }

  .charts-row .el-col {
    margin-bottom: 16px;
  }
}
</style>
