const { validationResult } = require('express-validator');
const Survey = require('../models/Survey');
const Response = require('../models/Response');

// 创建新问卷
exports.createSurvey = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: '验证失败', 
        errors: errors.array() 
      });
    }

    const { title, description, questions, settings, theme } = req.body;

    const survey = new Survey({
      title,
      description,
      creator: req.user._id,
      questions: questions || [],
      settings: settings || {},
      theme: theme || {}
    });

    await survey.save();

    res.status(201).json({
      message: '问卷创建成功',
      survey
    });
  } catch (error) {
    console.error('创建问卷错误:', error);
    res.status(500).json({ 
      message: '创建问卷失败', 
      error: error.message 
    });
  }
};

// 获取用户的问卷列表
exports.getUserSurveys = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = { creator: req.user._id };

    if (status) {
      query.status = status;
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { createdAt: -1 },
      select: 'title description status stats createdAt updatedAt publishedAt'
    };

    const surveys = await Survey.find(query)
      .sort(options.sort)
      .limit(options.limit * 1)
      .skip((options.page - 1) * options.limit)
      .select(options.select);

    const total = await Survey.countDocuments(query);

    res.json({
      surveys,
      pagination: {
        page: options.page,
        limit: options.limit,
        total,
        pages: Math.ceil(total / options.limit)
      }
    });
  } catch (error) {
    console.error('获取问卷列表错误:', error);
    res.status(500).json({ 
      message: '获取问卷列表失败', 
      error: error.message 
    });
  }
};

// 获取单个问卷详情
exports.getSurveyById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const survey = await Survey.findById(id);
    
    if (!survey) {
      return res.status(404).json({ message: '问卷不存在' });
    }

    // 检查权限：如果问卷未发布，只有创建者可以查看
    if (survey.status === 'draft' && survey.creator.toString() !== req.user?._id.toString()) {
      return res.status(403).json({ message: '无权限访问此问卷' });
    }

    // 如果是已发布的问卷，任何人都可以查看（用于填写）
    res.json({
      survey
    });
  } catch (error) {
    console.error('获取问卷详情错误:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: '无效的问卷ID' });
    }
    res.status(500).json({ 
      message: '获取问卷详情失败', 
      error: error.message 
    });
  }
};

// 更新问卷
exports.updateSurvey = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, questions, settings, theme, status } = req.body;

    // 查找问卷
    const survey = await Survey.findById(id);
    
    if (!survey) {
      return res.status(404).json({ message: '问卷不存在' });
    }

    // 检查权限
    if (survey.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: '无权限编辑此问卷' });
    }

    // 检查是否可以更新（已关闭的问卷不能更新）
    if (survey.status === 'closed') {
      return res.status(400).json({ message: '已关闭的问卷无法编辑' });
    }

    // 更新字段
    if (title) survey.title = title;
    if (description !== undefined) survey.description = description;
    if (questions) survey.questions = questions;
    if (settings) survey.settings = { ...survey.settings, ...settings };
    if (theme) survey.theme = { ...survey.theme, ...theme };
    if (status) survey.status = status;

    await survey.save();

    res.json({
      message: '问卷更新成功',
      survey
    });
  } catch (error) {
    console.error('更新问卷错误:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: '无效的问卷ID' });
    }
    res.status(500).json({ 
      message: '更新问卷失败', 
      error: error.message 
    });
  }
};

// 删除问卷
exports.deleteSurvey = async (req, res) => {
  try {
    const { id } = req.params;

    // 查找问卷
    const survey = await Survey.findById(id);
    
    if (!survey) {
      return res.status(404).json({ message: '问卷不存在' });
    }

    // 检查权限
    if (survey.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: '无权限删除此问卷' });
    }

    // 删除问卷及其所有回答
    await Response.deleteMany({ surveyId: id });
    await Survey.findByIdAndDelete(id);

    res.json({
      message: '问卷删除成功'
    });
  } catch (error) {
    console.error('删除问卷错误:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: '无效的问卷ID' });
    }
    res.status(500).json({ 
      message: '删除问卷失败', 
      error: error.message 
    });
  }
};

// 发布问卷
exports.publishSurvey = async (req, res) => {
  try {
    const { id } = req.params;

    // 查找问卷
    const survey = await Survey.findById(id);
    
    if (!survey) {
      return res.status(404).json({ message: '问卷不存在' });
    }

    // 检查权限
    if (survey.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: '无权限发布此问卷' });
    }

    // 检查问卷是否有问题
    if (!survey.questions || survey.questions.length === 0) {
      return res.status(400).json({ message: '问卷至少需要包含一个问题' });
    }

    // 更新状态
    survey.status = 'published';
    survey.publishedAt = Date.now();

    await survey.save();

    res.json({
      message: '问卷发布成功',
      survey
    });
  } catch (error) {
    console.error('发布问卷错误:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: '无效的问卷ID' });
    }
    res.status(500).json({ 
      message: '发布问卷失败', 
      error: error.message 
    });
  }
};

// 关闭问卷
exports.closeSurvey = async (req, res) => {
  try {
    const { id } = req.params;

    // 查找问卷
    const survey = await Survey.findById(id);
    
    if (!survey) {
      return res.status(404).json({ message: '问卷不存在' });
    }

    // 检查权限
    if (survey.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: '无权限关闭此问卷' });
    }

    // 更新状态
    survey.status = 'closed';

    await survey.save();

    res.json({
      message: '问卷已关闭',
      survey
    });
  } catch (error) {
    console.error('关闭问卷错误:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: '无效的问卷ID' });
    }
    res.status(500).json({ 
      message: '关闭问卷失败', 
      error: error.message 
    });
  }
};

// 复制问卷
exports.copySurvey = async (req, res) => {
  try {
    const { id } = req.params;

    // 查找原问卷
    const originalSurvey = await Survey.findById(id);
    
    if (!originalSurvey) {
      return res.status(404).json({ message: '问卷不存在' });
    }

    // 检查权限
    if (originalSurvey.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: '无权限复制此问卷' });
    }

    // 创建新问卷（复制）
    const newSurvey = new Survey({
      title: `${originalSurvey.title} (副本)`,
      description: originalSurvey.description,
      creator: req.user._id,
      questions: originalSurvey.questions,
      settings: originalSurvey.settings,
      theme: originalSurvey.theme,
      status: 'draft'
    });

    await newSurvey.save();

    res.status(201).json({
      message: '问卷复制成功',
      survey: newSurvey
    });
  } catch (error) {
    console.error('复制问卷错误:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: '无效的问卷ID' });
    }
    res.status(500).json({ 
      message: '复制问卷失败', 
      error: error.message 
    });
  }
};

// 获取问卷统计信息
exports.getSurveyStats = async (req, res) => {
  try {
    const { id } = req.params;

    // 查找问卷
    const survey = await Survey.findById(id);
    
    if (!survey) {
      return res.status(404).json({ message: '问卷不存在' });
    }

    // 检查权限
    if (survey.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: '无权限查看此问卷的统计信息' });
    }

    // 获取回答数量
    const totalResponses = await Response.countDocuments({ surveyId: id });

    // 获取最近的回答时间
    const lastResponse = await Response.findOne({ surveyId: id })
      .sort({ createdAt: -1 })
      .select('createdAt');

    // 计算平均完成时间
    const responsesWithTime = await Response.find({ 
      surveyId: id, 
      'metadata.completionTime': { $exists: true } 
    }).select('metadata.completionTime');

    let averageCompletionTime = null;
    if (responsesWithTime.length > 0) {
      const totalTime = responsesWithTime.reduce((sum, r) => sum + r.metadata.completionTime, 0);
      averageCompletionTime = Math.round(totalTime / responsesWithTime.length);
    }

    // 更新问卷统计
    survey.stats.totalResponses = totalResponses;
    survey.stats.lastResponseAt = lastResponse?.createdAt;
    survey.stats.averageCompletionTime = averageCompletionTime;
    await survey.save();

    res.json({
      stats: {
        totalResponses,
        lastResponseAt: lastResponse?.createdAt,
        averageCompletionTime,
        questionsCount: survey.questions.length
      }
    });
  } catch (error) {
    console.error('获取问卷统计错误:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: '无效的问卷ID' });
    }
    res.status(500).json({ 
      message: '获取问卷统计失败', 
      error: error.message 
    });
  }
};
