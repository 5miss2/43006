import React, { useState } from 'react';
import { 
  Card, 
  Form, 
  Input, 
  Select, 
  Radio, 
  Checkbox, 
  Button, 
  Switch, 
  Space,
  InputNumber,
  Collapse,
  Divider,
  Row,
  Col
} from 'antd';
import { 
  DeleteOutlined, 
  UpOutlined, 
  DownOutlined,
  PlusOutlined,
  SettingOutlined
} from '@ant-design/icons';
import { generateShortId, getQuestionTypeLabel } from '../utils/helpers';

const { Option } = Select;
const { TextArea } = Input;
const { Panel } = Collapse;

const QuestionEditor = ({ 
  question, 
  index, 
  totalQuestions,
  onUpdate, 
  onDelete,
  onMoveUp,
  onMoveDown,
  allQuestions
}) => {
  const [expanded, setExpanded] = useState(['logic']);

  const handleTypeChange = (type) => {
    const updatedQuestion = {
      ...question,
      type,
      options: type === 'single' || type === 'multiple' 
        ? question.options || [
            { id: generateShortId(), text: '选项1', value: '1' },
            { id: generateShortId(), text: '选项2', value: '2' }
          ]
        : undefined,
      settings: type === 'rating' 
        ? { min: 1, max: 5, allowOther: false }
        : type === 'text'
        ? { placeholder: '', allowOther: false }
        : { allowOther: false }
    };
    onUpdate(question.id, updatedQuestion);
  };

  const handleTitleChange = (e) => {
    onUpdate(question.id, { ...question, title: e.target.value });
  };

  const handleDescriptionChange = (e) => {
    onUpdate(question.id, { ...question, description: e.target.value });
  };

  const handleRequiredChange = (checked) => {
    onUpdate(question.id, { ...question, required: checked });
  };

  const handleOptionChange = (optionId, field, value) => {
    const updatedOptions = question.options.map(opt => 
      opt.id === optionId ? { ...opt, [field]: value } : opt
    );
    onUpdate(question.id, { ...question, options: updatedOptions });
  };

  const handleAddOption = () => {
    const newOption = {
      id: generateShortId(),
      text: `选项${(question.options?.length || 0) + 1}`,
      value: String((question.options?.length || 0) + 1)
    };
    onUpdate(question.id, { 
      ...question, 
      options: [...(question.options || []), newOption] 
    });
  };

  const handleDeleteOption = (optionId) => {
    if (question.options.length <= 1) {
      return; // 至少保留一个选项
    }
    const updatedOptions = question.options.filter(opt => opt.id !== optionId);
    onUpdate(question.id, { ...question, options: updatedOptions });
  };

  const handleSettingChange = (field, value) => {
    onUpdate(question.id, {
      ...question,
      settings: {
        ...question.settings,
        [field]: value
      }
    });
  };

  const handleLogicAdd = () => {
    const newLogic = {
      condition: {
        optionId: question.options?.[0]?.id || '',
        value: undefined
      },
      action: {
        type: 'skip',
        targetQuestionId: ''
      }
    };
    onUpdate(question.id, {
      ...question,
      logic: [...(question.logic || []), newLogic]
    });
  };

  const handleLogicUpdate = (logicIndex, field, value) => {
    const updatedLogic = [...(question.logic || [])];
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      updatedLogic[logicIndex][parent] = {
        ...updatedLogic[logicIndex][parent],
        [child]: value
      };
    } else {
      updatedLogic[logicIndex][field] = value;
    }
    onUpdate(question.id, { ...question, logic: updatedLogic });
  };

  const handleLogicDelete = (logicIndex) => {
    const updatedLogic = (question.logic || []).filter((_, index) => index !== logicIndex);
    onUpdate(question.id, { ...question, logic: updatedLogic });
  };

  return (
    <Card 
      className="question-editor"
      size="small"
      title={
        <Space>
          <span style={{ fontWeight: 500 }}>Q{index + 1}</span>
          <Select
            value={question.type}
            onChange={handleTypeChange}
            size="small"
            style={{ width: 120 }}
          >
            <Option value="single">单选题</Option>
            <Option value="multiple">多选题</Option>
            <Option value="text">填空题</Option>
            <Option value="rating">评分题</Option>
            <Option value="date">日期题</Option>
          </Select>
          <Switch
            checked={question.required}
            onChange={handleRequiredChange}
            size="small"
            checkedChildren="必填"
            unCheckedChildren="选填"
          />
        </Space>
      }
      extra={
        <Space>
          <Button 
            type="text" 
            icon={<UpOutlined />} 
            size="small"
            onClick={onMoveUp}
            disabled={index === 0}
          />
          <Button 
            type="text" 
            icon={<DownOutlined />} 
            size="small"
            onClick={onMoveDown}
            disabled={index === totalQuestions - 1}
          />
          <Button 
            type="text" 
            danger 
            icon={<DeleteOutlined />} 
            size="small"
            onClick={onDelete}
          />
        </Space>
      }
    >
      <Form.Item label="问题标题" required={question.required}>
        <Input
          value={question.title}
          onChange={handleTitleChange}
          placeholder="请输入问题标题"
          size="large"
        />
      </Form.Item>

      <Form.Item label="问题描述（可选）">
        <TextArea
          value={question.description || ''}
          onChange={handleDescriptionChange}
          placeholder="请输入问题描述（可选）"
          rows={2}
        />
      </Form.Item>

      {/* 不同问题类型的编辑界面 */}
      {(question.type === 'single' || question.type === 'multiple') && (
        <div style={{ marginTop: 16 }}>
          <Divider orientation="left" style={{ margin: '12px 0' }}>
            选项设置
          </Divider>
          
          {question.options?.map((option, optIndex) => (
            <Row key={option.id} gutter={8} style={{ marginBottom: 8 }} align="middle">
              <Col flex="50px" style={{ textAlign: 'center' }}>
                {question.type === 'single' ? (
                  <Radio disabled />
                ) : (
                  <Checkbox disabled />
                )}
              </Col>
              <Col flex="auto">
                <Input
                  value={option.text}
                  onChange={(e) => handleOptionChange(option.id, 'text', e.target.value)}
                  placeholder={`选项${optIndex + 1}`}
                />
              </Col>
              <Col flex="50px">
                <Button
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  size="small"
                  onClick={() => handleDeleteOption(option.id)}
                  disabled={question.options.length <= 1}
                />
              </Col>
            </Row>
          ))}
          
          <Button
            type="dashed"
            icon={<PlusOutlined />}
            onClick={handleAddOption}
            block
          >
            添加选项
          </Button>

          <Form.Item 
            label="允许填写其他" 
            style={{ marginTop: 16, marginBottom: 0 }}
          >
            <Switch
              checked={question.settings?.allowOther || false}
              onChange={(checked) => handleSettingChange('allowOther', checked)}
            />
          </Form.Item>
        </div>
      )}

      {question.type === 'rating' && (
        <div style={{ marginTop: 16 }}>
          <Divider orientation="left" style={{ margin: '12px 0' }}>
            评分设置
          </Divider>
          
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="最低分">
                <InputNumber
                  min={1}
                  max={10}
                  value={question.settings?.min || 1}
                  onChange={(value) => handleSettingChange('min', value)}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="最高分">
                <InputNumber
                  min={1}
                  max={10}
                  value={question.settings?.max || 5}
                  onChange={(value) => handleSettingChange('max', value)}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
          </Row>
        </div>
      )}

      {question.type === 'text' && (
        <div style={{ marginTop: 16 }}>
          <Divider orientation="left" style={{ margin: '12px 0' }}>
            文本设置
          </Divider>
          
          <Form.Item label="占位符">
            <Input
              value={question.settings?.placeholder || ''}
              onChange={(e) => handleSettingChange('placeholder', e.target.value)}
              placeholder="请输入占位符文本"
            />
          </Form.Item>
        </div>
      )}

      {/* 逻辑跳转设置 */}
      {allQuestions && allQuestions.length > 1 && (
        <div style={{ marginTop: 16 }}>
          <Divider orientation="left" style={{ margin: '12px 0' }}>
            逻辑跳转
          </Divider>
          
          <Collapse 
            activeKey={expanded}
            onChange={(keys) => setExpanded(keys)}
            size="small"
          >
            <Panel 
              header={
                <Space>
                  <SettingOutlined />
                  <span>逻辑跳转设置（{question.logic?.length || 0} 条规则）</span>
                </Space>
              } 
              key="logic"
            >
              {question.logic?.length > 0 ? (
                question.logic.map((logicItem, logicIndex) => (
                  <div 
                    key={logicIndex} 
                    className="logic-settings"
                    style={{ marginBottom: 12 }}
                  >
                    <Row gutter={8} align="middle" style={{ marginBottom: 8 }}>
                      <Col span={24}>
                        <Space wrap>
                          <span>当选择</span>
                          <Select
                            value={logicItem.condition.optionId}
                            onChange={(value) => handleLogicUpdate(logicIndex, 'condition.optionId', value)}
                            style={{ width: 150 }}
                            placeholder="选择选项"
                          >
                            {question.options?.map(opt => (
                              <Option key={opt.id} value={opt.id}>
                                {opt.text}
                              </Option>
                            ))}
                          </Select>
                          <span>时</span>
                          <Select
                            value={logicItem.action.type}
                            onChange={(value) => handleLogicUpdate(logicIndex, 'action.type', value)}
                            style={{ width: 120 }}
                          >
                            <Option value="skip">跳转到</Option>
                            <Option value="show">显示</Option>
                          </Select>
                          <Select
                            value={logicItem.action.targetQuestionId}
                            onChange={(value) => handleLogicUpdate(logicIndex, 'action.targetQuestionId', value)}
                            style={{ width: 200 }}
                            placeholder="选择目标问题"
                          >
                            {allQuestions
                              .filter(q => q.id !== question.id)
                              .map((q, idx) => (
                                <Option key={q.id} value={q.id}>
                                  Q{idx + 1}: {q.title}
                                </Option>
                              ))}
                          </Select>
                          <Button
                            type="text"
                            danger
                            icon={<DeleteOutlined />}
                            size="small"
                            onClick={() => handleLogicDelete(logicIndex)}
                          />
                        </Space>
                      </Col>
                    </Row>
                  </div>
                ))
              ) : (
                <div style={{ textAlign: 'center', color: '#999', padding: 16 }}>
                  暂无逻辑跳转规则
                </div>
              )}
              
              <Button
                type="dashed"
                icon={<PlusOutlined />}
                onClick={handleLogicAdd}
                block
                disabled={!question.options || question.options.length === 0}
              >
                添加逻辑跳转规则
              </Button>
            </Panel>
          </Collapse>
        </div>
      )}
    </Card>
  );
};

export default QuestionEditor;
