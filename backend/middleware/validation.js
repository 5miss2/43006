const { body, validationResult } = require('express-validator');

// 验证问题数据
const validateQuestion = (question, index) => {
  const errors = [];
  const questionNum = `第${index + 1}题`;

  // 验证必填字段
  if (!question.id) {
    errors.push(`${questionNum}: 缺少问题ID`);
  }

  if (!question.type) {
    errors.push(`${questionNum}: 缺少问题类型`);
  } else {
    // 验证问题类型有效性
    const validTypes = ['single', 'multiple', 'text', 'rating', 'date'];
    if (!validTypes.includes(question.type)) {
      errors.push(`${questionNum}: 无效的问题类型 "${question.type}"`);
    }
  }

  if (!question.title || question.title.trim() === '') {
    errors.push(`${questionNum}: 问题标题不能为空`);
  }

  // 根据问题类型验证
  switch (question.type) {
    case 'single':
    case 'multiple':
      // 验证选项
      if (!question.options || !Array.isArray(question.options)) {
        errors.push(`${questionNum}: 单选/多选题必须包含选项数组`);
      } else {
        if (question.options.length < 2) {
          errors.push(`${questionNum}: 至少需要2个选项`);
        }

        // 验证每个选项
        const optionValues = new Set();
        question.options.forEach((opt, optIndex) => {
          if (!opt.id) {
            errors.push(`${questionNum}: 第${optIndex + 1}个选项缺少ID`);
          }
          if (!opt.text || opt.text.trim() === '') {
            errors.push(`${questionNum}: 第${optIndex + 1}个选项文本不能为空`);
          }
          if (opt.value !== undefined && opt.value !== null) {
            if (optionValues.has(opt.value)) {
              errors.push(`${questionNum}: 选项值 "${opt.value}" 重复`);
            }
            optionValues.add(opt.value);
          }
        });
      }
      break;

    case 'rating':
      // 验证评分设置
      const min = question.settings?.min ?? 1;
      const max = question.settings?.max ?? 5;
      
      if (typeof min !== 'number' || min < 1) {
        errors.push(`${questionNum}: 最低分必须是大于等于1的数字`);
      }
      if (typeof max !== 'number' || max > 10) {
        errors.push(`${questionNum}: 最高分必须是小于等于10的数字`);
      }
      if (min >= max) {
        errors.push(`${questionNum}: 最低分必须小于最高分`);
      }
      break;

    // text和date类型不需要特殊验证
    case 'text':
    case 'date':
    default:
      break;
  }

  // 验证逻辑跳转规则
  if (question.logic && Array.isArray(question.logic)) {
    question.logic.forEach((logic, logicIndex) => {
      const logicNum = `第${logicIndex + 1}条逻辑规则`;
      
      if (!logic.condition) {
        errors.push(`${questionNum}: ${logicNum}缺少条件配置`);
      } else {
        if (!logic.condition.optionId) {
          errors.push(`${questionNum}: ${logicNum}未选择触发选项`);
        }
      }

      if (!logic.action) {
        errors.push(`${questionNum}: ${logicNum}缺少动作配置`);
      } else {
        if (!logic.action.type) {
          errors.push(`${questionNum}: ${logicNum}缺少动作类型`);
        } else {
          const validActions = ['skip', 'show'];
          if (!validActions.includes(logic.action.type)) {
            errors.push(`${questionNum}: ${logicNum}无效的动作类型 "${logic.action.type}"`);
          }
        }
        if (!logic.action.targetQuestionId) {
          errors.push(`${questionNum}: ${logicNum}未选择目标问题`);
        }
      }
    });
  }

  return errors;
};

// 验证问卷数据
const validateSurveyData = (req, res, next) => {
  const errors = [];
  const { questions, settings } = req.body;

  // 验证问题数组
  if (questions !== undefined) {
    if (!Array.isArray(questions)) {
      errors.push('questions必须是数组类型');
    } else {
      // 验证每个问题
      questions.forEach((question, index) => {
        const questionErrors = validateQuestion(question, index);
        errors.push(...questionErrors);
      });

      // 验证逻辑跳转的目标问题是否存在
      const questionIds = new Set(questions.map(q => q.id));
      questions.forEach((question, index) => {
        if (question.logic && Array.isArray(question.logic)) {
          question.logic.forEach((logic, logicIndex) => {
            if (logic.action?.targetQuestionId) {
              if (!questionIds.has(logic.action.targetQuestionId)) {
                errors.push(`第${index + 1}题第${logicIndex + 1}条逻辑规则的目标问题不存在`);
              }
              // 验证不能跳转到自己
              if (logic.action.targetQuestionId === question.id) {
                errors.push(`第${index + 1}题第${logicIndex + 1}条逻辑规则不能跳转到自身`);
              }
            }
          });
        }
      });
    }
  }

  // 验证设置
  if (settings) {
    // 验证URL格式
    if (settings.customRedirectUrl && settings.customRedirectUrl.trim() !== '') {
      try {
        new URL(settings.customRedirectUrl);
      } catch {
        errors.push('跳转链接URL格式无效');
      }
    }

    // 验证最大回答数
    if (settings.maxResponses !== undefined && settings.maxResponses !== null) {
      if (typeof settings.maxResponses !== 'number' || settings.maxResponses < 1) {
        errors.push('最大回答数量必须是大于等于1的数字');
      }
    }

    // 验证过期时间
    if (settings.expirationDate) {
      const expirationDate = new Date(settings.expirationDate);
      if (isNaN(expirationDate.getTime())) {
        errors.push('过期时间格式无效');
      }
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      message: '数据验证失败',
      errors
    });
  }

  next();
};

// 验证发布时的额外要求
const validatePublishRequirements = (req, res, next) => {
  const { questions } = req.body;
  
  // 发布时必须有问题
  if (!questions || !Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({
      message: '发布的问卷至少需要包含一个问题'
    });
  }

  next();
};

module.exports = {
  validateQuestion,
  validateSurveyData,
  validatePublishRequirements
};
