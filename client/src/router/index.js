/**
 * Vue Router路由配置文件
 *
 * 功能说明：
 * - 定义系统所有路由规则
 * - 管理用户端和管理员端的页面导航
 * - 实现路由守卫验证用户身份
 *
 * 实现逻辑：
 * - 用户端路由：登录、仪表盘、健康、运动、饮食、打卡、个人中心、社区
 * - 管理员路由：登录、首页、用户管理、预警管理、社区管理、设置
 * - 管理员路由使用守卫验证是否已登录且具有管理员角色
 */
import { createRouter, createWebHistory } from 'vue-router'

// 引入各页面组件
import Login from '../views/login.vue'
import Dashboard from '../views/dashboard.vue'
import Health from '../views/health.vue'
import Exercise from '../views/exercise.vue'
import Diet from '../views/diet.vue'
import Profile from '../views/profile.vue'
import ClockIn from '../views/clock-in.vue'
import UserCommunity from '../views/UserCommunity.vue'
import AdminHome from '../views/AdminHome.vue'
import AdminLogin from '../views/AdminLogin.vue'
import AdminUsers from '../views/AdminUsers.vue'
import AdminWarning from '../views/AdminWarning.vue'
import AdminSettings from '../views/AdminSettings.vue'
import AdminCommunity from '../views/AdminCommunity.vue'

/**
 * 路由配置数组
 * path: 路由路径
 * component: 对应页面组件
 */
const routes = [
 // ==================== 用户端路由 ====================
 // 根路径默认跳转登录页
 { path: '/', component: Login },
 // 登录页
 { path: '/login', component: Login },
 // 仪表盘首页
 { path: '/dashboard', component: Dashboard },
 // 健康记录管理
 { path: '/health', component: Health },
 // 运动记录管理
 { path: '/exercise', component: Exercise },
 // 饮食记录管理
 { path: '/diet', component: Diet },
 // 个人中心
 { path: '/profile', component: Profile },
 // 每日打卡
 { path: '/clock-in', component: ClockIn },
 // 用户社区
 { path: '/community', component: UserCommunity },

 // ==================== 管理员端路由 ====================
 // 管理员登录页
 { path: '/admin/login', component: AdminLogin },
 // 管理员首页
 { path: '/admin/home', component: AdminHome },
 // 用户管理
 { path: '/admin/users', component: AdminUsers },
 // 用户预警管理
 { path: '/admin/warning', component: AdminWarning },
 // 管理员设置
 { path: '/admin/settings', component: AdminSettings },
 // 管理员社区管理
 { path: '/admin/community', component: AdminCommunity }
]

// 创建Vue Router实例
const router = createRouter({
 // 使用HTML5 History模式
 history: createWebHistory(),
 // 路由配置
 routes
})

/**
 * 路由前置守卫
 * 验证访问管理员页面时的身份权限
 *
 * @param {Object} to - 目标路由对象
 * @param {Object} from - 来源路由对象
 * @returns {string|boolean} - 验证通过返回true，否则重定向到登录页
 */
router.beforeEach((to, from) => {
 // 仅对管理员路由进行身份验证（除管理员登录页外）
 if (to.path.startsWith('/admin') && to.path !== '/admin/login') {
   // 检查本地存储中是否存在用户信息
   const userStr = localStorage.getItem('user')
   if (!userStr) {
     // 未登录，重定向到管理员登录页
     return '/admin/login'
   }

   // 解析用户信息
   const user = JSON.parse(userStr)

   // 验证用户角色：role为1表示管理员
   // 非管理员用户禁止访问管理员后台
   if (Number(user.role) !== 1) {
     return '/admin/login'
   }
 }

 // 验证通过，允许访问
 return true
})

export default router
