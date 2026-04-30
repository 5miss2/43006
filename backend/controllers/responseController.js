const { validationResult } = require('express-validator');
const Response = require('../models/Response');
const Survey = require('../models/Survey');
const mongoose = require('mongoose');

// 提交问卷回答
exports.submitResponse = async (req, res) => {
  try {
    const { surveyId } = req.params;
    const { answers, email, deviceId } = req.body;

    // 查找问卷
    const survey = await Survey.findById(surveyId);
    if (!survey) {
      return res.status(404).json({ message: '问卷不存在' });
    }

    // 检查问卷状态
    if (survey.status !== 'published') {
      return res.status(400).json({ message: '问卷未发布或已关闭' });
    }

    // 检查是否过期
    if (survey.settings.expirationDate && new Date() > survey.settings.expirationDate) {
      return res.status(400).json({ message: '问卷已过期' });
    }

    // 检查是否达到最大回答数
    if (survey.settings.maxResponses && survey.stats.totalResponses >= survey.settings.maxResponses) {
      return res.status(400).json({ message: '问卷回答数量已达上限' });
    }

    // 检查是否需要登录
    if (survey.settings.requireLogin && !req.user) {
      return res.status(401).json({ message: '需要登录后才能填写此问卷' });
    }

    // 收集回答者信息
    const respondent = {};
    if (req.user) {
      respondent.userId = req.user._id;
    }
    if (email) {
      respondent.email = email;
    }
    if (deviceId) {
      respondent.deviceId = deviceId;
    }
    // 获取IP地址
    respondent.ipAddress = req.ip || req.connection.remoteAddress || 
                           req.socket.remoteAddress || 
                           req.connection.socket?.remoteAddress;
    respondent.userAgent = req.get('User-Agent');

    // 检查是否已回答（防止重复填写）
    if (!survey.settings.allowMultipleResponses) {
      let existingResponse = null;

      // 1. 检查登录用户
      if (respondent.userId) {
        existingResponse = await Response.findOne({ 
          surveyId, 
          'respondent.userId': respondent.userId 
        });
      }
      
      // 2. 检查邮箱
      if (!existingResponse && respondent.email) {
        existingResponse = await Response.findOne({ 
          surveyId, 
          'respondent.email': respondent.email 
        });
      }
      
      // 3. 检查设备ID + IP
      if (!existingResponse && respondent.deviceId && respondent.ipAddress) {
        existingResponse = await Response.findOne({ 
          surveyId, 
          'respondent.deviceId': respondent.deviceId,
          'respondent.ipAddress': respondent.ipAddress
        });
      }

      if (existingResponse) {
        return res.status(400).json({ message: '您已经填写过此问卷' });
      }
    }

    // 验证必填问题
    const missingRequiredAnswers = [];
    survey.questions.forEach(question => {
      if (question.required) {
        const answer = answers.find(a => a.questionId === question.id);
        if (!answer || 
            (answer.type === 'single' && !answer.value) ||
            (answer.type === 'multiple' && (!answer.value || answer.value.length === 0)) ||
            (answer.type === 'text' && !answer.value) ||
            (answer.type === 'rating' && (answer.value === undefined || answer.value === null)) ||
            (answer.type === 'date' && !answer.value)) {
          missingRequiredAnswers.push(question.id);
        }
      }
    });

    if (missingRequiredAnswers.length > 0) {
      return res.status(400).json({ 
        message: '请完成所有必填问题',
        missingQuestions: missingRequiredAnswers
      });
    }

    // 创建回答
    const response = new Response({
      surveyId,
      respondent,
      answers,
      isAnonymous: survey.settings.anonymous,
      metadata: {
        completedAt: Date.now()
      }
    });

    await response.save();

    // 更新问卷统计
    survey.stats.totalResponses += 1;
    survey.stats.lastResponseAt = Date.now();
    await survey.save();

    res.status(201).json({
      message: '回答提交成功',
      responseId: response._id,
      redirectUrl: survey.settings.customRedirectUrl
    });
  } catch (error) {
    console.error('提交回答错误:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: '无效的问卷ID' });
    }
    // 处理唯一索引冲突（重复填写）
    if (error.code === 11000) {
      return res.status(400).json({ message: '您已经填写过此问卷' });
    }
    res.status(500).json({ 
      message: '提交回答失败', 
      error: error.message 
    });
  }
};

// 获取问卷的所有回答
exports.getSurveyResponses = async (req, res) => {
  try {
    const { surveyId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    // 查找问卷并检查权限
    const survey = await Survey.findById(surveyId);
    if (!survey) {
      return res.status(404).json({ message: '问卷不存在' });
    }

    if (survey.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: '无权限查看此问卷的回答' });
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { createdAt: -1 }
    };

    const responses = await Response.find({ surveyId })
      .sort(options.sort)
      .limit(options.limit)
      .skip((options.page - 1) * options.limit);

    const total = await Response.countDocuments({ surveyId });

    // 处理匿名回答
    const processedResponses = responses.map(response => {
      const responseObj = response.toObject();
      if (responseObj.isAnonymous) {
        delete responseObj.respondent;
      }
      return responseObj;
    });

    res.json({
      responses: processedResponses,
      pagination: {
        page: options.page,
        limit: options.limit,
        total,
        pages: Math.ceil(total / options.limit)
      }
    });
  } catch (error) {
    console.error('获取回答列表错误:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: '无效的问卷ID' });
    }
    res.status(500).json({ 
      message: '获取回答列表失败', 
      error: error.message 
    });
  }
};

// 获取单个回答详情
exports.getResponseById = async (req, res) => {
  try {
    const { id } = req.params;

    const response = await Response.findById(id);
    if (!response) {
      return res.status(404).json({ message: '回答不存在' });
    }

    // 检查问卷权限
    const survey = await Survey.findById(response.surveyId);
    if (!survey) {
      return res.status(404).json({ message: '关联的问卷不存在' });
    }

    if (survey.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: '无权限查看此回答' });
    }

    // 处理匿名回答
    const responseObj = response.toObject();
    if (responseObj.isAnonymous) {
      delete responseObj.respondent;
    }

    res.json({
      response: responseObj
    });
  } catch (error) {
    console.error('获取回答详情错误:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: '无效的回答ID' });
    }
    res.status(500).json({ 
      message: '获取回答详情失败', 
      error: error.message 
    });
  }
};

// 获取问卷回答的统计数据（用于图表）
exports.getResponseStats = async (req, res) => {
  try {
    const { surveyId } = req.params;

    // 查找问卷并检查权限
    const survey = await Survey.findById(surveyId);
    if (!survey) {
      return res.status(404).json({ message: '问卷不存在' });
    }

    if (survey.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: '无权限查看此问卷的统计数据' });
    }

    // 获取所有回答
    const responses = await Response.find({ surveyId });
    const totalResponses = responses.length;

    if (totalResponses === 0) {
      return res.json({
        totalResponses: 0,
        questionStats: [],
        metadata: {
          averageCompletionTime: null,
          responsesByDate: []
        }
      });
    }

    // 处理每个问题的统计
    const questionStats = [];
    
    survey.questions.forEach(question => {
      const stat = {
        questionId: question.id,
        questionTitle: question.title,
        questionType: question.type,
        totalResponses: 0,
        data: []
      };

      // 收集该问题的所有回答
      const allAnswers = [];
      responses.forEach(response => {
        const answer = response.answers.find(a => a.questionId === question.id);
        if (answer && answer.value !== undefined && answer.value !== null) {
          allAnswers.push(answer);
        }
      });

      stat.totalResponses = allAnswers.length;

      // 根据问题类型处理统计
      switch (question.type) {
        case 'single':
          // 单选：统计每个选项的数量
          const singleCounts = {};
          allAnswers.forEach(answer => {
            const value = answer.value;
            singleCounts[value] = (singleCounts[value] || 0) + 1;
          });
          
          // 转换为数组格式
          stat.data = Object.entries(singleCounts).map(([value, count]) => ({
            value,
            count,
            percentage: totalResponses > 0 ? Math.round((count / totalResponses) * 100 * 100) / 100 : 0
          }));
          break;

        case 'multiple':
          // 多选：统计每个选项被选中的次数
          const multipleCounts = {};
          allAnswers.forEach(answer => {
            const values = Array.isArray(answer.value) ? answer.value : [answer.value];
            values.forEach(value => {
              multipleCounts[value] = (multipleCounts[value] || 0) + 1;
            });
          });
          
          stat.data = Object.entries(multipleCounts).map(([value, count]) => ({
            value,
            count,
            percentage: totalResponses > 0 ? Math.round((count / totalResponses) * 100 * 100) / 100 : 0
          }));
          break;

        case 'rating':
          // 评分：计算平均分、最高分、最低分、分布
          const ratings = allAnswers.map(a => parseFloat(a.value)).filter(v => !isNaN(v));
          if (ratings.length > 0) {
            const sum = ratings.reduce((a, b) => a + b, 0);
            const avg = sum / ratings.length;
            const min = Math.min(...ratings);
            const max = Math.max(...ratings);
            
            // 统计分布
            const distribution = {};
            ratings.forEach(r => {
              const rounded = Math.round(r);
              distribution[rounded] = (distribution[rounded] || 0) + 1;
            });
            
            stat.data = {
              average: Math.round(avg * 100) / 100,
              min,
              max,
              distribution: Object.entries(distribution).map(([value, count]) => ({
                value: parseInt(value),
                count,
                percentage: ratings.length > 0 ? Math.round((count / ratings.length) * 100 * 100) / 100 : 0
              }))
            };
          }
          break;

        case 'text':
          // 文本：收集所有文本回答（截断显示）
          stat.data = allAnswers.map(answer => ({
            value: answer.value,
            truncated: answer.value.length > 100 ? answer.value.substring(0, 100) + '...' : answer.value
          }));
          break;

        case 'date':
          // 日期：按日期统计
          const dateCounts = {};
          allAnswers.forEach(answer => {
            const dateStr = new Date(answer.value).toISOString().split('T')[0];
            dateCounts[dateStr] = (dateCounts[dateStr] || 0) + 1;
          });
          
          stat.data = Object.entries(dateCounts).map(([date, count]) => ({
            date,
            count
          })).sort((a, b) => new Date(a.date) - new Date(b.date));
          break;
      }

      questionStats.push(stat);
    });

    // 计算元数据统计
    const completionTimes = responses
      .map(r => r.metadata.completionTime)
      .filter(t => t !== undefined && t !== null);
    
    const averageCompletionTime = completionTimes.length > 0 
      ? Math.round(completionTimes.reduce((a, b) => a + b, 0) / completionTimes.length)
      : null;

    // 按日期统计回答数量
    const responsesByDate = {};
    responses.forEach(response => {
      const dateStr = new Date(response.createdAt).toISOString().split('T')[0];
      responsesByDate[dateStr] = (responsesByDate[dateStr] || 0) + 1;
    });

    const responsesByDateArray = Object.entries(responsesByDate)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    res.json({
      totalResponses,
      questionStats,
      metadata: {
        averageCompletionTime,
        responsesByDate: responsesByDateArray
      }
    });
  } catch (error) {
    console.error('获取回答统计错误:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: '无效的问卷ID' });
    }
    res.status(500).json({ 
      message: '获取回答统计失败', 
      error: error.message 
    });
  }
};

// 导出问卷回答数据
exports.exportResponses = async (req, res) => {
  try {
    const { surveyId } = req.params;
    const { format = 'json' } = req.query;

    // 查找问卷并检查权限
    const survey = await Survey.findById(surveyId);
    if (!survey) {
      return res.status(404).json({ message: '问卷不存在' });
    }

    if (survey.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: '无权限导出此问卷的数据' });
    }

    // 获取所有回答
    const responses = await Response.find({ surveyId }).sort({ createdAt: -1 });

    if (format === 'json') {
      // JSON格式导出
      const exportData = responses.map(response => {
        const obj = response.toObject();
        if (obj.isAnonymous) {
          delete obj.respondent;
        }
        return obj;
      });

      res.json({
        survey: {
          id: survey._id,
          title: survey.title,
          questions: survey.questions
        },
        responses: exportData,
        exportTime: new Date().toISOString()
      });
    } else if (format === 'csv') {
      // CSV格式导出
      let csv = '';
      
      // 构建表头
      const headers = ['回答ID', '提交时间', '完成时间(秒)'];
      
      // 添加问题标题作为列
      survey.questions.forEach(question => {
        headers.push(`问题: ${question.title}`);
      });
      
      // 添加回答者信息列（如果不是匿名）
      if (!survey.settings.anonymous) {
        headers.push('用户ID', '邮箱', 'IP地址');
      }
      
      csv += headers.join(',') + '\n';

      // 构建数据行
      responses.forEach(response => {
        const row = [];
        
        // 基本信息
        row.push(response._id);
        row.push(new Date(response.createdAt).toISOString());
        row.push(response.metadata.completionTime ? Math.round(response.metadata.completionTime / 1000) : '');

        // 问题回答
        survey.questions.forEach(question => {
          const answer = response.answers.find(a => a.questionId === question.id);
          if (answer) {
            if (Array.isArray(answer.value)) {
              row.push(`"${answer.value.join('; ')}"`);
            } else {
              row.push(`"${answer.value || ''}"`);
            }
          } else {
            row.push('');
          }
        });

        // 回答者信息
        if (!survey.settings.anonymous) {
          row.push(response.respondent.userId || '');
          row.push(response.respondent.email || '');
          row.push(response.respondent.ipAddress || '');
        }

        csv += row.join(',') + '\n';
      });

      // 设置响应头
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename=survey_${surveyId}_${Date.now()}.csv`);
      
      // 添加BOM以支持中文
      res.write('\ufeff');
      res.send(csv);
    } else {
      res.status(400).json({ message: '不支持的导出格式' });
    }
  } catch (error) {
    console.error('导出数据错误:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: '无效的问卷ID' });
    }
    res.status(500).json({ 
      message: '导出数据失败', 
      error: error.message 
    });
  }
};
