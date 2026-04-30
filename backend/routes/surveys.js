const express = require('express');
const { body } = require('express-validator');
const { auth, optionalAuth } = require('../middleware/auth');
const surveyController = require('../controllers/surveyController');

const router = express.Router();

// 创建新问卷
router.post('/', auth, [
  body('title')
    .notEmpty()
    .withMessage('问卷标题不能为空')
    .isLength({ max: 200 })
    .withMessage('问卷标题不能超过200个字符')
], surveyController.createSurvey);

// 获取用户的问卷列表
router.get('/my', auth, surveyController.getUserSurveys);

// 获取单个问卷详情（可选认证，用于已发布问卷的填写）
router.get('/:id', optionalAuth, surveyController.getSurveyById);

// 更新问卷
router.put('/:id', auth, surveyController.updateSurvey);

// 删除问卷
router.delete('/:id', auth, surveyController.deleteSurvey);

// 发布问卷
router.post('/:id/publish', auth, surveyController.publishSurvey);

// 关闭问卷
router.post('/:id/close', auth, surveyController.closeSurvey);

// 复制问卷
router.post('/:id/copy', auth, surveyController.copySurvey);

// 获取问卷统计信息
router.get('/:id/stats', auth, surveyController.getSurveyStats);

module.exports = router;
