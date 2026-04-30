import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Form, 
  Input, 
  Button, 
  Radio, 
  Checkbox, 
  Rate, 
  DatePicker,
  Spin,
  message,
  Result,
  Typography,
  Divider,
  InputNumber
} from 'antd';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircleOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import { getDeviceId } from '../utils/helpers';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const SurveyFill = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [survey, setSurvey] = useState(null);
  const [error, setError] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [visibleQuestions, setVisibleQuestions] = useState([]);
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    fetchSurvey();
  }, [id]);

  const fetchSurvey = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/surveys/${id}`);
      const surveyData = response.data.survey;
      
      // 检查问卷状态
      if (surveyData.status !== 'published') {
        setError('问卷未发布或已关闭');
        return;
      }

      // 检查是否过期
      if (surveyData.settings?.expirationDate) {
        const expirationDate = new Date(surveyData.settings.expirationDate);
        if (new Date() > expirationDate) {
          setError('问卷已过期');
          return;
        }
      }

      setSurvey(surveyData);
      
      // 初始化可见问题列表（默认所有问题都可见）
      setVisibleQuestions(surveyData.questions.map(q => q.id));
      
    } catch (error) {
      console.error('获取问卷失败:', error);
      if (error.response?.status === 404) {
        setError('问卷不存在');
      } else if (error.response?.status === 403) {
        setError('无权限访问此问卷');
      } else {
        setError(error.response?.data?.message || '获取问卷失败');
      }
    } finally {
      setLoading(false);
    }
  };

  // 处理问题值变化，用于逻辑跳转
  const handleQuestionChange = (questionId, value) => {
    if (!survey || !survey.questions) return;

    const question = survey.questions.find(q => q.id === questionId);
    if (!question || !question.logic || question.logic.length === 0) return;

    // 计算新的可见问题列表
    let newVisibleQuestions = [...visibleQuestions];

    question.logic.forEach(logicItem => {
      const { condition, action } = logicItem;
      let conditionMet = false;

      // 检查条件是否满足
      if (question.type === 'single') {
        conditionMet = value === condition.optionId;
      } else if (question.type === 'multiple') {
        conditionMet = Array.isArray(value) && value.includes(condition.optionId);
      }

      // 执行动作
      if (conditionMet) {
        if (action.type === 'skip') {
          // 跳转到指定问题，跳过中间的问题
          const currentIndex = survey.questions.findIndex(q => q.id === questionId);
          const targetIndex = survey.questions.findIndex(q => q.id === action.targetQuestionId);
          
          if (targetIndex > currentIndex) {
            // 移除中间的问题
            const skipQuestionIds = survey.questions
              .slice(currentIndex + 1, targetIndex)
              .map(q => q.id);
            
            newVisibleQuestions = newVisibleQuestions.filter(
              qId => !skipQuestionIds.includes(qId)
            );
          }
        } else if (action.type === 'show') {
          // 显示指定问题
          if (!newVisibleQuestions.includes(action.targetQuestionId)) {
            newVisibleQuestions.push(action.targetQuestionId);
          }
        }
      } else {
        // 条件不满足时，恢复隐藏的问题
        if (action.type === 'skip') {
          const currentIndex = survey.questions.findIndex(q => q.id === questionId);
          const targetIndex = survey.questions.findIndex(q => q.id === action.targetQuestionId);
          
          if (targetIndex > currentIndex) {
            const skipQuestionIds = survey.questions
              .slice(currentIndex + 1, targetIndex)
              .map(q => q.id);
            
            skipQuestionIds.forEach(qId => {
              if (!newVisibleQuestions.includes(qId)) {
                newVisibleQuestions.push(qId);
              }
            });
          }
        }
      }
    });

    setVisibleQuestions(newVisibleQuestions);
  };

  const handleSubmit = async (values) => {
    try {
      setSubmitting(true);

      // 构建回答数据
      const answers = survey.questions
        .filter(q => visibleQuestions.includes(q.id))
        .map(question => {
          const fieldName = `q_${question.id}`;
          let value = values[fieldName];
          
          // 处理不同类型的问题值
          if (question.type === 'rating' && value !== undefined) {
            value = Number(value);
          } else if (question.type === 'date' && value) {
            value = value.toISOString();
          }

          return {
            questionId: question.id,
            type: question.type,
            value
          };
        });

      const submitData = {
        answers,
        deviceId: getDeviceId()
      };

      // 如果需要收集邮箱
      if (survey.settings?.collectEmail && values.email) {
        submitData.email = values.email;
      }

      const response = await api.post(`/responses/${id}`, submitData);
      
      setSubmitted(true);
      message.success('问卷提交成功！');

      // 如果有自定义跳转URL
      if (response.data.redirectUrl) {
        setTimeout(() => {
          window.location.href = response.data.redirectUrl;
        }, 2000);
      }

    } catch (error) {
      console.error('提交问卷失败:', error);
      message.error(error.response?.data?.message || '提交失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        background: '#f5f5f5'
      }}>
        <Spin size="large" />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        background: '#f5f5f5',
        padding: 24
      }}>
        <Card style={{ maxWidth: 500, width: '100%' }}>
          <Result
            status="warning"
            title="无法访问问卷"
            subTitle={error}
            extra={
              <Button 
                type="primary"
                icon={<ArrowLeftOutlined />}
                onClick={() => window.history.back()}
              >
                返回
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        background: '#f5f5f5',
        padding: 24
      }}>
        <Card style={{ maxWidth: 500, width: '100%', textAlign: 'center' }}>
          <Result
            icon={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
            title="提交成功！"
            subTitle="感谢您填写本问卷，您的回答已成功提交。"
          />
        </Card>
      </div>
    );
  }

  // 过滤掉不可见的问题，并保持原有顺序
  const orderedVisibleQuestions = survey.questions.filter(
    q => visibleQuestions.includes(q.id)
  );

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: survey.theme?.backgroundColor || '#f5f5f5',
      padding: '40px 20px'
    }}>
      <div className="survey-container">
        {/* 问卷头部 */}
        <Card className="survey-header" bordered={false}>
          <Title level={2} style={{ marginBottom: 16 }}>
            {survey.title}
          </Title>
          {survey.description && (
            <Paragraph type="secondary" style={{ fontSize: 16 }}>
              {survey.description}
            </Paragraph>
          )}
          
          {/* 收集邮箱 */}
          {survey.settings?.collectEmail && (
            <div style={{ marginTop: 24, textAlign: 'left' }}>
              <Form.Item
                name="email"
                label="您的邮箱"
                rules={[
                  { required: true, message: '请输入您的邮箱' },
                  { type: 'email', message: '请输入有效的邮箱地址' }
                ]}
              >
                <Input 
                  placeholder="请输入您的邮箱地址" 
                  style={{ maxWidth: 400 }}
                />
              </Form.Item>
            </div>
          )}
        </Card>

        <Divider />

        {/* 问卷问题 */}
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          size="large"
        >
          {orderedVisibleQuestions.map((question, index) => (
            <Card 
              key={question.id}
              className="survey-question"
              bordered={false}
            >
              <div style={{ marginBottom: 16 }}>
                <Text strong style={{ fontSize: 16 }}>
                  Q{index + 1}. {question.title}
                  {question.required && (
                    <span style={{ color: '#ff4d4f', marginLeft: 4 }}>*</span>
                  )}
                </Text>
                {question.description && (
                  <Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>
                    {question.description}
                  </Paragraph>
                )}
              </div>

              <Form.Item
                name={`q_${question.id}`}
                rules={question.required ? [{ required: true, message: '此问题为必填项' }] : []}
                style={{ marginBottom: 0 }}
              >
                {/* 单选题 */}
                {question.type === 'single' && (
                  <Radio.Group
                    onChange={(e) => handleQuestionChange(question.id, e.target.value)}
                  >
                    <Radio.Group style={{ width: '100%' }}>
                      {question.options?.map(option => (
                        <Radio 
                          key={option.id} 
                          value={option.id}
                          style={{ display: 'block', marginBottom: 12, lineHeight: '24px' }}
                        >
                          {option.text}
                        </Radio>
                      ))}
                      {question.settings?.allowOther && (
                        <Radio value="other" style={{ display: 'block', marginBottom: 12 }}>
                          其他：
                          <Input 
                            style={{ width: 200, marginLeft: 8 }}
                            placeholder="请输入"
                          />
                        </Radio>
                      )}
                    </Radio.Group>
                  </Radio.Group>
                )}

                {/* 多选题 */}
                {question.type === 'multiple' && (
                  <Checkbox.Group
                    onChange={(values) => handleQuestionChange(question.id, values)}
                  >
                    <div>
                      {question.options?.map(option => (
                        <Checkbox 
                          key={option.id} 
                          value={option.id}
                          style={{ display: 'block', marginBottom: 12, lineHeight: '24px' }}
                        >
                          {option.text}
                        </Checkbox>
                      ))}
                      {question.settings?.allowOther && (
                        <Checkbox value="other" style={{ display: 'block', marginBottom: 12 }}>
                          其他：
                          <Input 
                            style={{ width: 200, marginLeft: 8 }}
                            placeholder="请输入"
                          />
                        </Checkbox>
                      )}
                    </div>
                  </Checkbox.Group>
                )}

                {/* 填空题 */}
                {question.type === 'text' && (
                  <TextArea
                    placeholder={question.settings?.placeholder || '请输入您的回答'}
                    rows={4}
                    maxLength={2000}
                    showCount
                  />
                )}

                {/* 评分题 */}
                {question.type === 'rating' && (
                  <div>
                    <Rate
                      count={question.settings?.max || 5}
                      allowHalf
                      onChange={(value) => handleQuestionChange(question.id, value)}
                    />
                    <div style={{ marginTop: 8 }}>
                      <Text type="secondary">
                        最低分: {question.settings?.min || 1} 分，
                        最高分: {question.settings?.max || 5} 分
                      </Text>
                    </div>
                  </div>
                )}

                {/* 日期题 */}
                {question.type === 'date' && (
                  <DatePicker
                    style={{ width: '100%', maxWidth: 300 }}
                    placeholder="请选择日期"
                    onChange={(date) => handleQuestionChange(question.id, date)}
                    showTime
                  />
                )}
              </Form.Item>
            </Card>
          ))}

          {/* 提交按钮 */}
          <Card style={{ marginTop: 24, textAlign: 'center' }} bordered={false}>
            <Button 
              type="primary" 
              htmlType="submit" 
              size="large"
              loading={submitting}
              style={{ minWidth: 200, height: 48, fontSize: 16 }}
            >
              提交问卷
            </Button>
          </Card>
        </Form>
      </div>
    </div>
  );
};

export default SurveyFill;
