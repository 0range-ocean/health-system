/**
 * MySQL数据库连接模块（回调风格）
 * 用于兼容使用回调的代码
 */
const mysql = require('mysql2')

const connection = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '521521390www',
  database: process.env.DB_NAME || 'health_system',
  multipleStatements: true
})

connection.connect((err) => {
  if (err) {
    console.error('数据库连接失败:', err)
  }
})

module.exports = connection
