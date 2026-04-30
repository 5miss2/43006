const express = require('express');
const { body } = require('express-validator');
const { auth } = require('../middleware/auth');
const authController = require('../controllers/authController');

const router = express.Router();

// 注册路由
router.post('/register', [
  body('username')
    .isLength({ min: 3, max: 30 })
    .withMessage('用户名长度应在3-30个字符之间')
    .trim(),
  body('email')
    .isEmail()
    .withMessage('请输入有效的邮箱地址')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('密码长度至少为6个字符')
], authController.register);

// 登录路由
router.post('/login', [
  body('email')
    .isEmail()
    .withMessage('请输入有效的邮箱地址')
    .normalizeEmail(),
  body('password')
    .exists()
    .withMessage('请输入密码')
], authController.login);

// 获取当前用户信息（需要认证）
router.get('/me', auth, authController.getCurrentUser);

// 更改密码（需要认证）
router.put('/change-password', auth, [
  body('currentPassword')
    .exists()
    .withMessage('请输入当前密码'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('新密码长度至少为6个字符')
], authController.changePassword);

// 刷新Token（需要认证）
router.post('/refresh-token', auth, authController.refreshToken);

module.exports = router;
