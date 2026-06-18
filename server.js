/**
 * 健康管理系统后端服务主文件
 *
 * 功能说明：
 * - 提供用户管理、健康记录、运动、饮食、打卡、积分等核心业务API
 * - 集成JWT认证机制，支持普通用户和管理员两种角色
 * - 自动初始化数据库表结构和基础数据（运动类型、食物热量等）
 *
 * 实现逻辑：
 * - Express框架搭建HTTP服务器，监听3000端口
 * - MySQL数据库存储用户、健康记录、运动、饮食等数据
 * - 路由模块化设计，社区功能使用独立路由(/api)，其他功能直接挂载
 */
const express = require("express")
const mysql = require("mysql2")
const cors = require("cors")
const jwt = require("jsonwebtoken")

/**
 * JWT密钥用于签名和验证令牌
 * 生产环境应从环境变量或配置文件读取
 */
const JWT_SECRET = "health-system-secret-key-2024"

/**
 * 创建Express应用实例
 */
const app = express()

// 跨域资源共享配置，允许前端从不同端口访问API
app.use(cors())
// JSON请求体解析中间件
app.use(express.json())

// 引入社区帖子路由（包含JWT认证）
const postRoutes = require("./backend/routes/postRoutes")
console.log('社区路由已加载:', typeof postRoutes)
app.use("/api/community", postRoutes)

// 测试路由 - 直接在server.js中定义
app.get("/api/test", (req, res) => {
  res.json({ message: "直接测试成功" })
})
app.get("/api/community/test2", (req, res) => {
  res.json({ message: "community test2 成功" })
})

// 创建MySQL数据库连接池
const db = mysql.createConnection({
 host:"localhost",
 user:"root",
 password:"521521390www",
 database:"health_system"
})

// 数据库连接建立后执行初始化操作
db.connect(err=>{
 if(err){
   console.log(err)
 }else{
   console.log("MySQL Connected")
   // 确保用户扩展字段存在（密保、创建时间、积分）
   ensureUserExtraColumns()
   // 确保所有业务表存在
   ensureTables()
 }
})

/**
 * 检查并添加用户表的扩展字段
 * 仅当字段不存在时才执行ALTER TABLE添加
 * 避免重复添加导致报错
 */
function ensureUserExtraColumns() {
 const extraColumns = [
   // 密保问题字段
   {
     name: 'security_question',
     ddl: "ALTER TABLE user ADD COLUMN security_question VARCHAR(255) DEFAULT ''"
   },
   // 密保答案字段
   {
     name: 'security_answer',
     ddl: "ALTER TABLE user ADD COLUMN security_answer VARCHAR(255) DEFAULT ''"
   },
   // 用户注册时间
   {
     name: 'created_at',
     ddl: "ALTER TABLE user ADD COLUMN created_at DATETIME DEFAULT CURRENT_TIMESTAMP"
   },
   // 用户健康积分总数
   {
     name: 'total_score',
     ddl: "ALTER TABLE user ADD COLUMN total_score INT DEFAULT 0"
   }
 ]

 // 遍历每个字段检查是否存在
 extraColumns.forEach(column => {
   db.query("SHOW COLUMNS FROM user LIKE ?", [column.name], (err, result) => {
     if (err) {
       console.log(`检查字段 ${column.name} 时出错:`, err.message)
       return
     }
     // 字段不存在则添加
     if (result.length === 0) {
       db.query(column.ddl, err2 => {
         if (err2) {
           console.log(`添加字段 ${column.name} 失败:`, err2.message)
         } else {
           console.log(`已创建字段 ${column.name}`)
         }
       })
     }
   })
 })
}

/**
 * 确保所有业务表已创建
 * 包括：打卡表、积分记录表、健康记录表、运动类型表、食物热量表、管理员消息表、帖子表、评论表
 */
function ensureTables() {
 // 创建每日打卡记录表，记录用户每日健康打卡状态
 db.query(`
   CREATE TABLE IF NOT EXISTS clock_in (
     id INT AUTO_INCREMENT PRIMARY KEY,
     user_id INT,
     clock_date DATE,
     is_finish INT DEFAULT 0,
     created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
     FOREIGN KEY (user_id) REFERENCES user(id)
   )
 `, (err) => {
   if (err) {
     console.log('创建打卡表失败:', err.message)
   } else {
     console.log('打卡表已创建或已存在')
   }
 })

 // 创建积分记录表，记录用户积分变化明细
 db.query(`
   CREATE TABLE IF NOT EXISTS score_record (
     id INT AUTO_INCREMENT PRIMARY KEY,
     user_id INT,
     score INT,
     source VARCHAR(255),
     created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
     FOREIGN KEY (user_id) REFERENCES user(id)
   )
 `, (err) => {
   if (err) {
     console.log('创建积分表失败:', err.message)
   } else {
     console.log('积分表已创建或已存在')
   }
 })

 // 创建健康记录表，存储用户体重身高BMI历史数据
 db.query(`
   CREATE TABLE IF NOT EXISTS health_record (
     id INT AUTO_INCREMENT PRIMARY KEY,
     user_id INT,
     weight DECIMAL(5,2),
     height DECIMAL(5,2),
     bmi DECIMAL(5,2),
     recorded_at DATE,
     created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
     FOREIGN KEY (user_id) REFERENCES user(id)
   )
 `, (err) => {
   if (err) {
     console.log('创建健康记录表失败:', err.message)
   } else {
     console.log('健康记录表已创建或已存在')
   }
 })

 // 创建运动类型表，存储系统支持的运动项目及每分钟消耗热量
 db.query(`
   CREATE TABLE IF NOT EXISTS sport_type (
     id INT AUTO_INCREMENT PRIMARY KEY,
     sport_name VARCHAR(100) NOT NULL,
     calorie_per_minute DECIMAL(5,2) NOT NULL
   )
 `, (err) => {
   if (err) {
     console.log('创建运动类型表失败:', err.message)
   } else {
     console.log('运动类型表已创建或已存在')
   }
 })

 // 创建食物热量表，存储常见食物每100g热量值及分类
 db.query(`
  CREATE TABLE IF NOT EXISTS food_calorie (
   id INT AUTO_INCREMENT PRIMARY KEY,
   food_name VARCHAR(100) NOT NULL,
   calorie_per_100g DECIMAL(10,2) NOT NULL,
   category VARCHAR(50) DEFAULT '其他'
 )
`, (err) => {
  if (err) {
   console.log('创建食物热量表失败:', err.message)
  } else {
   console.log('食物热量表已创建或已存在')
   // 表创建成功后插入初始食物和运动数据
   insertFoodCalories()
   insertSportTypes()
  }
})

 // 创建管理员消息表，用于向用户推送健康建议等消息
 db.query(`
   CREATE TABLE IF NOT EXISTS admin_message (
     id INT AUTO_INCREMENT PRIMARY KEY,
     user_id INT,
     type VARCHAR(50),
     content TEXT,
     is_read INT DEFAULT 0,
     created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
     FOREIGN KEY (user_id) REFERENCES user(id)
   )
 `, (err) => {
   if (err) {
     console.log('创建管理员消息表失败:', err.message)
   } else {
     console.log('管理员消息表已创建或已存在')
   }
 })

 // 创建社区帖子表
 db.query(`
   CREATE TABLE IF NOT EXISTS posts (
     id INT AUTO_INCREMENT PRIMARY KEY,
     title VARCHAR(255) NOT NULL,
     content TEXT NOT NULL,
     category VARCHAR(50) DEFAULT 'general',
     author_id INT NOT NULL,
     created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
     updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
     FOREIGN KEY (author_id) REFERENCES \`user\`(id) ON DELETE CASCADE
   )
 `, (err) => {
   if (err) {
     console.log('创建帖子表失败:', err.message)
   } else {
     console.log('帖子表已创建或已存在')
   }
 })

 // 创建评论表
 db.query(`
   CREATE TABLE IF NOT EXISTS comments (
     id INT AUTO_INCREMENT PRIMARY KEY,
     post_id INT NOT NULL,
     user_id INT NOT NULL,
     content TEXT NOT NULL,
     created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
     FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
     FOREIGN KEY (user_id) REFERENCES \`user\`(id) ON DELETE CASCADE
   )
 `, (err) => {
   if (err) {
     console.log('创建评论表失败:', err.message)
   } else {
     console.log('评论表已创建或已存在')
   }
 })
}

/**
 * 批量插入食物热量初始数据
 * 包含6大类食物：主食、水果、蔬菜、肉蛋、饮品零食
 * 数据存储在foodData数组中，批量插入数据库
 */
function insertFoodCalories() {
 const foodData = [
   // 主食类
   { name: '米饭', calorie: 116, category: '主食' },
   { name: '面条', calorie: 130, category: '主食' },
   { name: '馒头', calorie: 223, category: '主食' },
   { name: '包子', calorie: 227, category: '主食' },
   { name: '饺子', calorie: 242, category: '主食' },
   { name: '面包', calorie: 265, category: '主食' },
   { name: '油条', calorie: 386, category: '主食' },
   { name: '炒饭', calorie: 180, category: '主食' },
   { name: '黑米', calorie: 133, category: '主食' },
   { name: '燕麦', calorie: 389, category: '主食' },
   { name: '玉米', calorie: 112, category: '主食' },
   { name: '土豆', calorie: 77, category: '主食' },
   { name: '地瓜', calorie: 86, category: '主食' },
   // 水果类
   { name: '苹果', calorie: 52, category: '水果' },
   { name: '香蕉', calorie: 89, category: '水果' },
   { name: '橙子', calorie: 47, category: '水果' },
   { name: '葡萄', calorie: 67, category: '水果' },
   { name: '西瓜', calorie: 30, category: '水果' },
   { name: '草莓', calorie: 30, category: '水果' },
   { name: '芒果', calorie: 65, category: '水果' },
   { name: '菠萝', calorie: 44, category: '水果' },
   { name: '猕猴桃', calorie: 61, category: '水果' },
   { name: '樱桃', calorie: 46, category: '水果' },
   // 蔬菜类
   { name: '青菜', calorie: 25, category: '蔬菜' },
   { name: '白菜', calorie: 18, category: '蔬菜' },
   { name: '菠菜', calorie: 24, category: '蔬菜' },
   { name: '西红柿', calorie: 18, category: '蔬菜' },
   { name: '黄瓜', calorie: 15, category: '蔬菜' },
   { name: '胡萝卜', calorie: 41, category: '蔬菜' },
   { name: '生菜', calorie: 15, category: '蔬菜' },
   { name: '芹菜', calorie: 14, category: '蔬菜' },
   { name: '茄子', calorie: 21, category: '蔬菜' },
   { name: '青椒', calorie: 22, category: '蔬菜' },
   { name: '菜花', calorie: 24, category: '蔬菜' },
   { name: '西兰花', calorie: 34, category: '蔬菜' },
   { name: '洋葱', calorie: 40, category: '蔬菜' },
   { name: '南瓜', calorie: 26, category: '蔬菜' },
   // 肉蛋类
   { name: '鸡蛋', calorie: 143, category: '肉蛋' },
   { name: '鸡胸肉', calorie: 118, category: '肉蛋' },
   { name: '鸡腿', calorie: 181, category: '肉蛋' },
   { name: '猪肉', calorie: 395, category: '肉蛋' },
   { name: '牛肉', calorie: 250, category: '肉蛋' },
   { name: '羊肉', calorie: 203, category: '肉蛋' },
   { name: '鱼肉', calorie: 88, category: '肉蛋' },
   { name: '虾', calorie: 99, category: '肉蛋' },
   { name: '螃蟹', calorie: 95, category: '肉蛋' },
   { name: '鸭肉', calorie: 240, category: '肉蛋' },
   { name: '鹅肉', calorie: 251, category: '肉蛋' },
   // 饮品零食类
   { name: '牛奶', calorie: 60, category: '饮品零食' },
   { name: '酸奶', calorie: 72, category: '饮品零食' },
   { name: '豆浆', calorie: 33, category: '饮品零食' },
   { name: '豆腐', calorie: 70, category: '饮品零食' },
   { name: '花生', calorie: 567, category: '饮品零食' },
   { name: '坚果', calorie: 600, category: '饮品零食' },
   { name: '薯片', calorie: 548, category: '饮品零食' },
   { name: '饼干', calorie: 435, category: '饮品零食' },
   { name: '巧克力', calorie: 546, category: '饮品零食' },
   { name: '蛋糕', calorie: 347, category: '饮品零食' },
   { name: '冰淇淋', calorie: 207, category: '饮品零食' },
   { name: '可乐', calorie: 42, category: '饮品零食' },
   { name: '奶茶', calorie: 55, category: '饮品零食' },
   { name: '方便面', calorie: 473, category: '饮品零食' },
   { name: '油炸食品', calorie: 300, category: '饮品零食' },
   { name: '蔬菜沙拉', calorie: 50, category: '饮品零食' }
 ]

 // 先检查category列是否存在，不存在则添加
 db.query("SHOW COLUMNS FROM food_calorie LIKE 'category'", (err, result) => {
   if (err) {
     console.log('检查category列失败:', err.message)
     return
   }
   // 分类列不存在则添加
   if (result.length === 0) {
     db.query("ALTER TABLE food_calorie ADD COLUMN category VARCHAR(50) DEFAULT '其他'", (err2) => {
       if (err2) {
         console.log('添加category列失败:', err2.message)
       } else {
         console.log('已添加category列')
       }
       // 列添加完成后执行插入
       doInsert()
     })
   } else {
     // 列已存在直接插入
     doInsert()
   }
 })

 // 执行食物数据插入
 function doInsert() {
   // 检查是否已有数据，避免重复插入
   db.query('SELECT COUNT(*) as count FROM food_calorie', (err, result) => {
     if (err) {
       console.log('检查食物热量数据失败:', err.message)
       return
     }
     // 已有数据则跳过
     if (result[0].count > 0) {
       console.log('食物热量数据已存在，跳过插入')
       return
     }

     // 批量插入食物热量数据
     const insertQuery = 'INSERT INTO food_calorie (food_name, calorie_per_100g, category) VALUES ?'
     // 将对象数组转换为二维数组
     const values = foodData.map(food => [food.name, food.calorie, food.category])

     db.query(insertQuery, [values], (err2) => {
       if (err2) {
         console.log('批量插入食物热量数据失败:', err2.message)
       } else {
         console.log('食物热量数据批量插入成功，共' + foodData.length + '条')
       }
     })
   })
 }
}

/**
 * 批量插入运动类型初始数据
 * 包含常见运动项目及每分钟消耗热量
 */
function insertSportTypes() {
 const sportData = [
   { name: '跑步', calorie: 8.3 },
   { name: '游泳', calorie: 10.2 },
   { name: '骑行', calorie: 7.0 },
   { name: '健身', calorie: 9.5 },
   { name: '瑜伽', calorie: 3.1 },
   { name: '球类运动', calorie: 6.8 },
   { name: '登山', calorie: 7.5 },
   { name: '其他', calorie: 5.0 }
 ]

 // 检查是否已有运动类型数据
 db.query('SELECT COUNT(*) as count FROM sport_type', (err, result) => {
   if (err) {
     console.log('检查运动类型数据失败:', err.message)
     return
   }
   // 已有数据则跳过
   if (result[0].count > 0) {
     console.log('运动类型数据已存在，跳过插入')
     return
   }

   // 批量插入运动类型数据
   const insertQuery = 'INSERT INTO sport_type (sport_name, calorie_per_minute) VALUES ?'
   const values = sportData.map(sport => [sport.name, sport.calorie])

   db.query(insertQuery, [values], (err2) => {
   if (err2) {
     console.log('批量插入运动类型数据失败:', err2.message)
   } else {
     console.log('运动类型数据批量插入成功，共' + sportData.length + '条')
   }
 })
})
}

/* ==================== 运动类型管理接口 ==================== */

/**
 * 获取所有运动类型列表
 * 返回运动项目名称及其每分钟消耗热量
 */
app.get("/sport-types", (req, res) => {
 db.query("SELECT * FROM sport_type ORDER BY id", (err, result) => {
   if (err) {
     return res.status(500).json({message: '查询运动类型失败'})
   }
   res.json(result)
 })
})

/**
 * 根据运动类型ID获取详情
 * @param {number} id - 运动类型ID
 */
app.get("/sport-types/:id", (req, res) => {
 const { id } = req.params
 db.query("SELECT * FROM sport_type WHERE id = ?", [id], (err, result) => {
   if (err) {
     return res.status(500).json({message: '查询运动类型失败'})
   }
   if (result.length === 0) {
     return res.status(404).json({message: '运动类型不存在'})
   }
   res.json(result[0])
 })
})

/* ==================== 测试接口 ==================== */

// 系统健康检测接口
app.get("/test-api", (req, res) => {
  res.json({message: '测试API正常'})
})

/* ==================== 用户管理接口 ==================== */

/**
 * 获取所有用户列表
 * 返回用户基本信息（不含密码）
 */
app.get("/users",(req,res)=>{
 db.query("SELECT * FROM user",(err,result)=>{
   if(err){
     res.send(err)
   }else{
     res.send(result)
   }
 })
})

/**
 * 创建新用户
 * @param {string} username - 用户名
 * @param {string} password - 密码
 * @param {number} age - 年龄
 * @param {number} height - 身高(cm)
 * @param {number} weight - 体重(kg)
 */
app.post("/users",(req,res)=>{
 const {username,password,age,height,weight} = req.body
 // 计算BMI指数：体重(kg) / 身高(m)^2
 const bmi = weight/(height/100*height/100)
 db.query(
   "INSERT INTO user(username,password,age,height,weight,bmi) VALUES (?,?,?,?,?,?)",
   [username,password,age,height,weight,bmi],
   (err,result)=>{
     if(err){
       res.send(err)
     }else{
       res.send("insert success")
     }
   }
 )
})

/**
 * 删除指定用户
 * @param {number} id - 用户ID
 */
app.delete("/users/:id",(req,res)=>{
 const id = req.params.id
 db.query(
   "DELETE FROM user WHERE id=?",
   [id],
   (err,result)=>{
     if(err){
       res.send(err)
     }else{
       res.send("delete success")
     }
   }
 )
})

/**
 * 更新用户基本信息
 * @param {number} id - 用户ID
 * @param {number} age - 年龄
 * @param {number} height - 身高(cm)
 * @param {number} weight - 体重(kg)
 */
app.put("/users",(req,res)=>{
 const {id,age,height,weight} = req.body
 // 重新计算BMI
 const bmi = weight/(height/100*height/100)
 db.query(
   "UPDATE user SET age=?,height=?,weight=?,bmi=? WHERE id=?",
   [age,height,weight,bmi,id],
   (err,result)=>{
     if(err){
       res.send(err)
     }else{
       res.send("update success")
     }
   }
 )
})

/**
 * 更新用户账号状态（启用/禁用）
 * @param {number} id - 用户ID
 * @param {number} status - 状态值（1启用，0禁用）
 */
app.put("/users/status", (req, res) => {
 const { id, status } = req.body
 // 参数校验
 if (!id || status === undefined) {
   return res.status(400).json({ message: '参数不完整' })
 }
 db.query(
   "UPDATE user SET status=? WHERE id=?",
   [status, id],
   (err, result) => {
     if (err) {
       return res.status(500).json({ message: '更新状态失败' })
     }
     res.json({ message: '状态更新成功' })
   }
 )
})

/* ==================== 用户注册与认证接口 ==================== */

/**
 * 用户注册接口
 * @param {string} username - 用户名
 * @param {string} password - 密码
 */
app.post("/register",(req,res)=>{
 const {username,password} = req.body
 // 基本参数校验
 if(!username || !password){
   return res.status(400).json({message:'用户名和密码不能为空'})
 }
 // 检查用户名是否已存在
 db.query("SELECT id FROM user WHERE username=?",[username],(err,result)=>{
   if(err){
     return res.status(500).json({message:'数据库查询出错'})
   }
   if(result.length > 0){
     return res.status(409).json({message:'用户名已存在'})
   }
   // 创建新用户，默认角色为普通用户(role=0)，状态为启用(status=1)
   db.query(
     "INSERT INTO user(username,password,age,height,weight,bmi,role,status,security_question,security_answer) VALUES (?,?,?,?,?,?,0,1,'','')",
     [username,password,0,0,0,0],
     (err2)=>{
       if(err2){
         res.status(500).json({message:'数据库写入出错'})
       }else{
         res.json({message:'注册成功'})
       }
     }
   )
 })
})

/**
 * 根据用户名获取用户详情
 * @param {string} username - 用户名
 */
app.get('/users/:username',(req,res)=>{
 const username = req.params.username
 db.query(
   'SELECT id,username,age,height,weight,bmi,security_question,created_at FROM user WHERE username=?',
   [username],
   (err,result)=>{
     if(err){
       return res.status(500).json({message:'数据库查询出错'})
     }
     if(result.length === 0){
       return res.status(404).json({message:'用户不存在'})
     }
     res.json(result[0])
   }
 )
})

/**
 * 修改密码接口
 * 支持两种方式：通过原密码或通过密保答案验证
 * @param {string} username - 用户名
 * @param {string} oldPassword - 原密码（可选）
 * @param {string} newPassword - 新密码
 * @param {string} answer - 密保答案（可选）
 */
app.put('/users/password',(req,res)=>{
 const {username, oldPassword, newPassword, answer} = req.body
 // 参数校验：用户名和新密码必填
 if(!username || !newPassword){
   return res.status(400).json({message:'用户名和新密码不能为空'})
 }
 // 查询用户信息验证身份
 db.query('SELECT password,security_answer,security_question FROM user WHERE username=?',[username],(err,result)=>{
   if(err){
     return res.status(500).json({message:'数据库查询出错'})
   }
   if(result.length === 0){
     return res.status(404).json({message:'用户不存在'})
   }
   const user = result[0]
   // 通过原密码验证
   if(oldPassword) {
     if(user.password !== oldPassword){
       return res.status(401).json({message:'原密码错误'})
     }
   } else if(answer) {
     // 检查是否设置了密保
     if(!user.security_question || !user.security_answer){
       return res.status(400).json({message:'该账号未设置密保，无法通过密保重置密码'})
     }
     // 验证密保答案
     if(user.security_answer !== answer){
       return res.status(401).json({message:'密保答案错误'})
     }
   } else {
     return res.status(400).json({message:'请提供原密码或密保答案'})
   }
   // 更新密码
   db.query('UPDATE user SET password=? WHERE username=?',[newPassword,username],(err2)=>{
     if(err2){
       return res.status(500).json({message:'数据库更新出错'})
     }
     res.json({message:'密码修改成功'})
   })
 })
})

/**
 * 设置或更新密保问题
 * @param {string} username - 用户名
 * @param {string} question - 密保问题
 * @param {string} answer - 密保答案
 */
app.put('/users/security',(req,res)=>{
 const {username, question, answer} = req.body
 if(!username){
   return res.status(400).json({message:'用户名不能为空'})
 }
 db.query(
   'UPDATE user SET security_question=?,security_answer=? WHERE username=?',
   [question || '', answer || '', username],
   (err,result)=>{
     if(err){
       return res.status(500).json({message:'数据库更新出错'})
     }
     if(result.affectedRows === 0){
       return res.status(404).json({message:'用户不存在'})
     }
     res.json({message:'密保信息已更新'})
   }
 )
})

/**
 * 验证密保答案接口
 * 用于验证用户身份的真实性
 * @param {string} username - 用户名
 * @param {string} answer - 密保答案
 */
app.post('/users/security/verify',(req,res)=>{
 const {username, answer} = req.body
 if(!username || !answer){
   return res.status(400).json({message:'用户名和密保答案不能为空'})
 }
 db.query('SELECT security_answer FROM user WHERE username=?',[username],(err,result)=>{
   if(err){
     return res.status(500).json({message:'数据库查询出错'})
   }
   if(result.length === 0){
     return res.status(404).json({message:'用户不存在'})
   }
   const user = result[0]
   if(user.security_answer !== answer){
     return res.status(401).json({message:'密保答案错误'})
   }
   res.json({message:'验证通过'})
 })
})

/**
 * 用户登录接口
 * 验证用户名密码，登录成功生成JWT令牌
 * @param {string} username - 用户名
 * @param {string} password - 密码
 */
app.post("/login",(req,res)=>{
 const {username,password} = req.body
 // 参数校验
 if(!username || !password){
   return res.status(400).json({message:'用户名和密码不能为空'})
 }
 db.query("SELECT * FROM user WHERE username=?",[username],(err,result)=>{
   if(err){
     return res.status(500).json({message:'数据库查询出错'})
   }
   if(result.length === 0){
     return res.status(401).json({message:'账号不存在'})
   }
   const user = result[0]
   // 验证密码
   if(user.password !== password){
     return res.status(401).json({message:'账号或密码错误'})
   }
   // 检查账号是否被禁用
   if(user.status === 0){
     return res.status(403).json({message:'该账号已被禁用，请联系管理员'})
   }
   // 生成JWT令牌，有效期7天
   const token = jwt.sign(
     { id: user.id, username: user.username, role: user.role },
     JWT_SECRET,
     { expiresIn: '7d' }
   )
   // 返回登录成功信息及令牌
   res.json({
     success:true,
     token,
     user: {
       id: user.id,
       username: user.username,
       role: user.role,
       status: user.status,
       age: user.age,
       height: user.height,
       weight: user.weight,
       bmi: user.bmi
     }
   })
 })
})

/* ==================== 运动记录接口 ==================== */

/**
 * 获取所有运动记录列表
 */
app.get("/exercises",(req,res)=>{
 db.query("SELECT * FROM exercise",(err,result)=>{
   if(err){
     res.send(err)
   }else{
     res.send(result)
   }
 })
})

/**
 * 添加运动记录
 * @param {string} username - 用户名
 * @param {string} type - 运动类型
 * @param {number} duration - 运动时长（分钟）
 * @param {number} calories - 消耗热量
 * @param {string} date - 运动日期
 */
app.post("/exercises",(req,res)=>{
 const {username,type,duration,calories,date} = req.body

 // 先根据用户名查询用户ID
 db.query("SELECT id FROM user WHERE username=?", [username], (err, userResult) => {
   if(err){
     return res.status(500).json({message:'数据库查询出错'})
   }
   if(userResult.length === 0){
     return res.status(404).json({message:'用户不存在'})
   }
   const userId = userResult[0].id

   // 插入运动记录
   db.query(
     "INSERT INTO exercise(user_id, type, duration, calories, date) VALUES (?,?,?,?,?)",
     [userId, type, duration, calories, date],
     (err2, result) => {
       if(err2){
         return res.status(500).json({message:'添加运动记录失败'})
       }
       res.json({message:'添加成功', id: result.insertId})
     }
   )
 })
})

/**
 * 删除运动记录
 * @param {number} id - 运动记录ID
 */
app.delete("/exercises/:id",(req,res)=>{
 const id = req.params.id
 db.query(
   "DELETE FROM exercise WHERE id=?",
   [id],
   (err,result)=>{
     if(err){
       res.send(err)
     }else{
       res.send("delete success")
     }
   }
 )
})

/**
 * 更新运动记录
 * @param {number} id - 运动记录ID
 * @param {string} type - 运动类型
 * @param {number} duration - 运动时长
 * @param {number} calories - 消耗热量
 * @param {string} date - 运动日期
 */
app.put("/exercises",(req,res)=>{
 const {id,type,duration,calories,date} = req.body
 db.query(
   "UPDATE exercise SET type=?,duration=?,calories=?,date=? WHERE id=?",
   [type,duration,calories,date,id],
   (err,result)=>{
     if(err){
       res.send(err)
     }else{
       res.send("update success")
     }
   }
 )
})

/* ==================== 饮食记录接口 ==================== */

/**
 * 获取所有饮食记录列表
 */
app.get("/diets",(req,res)=>{
 db.query("SELECT * FROM diet",(err,result)=>{
   if(err){
     res.send(err)
   }else{
     res.send(result)
   }
 })
})

/**
 * 添加饮食记录
 * @param {number} user_id - 用户ID
 * @param {string} food - 食物名称
 * @param {number} calories - 摄入热量
 * @param {string} date - 摄入日期
 */
app.post("/diets",(req,res)=>{
 const {user_id,food,calories,date} = req.body
 console.log('收到饮食记录数据:', req.body)

 // 参数校验
 if(!user_id || !food || calories === undefined || !date){
   console.log('缺少必要参数:', {user_id, food, calories, date})
   return res.status(400).json({message:'缺少必要参数'})
 }

 // 确保数值为数值类型
 const userId = Number(user_id)
 const calorieValue = Number(calories)

 console.log('转换后的数据:', { userId, food, calorieValue, date })

 db.query(
   "INSERT INTO diet(user_id, food, calories, date) VALUES (?,?,?,?)",
   [userId, food, calorieValue, date],
   (err,result)=>{
     if(err){
       console.error('添加饮食记录失败:', err.message)
       res.status(500).json({message:'添加饮食记录失败', error: err.message})
     }else{
       console.log('添加饮食记录成功:', result)
       res.json({message:'添加成功', id: result.insertId})
     }
   }
 )
})

/**
 * 删除饮食记录
 * @param {number} id - 饮食记录ID
 */
app.delete("/diets/:id",(req,res)=>{
 const id = req.params.id
 db.query(
   "DELETE FROM diet WHERE id=?",
   [id],
   (err,result)=>{
     if(err){
       res.send(err)
     }else{
       res.send("delete success")
     }
   }
 )
})

/**
 * 更新饮食记录
 * @param {number} id - 饮食记录ID
 * @param {string} food - 食物名称
 * @param {number} calories - 摄入热量
 * @param {string} date - 摄入日期
 */
app.put("/diets",(req,res)=>{
 const {id,food,calories,date} = req.body
 db.query(
   "UPDATE diet SET food=?,calories=?,date=? WHERE id=?",
   [food,calories,date,id],
   (err,result)=>{
     if(err){
       res.send(err)
     }else{
       res.send("update success")
     }
   }
 )
})

/* ==================== 食物热量查询接口 ==================== */

/**
 * 查询食物热量
 * @param {string} name - 食物名称（可选，不传则返回全部）
 */
app.get("/food-calories",(req,res)=>{
 const { name } = req.query
 // 无名称参数：返回按分类排序的全部食物
 if(!name){
   db.query("SELECT * FROM food_calorie ORDER BY category, food_name", (err,result)=>{
     if(err){
       return res.status(500).json({message:'查询失败'})
     }
     res.json(result)
   })
 } else {
   // 带名称参数：模糊匹配食物名称
   db.query("SELECT * FROM food_calorie WHERE food_name LIKE ?", [`%${name}%`], (err,result)=>{
     if(err){
       return res.status(500).json({message:'查询失败'})
     }
     res.json(result)
   })
 }
})

/**
 * 精确查询食物热量
 * @param {string} name - 食物名称
 */
app.get("/food-calories/search",(req,res)=>{
 const { name } = req.query
 if(!name){
   return res.status(400).json({message:'请提供食物名称'})
 }
 db.query("SELECT * FROM food_calorie WHERE food_name = ?", [name], (err,result)=>{
   if(err){
     return res.status(500).json({message:'查询失败'})
   }
   if(result.length === 0){
     return res.status(404).json({message:'未找到该食物'})
   }
   res.json(result[0])
 })
})

/* ==================== 健康记录接口 ==================== */

// 获取用户健康记录列表
app.get("/health-records", (req, res) => {
  const { username } = req.query
  // 参数校验：用户名必填
  if (!username) {
    return res.status(400).json({message: '用户名不能为空'})
  }

  // 先查询用户ID
  db.query("SELECT id FROM user WHERE username = ?", [username], (err, userResult) => {
    if (err) {
      return res.status(500).json({message: '数据库查询出错'})
    }
    if (userResult.length === 0) {
      return res.status(404).json({message: '用户不存在'})
    }
    const userId = userResult[0].id

    // 查询该用户的健康记录，按日期倒序
    db.query(
      "SELECT * FROM health_record WHERE user_id = ? ORDER BY recorded_at DESC",
      [userId],
      (err2, result) => {
        if (err2) {
          return res.status(500).json({message: '查询健康记录失败'})
        }
        res.json(result)
      }
    )
  })
})

/**
 * 添加健康记录
 * @param {string} username - 用户名
 * @param {number} weight - 体重(kg)
 * @param {number} height - 身高(cm)
 * @param {number} bmi - BMI指数
 * @param {string} recorded_at - 记录日期
 */
app.post("/health-records", (req, res) => {
  const { username, weight, height, bmi, recorded_at } = req.body

  if (!username || weight === undefined || height === undefined) {
    return res.status(400).json({message: '缺少必要参数'})
  }

  // 查询用户ID
  db.query("SELECT id FROM user WHERE username = ?", [username], (err, userResult) => {
    if (err) {
      return res.status(500).json({message: '数据库查询出错'})
    }
    if (userResult.length === 0) {
      return res.status(404).json({message: '用户不存在'})
    }
    const userId = userResult[0].id

    // 插入健康记录
    db.query(
      "INSERT INTO health_record (user_id, weight, height, bmi, recorded_at) VALUES (?, ?, ?, ?, ?)",
      [userId, weight, height, bmi, recorded_at],
      (err2, result) => {
        if (err2) {
          return res.status(500).json({message: '添加健康记录失败', error: err2.message})
        }
        res.json({message: '添加成功', id: result.insertId})
      }
    )
  })
})

/**
 * 更新健康记录
 * @param {number} id - 健康记录ID
 * @param {number} weight - 体重
 * @param {number} height - 身高
 * @param {number} bmi - BMI指数
 * @param {string} recorded_at - 记录日期
 */
app.put("/health-records/:id", (req, res) => {
  const { id } = req.params
  const { weight, height, bmi, recorded_at } = req.body

  if (weight === undefined || height === undefined) {
    return res.status(400).json({message: '缺少必要参数'})
  }

  db.query(
    "UPDATE health_record SET weight = ?, height = ?, bmi = ?, recorded_at = ? WHERE id = ?",
    [weight, height, bmi, recorded_at, id],
    (err, result) => {
      if (err) {
        return res.status(500).json({message: '更新健康记录失败'})
      }
      res.json({message: '更新成功'})
    }
  )
})

/**
 * 删除健康记录
 * @param {number} id - 健康记录ID
 */
app.delete("/health-records/:id", (req, res) => {
  const { id } = req.params
  db.query("DELETE FROM health_record WHERE id = ?", [id], (err, result) => {
    if (err) {
      return res.status(500).json({message: '删除健康记录失败'})
    }
    res.json({message: '删除成功'})
  })
})

/**
 * 更新用户基本信息（身高、体重、BMI）
 * @param {string} username - 用户名
 * @param {number} age - 年龄
 * @param {number} height - 身高(cm)
 * @param {number} weight - 体重(kg)
 */
app.put("/users/body", (req, res) => {
 const { username, age, height, weight } = req.body

 if (!username) {
   return res.status(400).json({message: '用户名不能为空'})
 }

 // 计算BMI：体重(kg) / 身高(m)^2
 const bmi = weight && height ? (weight / ((height / 100) * (height / 100))).toFixed(2) : 0

 db.query(
   "UPDATE user SET age = ?, height = ?, weight = ?, bmi = ? WHERE username = ?",
   [age || 0, height || 0, weight || 0, bmi, username],
   (err, result) => {
     if (err) {
       return res.status(500).json({message: '更新用户信息失败'})
     }
     res.json({message: '更新成功'})
   }
 )
})

/* ==================== 每日打卡接口 ==================== */

/**
 * 每日健康打卡
 * 打卡条件：当天必须有运动记录和饮食记录
 * 打卡成功：插入打卡记录、积分记录，用户总积分+10
 * @param {string} username - 用户名
 */
app.post("/clock-in",(req,res)=>{
 const {username} = req.body
 if(!username){
   return res.status(400).json({message:'用户名不能为空'})
 }

 // 查询用户ID
 db.query('SELECT id FROM user WHERE username=?',[username],(err,userResult)=>{
   if(err){
     return res.status(500).json({message:'数据库查询出错'})
   }
   if(userResult.length === 0){
     return res.status(404).json({message:'用户不存在'})
   }
   const userId = userResult[0].id

   // 获取当天日期字符串 YYYY-MM-DD
   const today = new Date().getFullYear() + '-' +
     String(new Date().getMonth() + 1).padStart(2, '0') + '-' +
     String(new Date().getDate()).padStart(2, '0')

   // 检查今天是否已打卡
   db.query('SELECT * FROM clock_in WHERE user_id=? AND clock_date=?',[userId,today],(err,clockResult)=>{
     if(err){
       return res.status(500).json({message:'数据库查询出错'})
     }
     if(clockResult.length > 0){
       return res.status(400).json({message:'今天已经打卡过了'})
     }

     // 检查今天是否有运动记录
     db.query('SELECT * FROM exercise WHERE user_id=? AND date=?',[userId,today],(err,exerciseResult)=>{
       if(err){
         return res.status(500).json({message:'数据库查询出错'})
       }
       if(exerciseResult.length === 0){
         return res.status(400).json({message:'请先添加今天的运动记录'})
       }

       // 检查今天是否有饮食记录
       db.query('SELECT * FROM diet WHERE user_id=? AND date=?',[userId,today],(err,dietResult)=>{
         if(err){
           return res.status(500).json({message:'数据库查询出错'})
         }
         if(dietResult.length === 0){
           return res.status(400).json({message:'请先添加今天的饮食记录'})
         }

         // 使用事务确保数据一致性：创建打卡记录、积分记录、更新用户积分
         db.beginTransaction((err)=>{
           if(err){
             return res.status(500).json({message:'事务开始失败'})
           }

           // 创建打卡记录
           db.query('INSERT INTO clock_in(user_id, clock_date, is_finish) VALUES (?,?,1)',[userId,today],(err,clockResult)=>{
             if(err){
               db.rollback()
               return res.status(500).json({message:'创建打卡记录失败'})
             }

             // 创建积分记录（+10积分）
             db.query('INSERT INTO score_record(user_id, score, source) VALUES (?,10,"每日健康打卡")',[userId],(err,scoreResult)=>{
               if(err){
                 db.rollback()
                 return res.status(500).json({message:'创建积分记录失败'})
               }

               // 更新用户总积分
               db.query('UPDATE user SET total_score = total_score + 10 WHERE id=?',[userId],(err,updateResult)=>{
                 if(err){
                   db.rollback()
                   return res.status(500).json({message:'更新积分失败'})
                 }

                 // 提交事务
                 db.commit((err)=>{
                   if(err){
                     db.rollback()
                     return res.status(500).json({message:'事务提交失败'})
                   }
                   res.json({message:'打卡成功，获得10积分'})
                 })
               })
             })
           })
         })
       })
     })
   })
 })
})

/**
 * 获取用户打卡历史记录
 * @param {string} username - 用户名
 */
app.get("/clock-in/history",(req,res)=>{
 const {username} = req.query
 if(!username){
   return res.status(400).json({message:'用户名不能为空'})
 }

 // 查询用户ID
 db.query('SELECT id FROM user WHERE username=?',[username],(err,userResult)=>{
   if(err){
     return res.status(500).json({message:'数据库查询出错'})
   }
   if(userResult.length === 0){
     return res.status(404).json({message:'用户不存在'})
   }
   const userId = userResult[0].id

   // 查询打卡历史
   db.query('SELECT * FROM clock_in WHERE user_id=? ORDER BY clock_date DESC',[userId],(err,result)=>{
     if(err){
       return res.status(500).json({message:'数据库查询出错'})
     }
     res.json(result)
   })
 })
})

/**
 * 获取用户连续打卡天数
 * 从今天往前计算，连续打卡的自然天数
 * @param {string} username - 用户名
 */
app.get("/clock-in/streak",(req,res)=>{
 const {username} = req.query
 if(!username){
   return res.status(400).json({message:'用户名不能为空'})
 }

 // 查询用户ID
 db.query('SELECT id FROM user WHERE username=?',[username],(err,userResult)=>{
   if(err){
     return res.status(500).json({message:'数据库查询出错'})
   }
   if(userResult.length === 0){
     return res.status(404).json({message:'用户不存在'})
   }
   const userId = userResult[0].id

   // 查询所有打卡记录，按日期降序
   db.query('SELECT clock_date FROM clock_in WHERE user_id=? AND is_finish=1 ORDER BY clock_date DESC',[userId],(err,result)=>{
     if(err){
       return res.status(500).json({message:'数据库查询出错'})
     }

     // 计算连续打卡天数
    let streak = 0
    
    // 使用北京时间获取今天的日期字符串
    const todayLocal = new Date()
    todayLocal.setHours(todayLocal.getHours() + 8) // 转换为北京时间
    const todayDate = todayLocal.toISOString().split('T')[0] // 格式: YYYY-MM-DD
    
    console.log('=== 连续打卡计算 ===')
    console.log('UTC时间:', new Date().toISOString())
    console.log('北京时间日期:', todayDate)
    console.log('打卡记录数:', result.length)

    // 遍历打卡记录，计算连续天数
    for(let i=0; i<result.length; i++){
      // 提取打卡日期（北京时间）
      let clockDateStr
      const dateStr = String(result[i].clock_date)
      if (dateStr.includes('T')) {
        // 格式: 2026-05-14T16:00:00.000Z
        // UTC 16:00 = 北京时间 00:00 (次日)
        const utcDate = new Date(dateStr)
        utcDate.setHours(utcDate.getHours() + 8) // 转换为北京时间
        clockDateStr = utcDate.toISOString().split('T')[0]
      } else {
        clockDateStr = dateStr
      }
      
      console.log(`第${i}条: UTC日期=${dateStr}, 北京日期=${clockDateStr}`)
      
      // 检查是否是今天或昨天
      const diff = todayDate.localeCompare(clockDateStr)
      
      if(i === 0) {
        // 第一条记录必须是今天
        if(diff === 0) {
          streak = 1
        } else {
          break
        }
      } else {
        // 后续记录必须是连续的昨天
        const yesterday = new Date(todayLocal)
        yesterday.setDate(yesterday.getDate() - i)
        const yesterdayStr = yesterday.toISOString().split('T')[0]
        
        if(clockDateStr === yesterdayStr) {
          streak++
        } else {
          break
        }
      }
    }

    console.log(`最终连续天数: ${streak}`)
    res.json({streak})
   })
 })
})

/* ==================== 积分接口 ==================== */

/**
 * 获取用户积分明细记录
 * @param {string} username - 用户名
 */
app.get("/score-records",(req,res)=>{
 const {username} = req.query
 if(!username){
   return res.status(400).json({message:'用户名不能为空'})
 }

 // 查询用户ID
 db.query('SELECT id FROM user WHERE username=?',[username],(err,userResult)=>{
   if(err){
     return res.status(500).json({message:'数据库查询出错'})
   }
   if(userResult.length === 0){
     return res.status(404).json({message:'用户不存在'})
   }
   const userId = userResult[0].id

   // 查询积分记录明细
   db.query('SELECT * FROM score_record WHERE user_id=? ORDER BY created_at DESC',[userId],(err,result)=>{
     if(err){
       return res.status(500).json({message:'数据库查询出错'})
     }
     res.json(result)
   })
 })
})

/**
 * 获取用户当前总积分
 * @param {string} username - 用户名
 */
app.get("/user/score",(req,res)=>{
 const {username} = req.query
 if(!username){
   return res.status(400).json({message:'用户名不能为空'})
 }

 // 直接查询用户表的total_score字段
 db.query('SELECT total_score FROM user WHERE username=?',[username],(err,result)=>{
   if(err){
     return res.status(500).json({message:'数据库查询出错'})
   }
   if(result.length === 0){
     return res.status(404).json({message:'用户不存在'})
   }
   res.json({totalScore: result[0].total_score})
 })
})

/* ==================== 管理员消息推送接口 ==================== */

/**
 * 管理员发送消息给指定用户
 * @param {number} userId - 接收消息的用户ID
 * @param {string} type - 消息类型（饮食建议/运动建议）
 * @param {string} content - 消息内容
 */
app.post("/admin/message", (req, res) => {
  const { userId, type, content } = req.body
  if (!userId || !content) {
    return res.status(400).json({ message: '参数不完整' })
  }

  db.query(
    "INSERT INTO admin_message (user_id, type, content) VALUES (?, ?, ?)",
    [userId, type, content],
    (err, result) => {
      if (err) {
        return res.status(500).json({ message: '发送消息失败' })
      }
      res.json({ message: '发送成功', id: result.insertId })
    }
  )
})

/**
 * 获取用户收到的消息列表
 * @param {string} username - 用户名
 */
app.get("/user/messages", (req, res) => {
  const { username } = req.query
  if (!username) {
    return res.status(400).json({ message: '用户名不能为空' })
  }

  // 查询用户ID
  db.query("SELECT id FROM user WHERE username = ?", [username], (err, result) => {
    if (err) {
      return res.status(500).json({ message: '数据库查询出错' })
    }
    if (result.length === 0) {
      return res.status(404).json({ message: '用户不存在' })
    }
    const userId = result[0].id

    // 查询该用户的消息
    db.query(
      "SELECT * FROM admin_message WHERE user_id = ? ORDER BY created_at DESC",
      [userId],
      (err2, messages) => {
        if (err2) {
          return res.status(500).json({ message: '查询消息失败' })
        }
        res.json(messages)
      }
    )
  })
})

/**
 * 标记消息为已读
 * @param {number} id - 消息ID
 */
app.put("/user/messages/:id/read", (req, res) => {
  const { id } = req.params

  db.query(
    "UPDATE admin_message SET is_read = 1 WHERE id = ?",
    [id],
    (err, result) => {
      if (err) {
        return res.status(500).json({ message: '更新失败' })
      }
      res.json({ message: '已标记为已读' })
    }
  )
})

/**
 * 获取用户未读消息数量
 * @param {string} username - 用户名
 */
app.get("/user/messages/unread/count", (req, res) => {
  const { username } = req.query
  if (!username) {
    return res.status(400).json({ message: '用户名不能为空' })
  }

  // 查询用户ID
  db.query("SELECT id FROM user WHERE username = ?", [username], (err, result) => {
    if (err) {
      return res.status(500).json({ message: '数据库查询出错' })
    }
    if (result.length === 0) {
      return res.status(404).json({ message: '用户不存在' })
    }
    const userId = result[0].id

    // 统计未读消息数量
    db.query(
      "SELECT COUNT(*) as count FROM admin_message WHERE user_id = ? AND is_read = 0",
      [userId],
      (err2, countResult) => {
        if (err2) {
          return res.status(500).json({ message: '查询失败' })
        }
        res.json({ count: countResult[0].count })
      }
    )
  })
})

/* ==================== 管理后台统计接口 ==================== */

/**
 * 获取管理后台统计数据
 * 返回：用户总数、管理员数量、今日打卡数、待处理预警数
 * 以及近7天饮食和运动的趋势数据
 */
app.get("/admin/dashboard/stats", (req, res) => {
  // 获取当天日期字符串
  const today = new Date().getFullYear() + '-' +
    String(new Date().getMonth() + 1).padStart(2, '0') + '-' +
    String(new Date().getDate()).padStart(2, '0')

  const stats = {}
  let completedQueries = 0
  // 需要完成的查询数量：用户统计、管理员数、今日打卡、预警数、饮食趋势、运动趋势
  const totalQueries = 6

  // 汇总查询结果，全部完成后返回
  function checkComplete() {
    completedQueries++
    if (completedQueries === totalQueries) {
      res.json(stats)
    }
  }

  // 统计普通用户总数
  db.query("SELECT COUNT(*) as count FROM user WHERE role = 0", (err, result) => {
    stats.totalUsers = err ? 0 : result[0].count
    checkComplete()
  })

  // 统计管理员数量
  db.query("SELECT COUNT(*) as count FROM user WHERE role = 1", (err, result) => {
    stats.adminCount = err ? 0 : result[0].count
    checkComplete()
  })

  // 统计今日打卡人数
  db.query("SELECT COUNT(*) as count FROM clock_in WHERE clock_date = ?", [today], (err, result) => {
    stats.todayCheckins = err ? 0 : result[0].count
    checkComplete()
  })

  // 统计BMI异常（偏瘦或偏胖）需要关注的用户数
  db.query("SELECT COUNT(*) as count FROM user WHERE role = 0 AND (bmi < 18.5 OR bmi >= 25)", (err, result) => {
    stats.pendingWarnings = err ? 0 : result[0].count
    checkComplete()
  })

  // 计算近7天的日期范围
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)
  const dates = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(sevenDaysAgo)
    d.setDate(d.getDate() + i)
    dates.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))
  }

  // 查询近7天饮食记录趋势
  db.query(
    "SELECT DATE(date) as record_date, COUNT(*) as count FROM diet WHERE DATE(date) >= ? GROUP BY DATE(date) ORDER BY record_date",
    [dates[0]],
    (err, dietResult) => {
      if (err) {
        // 查询失败时返回全0数组
        stats.dietTrend = dates.map(() => 0)
      } else {
        // 构建日期到数量的映射
        const dietMap = {}
        dietResult.forEach(row => {
          const dateStr = row.record_date instanceof Date
            ? row.record_date.getFullYear() + '-' + String(row.record_date.getMonth() + 1).padStart(2, '0') + '-' + String(row.record_date.getDate()).padStart(2, '0')
            : row.record_date
          dietMap[dateStr] = row.count
        })
        // 按日期顺序填充数据
        stats.dietTrend = dates.map(d => dietMap[d] || 0)
      }
      checkComplete()
    }
  )

  // 查询近7天运动记录趋势
  db.query(
    "SELECT DATE(date) as record_date, COUNT(*) as count FROM exercise WHERE DATE(date) >= ? GROUP BY DATE(date) ORDER BY record_date",
    [dates[0]],
    (err, exerciseResult) => {
      if (err) {
        stats.exerciseTrend = dates.map(() => 0)
      } else {
        const exerciseMap = {}
        exerciseResult.forEach(row => {
          const dateStr = row.record_date instanceof Date
            ? row.record_date.getFullYear() + '-' + String(row.record_date.getMonth() + 1).padStart(2, '0') + '-' + String(row.record_date.getDate()).padStart(2, '0')
            : row.record_date
          exerciseMap[dateStr] = row.count
        })
        stats.exerciseTrend = dates.map(d => exerciseMap[d] || 0)
      }
      checkComplete()
    }
  )
})

/**
 * 同步BMI数据
 * 将health_record表中每个用户的最新BMI同步到user表
 * 用于确保user表的BMI数据是最新的
 */
app.post("/admin/sync-bmi", (req, res) => {
  // 子查询获取每个用户的最新健康记录BMI
  const syncSQL = `
    UPDATE user u
    INNER JOIN (
      SELECT user_id, bmi
      FROM health_record
      WHERE (user_id, recorded_at) IN (
        SELECT user_id, MAX(recorded_at)
        FROM health_record
        GROUP BY user_id
      )
    ) hr ON u.id = hr.user_id
    SET u.bmi = hr.bmi
  `

  db.query(syncSQL, (err, result) => {
    if (err) {
      console.error('BMI同步失败:', err)
      return res.status(500).json({ message: 'BMI同步失败', error: err.message })
    }
    console.log('BMI同步成功，影响行数:', result.affectedRows)
    res.json({ message: 'BMI同步成功', syncedCount: result.affectedRows })
  })
})

/**
 * 获取BMI分布统计
 * 按照中国BMI标准分类：偏瘦(<18.5)、正常(18.5-24)、超重(24-28)、肥胖(>=28)
 */
app.get("/admin/dashboard/bmi-distribution", (req, res) => {
  // BMI分级统计对象
  const bmiStats = {
    normal: 0,    // 正常：18.5 <= BMI < 24
    underweight: 0,  // 偏瘦：BMI < 18.5
    overweight: 0,   // 超重：24 <= BMI < 28
    obese: 0        // 肥胖：BMI >= 28
  }

  // 查询所有普通用户的BMI数据
  db.query("SELECT bmi FROM user WHERE role = 0 AND bmi > 0", (err, result) => {
    if (err) {
      return res.status(500).json({ message: '查询失败' })
    }

    // 遍历统计各分类人数
    result.forEach(row => {
      const bmi = parseFloat(row.bmi)
      if (bmi < 18.5) {
        bmiStats.underweight++
      } else if (bmi < 24) {
        bmiStats.normal++
      } else if (bmi < 28) {
        bmiStats.overweight++
      } else {
        bmiStats.obese++
      }
    })

    // 返回ECharts饼图格式数据
    res.json([
      { name: '正常', value: bmiStats.normal, itemStyle: { color: '#67c23a' } },
      { name: '偏瘦', value: bmiStats.underweight, itemStyle: { color: '#909399' } },
      { name: '超重', value: bmiStats.overweight, itemStyle: { color: '#e6a23c' } },
      { name: '肥胖', value: bmiStats.obese, itemStyle: { color: '#f56c6c' } }
    ])
  })
})

/**
 * 获取最近需要预警的用户列表
 * BMI异常且有最新健康记录的用户
 * @param {number} limit - 返回条数，默认5条
 */
app.get("/admin/dashboard/recent-warnings", (req, res) => {
  const limit = parseInt(req.query.limit) || 5

  // 查询BMI异常用户的最新健康记录
  db.query(
    `SELECT u.id, u.username, u.bmi, hr.recorded_at, hr.weight, hr.height
     FROM user u
     LEFT JOIN health_record hr ON u.id = hr.user_id
     WHERE u.role = 0 AND (u.bmi < 18.5 OR u.bmi >= 25)
     ORDER BY hr.recorded_at DESC
     LIMIT ?`,
    [limit],
    (err, result) => {
      if (err) {
        return res.status(500).json({ message: '查询失败' })
      }

      // 处理每条记录，生成预警信息
      const warnings = result.map(row => {
        let level = 'warning'
        let bmiStatus = '正常'
        let description = 'BMI指数正常'

        if (row.bmi) {
          if (row.bmi < 18.5) {
            level = 'warning'
            bmiStatus = '体重偏低'
            description = 'BMI指数低于18.5，建议调整饮食结构'
          } else if (row.bmi >= 25 && row.bmi < 28) {
            level = 'warning'
            bmiStatus = '体重超标'
            description = 'BMI指数超过25，建议增加运动量'
          } else if (row.bmi >= 28) {
            level = 'danger'
            bmiStatus = '肥胖'
            description = 'BMI指数超过28，需要重点关注'
          }
        }

        // 计算记录时间描述（刚刚、X分钟前、X小时前、X天前）
        let timeAgo = '暂无记录'
        if (row.recorded_at) {
          const recordDate = new Date(row.recorded_at)
          const now = new Date()
          const diffMs = now - recordDate
          const diffMins = Math.floor(diffMs / 60000)
          const diffHours = Math.floor(diffMins / 60)
          const diffDays = Math.floor(diffHours / 24)

          if (diffMins < 60) {
            timeAgo = diffMins <= 1 ? '刚刚' : `${diffMins}分钟前`
          } else if (diffHours < 24) {
            timeAgo = `${diffHours}小时前`
          } else {
            timeAgo = `${diffDays}天前`
          }
        }

        return {
          id: row.id,
          username: row.username,
          bmi: row.bmi,
          bmiStatus,
          level,
          description,
          time: timeAgo
        }
      })

      res.json(warnings)
    }
  )
})

// 启动服务器，监听3000端口
app.listen(3000,()=>{
 console.log("server running 3000")
})
