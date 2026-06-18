<template>
  <!-- 饮食管理页面主容器 -->
  <div class="diet-container">
    <!-- 操作栏：新增饮食记录按钮 -->
    <div class="action-bar">
      <el-button type="primary" @click="openAddDialog">新增饮食记录</el-button>
    </div>

    <!-- 饮食记录数据表格 -->
    <el-card class="table-card">
      <template #header>
        <div class="card-header">
          <span>饮食记录</span>
        </div>
      </template>
      <el-table :data="tableData" style="width:100%">
        <!-- 食物名称、摄入热量、食用日期列 -->
        <el-table-column prop="food" label="食物名称"/>
        <el-table-column prop="calories" label="摄入热量(千卡)"/>
        <el-table-column prop="date" label="食用日期">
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

    <!-- 每日饮食记录汇总卡片 -->
    <el-card class="stats-card" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>每日饮食记录汇总</span>
          <!-- 展示/隐藏每日详情切换按钮 -->
          <el-button @click="showDailyDetail = !showDailyDetail" size="small">{{ showDailyDetail ? '隐藏' : '展示' }}每日详情</el-button>
        </div>
      </template>
      <!-- 汇总统计数据网格 -->
      <div class="stats-content">
        <!-- 今日已录入饮食次数 -->
        <div class="stat-item">
          <span class="label">今日已录入饮食次数:</span>
          <span class="value">{{ todayFoodCount }}</span>
        </div>
        <!-- 今日总摄入热量 -->
        <div class="stat-item">
          <span class="label">今日总摄入热量:</span>
          <span class="value">{{ todayTotalCalories }} 千卡</span>
        </div>
        <!-- 本周平均每日摄入热量 -->
        <div class="stat-item">
          <span class="label">本周平均每日摄入热量:</span>
          <span class="value">{{ weekAvgCalories }} 千卡</span>
        </div>
      </div>
      <!-- 每日详情表格：展示每天的饮食汇总 -->
      <div v-if="showDailyDetail" style="margin-top: 20px;">
        <el-table :data="dailyDietDetail" style="width:100%">
          <el-table-column prop="date" label="日期" width="150"/>
          <el-table-column prop="foodCount" label="饮食次数" width="150"/>
          <el-table-column prop="totalCalories" label="总摄入热量(千卡)"/>
        </el-table>
      </div>
    </el-card>

    <!-- 个人营养均衡分析卡片 -->
    <el-card class="analysis-card" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>个人营养均衡分析</span>
        </div>
      </template>
      <!-- 分析数据网格展示 -->
      <div class="analysis-content">
        <!-- 当前身体BMI状态 -->
        <div class="analysis-item">
          <span class="label">当前身体BMI状态:</span>
          <span class="value">{{ currentBMI }}</span>
        </div>
        <!-- 日均推荐摄入热量 -->
        <div class="analysis-item">
          <span class="label">日均推荐摄入热量:</span>
          <span class="value">{{ recommendedDailyCalories }} 千卡</span>
        </div>
        <!-- 今日实际摄入热量 -->
        <div class="analysis-item">
          <span class="label">今日实际摄入热量:</span>
          <span class="value">{{ todayTotalCalories }} 千卡</span>
        </div>
        <!-- 今日运动消耗热量 -->
        <div class="analysis-item">
          <span class="label">今日运动消耗热量:</span>
          <span class="value">{{ exerciseCaloriesToday }} 千卡</span>
        </div>
        <!-- 热量摄入评价 -->
        <div class="analysis-item">
          <span class="label">热量摄入评价:</span>
          <span class="value">{{ calorieIntakeEvaluation }}</span>
        </div>
        <!-- 营养评价 -->
        <div class="analysis-item">
          <span class="label">营养评价:</span>
          <span class="value">{{ nutritionEvaluation }}</span>
        </div>
        <!-- 饮食方案建议 -->
        <div class="analysis-item">
          <span class="label">饮食方案建议:</span>
          <span class="value">{{ dietRecommendation }}</span>
        </div>
        <!-- 营养均衡指数 -->
        <div class="analysis-item">
          <span class="label">营养均衡指数:</span>
          <span class="value">{{ nutritionBalance }}</span>
        </div>
      </div>
    </el-card>

    <!-- 能量平衡监控仪图表卡片 -->
    <el-card class="chart-card" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>能量平衡监控仪</span>
        </div>
      </template>
      <!-- ECharts图表容器 -->
      <div class="chart-wrapper">
        <div ref="energyChartRef" class="chart"></div>
      </div>
    </el-card>

    <!-- 新增饮食记录对话框 -->
    <el-dialog v-model="addDialog" title="新增饮食记录">
      <el-form :model="addForm" :rules="rules" ref="addFormRef">
        <!-- 食物名称输入：支持搜索查询 -->
        <el-form-item label="食物名称" prop="food">
          <div style="display:flex;gap:10px">
            <el-input v-model="addForm.food" placeholder="请输入食物名称" style="flex:1" @keyup.enter="searchFood"/>
            <el-button type="primary" @click="searchFood">查询</el-button>
          </div>
          <!-- 食物搜索结果表格：显示匹配的食物列表 -->
          <div v-if="foodSearchResult.length > 0" style="margin-top:15px;margin-bottom:15px">
            <el-table :data="foodSearchResult" style="width:100%" max-height="200">
              <el-table-column prop="food_name" label="食物名称" width="120"/>
              <el-table-column prop="calorie_per_100g" label="热量(千卡/100g)" width="120"/>
              <el-table-column prop="category" label="分类" width="100"/>
              <el-table-column label="操作">
                <template #default="scope">
                  <el-button type="primary" size="small" @click="selectFood(scope.row)">选择</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
          <!-- 未找到食物提示 -->
          <p v-if="searched && foodSearchResult.length === 0" style="color:red;margin-top:10px;">未找到该食物，请尝试其他名称</p>
        </el-form-item>
        <!-- 食物数量输入：克 -->
        <el-form-item label="食物数量(克)" prop="amount">
          <el-input v-model.number="addForm.amount" type="number" placeholder="请输入食物数量" min="1" @input="updateCalories"/>
        </el-form-item>
        <!-- 摄入热量：自动计算 -->
        <el-form-item label="摄入热量(千卡)" prop="calories">
          <el-input v-model="addForm.calories" placeholder="请先查询并选择食物" readonly/>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addDialog = false">取消</el-button>
        <el-button type="primary" @click="addRecord" :disabled="!addForm.calories">提交</el-button>
      </template>
    </el-dialog>

    <!-- 编辑饮食记录对话框 -->
    <el-dialog v-model="editDialog" title="编辑饮食记录">
      <el-form :model="editForm" :rules="editRules" ref="editFormRef">
        <el-form-item label="食物名称" prop="food">
          <el-input v-model="editForm.food" placeholder="请输入食物名称"/>
        </el-form-item>
        <el-form-item label="摄入热量(千卡)" prop="calories">
          <el-input v-model.number="editForm.calories" type="number" placeholder="请输入摄入热量"/>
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
 * 饮食记录管理页面组件
 *
 * 功能说明：
 * - 记录和管理用户的饮食摄入数据（食物名称、热量）
 * - 支持食物热量查询，自动计算摄入热量
 * - 提供营养均衡分析和能量平衡监控图表
 *
 * 实现逻辑：
 * - 从后端API获取食物热量数据，支持模糊搜索
 * - 用户选择食物并输入数量后自动计算热量：热量 = (每100g热量 / 100) × 数量
 * - 使用ECharts展示近7天摄入热量与消耗热量对比图
 */
import { ref, onMounted, computed, watch, nextTick } from "vue"
import axios from "axios"
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'

// 当前登录用户名
const currentUser = localStorage.getItem('username') || 'default'
// 当前用户BMI
const currentBMI = ref(0)
// 当前用户ID
const currentUserId = ref(null)

// 饮食记录表格数据
const tableData = ref([])
// 运动记录数据（用于计算能量平衡）
const exerciseData = ref([])
// 新增对话框显示状态
const addDialog = ref(false)
// 编辑对话框显示状态
const editDialog = ref(false)
// 新增表单引用
const addFormRef = ref()
// 编辑表单引用
const editFormRef = ref()

// 是否显示每日详情表格
const showDailyDetail = ref(false)

// 能量监控图表引用和实例
const energyChartRef = ref(null)
let energyChart = null

// 搜索状态和结果
const searched = ref(false)
const foodSearchResult = ref([])

// 新增表单数据
const addForm = ref({
  food: "",
  amount: 100,  // 默认100克
  calories: "",
  selectedFood: null  // 选中的食物对象
})

// 编辑表单数据
const editForm = ref({
  id: "",
  food: "",
  calories: ""
})

// 新增表单验证规则
const rules = {
  food: [
    { required: true, message: '请输入食物名称', trigger: 'blur' }
  ],
  amount: [
    { required: true, message: '请输入食物数量', trigger: 'blur' },
    { type: 'number', min: 1, message: '食物数量必须大于0', trigger: 'blur' }
  ],
  calories: [
    { required: true, message: '请查询并选择食物', trigger: 'blur' }
  ]
}

// 编辑表单验证规则
const editRules = {
  food: [
    { required: true, message: '请输入食物名称', trigger: 'blur' }
  ],
  calories: [
    { required: true, message: '请输入热量', trigger: 'blur' },
    { type: 'number', message: '热量必须为数字', trigger: 'blur' }
  ]
}

/**
 * 格式化日期显示
 * @param {string} date - ISO日期字符串
 * @returns {string} 本地化日期字符串
 */
function formatDate(date) {
  if (!date) return ''
  const d = new Date(date)
  return d.toLocaleDateString()
}

/**
 * 加载页面初始数据
 * 获取用户信息、饮食记录、运动记录，初始化图表
 */
function loadData() {
  // 获取用户信息
  axios.get("http://localhost:3000/users")
  .then(res => {
    const user = res.data.find(u => u.username === currentUser)
    if (user) {
      currentUserId.value = user.id
      currentBMI.value = user.bmi || 0
    }
    // 加载饮食和运动数据
    loadDiets()
    loadExercises()
    initEnergyChart()
  })
  .catch(err => console.log(err))
}

/**
 * 加载饮食记录数据
 * 获取当前用户的饮食记录并按日期倒序排列
 */
function loadDiets() {
  axios.get("http://localhost:3000/diets")
  .then(res => {
    // 过滤当前用户的记录
    const userDiets = res.data.filter(diet => diet.user_id === currentUserId.value)
    // 按日期倒序排列
    tableData.value = userDiets.sort((a, b) => new Date(b.date) - new Date(a.date))
    updateEnergyChart()
  })
  .catch(err => {
    console.log(err)
    ElMessage.error('加载数据失败')
  })
}

/**
 * 加载运动记录数据
 * 用于计算能量平衡（摄入 - 消耗）
 */
function loadExercises() {
  axios.get("http://localhost:3000/exercises")
  .then(res => {
    const userExercises = res.data.filter(ex => ex.user_id === currentUserId.value)
    exerciseData.value = userExercises.sort((a, b) => new Date(b.date) - new Date(a.date))
    updateEnergyChart()
  })
  .catch(err => {
    console.log(err)
    ElMessage.error('加载运动数据失败')
  })
}

/**
 * 搜索食物热量
 * 调用后端API进行模糊匹配查询
 */
function searchFood() {
  if (!addForm.value.food) {
    foodSearchResult.value = []
    searched.value = false
    return
  }

  searched.value = true
  axios.get("http://localhost:3000/food-calories", {
    params: { name: addForm.value.food }
  })
  .then(res => {
    foodSearchResult.value = res.data
    if (res.data.length === 0) {
      ElMessage.warning('未找到该食物，请尝试其他名称')
    }
  })
  .catch(err => {
    console.log(err)
    ElMessage.error('查询失败')
  })
}

/**
 * 选择食物
 * 自动填充食物名称，并根据当前数量计算热量
 * @param {Object} food - 选中的食物对象
 */
function selectFood(food) {
  addForm.value.food = food.food_name
  addForm.value.selectedFood = food
  // 计算热量：每100g热量 / 100 × 实际数量
  const baseCalories = Number(food.calorie_per_100g)
  const amount = addForm.value.amount || 100
  const totalCalories = (baseCalories / 100 * amount).toFixed(2)
  addForm.value.calories = totalCalories

  // 触发热量字段验证
  if (addFormRef.value) {
    addFormRef.value.validateField('calories')
  }
}

/**
 * 更新热量计算
 * 当用户修改食物数量时重新计算
 */
function updateCalories() {
  if (addForm.value.selectedFood) {
    const baseCalories = Number(addForm.value.selectedFood.calorie_per_100g)
    const amount = addForm.value.amount || 100
    const totalCalories = (baseCalories / 100 * amount).toFixed(2)
    addForm.value.calories = totalCalories

    if (addFormRef.value) {
      addFormRef.value.validateField('calories')
    }
  }
}

/**
 * 提交新增饮食记录
 */
function addRecord() {
  if (!currentUserId.value) {
    ElMessage.error('用户信息未加载，请稍后再试')
    return
  }

  if (!addForm.value.selectedFood) {
    ElMessage.error('请先查询并选择食物')
    return
  }

  if (!addForm.value.calories) {
    ElMessage.error('请输入食物数量以计算热量')
    return
  }

  // 构建饮食记录对象
  const diet = {
    user_id: currentUserId.value,
    food: addForm.value.food,
    calories: Number(addForm.value.calories),
    date: new Date().getFullYear() + '-' +
      String(new Date().getMonth() + 1).padStart(2, '0') + '-' +
      String(new Date().getDate()).padStart(2, '0')
  }

  // 提交到后端
  axios.post("http://localhost:3000/diets", diet)
  .then(() => {
    addDialog.value = false
    // 重置表单
    addForm.value = { food: "", amount: 100, calories: "", selectedFood: null }
    foodSearchResult.value = []
    searched.value = false
    loadDiets()
    ElMessage.success('添加成功')
  })
  .catch(err => {
    console.log(err)
    ElMessage.error('添加失败')
  })
}

/**
 * 打开新增对话框
 */
function openAddDialog() {
  addDialog.value = true
  addForm.value = { food: "", amount: 100, calories: "", selectedFood: null }
  foodSearchResult.value = []
  searched.value = false
}

/**
 * 打开编辑对话框
 * @param {Object} row - 当前行数据
 */
function openEditDialog(row) {
  editDialog.value = true
  editForm.value = { ...row }
}

/**
 * 提交编辑后的饮食记录
 */
function editRecord() {
  editFormRef.value.validate((valid) => {
    if (valid) {
      const updatedDiet = {
        food: editForm.value.food,
        calories: Number(editForm.value.calories),
        date: editForm.value.date
      }
      axios.put(`http://localhost:3000/diets/${editForm.value.id}`, updatedDiet)
      .then(() => {
        editDialog.value = false
        loadDiets()
        ElMessage.success('编辑成功')
      })
      .catch(err => {
        console.log(err)
        ElMessage.error('编辑失败')
      })
    }
  })
}

/**
 * 删除饮食记录
 * @param {number} id - 记录ID
 */
function remove(id) {
  axios.delete(`http://localhost:3000/diets/${id}`)
  .then(() => {
    loadDiets()
    ElMessage.success('删除成功')
  })
  .catch(err => {
    console.log(err)
    ElMessage.error('删除失败')
  })
}

/* ==================== 每日饮食记录汇总计算属性 ==================== */

// 计算今日已录入饮食次数
const todayFoodCount = computed(() => {
  const today = new Date().toLocaleDateString()
  return tableData.value.filter(item => formatDate(item.date) === today).length
})

// 计算今日总摄入热量
const todayTotalCalories = computed(() => {
  const today = new Date().toLocaleDateString()
  return tableData.value
    .filter(item => formatDate(item.date) === today)
    .reduce((sum, item) => sum + Number(item.calories), 0)
    .toFixed(2)
})

// 计算本周平均每日摄入热量
const weekAvgCalories = computed(() => {
  const today = new Date()
  const sevenDaysAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
  // 筛选近7天数据
  const weekData = tableData.value.filter(item => {
    const itemDate = new Date(item.date)
    return itemDate >= sevenDaysAgo && itemDate <= today
  })
  if (weekData.length === 0) return 0
  // 统计天数（不同日期数）
  const datesSet = new Set(weekData.map(item => formatDate(item.date)))
  const totalCalories = weekData.reduce((sum, item) => sum + Number(item.calories), 0)
  return (totalCalories / datesSet.size).toFixed(2)
})

// 计算每日饮食详情列表
const dailyDietDetail = computed(() => {
  const detail = {}
  // 按日期分组汇总
  tableData.value.forEach(item => {
    const dateStr = formatDate(item.date)
    if (!detail[dateStr]) {
      detail[dateStr] = { date: dateStr, foodCount: 0, totalCalories: 0 }
    }
    detail[dateStr].foodCount++
    detail[dateStr].totalCalories += Number(item.calories)
  })
  // 转换为数组并按日期倒序
  return Object.values(detail)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .map(item => ({
      ...item,
      totalCalories: item.totalCalories.toFixed(2)
    }))
})

/* ==================== 个人营养均衡分析计算属性 ==================== */

// 根据BMI计算日均推荐摄入热量
const recommendedDailyCalories = computed(() => {
  const bmi = currentBMI.value
  if (bmi < 18.5) return 1600  // 偏瘦：需要更多热量
  if (bmi < 25) return 1400    // 正常：标准摄入
  if (bmi < 30) return 1200    // 超重：需要控制
  return 1000                  // 肥胖：需要严格控制
})

// 计算今日运动消耗热量
const exerciseCaloriesToday = computed(() => {
  const exercises = JSON.parse(localStorage.getItem(`exercise_${currentUser}`) || '[]')
  const today = new Date().toLocaleDateString()
  return exercises
    .filter(e => e.date === today)
    .reduce((sum, e) => sum + Number(e.calories), 0)
    .toFixed(2)
})

// 热量摄入评价
const calorieIntakeEvaluation = computed(() => {
  const today = Number(todayTotalCalories.value)
  const recommended = recommendedDailyCalories.value
  if (today === 0) return '今日还未记录饮食'
  if (today > recommended * 1.2) return '摄入热量过高，需要控制饮食'
  if (today > recommended * 0.8) return '摄入热量适中，营养均衡'
  return '摄入热量偏低，建议增加营养'
})

// 营养评价（基于摄入与消耗的对比）
const nutritionEvaluation = computed(() => {
  const dietCalories = Number(todayTotalCalories.value)
  const exerciseCalories = Number(exerciseCaloriesToday.value)
  const netCalories = dietCalories - exerciseCalories
  const recommended = recommendedDailyCalories.value

  if (netCalories > recommended * 0.5) return '热量摄入大于消耗，注意体重管理'
  if (netCalories > 0) return '热量摄入均衡，继续保持'
  return '热量消耗大于摄入，适当增加营养'
})

// 饮食方案建议
const dietRecommendation = computed(() => {
  const bmi = currentBMI.value
  const today = Number(todayTotalCalories.value)
  let advice = ''

  // 根据BMI给出基础建议
  if (bmi < 18.5) {
    advice = '体重偏轻，建议增加营养丰富的食物，如肉类、坚果、高热量水果。'
  } else if (bmi < 25) {
    advice = '体重正常，保持均衡饮食，多吃蔬菜水果和全谷物。'
  } else if (bmi < 30) {
    advice = '体重超标，建议减少高脂肪和高糖食物，增加纤维素摄入。'
  } else {
    advice = '体重严重超标，建议咨询营养师制定专业减重饮食计划。'
  }

  // 如果今日热量超标，追加提示
  if (today > recommendedDailyCalories.value) {
    advice += '今日热量摄入超标，请控制饮食。'
  }

  return advice
})

// 营养均衡指数（实际摄入/推荐摄入的百分比）
const nutritionBalance = computed(() => {
  const today = Number(todayTotalCalories.value)
  const recommended = recommendedDailyCalories.value
  if (today === 0) return '无数据'
  const ratio = (today / recommended * 100).toFixed(1)
  return `${ratio}%`
})

/* ==================== 能量平衡图表 ==================== */

/**
 * 初始化能量监控图表
 */
function initEnergyChart() {
  nextTick(() => {
    if (energyChartRef.value) {
      energyChart = echarts.init(energyChartRef.value)
      updateEnergyChart()
    }
  })
}

/**
 * 更新能量监控图表
 * 展示近7天摄入热量与消耗热量的对比
 */
function updateEnergyChart() {
  if (!energyChart) return

  // 计算近7天日期范围
  const today = new Date()
  const last7Days = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000)
    const dateStr = d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0')
    last7Days.push(dateStr)
  }

  // 初始化每日数据
  const intakeByDay = {}
  const burnByDay = {}
  last7Days.forEach(day => {
    intakeByDay[day] = 0
    burnByDay[day] = 0
  })

  // 统计每日摄入热量
  tableData.value.forEach(item => {
    const d = new Date(item.date)
    const dateStr = d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0')
    if (intakeByDay.hasOwnProperty(dateStr)) {
      intakeByDay[dateStr] += Number(item.calories)
    }
  })

  // 统计每日消耗热量
  exerciseData.value.forEach(item => {
    const d = new Date(item.date)
    const dateStr = d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0')
    if (burnByDay.hasOwnProperty(dateStr)) {
      burnByDay[dateStr] += Number(item.calories)
    }
  })

  // 提取图表数据
  const intakeData = last7Days.map(day => intakeByDay[day])
  const burnData = last7Days.map(day => burnByDay[day])

  // ECharts配置
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      // 自定义提示框内容
      formatter: function(params) {
        let result = params[0].name + '<br/>'
        params.forEach(param => {
          if (param.seriesName !== '基准线') {
            result += param.marker + param.seriesName + ': ' + param.value + '千卡<br/>'
          }
        })
        return result
      }
    },
    legend: {
      data: ['摄入热量', '消耗热量'],
      bottom: '2%',
      left: 'center',
      itemGap: 30,
      itemWidth: 20,
      itemHeight: 12,
      textStyle: {
        fontSize: 13,
        color: '#666'
      },
      padding: [8, 15, 8, 15]
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '18%',
      top: '8%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: last7Days,
      axisLabel: {
        fontSize: 11,
        color: '#666'
      },
      axisLine: {
        lineStyle: { color: '#e0e0e0' }
      }
    },
    yAxis: {
      type: 'value',
      name: '热量(千卡)',
      nameTextStyle: {
        fontSize: 12,
        color: '#666'
      },
      axisLabel: {
        formatter: '{value}',
        fontSize: 11,
        color: '#666'
      },
      axisLine: {
        lineStyle: { color: '#e0e0e0' }
      },
      splitLine: {
        lineStyle: { color: '#f0f0f0' }
      }
    },
    series: [
      // 摄入热量柱状图（蓝色）
      {
        name: '摄入热量',
        type: 'bar',
        barGap: '10%',
        data: intakeData,
        itemStyle: {
          color: '#409eff',
          borderRadius: [4, 4, 0, 0]
        },
        barWidth: '30%',
        animationDuration: 1500,
        animationEasing: 'cubicOut',
        animationDelay: function(idx) {
          return idx * 200
        }
      },
      // 消耗热量柱状图（绿色）
      {
        name: '消耗热量',
        type: 'bar',
        barGap: '10%',
        data: burnData,
        itemStyle: {
          color: '#67c23a',
          borderRadius: [4, 4, 0, 0]
        },
        barWidth: '30%',
        animationDuration: 1500,
        animationEasing: 'cubicOut',
        animationDelay: function(idx) {
          return idx * 200 + 100
        }
      },
      // 推荐摄入基准线（红色虚线）
      {
        name: '基准线',
        type: 'line',
        data: last7Days.map(() => recommendedDailyCalories.value),
        lineStyle: { color: '#f56c6c', type: 'dashed', width: 2 },
        symbol: 'none',
        tooltip: { formatter: '日均推荐摄入量: ' + recommendedDailyCalories.value + '千卡' },
        z: 10
      }
    ]
  }

  energyChart.setOption(option)
}

// 监听图表容器变化，必要时重新初始化
watch(() => energyChartRef.value, () => {
  if (energyChartRef.value && !energyChart) {
    initEnergyChart()
  }
})

// 组件挂载时加载数据
onMounted(() => {
  loadData()
})
</script>

<style scoped>
/* 饮食管理页面容器 */
.diet-container {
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

.stats-card {
  margin-top: 20px;
}

/* 统计数据网格布局 */
.stats-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  padding: 16px;
  background: var(--color-bg-white);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border-light);
  transition: all var(--transition-fast);
}

.stat-item:hover {
  border-color: var(--color-primary);
  box-shadow: var(--shadow-sm);
}

.stat-item .label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: 6px;
}

.stat-item .value {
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

.analysis-item {
  display: flex;
  flex-direction: column;
  padding: 16px;
  background: var(--color-bg-white);
  border-radius: var(--radius-md);
  border-left: 4px solid var(--color-warning);
  transition: all var(--transition-fast);
}

.analysis-item:hover {
  box-shadow: var(--shadow-sm);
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

/* 移动端响应式布局 */
@media (max-width: 768px) {
  .stats-content,
  .analysis-content {
    grid-template-columns: 1fr;
  }
}

.chart-card {
  margin-top: 20px;
}

/* 图表容器样式 */
.chart-wrapper {
  width: 100%;
  height: 400px;
  position: relative;
  background: var(--color-bg-white);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border-light);
  padding: 16px;
  transition: all var(--transition-base);
}

.chart-wrapper:hover {
  box-shadow: var(--shadow-base);
}

.chart {
  width: 100%;
  height: 100%;
}

@media (max-width: 768px) {
  .chart-wrapper {
    height: 300px;
  }
}
</style>
