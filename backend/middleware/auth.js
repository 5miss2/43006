const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    // 从请求头获取token
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: '无权限访问，请先登录' });
    }
    
    // 验证token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // 查找用户
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({ message: '用户不存在' });
    }
    
    // 将用户信息添加到请求对象
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Token无效' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token已过期' });
    }
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 可选的认证中间件（用于不需要登录但可以获取用户信息的场景）
const optionalAuth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return next();
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (user) {
      req.user = user;
    }
    next();
  } catch (error) {
    next();
  }
};

// 管理员权限验证
const adminAuth = async (req, res, next) => {
  try {
    // 先执行普通认证
    await auth(req, res, () => {});
    
    if (!req.user) {
      return res.status(401).json({ message: '无权限访问' });
    }
    
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: '需要管理员权限' });
    }
    
    next();
  } catch (error) {
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

module.exports = { auth, optionalAuth, adminAuth };
