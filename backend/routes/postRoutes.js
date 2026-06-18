/**
 * 社区帖子路由模块
 *
 * 功能说明：
 * - 定义社区帖子相关API路由
 * - 集成JWT认证中间件保护发帖、评论、删除等写操作
 * - GET请求公开访问，POST/PUT/DELETE需要登录认证
 */
const express = require('express')
const router = express.Router()
const postController = require('../controllers/postController')
const authMiddleware = require('../middleware/authMiddleware')

// 测试路由
router.get('/test', (req, res) => {
  res.json({ message: '社区路由测试成功' })
})

// 获取所有帖子列表
router.get('/posts', (req, res) => {
  postController.getAllPosts(req, res)
})

// 获取帖子分类统计
router.get('/posts/categories', (req, res) => {
  postController.getCategories(req, res)
})

// 获取单个帖子详情（含评论）
router.get('/posts/:id', (req, res) => {
  postController.getPostById(req, res)
})

// 创建新帖子
router.post('/posts', authMiddleware, (req, res) => {
  postController.createPost(req, res)
})

// 更新帖子
router.put('/posts/:id', authMiddleware, (req, res) => {
  postController.updatePost(req, res)
})

// 删除帖子
router.delete('/posts/:id', authMiddleware, (req, res) => {
  postController.deletePost(req, res)
})

// 添加评论
router.post('/posts/:id/comments', authMiddleware, (req, res) => {
  postController.addComment(req, res)
})

// 删除评论
router.delete('/posts/comments/:id', authMiddleware, (req, res) => {
  postController.deleteComment(req, res)
})

module.exports = router
