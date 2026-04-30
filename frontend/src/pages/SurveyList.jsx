import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Table, 
  Button, 
  Tag, 
  Space, 
  Modal, 
  message, 
  Popconfirm,
  Select,
  Input,
  Row,
  Col
} from 'antd';
import { 
  EditOutlined, 
  DeleteOutlined, 
  EyeOutlined, 
  PlusOutlined,
  CopyOutlined,
  BarChartOutlined,
  LinkOutlined,
  GlobalOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../services/api';
import { 
  formatDate, 
  getSurveyStatusLabel, 
  getSurveyStatusColor,
  copyToClipboard 
} from '../utils/helpers';

const { Search } = Input;
const { Option } = Select;
const { confirm } = Modal;

const SurveyList = () => {
  const [loading, setLoading] = useState(false);
  const [surveys, setSurveys] = useState([]);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  });
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchSurveys();
  }, [pagination.current, pagination.pageSize, statusFilter]);

  const fetchSurveys = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        limit: pagination.pageSize
      };
      
      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }

      const response = await api.get('/surveys/my', { params });
      
      const data = response.data;
      let filteredSurveys = data.surveys || [];
      
      // 本地搜索过滤
      if (searchText) {
        filteredSurveys = filteredSurveys.filter(survey => 
          survey.title.toLowerCase().includes(searchText.toLowerCase()) ||
          (survey.description && survey.description.toLowerCase().includes(searchText.toLowerCase()))
        );
      }
      
      setSurveys(filteredSurveys);
      setPagination(prev => ({
        ...prev,
        total: data.pagination?.total || filteredSurveys.length
      }));
    } catch (error) {
      console.error('获取问卷列表失败:', error);
      message.error('获取问卷列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/surveys/${id}`);
      message.success('问卷删除成功');
      fetchSurveys();
    } catch (error) {
      console.error('删除问卷失败:', error);
      message.error(error.response?.data?.message || '删除问卷失败');
    }
  };

  const handleCopy = async (id) => {
    try {
      const response = await api.post(`/surveys/${id}/copy`);
      message.success('问卷复制成功');
      fetchSurveys();
    } catch (error) {
      console.error('复制问卷失败:', error);
      message.error(error.response?.data?.message || '复制问卷失败');
    }
  };

  const handlePublish = async (id) => {
    try {
      const response = await api.post(`/surveys/${id}/publish`);
      message.success('问卷发布成功');
      fetchSurveys();
    } catch (error) {
      console.error('发布问卷失败:', error);
      message.error(error.response?.data?.message || '发布问卷失败');
    }
  };

  const handleClose = async (id) => {
    try {
      const response = await api.post(`/surveys/${id}/close`);
      message.success('问卷已关闭');
      fetchSurveys();
    } catch (error) {
      console.error('关闭问卷失败:', error);
      message.error(error.response?.data?.message || '关闭问卷失败');
    }
  };

  const handleCopyLink = (id) => {
    const link = `${window.location.origin}/survey/${id}`;
    copyToClipboard(link);
    message.success('问卷链接已复制到剪贴板');
  };

  const showPublishConfirm = (id) => {
    confirm({
      title: '确认发布问卷？',
      content: '发布后，其他人就可以填写此问卷了。',
      okText: '发布',
      okType: 'primary',
      cancelText: '取消',
      onOk() {
        handlePublish(id);
      }
    });
  };

  const showCloseConfirm = (id) => {
    confirm({
      title: '确认关闭问卷？',
      content: '关闭后，其他人将无法继续填写此问卷。',
      okText: '关闭',
      okType: 'danger',
      cancelText: '取消',
      onOk() {
        handleClose(id);
      }
    });
  };

  const columns = [
    {
      title: '问卷标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
      width: 250
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => (
        <Tag color={getSurveyStatusColor(status)}>
          {getSurveyStatusLabel(status)}
        </Tag>
      )
    },
    {
      title: '问题数量',
      dataIndex: 'questions',
      key: 'questions',
      width: 100,
      render: (questions) => questions?.length || 0
    },
    {
      title: '回答数量',
      dataIndex: ['stats', 'totalResponses'],
      key: 'responses',
      width: 100,
      render: (count) => count || 0
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 150,
      render: (date) => formatDate(date, 'YYYY-MM-DD HH:mm')
    },
    {
      title: '操作',
      key: 'action',
      width: 300,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          {record.status === 'draft' && (
            <Button 
              type="link" 
              size="small"
              icon={<GlobalOutlined />}
              onClick={() => showPublishConfirm(record._id)}
            >
              发布
            </Button>
          )}
          {record.status === 'published' && (
            <>
              <Button 
                type="link" 
                size="small"
                icon={<LinkOutlined />}
                onClick={() => handleCopyLink(record._id)}
              >
                复制链接
              </Button>
              <Button 
                type="link" 
                size="small"
                icon={<EyeOutlined />}
                onClick={() => showCloseConfirm(record._id)}
              >
                关闭
              </Button>
            </>
          )}
          <Button 
            type="link" 
            size="small"
            icon={<BarChartOutlined />}
            onClick={() => navigate(`/surveys/${record._id}/stats`)}
          >
            统计
          </Button>
          <Button 
            type="link" 
            size="small"
            icon={<EditOutlined />}
            onClick={() => navigate(`/surveys/${record._id}/edit`)}
          >
            编辑
          </Button>
          <Button 
            type="link" 
            size="small"
            icon={<CopyOutlined />}
            onClick={() => handleCopy(record._id)}
          >
            复制
          </Button>
          <Popconfirm
            title="确定要删除这个问卷吗？"
            description="删除后无法恢复，相关的回答数据也会被删除。"
            onConfirm={() => handleDelete(record._id)}
            okText="确定"
            cancelText="取消"
            okType="danger"
          >
            <Button 
              type="link" 
              size="small"
              danger
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  const handleTableChange = (pagination) => {
    setPagination(prev => ({
      ...prev,
      current: pagination.current,
      pageSize: pagination.pageSize
    }));
  };

  const handleSearch = (value) => {
    setSearchText(value);
    fetchSurveys();
  };

  const handleStatusChange = (value) => {
    setStatusFilter(value);
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  return (
    <Layout title="我的问卷">
      <Card 
        bordered={false}
        style={{ marginBottom: 16 }}
      >
        <Row gutter={16} align="middle">
          <Col span={6}>
            <Select
              style={{ width: '100%' }}
              value={statusFilter}
              onChange={handleStatusChange}
              placeholder="选择状态"
            >
              <Option value="all">全部状态</Option>
              <Option value="draft">草稿</Option>
              <Option value="published">已发布</Option>
              <Option value="closed">已关闭</Option>
            </Select>
          </Col>
          <Col span={12}>
            <Search
              placeholder="搜索问卷标题或描述"
              allowClear
              enterButton
              onSearch={handleSearch}
              style={{ width: '100%' }}
            />
          </Col>
          <Col span={6} style={{ textAlign: 'right' }}>
            <Button 
              type="primary" 
              icon={<PlusOutlined />}
              onClick={() => navigate('/surveys/create')}
              size="large"
            >
              创建新问卷
            </Button>
          </Col>
        </Row>
      </Card>

      <Card bordered={false}>
        <Table
          columns={columns}
          dataSource={surveys}
          rowKey="_id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`
          }}
          onChange={handleTableChange}
          scroll={{ x: 1000 }}
        />
      </Card>
    </Layout>
  );
};

export default SurveyList;
