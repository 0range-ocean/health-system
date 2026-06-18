/**
 * 社区帖子控制器
 *
 * 功能说明：
 * - 提供社区帖子的CRUD操作接口
 * - 支持帖子发布、查看、修改、删除
 * - 集成JWT认证确保只有登录用户才能发帖和评论
 *
 * 实现逻辑：
 * - 帖子数据存储在posts表，作者关联user表
 * - 评论存储在comments表，关联帖子和用户
 * - 所有修改操作需验证当前用户是否为帖子/评论作者
 */
const db = require('../config/db')

/**
 * 获取所有帖子列表
 * 支持按分类筛选，返回帖子基本信息及作者用户名
 * @param {string} category - 帖子分类（可选）
 */
const getAllPosts = (req, res) => {
 const { category } = req.query
 let sql = `
   SELECT p.*, u.username as author_name
   FROM posts p
   JOIN user u ON p.author_id = u.id
 `
 const params = []

 if (category) {
   sql += ' WHERE p.category = ?'
   params.push(category)
 }

 sql += ' ORDER BY p.created_at DESC'

 db.query(sql, params, (err, results) => {
   if (err) {
     return res.status(500).json({ message: '获取帖子列表失败' })
   }
   res.json(results)
 })
}

/**
 * 获取单个帖子详情
 */
const getPostById = (req, res) => {
 const { id } = req.params

 db.query(
   `SELECT p.*, u.username as author_name
    FROM posts p
    JOIN user u ON p.author_id = u.id
    WHERE p.id = ?`,
   [id],
   (err, posts) => {
     if (err) {
       return res.status(500).json({ message: '获取帖子失败' })
     }
     if (posts.length === 0) {
       return res.status(404).json({ message: '帖子不存在' })
     }

     db.query(
       `SELECT c.*, u.username as commentator
        FROM comments c
        JOIN user u ON c.user_id = u.id
        WHERE c.post_id = ?
        ORDER BY c.created_at ASC`,
       [id],
       (err2, comments) => {
         if (err2) {
           return res.status(500).json({ message: '获取评论失败' })
         }
         res.json({
           ...posts[0],
           comments
         })
       }
     )
   }
 )
}

/**
 * 创建新帖子
 */
const createPost = (req, res) => {
 const { title, content, category } = req.body
 const authorId = req.user.id

 if (!title || !content) {
   return res.status(400).json({ message: '标题和内容不能为空' })
 }

 db.query(
   'INSERT INTO posts (title, content, category, author_id) VALUES (?, ?, ?, ?)',
   [title, content, category || 'general', authorId],
   (err, result) => {
     if (err) {
       return res.status(500).json({ message: '创建帖子失败' })
     }
     res.status(201).json({
       message: '帖子创建成功',
       postId: result.insertId
     })
   }
 )
}

/**
 * 更新帖子
 */
const updatePost = (req, res) => {
 const { id } = req.params
 const { title, content, category } = req.body
 const userId = req.user.id

 db.query('SELECT author_id FROM posts WHERE id = ?', [id], (err, posts) => {
   if (err) {
     return res.status(500).json({ message: '查询帖子失败' })
   }
   if (posts.length === 0) {
     return res.status(404).json({ message: '帖子不存在' })
   }
   if (posts[0].author_id !== userId) {
     return res.status(403).json({ message: '无权修改此帖子' })
   }

   db.query(
     'UPDATE posts SET title = ?, content = ?, category = ? WHERE id = ?',
     [title, content, category, id],
     (err2) => {
       if (err2) {
         return res.status(500).json({ message: '更新帖子失败' })
       }
       res.json({ message: '帖子更新成功' })
     }
   )
 })
}

/**
 * 删除帖子
 */
const deletePost = (req, res) => {
 const { id } = req.params
 const userId = req.user.id
 const userRole = req.user.role

 db.query('SELECT author_id FROM posts WHERE id = ?', [id], (err, posts) => {
   if (err) {
     return res.status(500).json({ message: '查询帖子失败' })
   }
   if (posts.length === 0) {
     return res.status(404).json({ message: '帖子不存在' })
   }

   if (posts[0].author_id !== userId && userRole !== 1) {
     return res.status(403).json({ message: '无权删除此帖子' })
   }

   db.query('DELETE FROM posts WHERE id = ?', [id], (err2) => {
     if (err2) {
       return res.status(500).json({ message: '删除帖子失败' })
     }
     res.json({ message: '帖子删除成功' })
   })
 })
}

/**
 * 添加评论
 * postId 从 URL 参数获取
 */
const addComment = (req, res) => {
 const postId = req.params.id  // 从URL获取
 const { content } = req.body
 const userId = req.user.id

 if (!content) {
   return res.status(400).json({ message: '评论内容不能为空' })
 }

 db.query('SELECT id FROM posts WHERE id = ?', [postId], (err, posts) => {
   if (err) {
     return res.status(500).json({ message: '查询帖子失败' })
   }
   if (posts.length === 0) {
     return res.status(404).json({ message: '帖子不存在' })
   }

   db.query(
     'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)',
     [postId, userId, content],
     (err2, result) => {
       if (err2) {
         return res.status(500).json({ message: '添加评论失败' })
       }
       res.status(201).json({
         message: '评论成功',
         commentId: result.insertId
       })
     }
   )
 })
}

/**
 * 删除评论
 */
const deleteComment = (req, res) => {
 const { id } = req.params
 const userId = req.user.id
 const userRole = req.user.role

 db.query('SELECT user_id FROM comments WHERE id = ?', [id], (err, comments) => {
   if (err) {
     return res.status(500).json({ message: '查询评论失败' })
   }
   if (comments.length === 0) {
     return res.status(404).json({ message: '评论不存在' })
   }

   if (comments[0].user_id !== userId && userRole !== 1) {
     return res.status(403).json({ message: '无权删除此评论' })
   }

   db.query('DELETE FROM comments WHERE id = ?', [id], (err2) => {
     if (err2) {
       return res.status(500).json({ message: '删除评论失败' })
     }
     res.json({ message: '评论删除成功' })
   })
 })
}

/**
 * 获取帖子分类列表
 */
const getCategories = (req, res) => {
 db.query(
   `SELECT category, COUNT(*) as count
    FROM posts
    GROUP BY category
    ORDER BY count DESC`,
   (err, results) => {
     if (err) {
       return res.status(500).json({ message: '获取分类失败' })
     }
     res.json(results)
   }
 )
}

module.exports = {
 getAllPosts,
 getPostById,
 createPost,
 updatePost,
 deletePost,
 addComment,
 deleteComment,
 getCategories
}
