/**
 * JWT认证中间件
 *
 * 功能说明：
 * - 验证请求头中的JWT令牌
 * - 解析并验证token有效性和时效性
 * - 验证失败返回401/403错误，验证成功将用户信息注入req对象
 */
const jwt = require('jsonwebtoken')

/**
 * JWT签名密钥
 * 应与server.js中保持一致
 */
const JWT_SECRET = "health-system-secret-key-2024"

/**
 * 认证中间件函数
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization

  if (!authHeader) {
    return res.status(401).json({ message: '未提供认证令牌' })
  }

  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: '令牌格式无效' })
  }

  const token = authHeader.substring(7)

  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    req.user = decoded
    next()
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: '令牌已过期，请重新登录' })
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: '令牌无效' })
    }
    return res.status(401).json({ message: '认证失败' })
  }
}

/**
 * 可选的认证中间件
 */
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next()
  }

  const token = authHeader.substring(7)

  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    req.user = decoded
  } catch (error) {
    // Token无效时忽略，继续处理请求
  }

  next()
}

module.exports = authMiddleware
