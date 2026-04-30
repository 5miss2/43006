const express = require('express');
const { body } = require('express-validator');
const { auth, optionalAuth } = require('../middleware/auth');
const responseController = require('../controllers/responseController');

const router = express.Router();

// 提交问卷回答（可选认证，用于匿名回答）
router.post('/:surveyId', optionalAuth, [
  body('answers')
    .isArray()
    .withMessage('回答格式无效')
], responseController.submitResponse);

// 获取问卷的所有回答（需要认证）
router.get('/survey/:surveyId', auth, responseController.getSurveyResponses);

// 获取问卷回答的统计数据（需要认证）
router.get('/survey/:surveyId/stats', auth, responseController.getResponseStats);

// 导出问卷回答数据（需要认证）
router.get('/survey/:surveyId/export', auth, responseController.exportResponses);

// 获取单个回答详情（需要认证）
router.get('/:id', auth, responseController.getResponseById);

module.exports = router;
