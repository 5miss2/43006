import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Button, Table, Tag, Empty } from 'antd';
import { 
  FileTextOutlined, 
  CheckCircleOutlined, 
  EyeOutlined,
  PlusOutlined,
  BarChartOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../services/api';
import { formatDate, getSurveyStatusLabel, getSurveyStatusColor } from '../utils/helpers';

const Dashboard = () => {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    published: 0,
    draft: 0,
    closed: 0
  });
  const [recentSurveys, setRecentSurveys] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 获取所有问卷
      const response = await api.get('/surveys/my', {
        params: { limit: 100 }
      });
      
      const surveys = response.data.surveys || [];
      
      // 计算统计数据
      const total = surveys.length;
      const published = surveys.filter(s => s.status === 'published').length;
      const draft = surveys.filter(s => s.status === 'draft').length;
      const closed = surveys.filter(s => s.status === 'closed').length;
      
      setStats({ total, published, draft, closed });
      
      // 获取最近的5个问卷
      const recent = surveys.slice(0, 5);
      setRecentSurveys(recent);
    } catch (error) {
      console.error('获取仪表板数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: '问卷标题',
      dataIndex: 'title',
      key: 'title',
      render: (text, record) => (
        <a 
          onClick={() => navigate(`/surveys/${record._id}/edit`)}
          style={{ color: '#1890ff' }}
        >
          {text}
        </a>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={getSurveyStatusColor(status)}>
          {getSurveyStatusLabel(status)}
        </Tag>
      )
    },
    {
      title: '回答数量',
      dataIndex: ['stats', 'totalResponses'],
      key: 'responses',
      render: (count) => count || 0
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => formatDate(date, 'YYYY-MM-DD')
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button 
          type="link" 
          size="small"
          icon={<BarChartOutlined />}
          onClick={() => navigate(`/surveys/${record._id}/stats`)}
        >
          统计
        </Button>
      )
    }
  ];

  return (
    <Layout title="仪表板">
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card bordered={false} loading={loading}>
            <Statistic
              title="总问卷数"
              value={stats.total}
              prefix={<FileTextOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card bordered={false} loading={loading}>
            <Statistic
              title="已发布"
              value={stats.published}
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card bordered={false} loading={loading}>
            <Statistic
              title="草稿"
              value={stats.draft}
              valueStyle={{ color: '#faad14' }}
              prefix={<EyeOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card bordered={false} loading={loading}>
            <Statistic
              title="已关闭"
              value={stats.closed}
              valueStyle={{ color: '#ff4d4f' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card 
        title="最近创建的问卷"
        extra={
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            onClick={() => navigate('/surveys/create')}
          >
            创建新问卷
          </Button>
        }
        bordered={false}
      >
        {recentSurveys.length > 0 ? (
          <Table
            columns={columns}
            dataSource={recentSurveys}
            rowKey="_id"
            pagination={false}
            loading={loading}
          />
        ) : (
          <Empty
            description="还没有创建任何问卷"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          >
            <Button 
              type="primary" 
              icon={<PlusOutlined />}
              onClick={() => navigate('/surveys/create')}
            >
              创建第一个问卷
            </Button>
          </Empty>
        )}
      </Card>
    </Layout>
  );
};

export default Dashboard;
