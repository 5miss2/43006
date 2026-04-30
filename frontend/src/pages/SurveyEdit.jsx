import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Form, 
  Input, 
  Button, 
  Tabs, 
  Switch, 
  message,
  Row,
  Col,
  DatePicker,
  InputNumber,
  Divider,
  Space,
  Spin
} from 'antd';
import { 
  SaveOutlined, 
  PlusOutlined,
  GlobalOutlined,
  SettingOutlined,
  ArrowLeftOutlined
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import Layout from '../components/Layout';
import QuestionEditor from '../components/QuestionEditor';
import api from '../services/api';
import { generateShortId } from '../utils/helpers';

const { TabPane } = Tabs;
const { TextArea } = Input;

const SurveyEdit = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [questions, setQuestions] = useState([]);
  const [activeTab, setActiveTab] = useState('questions');
  const [survey, setSurvey] = useState(null);
  const navigate = useNavigate();
  const { id } = useParams();

  // URL格式验证
  const isValidUrl = (url) => {
    if (!url) return true;
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const [settings, setSettings] = useState({
    anonymous: false,
    allowMultipleResponses: false,
    requireLogin: false,
    collectEmail: false,
    expirationDate: null,
    maxResponses: null,
    customRedirectUrl: ''
  });

  const [theme, setTheme] = useState({
    primaryColor: '#3b82f6',
    backgroundColor: '#ffffff',
    font: 'system-ui'
  });

  useEffect(() => {
    fetchSurvey();
  }, [id]);

  const fetchSurvey = async () => {
    try {
      setFetching(true);
      const response = await api.get(`/surveys/${id}`);
      const surveyData = response.data.survey;
      
      setSurvey(surveyData);
      setQuestions(surveyData.questions || []);
      setSettings({
        ...surveyData.settings,
        expirationDate: surveyData.settings?.expirationDate 
          ? dayjs(surveyData.settings.expirationDate) 
          : null
      });
      setTheme(surveyData.theme || {});
      
      form.setFieldsValue({
        title: surveyData.title,
        description: surveyData.description || ''
      });
    } catch (error) {
      console.error('获取问卷失败:', error);
      message.error(error.response?.data?.message || '获取问卷失败');
    } finally {
      setFetching(false);
    }
  };

  const handleAddQuestion = (type = 'single') => {
    const newQuestion = {
      id: generateShortId(),
      type,
      title: '',
      description: '',
      required: false,
      options: type === 'single' || type === 'multiple' ? [
        { id: generateShortId(), text: '选项1', value: '1' },
        { id: generateShortId(), text: '选项2', value: '2' }
      ] : undefined,
      logic: [],
      settings: {
        allowOther: false,
        placeholder: '',
        min: 1,
        max: 5
      }
    };
    setQuestions([...questions, newQuestion]);
  };

  const handleUpdateQuestion = (questionId, updatedQuestion) => {
    setQuestions(questions.map(q => 
      q.id === questionId ? updatedQuestion : q
    ));
  };

  const handleDeleteQuestion = (questionId) => {
    setQuestions(questions.filter(q => q.id !== questionId));
  };

  const handleMoveQuestion = (fromIndex, toIndex) => {
    const newQuestions = [...questions];
    const [movedQuestion] = newQuestions.splice(fromIndex, 1);
    newQuestions.splice(toIndex, 0, movedQuestion);
    setQuestions(newQuestions);
  };

  const handleSettingChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleThemeChange = (field, value) => {
    setTheme(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async (publish = false) => {
    try {
      const values = await form.validateFields();
      
      // 发布时需要严格验证
      if (publish) {
        // 必须有问题
        if (questions.length === 0) {
          message.warning('发布的问卷至少需要添加一个问题');
          return;
        }

        // 验证所有问题都有标题
        const invalidQuestions = questions.filter(q => !q.title || q.title.trim() === '');
        if (invalidQuestions.length > 0) {
          message.warning('请填写所有问题的标题');
          return;
        }

        // 验证单选/多选题的选项
        for (let i = 0; i < questions.length; i++) {
          const q = questions[i];
          if (q.type === 'single' || q.type === 'multiple') {
            // 必须有至少2个选项
            if (!q.options || q.options.length < 2) {
              message.warning(`第${i + 1}题（${q.title || '未命名问题'}）至少需要2个选项`);
              return;
            }

            // 验证选项文本不能为空
            const emptyOptions = q.options.filter(opt => !opt.text || opt.text.trim() === '');
            if (emptyOptions.length > 0) {
              message.warning(`第${i + 1}题存在空选项，请填写所有选项内容`);
              return;
            }

            // 验证选项值唯一性
            const optionValues = q.options.map(opt => opt.value);
            const uniqueValues = new Set(optionValues);
            if (uniqueValues.size !== optionValues.length) {
              message.warning(`第${i + 1}题存在重复的选项值`);
              return;
            }
          }

          // 验证评分题的min和max
          if (q.type === 'rating') {
            const min = q.settings?.min || 1;
            const max = q.settings?.max || 5;
            if (min >= max) {
              message.warning(`第${i + 1}题的最低分必须小于最高分`);
              return;
            }
          }

          // 验证逻辑跳转规则
          if (q.logic && q.logic.length > 0) {
            for (let j = 0; j < q.logic.length; j++) {
              const logic = q.logic[j];
              if (!logic.condition.optionId) {
                message.warning(`第${i + 1}题的第${j + 1}条逻辑规则未选择触发选项`);
                return;
              }
              if (!logic.action.targetQuestionId) {
                message.warning(`第${i + 1}题的第${j + 1}条逻辑规则未选择目标问题`);
                return;
              }
              // 验证目标问题是否存在
              const targetQuestion = questions.find(q2 => q2.id === logic.action.targetQuestionId);
              if (!targetQuestion) {
                message.warning(`第${i + 1}题的第${j + 1}条逻辑规则的目标问题不存在`);
                return;
              }
            }
          }
        }
      }

      // 验证跳转URL格式（如果有）
      if (settings.customRedirectUrl && !isValidUrl(settings.customRedirectUrl)) {
        message.warning('请输入有效的跳转链接URL');
        return;
      }

      setLoading(true);

      // 清理问题数据，移除不必要的字段，确保数据格式正确
      const cleanedQuestions = questions.map(q => {
        const cleaned = {
          ...q,
          // 确保必填字段存在
          id: q.id,
          type: q.type,
          title: q.title || '',
          description: q.description || '',
          required: q.required || false,
          settings: q.settings || {}
        };

        // 根据问题类型处理字段
        if (q.type === 'single' || q.type === 'multiple') {
          cleaned.options = (q.options || []).map(opt => ({
            id: opt.id,
            text: opt.text || '',
            value: opt.value || ''
          }));
        }

        // 处理逻辑跳转
        if (q.logic && q.logic.length > 0) {
          cleaned.logic = q.logic.map(logic => ({
            condition: {
              optionId: logic.condition.optionId,
              value: logic.condition.value
            },
            action: {
              type: logic.action.type,
              targetQuestionId: logic.action.targetQuestionId
            }
          }));
        }

        return cleaned;
      });

      const surveyData = {
        title: values.title,
        description: values.description || '',
        questions: cleanedQuestions,
        settings: {
          ...settings,
          expirationDate: settings.expirationDate ? settings.expirationDate.toISOString() : null
        },
        theme
      };

      if (publish && survey.status !== 'published') {
        surveyData.status = 'published';
      }

      const response = await api.put(`/surveys/${id}`, surveyData);
      
      message.success(publish ? '问卷发布成功！' : '问卷保存成功！');
      navigate('/surveys');
    } catch (error) {
      console.error('保存问卷失败:', error);
      message.error(error.response?.data?.message || '保存问卷失败');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <Layout title="编辑问卷">
        <div style={{ textAlign: 'center', padding: 100 }}>
          <Spin size="large" />
        </div>
      </Layout>
    );
  }

  if (!survey) {
    return (
      <Layout title="编辑问卷">
        <Card>
          <div style={{ textAlign: 'center', padding: 50 }}>
            <p>问卷不存在或已被删除</p>
            <Button 
              type="primary" 
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/surveys')}
            >
              返回问卷列表
            </Button>
          </div>
        </Card>
      </Layout>
    );
  }

  return (
    <Layout title={`编辑问卷: ${survey.title}`}>
      <Form form={form} layout="vertical">
        <Card style={{ marginBottom: 16 }}>
          <Form.Item
            name="title"
            label="问卷标题"
            rules={[{ required: true, message: '请输入问卷标题' }]}
          >
            <Input 
              placeholder="请输入问卷标题" 
              size="large"
              maxLength={200}
            />
          </Form.Item>

          <Form.Item
            name="description"
            label="问卷描述"
          >
            <TextArea 
              placeholder="请输入问卷描述（可选）" 
              rows={3}
              maxLength={2000}
            />
          </Form.Item>
        </Card>

        <Tabs 
          activeKey={activeTab} 
          onChange={setActiveTab}
          type="card"
        >
          <TabPane 
            tab={
              <span>
                <PlusOutlined />
                问题设计 ({questions.length})
              </span>
            } 
            key="questions"
          >
            <Card>
              {questions.map((question, index) => (
                <QuestionEditor
                  key={question.id}
                  question={question}
                  index={index}
                  totalQuestions={questions.length}
                  onUpdate={handleUpdateQuestion}
                  onDelete={() => handleDeleteQuestion(question.id)}
                  onMoveUp={() => handleMoveQuestion(index, index - 1)}
                  onMoveDown={() => handleMoveQuestion(index, index + 1)}
                  allQuestions={questions}
                />
              ))}

              {questions.length === 0 && (
                <div style={{ textAlign: 'center', padding: 50, color: '#999' }}>
                  还没有添加任何问题，请点击下方按钮添加问题
                </div>
              )}

              <Divider />

              <div style={{ textAlign: 'center' }}>
                <Space wrap>
                  <Button 
                    type="dashed" 
                    icon={<PlusOutlined />}
                    onClick={() => handleAddQuestion('single')}
                    size="large"
                  >
                    添加单选题
                  </Button>
                  <Button 
                    type="dashed" 
                    icon={<PlusOutlined />}
                    onClick={() => handleAddQuestion('multiple')}
                    size="large"
                  >
                    添加多选题
                  </Button>
                  <Button 
                    type="dashed" 
                    icon={<PlusOutlined />}
                    onClick={() => handleAddQuestion('text')}
                    size="large"
                  >
                    添加填空题
                  </Button>
                  <Button 
                    type="dashed" 
                    icon={<PlusOutlined />}
                    onClick={() => handleAddQuestion('rating')}
                    size="large"
                  >
                    添加评分题
                  </Button>
                  <Button 
                    type="dashed" 
                    icon={<PlusOutlined />}
                    onClick={() => handleAddQuestion('date')}
                    size="large"
                  >
                    添加日期题
                  </Button>
                </Space>
              </div>
            </Card>
          </TabPane>

          <TabPane 
            tab={
              <span>
                <SettingOutlined />
                问卷设置
              </span>
            } 
            key="settings"
          >
            <Card>
              <Row gutter={24}>
                <Col span={12}>
                  <Card 
                    title="基础设置" 
                    size="small"
                    style={{ marginBottom: 16 }}
                  >
                    <Form.Item label="匿名回答" style={{ marginBottom: 16 }}>
                      <Switch
                        checked={settings.anonymous}
                        onChange={(checked) => handleSettingChange('anonymous', checked)}
                      />
                      <span style={{ marginLeft: 8 }}>
                        {settings.anonymous ? '已开启' : '已关闭'}
                      </span>
                      <div style={{ color: '#999', fontSize: 12, marginTop: 4 }}>
                        开启后，不会记录回答者的身份信息
                      </div>
                    </Form.Item>

                    <Form.Item label="允许重复填写" style={{ marginBottom: 16 }}>
                      <Switch
                        checked={settings.allowMultipleResponses}
                        onChange={(checked) => handleSettingChange('allowMultipleResponses', checked)}
                      />
                      <span style={{ marginLeft: 8 }}>
                        {settings.allowMultipleResponses ? '已允许' : '已禁止'}
                      </span>
                      <div style={{ color: '#999', fontSize: 12, marginTop: 4 }}>
                        禁止后，同一设备/用户只能填写一次
                      </div>
                    </Form.Item>

                    <Form.Item label="需要登录" style={{ marginBottom: 16 }}>
                      <Switch
                        checked={settings.requireLogin}
                        onChange={(checked) => handleSettingChange('requireLogin', checked)}
                      />
                      <span style={{ marginLeft: 8 }}>
                        {settings.requireLogin ? '已开启' : '已关闭'}
                      </span>
                      <div style={{ color: '#999', fontSize: 12, marginTop: 4 }}>
                        开启后，只有登录用户才能填写问卷
                      </div>
                    </Form.Item>

                    <Form.Item label="收集邮箱" style={{ marginBottom: 16 }}>
                      <Switch
                        checked={settings.collectEmail}
                        onChange={(checked) => handleSettingChange('collectEmail', checked)}
                      />
                      <span style={{ marginLeft: 8 }}>
                        {settings.collectEmail ? '已开启' : '已关闭'}
                      </span>
                    </Form.Item>
                  </Card>

                  <Card title="限制设置" size="small">
                    <Form.Item label="过期时间" style={{ marginBottom: 16 }}>
                      <DatePicker
                        showTime
                        placeholder="选择过期时间"
                        value={settings.expirationDate}
                        onChange={(date) => handleSettingChange('expirationDate', date)}
                        disabledDate={(current) => current && current < dayjs().startOf('day')}
                        style={{ width: '100%' }}
                      />
                      <div style={{ color: '#999', fontSize: 12, marginTop: 4 }}>
                        过期后问卷将自动关闭
                      </div>
                    </Form.Item>

                    <Form.Item label="最大回答数量" style={{ marginBottom: 0 }}>
                      <InputNumber
                        placeholder="不限制"
                        value={settings.maxResponses}
                        onChange={(value) => handleSettingChange('maxResponses', value)}
                        min={1}
                        style={{ width: '100%' }}
                      />
                      <div style={{ color: '#999', fontSize: 12, marginTop: 4 }}>
                        达到数量后问卷将自动关闭
                      </div>
                    </Form.Item>
                  </Card>
                </Col>

                <Col span={12}>
                  <Card title="完成设置" size="small">
                    <Form.Item label="完成后跳转链接" style={{ marginBottom: 0 }}>
                      <Input
                        placeholder="https://example.com/thank-you"
                        value={settings.customRedirectUrl}
                        onChange={(e) => handleSettingChange('customRedirectUrl', e.target.value)}
                      />
                      <div style={{ color: '#999', fontSize: 12, marginTop: 4 }}>
                        填写完成后自动跳转到指定页面（可选）
                      </div>
                    </Form.Item>
                  </Card>
                </Col>
              </Row>
            </Card>
          </TabPane>
        </Tabs>

        <Card 
          style={{ marginTop: 16, textAlign: 'right' }}
        >
          <Space>
            <Button 
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/surveys')}
              size="large"
            >
              返回
            </Button>
            <Button 
              icon={<SaveOutlined />}
              loading={loading}
              onClick={() => handleSave(false)}
              size="large"
            >
              保存
            </Button>
            {survey.status !== 'published' && (
              <Button 
                type="primary"
                icon={<GlobalOutlined />}
                loading={loading}
                onClick={() => handleSave(true)}
                size="large"
              >
                发布问卷
              </Button>
            )}
          </Space>
        </Card>
      </Form>
    </Layout>
  );
};

export default SurveyEdit;
