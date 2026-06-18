<template>
  <!-- 运动管理页面主容器 -->
  <div class="exercise-container">
    <!-- 操作栏：新增运动记录按钮 -->
    <div class="action-bar">
      <el-button type="primary" @click="openAddDialog">新增运动记录</el-button>
    </div>

    <!-- 运动记录数据表格 -->
    <el-card class="table-card">
      <template #header>
        <div class="card-header">
          <span>运动记录</span>
        </div>
      </template>
      <el-table :data="tableData" style="width:100%">
        <!-- 运动类型、时长、消耗热量、日期列 -->
        <el-table-column prop="type" label="运动类型"/>
        <el-table-column prop="duration" label="时长(分钟)"/>
        <el-table-column prop="calories" label="消耗热量(千卡)"/>
        <el-table-column prop="date" label="运动日期">
          <template #default="scope">
            {{ formatDate(scope.row.date) }}
          </template>
        </el-table-column>
        <!-- 操作列：编辑和删除按钮 -->
        <el-table-column label="操作">
          <template #default="scope">
            <el-button type="primary" @click="openEditDialog(scope.row)">编辑</el-button>
            <el-button type="danger" @click="remove(scope.row.id)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 个人运动数据分析卡片 -->
    <el-card class="analysis-card" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>个人运动数据分析</span>
        </div>
      </template>
      <!-- 分析数据网格展示 -->
      <div class="analysis-content">
        <!-- 本周运动总时长 -->
        <div class="analysis-item">
          <span class="label">本周运动总时长:</span>
          <span class="value">{{ weekTotalDuration }} 分钟</span>
        </div>
        <!-- 本周总消耗热量 -->
        <div class="analysis-item">
          <span class="label">本周总消耗热量:</span>
          <span class="value">{{ weekTotalCalories }} 千卡</span>
        </div>
        <!-- 最佳运动类型 -->
        <div class="analysis-item">
          <span class="label">最佳运动类型:</span>
          <span class="value">{{ bestSportType }}</span>
        </div>
        <!-- 运动建议 -->
        <div class="analysis-item">
          <span class="label">运动建议:</span>
          <span class="value">{{ exerciseAdvice }}</span>
        </div>
      </div>
    </el-card>

    <!-- 运动数据图表区域 -->
    <div class="charts-grid">
      <!-- 近7天运动时长柱状图 -->
      <el-card class="chart-card">
        <template #header>
          <div class="chart-header">
            <span>近7天运动时长统计</span>
          </div>
        </template>
        <div ref="durationChartRef" class="chart-container"></div>
      </el-card>

      <!-- 运动类型分布饼图 -->
      <el-card class="chart-card">
        <template #header>
          <div class="chart-header">
            <span>运动热量消耗分布</span>
          </div>
        </template>
        <div ref="typeChartRef" class="chart-container"></div>
      </el-card>
    </div>

    <!-- 新增运动记录对话框 -->
    <el-dialog v-model="addDialog" title="新增运动记录">
      <el-form :model="addForm" :rules="rules" ref="addFormRef">
        <!-- 运动类型选择：下拉框展示可选运动项目 -->
        <el-form-item label="运动类型" prop="type">
          <el-select v-model="addForm.type" placeholder="请选择运动类型" @change="onSportTypeChange">
            <el-option
              v-for="sport in sportTypes"
              :key="sport.id"
              :label="sport.sport_name"
              :value="sport.sport_name"
            />
          </el-select>
        </el-form-item>
        <!-- 运动时长输入：分钟 -->
        <el-form-item label="时长(分钟)" prop="duration">
          <el-input v-model.number="addForm.duration" type="number" placeholder="请输入运动时长" @input="calculateCalories"/>
        </el-form-item>
        <!-- 消耗热量：自动计算 -->
        <el-form-item label="消耗热量(千卡)" prop="calories">
          <el-input v-model="addForm.calories" placeholder="自动计算" readonly/>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addDialog = false">取消</el-button>
        <el-button type="primary" @click="addRecord">提交</el-button>
      </template>
    </el-dialog>

    <!-- 编辑运动记录对话框 -->
    <el-dialog v-model="editDialog" title="编辑运动记录">
      <el-form :model="editForm" :rules="rules" ref="editFormRef">
        <el-form-item label="运动类型" prop="type">
          <el-select v-model="editForm.type" placeholder="请选择运动类型">
            <el-option
              v-for="sport in sportTypes"
              :key="sport.id"
              :label="sport.sport_name"
              :value="sport.sport_name"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="时长(分钟)" prop="duration">
          <el-input v-model.number="editForm.duration" type="number" placeholder="请输入运动时长"/>
        </el-form-item>
        <el-form-item label="消耗热量(千卡)" prop="calories">
          <el-input v-model.number="editForm.calories" type="number" placeholder="请输入消耗热量"/>
        </el-form-item>
        <el-form-item label="运动日期" prop="date">
          <el-date-picker
            v-model="editForm.date"
            type="date"
            placeholder="选择日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editDialog = false">取消</el-button>
        <el-button type="primary" @click="editRecord">提交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
/**
 * 运动记录管理页面组件
 *
 * 功能说明：
 * - 记录和管理用户的运动数据（类型、时长、消耗热量）
 * - 提供运动记录的增删改查操作
 * - 根据运动数据分析最佳运动类型并给出个性化建议
 *
 * 实现逻辑：
 * - 从后端API获取运动类型列表（含每分钟消耗热量）
 * - 用户选择运动类型和时长后自动计算消耗热量
 * - 根据本周运动数据分析运动习惯并提供建议
 * - ECharts图表可视化展示运动数据
 */
import { ref, onMounted, computed, nextTick, watch, onUnmounted } from "vue"
import axios from "axios"
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'

// 当前登录用户名
const currentUser = localStorage.getItem('username') || 'default'
// 运动记录表格数据
const tableData = ref([])
// 运动类型列表（从后端加载）
const sportTypes = ref([])
// 新增对话框显示状态
const addDialog = ref(false)
// 编辑对话框显示状态
const editDialog = ref(false)
// 新增表单引用
const addFormRef = ref()
// 编辑表单引用
const editFormRef = ref()

// 图表引用
const durationChartRef = ref(null)
const typeChartRef = ref(null)

// 图表实例
let durationChart = null
let typeChart = null

// 新增表单数据
const addForm = ref({
  type: "",
  duration: null,
  calories: ""
})

// 编辑表单数据
const editForm = ref({
  id: "",
  type: "",
  duration: null,
  calories: null,
  date: ""
})

// 表单验证规则：必填项和数值类型校验
const rules = {
  type: [
    { required: true, message: '请选择运动类型', trigger: 'change' }
  ],
  duration: [
    { required: true, message: '请输入运动时长', trigger: 'blur' },
    { type: 'number', min: 1, message: '时长必须大于0', trigger: 'blur' }
  ]
}

/**
 * 加载运动类型列表
 * 从后端API获取可选运动项目及其每分钟热量消耗
 */
function loadSportTypes() {
  axios.get("http://localhost:3000/sport-types")
  .then(res => {
    sportTypes.value = res.data
  })
  .catch(err => {
    console.error('加载运动类型失败:', err)
  })
}

/**
 * 加载运动记录数据
 * 获取当前用户的所有运动记录
 */
function loadData() {
  // 获取当前用户ID
  axios.get("http://localhost:3000/users")
  .then(res => {
    const user = res.data.find(u => u.username === currentUser)
    if (user) {
      // 获取该用户的运动记录
      axios.get("http://localhost:3000/exercises")
      .then(exRes => {
        // 过滤当前用户的记录并按日期倒序
        tableData.value = exRes.data
          .filter(item => item.user_id === user.id)
          .sort((a, b) => new Date(b.date) - new Date(a.date))
        // 初始化图表
        nextTick(() => {
          initCharts()
        })
      })
      .catch(err => {
        console.error('加载运动记录失败:', err)
      })
    }
  })
  .catch(err => {
    console.error('获取用户信息失败:', err)
  })
}

/**
 * 格式化日期显示
 * @param {string|Date} date - 日期字符串或Date对象
 * @returns {string} 格式化后的日期字符串
 */
function formatDate(date) {
  if (!date) return ''
  const d = new Date(date)
  return d.toLocaleDateString()
}

/**
 * 运动类型变更时更新表单数据
 * 重置时长和热量，重新选择类型后需要用户输入新时长
 * @param {string} val - 选中的运动类型名称
 */
function onSportTypeChange(val) {
  addForm.value.duration = null
  addForm.value.calories = ''
}

/**
 * 根据运动类型和时长自动计算消耗热量
 * 热量 = 每分钟消耗热量 × 运动时长
 */
function calculateCalories() {
  // 查找选中运动类型的每分钟热量消耗
  const sport = sportTypes.value.find(s => s.sport_name === addForm.value.type)
  if (sport && addForm.value.duration) {
    // 计算总消耗热量，保留2位小数
    addForm.value.calories = (sport.calorie_per_minute * addForm.value.duration).toFixed(2)
  }
}

/**
 * 提交新增运动记录
 * 验证表单后调用API添加记录
 */
function addRecord() {
  addFormRef.value.validate((valid) => {
    if (valid) {
      // 检查热量值
      if (!addForm.value.calories || addForm.value.calories === '') {
        ElMessage.error('请先选择运动类型并输入时长')
        return
      }
      
      // 获取当前用户ID
      axios.get("http://localhost:3000/users")
      .then(res => {
        const user = res.data.find(u => u.username === currentUser)
        if (!user) {
          ElMessage.error('用户不存在')
          return
        }

        // 构建运动记录对象
        const exerciseData = {
          username: currentUser,
          type: addForm.value.type,
          duration: Number(addForm.value.duration),
          calories: Number(addForm.value.calories),
          date: new Date().getFullYear() + '-' +
            String(new Date().getMonth() + 1).padStart(2, '0') + '-' +
            String(new Date().getDate()).padStart(2, '0')
        }
        
        console.log('提交的数据:', exerciseData)

        // 调用API添加记录
        axios.post("http://localhost:3000/exercises", exerciseData)
        .then(() => {
          addDialog.value = false
          // 重置表单
          addForm.value = { type: "", duration: null, calories: "" }
          // 刷新列表
          loadData()
          ElMessage.success('添加成功')
        })
        .catch(err => {
          console.error('添加运动记录失败:', err)
          ElMessage.error('添加失败: ' + (err.response?.data?.message || err.message))
        })
      })
      .catch(err => {
        console.error('获取用户信息失败:', err)
        ElMessage.error('获取用户信息失败')
      })
    }
  })
}

/**
 * 打开新增对话框
 * 重置表单数据，加载运动类型
 */
function openAddDialog() {
  addDialog.value = true
  addForm.value = { type: "", duration: null, calories: "" }
  loadSportTypes()
}

/**
 * 打开编辑对话框
 * 填充表单数据
 * @param {Object} row - 当前行数据
 */
function openEditDialog(row) {
  editDialog.value = true
  editForm.value = { ...row }
  loadSportTypes()
}

/**
 * 提交编辑后的运动记录
 */
function editRecord() {
  editFormRef.value.validate((valid) => {
    if (valid) {
      // 构建更新数据
      const updateData = {
        type: editForm.value.type,
        duration: Number(editForm.value.duration),
        calories: Number(editForm.value.calories),
        date: editForm.value.date
      }

      // 调用API更新记录
      axios.put(`http://localhost:3000/exercises`, updateData)
      .then(() => {
        editDialog.value = false
        loadData()
        ElMessage.success('编辑成功')
      })
      .catch(err => {
        console.error('编辑运动记录失败:', err)
        ElMessage.error('编辑失败')
      })
    }
  })
}

/**
 * 删除运动记录
 * @param {number} id - 记录ID
 */
function remove(id) {
  axios.delete(`http://localhost:3000/exercises/${id}`)
  .then(() => {
    loadData()
    ElMessage.success('删除成功')
  })
  .catch(err => {
    console.error('删除运动记录失败:', err)
    ElMessage.error('删除失败')
  })
}

/* ==================== 运动数据分析计算属性 ==================== */

// 计算本周运动总时长
const weekTotalDuration = computed(() => {
  // 获取一周前的日期
  const oneWeekAgo = new Date()
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)

  // 筛选本周记录并求和
  return tableData.value
    .filter(item => new Date(item.date) >= oneWeekAgo)
    .reduce((sum, item) => sum + Number(item.duration || 0), 0)
})

// 计算本周总消耗热量
const weekTotalCalories = computed(() => {
  const oneWeekAgo = new Date()
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)

  return tableData.value
    .filter(item => new Date(item.date) >= oneWeekAgo)
    .reduce((sum, item) => sum + Number(item.calories || 0), 0)
    .toFixed(2)
})

// 分析最佳运动类型（消耗热量最多的类型）
const bestSportType = computed(() => {
  if (tableData.value.length === 0) return '暂无数据'

  // 按运动类型分组统计总热量
  const typeStats = {}
  tableData.value.forEach(item => {
    const type = item.type
    typeStats[type] = (typeStats[type] || 0) + Number(item.calories || 0)
  })

  // 找出热量消耗最多的类型
  let bestType = ''
  let maxCalories = 0
  for (const [type, calories] of Object.entries(typeStats)) {
    if (calories > maxCalories) {
      maxCalories = calories
      bestType = type
    }
  }

  return bestType || '暂无数据'
})

// 根据运动数据分析生成运动建议
const exerciseAdvice = computed(() => {
  const duration = weekTotalDuration.value

  if (duration === 0) {
    return '本周暂无运动记录，建议开始适度的运动计划，如每天散步30分钟。'
  }
  if (duration < 150) {
    return '本周运动时长偏少，建议每周运动至少150分钟以保持健康。'
  }
  if (duration < 300) {
    return '本周运动量适中，建议继续保持，并可适当增加力量训练。'
  }
  return '本周运动量充足，继续保持！注意运动后适当休息和拉伸。'
})

/* ==================== 图表初始化 ==================== */

/**
 * 获取近7天日期数据
 */
function getLast7Days() {
  const days = []
  const today = new Date()
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    
    // 使用和 formatDate 一样的格式
    days.push({
      date: date.toLocaleDateString(),
      dayName: `${date.getMonth() + 1}-${date.getDate()}`
    })
  }
  return days
}

/**
 * 计算近7天的运动时长数据
 */
function getLast7DaysDuration() {
  const days = getLast7Days()
  const result = []
  
  for (let i = 0; i < days.length; i++) {
    const day = days[i]
    // 筛选该日期的所有记录
    const dayRecords = tableData.value.filter(item => {
      if (!item.date) return false
      
      // 使用 formatDate 统一日期格式进行比较
      const recordDateStr = formatDate(item.date)
      return recordDateStr === day.date
    })
    
    // 累加该天的总时长
    const totalDuration = dayRecords.reduce((sum, item) => sum + Number(item.duration || 0), 0)
    result.push(totalDuration)
  }
  
  return result
}

/**
 * 计算运动热量消耗分布数据
 */
function getSportTypeDistribution() {
  const typeStats = {}
  tableData.value.forEach(item => {
    const type = item.type
    typeStats[type] = (typeStats[type] || 0) + Number(item.calories || 0)
  })
  
  const data = Object.entries(typeStats).map(([name, value]) => ({
    name,
    value: Math.round(value)
  }))
  return data.length > 0 ? data : [{ name: '暂无数据', value: 0 }]
}

/**
 * 初始化所有图表
 */
function initCharts() {
  // 调试信息
  console.log('初始化图表，当前数据:', tableData.value)
  console.log('近7天日期:', getLast7Days())
  console.log('近7天时长数据:', getLast7DaysDuration())
  
  // 初始化近7天运动时长柱状图
  if (durationChartRef.value) {
    if (durationChart) {
      durationChart.dispose()
    }
    durationChart = echarts.init(durationChartRef.value)
    const days = getLast7Days()
    const durationData = getLast7DaysDuration()
    
    console.log('柱状图日期:', days.map(d => d.dayName))
    console.log('柱状图数据:', durationData)
    
    durationChart.setOption({
      tooltip: {
        trigger: 'axis',
        formatter: '{b}: {c} 分钟'
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: days.map(d => d.dayName),
        axisLabel: {
          color: '#666'
        }
      },
      yAxis: {
        type: 'value',
        name: '分钟',
        axisLabel: {
          color: '#666'
        }
      },
      series: [{
        name: '运动时长',
        type: 'bar',
        data: durationData,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#409EFF' },
            { offset: 1, color: '#66b1ff' }
          ]),
          borderRadius: [4, 4, 0, 0]
        },
        label: {
          show: true,
          position: 'top',
          formatter: '{c}'
        }
      }]
    })
  }

  // 初始化运动类型分布饼图
  if (typeChartRef.value) {
    if (typeChart) {
      typeChart.dispose()
    }
    typeChart = echarts.init(typeChartRef.value)
    const typeData = getSportTypeDistribution()
    
    typeChart.setOption({
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} 千卡 ({d}%)'
      },
      legend: {
        orient: 'vertical',
        left: 'left',
        top: 'middle'
      },
      series: [{
        name: '运动类型',
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: false,
          position: 'center'
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 20,
            fontWeight: 'bold'
          }
        },
        labelLine: {
          show: false
        },
        data: typeData,
        color: ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399', '#8e71d8', '#67C23A', '#409EFF']
      }]
    })
  }
}

// 监听窗口变化，自动调整图表大小
function handleResize() {
  if (durationChart) durationChart.resize()
  if (typeChart) typeChart.resize()
}

// 监听对话框关闭，重新渲染图表
watch(addDialog, (newVal) => {
  if (!newVal) {
    nextTick(() => {
      handleResize()
    })
  }
})

watch(editDialog, (newVal) => {
  if (!newVal) {
    nextTick(() => {
      handleResize()
    })
  }
})

// 组件挂载时初始化数据
onMounted(() => {
  loadSportTypes()
  loadData()
  window.addEventListener('resize', handleResize)
})

// 组件卸载时清理
onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  if (durationChart) durationChart.dispose()
  if (typeChart) typeChart.dispose()
})
</script>

<style scoped>
/* 运动管理页面容器 */
.exercise-container {
  max-width: 1200px;
  margin: 0 auto;
  animation: fadeIn 0.4s ease;
}

/* 页面淡入动画 */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.action-bar {
  margin-bottom: 20px;
}

.table-card {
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

.analysis-card {
  margin-top: 20px;
}

/* 分析数据网格布局 */
.analysis-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
}

/* 分析数据项样式 */
.analysis-item {
  display: flex;
  flex-direction: column;
  padding: 16px;
  background: var(--color-bg-white);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border-light);
  border-left: 4px solid var(--color-success);
  transition: all var(--transition-fast);
}

.analysis-item:hover {
  box-shadow: var(--shadow-sm);
  border-color: var(--color-success);
}

.analysis-item .label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: 6px;
}

.analysis-item .value {
  font-size: var(--font-size-base);
  font-weight: 500;
  color: var(--color-text-primary);
  line-height: 1.5;
}

/* 图表网格布局 */
.charts-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  margin-top: 20px;
}

/* 图表卡片样式 */
.chart-card {
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.chart-header {
  font-size: var(--font-size-base);
  font-weight: 600;
  color: var(--color-text-primary);
}

/* 图表容器 */
.chart-container {
  width: 100%;
  height: 300px;
}

/* 移动端响应式布局 */
@media (max-width: 768px) {
  .analysis-content {
    grid-template-columns: 1fr;
  }
  
  .charts-grid {
    grid-template-columns: 1fr;
  }
  
  .chart-container {
    height: 250px;
  }
}
</style>
