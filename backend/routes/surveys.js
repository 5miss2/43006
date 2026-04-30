const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth, optionalAuth } = require('../middleware/auth');
const { validateSurveyData, validatePublishRequirements } = require('../middleware/validation');
const surveyController = require('../controllers/surveyController');

const router = express.Router();

// 检查express-validator验证结果的中间件
const checkValidationResult = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      message: '验证失败', 
      errors: errors.array().map(e => e.msg) 
    });
  }
  next();
};

// 创建新问卷
router.post('/', auth, [
  body('title')
    .notEmpty()
    .withMessage('问卷标题不能为空')
    .isLength({ max: 200 })
    .withMessage('问卷标题不能超过200个字符'),
  body('description')
    .optional()
    .isLength({ max: 2000 })
    .withMessage('问卷描述不能超过2000个字符'),
  checkValidationResult,
  validateSurveyData
], surveyController.createSurvey);

// 获取用户的问卷列表
router.get('/my', auth, surveyController.getUserSurveys);

// 获取单个问卷详情（可选认证，用于已发布问卷的填写）
router.get('/:id', optionalAuth, surveyController.getSurveyById);

// 更新问卷
router.put('/:id', auth, [
  body('title')
    .optional()
    .isLength({ max: 200 })
    .withMessage('问卷标题不能超过200个字符'),
  body('description')
    .optional()
    .isLength({ max: 2000 })
    .withMessage('问卷描述不能超过2000个字符'),
  checkValidationResult,
  validateSurveyData
], surveyController.updateSurvey);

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
