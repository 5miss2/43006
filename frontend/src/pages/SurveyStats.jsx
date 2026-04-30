import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Row, 
  Col, 
  Statistic, 
  Button, 
  Tabs, 
  Table, 
  Tag,
  Spin,
  message,
  Empty,
  Select,
  Space,
  Divider,
  Typography,
  Modal
} from 'antd';
import { 
  BarChartOutlined, 
  PieChartOutlined,
  FileTextOutlined,
  DownloadOutlined,
  ArrowLeftOutlined,
  EyeOutlined
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import ReactECharts from 'echarts-for-react';
import Layout from '../components/Layout';
import api from '../services/api';
import { 
  formatDate, 
  formatDuration, 
  getQuestionTypeLabel,
  exportToJson
} from '../utils/helpers';

const { Title, Text } = Typography;
const { TabPane } = Tabs;
const { Option } = Select;

const SurveyStats = () => {
  const [loading, setLoading] = useState(true);
  const [survey, setSurvey] = useState(null);
  const [stats, setStats] = useState(null);
  const [responses, setResponses] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedResponse, setSelectedResponse] = useState(null);
  const [responseModalVisible, setResponseModalVisible] = useState(false);
  const [exportFormat, setExportFormat] = useState('json');
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // 获取问卷信息
      const surveyResponse = await api.get(`/surveys/${id}`);
      setSurvey(surveyResponse.data.survey);
      
      // 获取统计数据
      const statsResponse = await api.get(`/responses/survey/${id}/stats`);
      setStats(statsResponse.data);
      
      // 获取回答列表
      const responsesResponse = await api.get(`/responses/survey/${id}`, {
        params: { limit: 100 }
      });
      setResponses(responsesResponse.data.responses || []);
      
    } catch (error) {
      console.error('获取统计数据失败:', error);
      message.error(error.response?.data?.message || '获取统计数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get(`/responses/survey/${id}/export`, {
        params: { format: exportFormat },
        responseType: exportFormat === 'csv' ? 'blob' : 'json'
      });

      if (exportFormat === 'json') {
        exportToJson(response.data, `survey_${id}_stats`);
        message.success('JSON数据导出成功');
      } else if (exportFormat === 'csv') {
        // 处理CSV下载
        const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `survey_${id}_${Date.now()}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        message.success('CSV数据导出成功');
      }
    } catch (error) {
      console.error('导出数据失败:', error);
      message.error(error.response?.data?.message || '导出数据失败');
    }
  };

  const viewResponseDetail = (response) => {
    setSelectedResponse(response);
    setResponseModalVisible(true);
  };

  // 生成柱状图配置
  const getBarChartOption = (questionStat, question) => {
    const options = question.options || [];
    const dataMap = {};
    
    questionStat.data?.forEach(item => {
      dataMap[item.value] = item.count;
    });

    const xAxisData = options.map(opt => opt.text);
    const seriesData = options.map(opt => dataMap[opt.id] || 0);

    return {
      tooltip: {
        trigger: 'axis',
        formatter: '{b}: {c} 人 ({d}%)'
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: xAxisData,
        axisLabel: {
          interval: 0,
          rotate: 30
        }
      },
      yAxis: {
        type: 'value',
        name: '人数'
      },
      series: [
        {
          type: 'bar',
          data: seriesData,
          itemStyle: {
            color: '#3b82f6'
          },
          label: {
            show: true,
            position: 'top'
          }
        }
      ]
    };
  };

  // 生成饼图配置
  const getPieChartOption = (questionStat, question) => {
    const options = question.options || [];
    const dataMap = {};
    
    questionStat.data?.forEach(item => {
      dataMap[item.value] = item.count;
    });

    const seriesData = options
      .filter(opt => dataMap[opt.id] > 0)
      .map(opt => ({
        name: opt.text,
        value: dataMap[opt.id]
      }));

    return {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} 人 ({d}%)'
      },
      legend: {
        orient: 'vertical',
        left: 'left'
      },
      series: [
        {
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 10,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: {
            show: true,
            formatter: '{b}: {d}%'
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 16,
              fontWeight: 'bold'
            }
          },
          data: seriesData
        }
      ]
    };
  };

  // 生成评分统计图表
  const getRatingChartOption = (questionStat) => {
    if (!questionStat.data?.distribution) return null;

    const distribution = questionStat.data.distribution.sort((a, b) => a.value - b.value);

    return {
      tooltip: {
        trigger: 'axis',
        formatter: '{b}分: {c} 人 ({d}%)'
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: distribution.map(d => `${d.value}分`),
        name: '评分'
      },
      yAxis: {
        type: 'value',
        name: '人数'
      },
      series: [
        {
          type: 'bar',
          data: distribution.map(d => d.count),
          itemStyle: {
            color: '#10b981'
          },
          label: {
            show: true,
            position: 'top'
          },
          markPoint: {
            data: [
              { type: 'max', name: '最大值' },
              { type: 'min', name: '最小值' }
            ]
          },
          markLine: {
            data: [
              { type: 'average', name: '平均值' }
            ]
          }
        }
      ]
    };
  };

  // 生成日期趋势图
  const getDateTrendChartOption = () => {
    if (!stats?.metadata?.responsesByDate) return null;

    const data = stats.metadata.responsesByDate;

    return {
      tooltip: {
        trigger: 'axis'
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: data.map(d => d.date)
      },
      yAxis: {
        type: 'value',
        name: '回答数量'
      },
      series: [
        {
          type: 'line',
          data: data.map(d => d.count),
          smooth: true,
          areaStyle: {
            color: 'rgba(59, 130, 246, 0.2)'
          },
          itemStyle: {
            color: '#3b82f6'
          }
        }
      ]
    };
  };

  if (loading) {
    return (
      <Layout title="问卷统计">
        <div style={{ textAlign: 'center', padding: 100 }}>
          <Spin size="large" />
        </div>
      </Layout>
    );
  }

  if (!survey) {
    return (
      <Layout title="问卷统计">
        <Card>
          <div style={{ textAlign: 'center', padding: 50 }}>
            <Empty description="问卷不存在或已被删除" />
            <Button 
              style={{ marginTop: 16 }}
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

  const totalResponses = stats?.totalResponses || 0;

  return (
    <Layout title={`统计分析: ${survey.title}`}>
      {/* 概览卡片 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card bordered={false}>
            <Statistic
              title="总回答数"
              value={totalResponses}
              prefix={<FileTextOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card bordered={false}>
            <Statistic
              title="问题数量"
              value={survey.questions?.length || 0}
              prefix={<BarChartOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card bordered={false}>
            <Statistic
              title="平均完成时间"
              value={stats?.metadata?.averageCompletionTime 
                ? formatDuration(stats.metadata.averageCompletionTime)
                : '-'}
              prefix={<EyeOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card bordered={false} style={{ textAlign: 'right' }}>
            <Space>
              <Select
                value={exportFormat}
                onChange={setExportFormat}
                style={{ width: 120 }}
              >
                <Option value="json">JSON格式</Option>
                <Option value="csv">CSV格式</Option>
              </Select>
              <Button 
                type="primary"
                icon={<DownloadOutlined />}
                onClick={handleExport}
              >
                导出数据
              </Button>
            </Space>
          </Card>
        </Col>
      </Row>

      <Tabs 
        activeKey={activeTab} 
        onChange={setActiveTab}
        type="card"
      >
        {/* 概览标签页 */}
        <TabPane 
          tab={
            <span>
              <BarChartOutlined />
              数据概览
            </span>
          } 
          key="overview"
        >
          <Card>
            {totalResponses === 0 ? (
              <Empty description="暂无回答数据" />
            ) : (
              <div>
                {/* 回答趋势图 */}
                {stats?.metadata?.responsesByDate && stats.metadata.responsesByDate.length > 0 && (
                  <div style={{ marginBottom: 32 }}>
                    <Title level={4}>回答趋势</Title>
                    <Card className="chart-container">
                      <ReactECharts 
                        option={getDateTrendChartOption()} 
                        style={{ height: 300 }}
                      />
                    </Card>
                  </div>
                )}

                {/* 各问题统计 */}
                <Divider />
                <Title level={4}>各问题统计</Title>
                
                {stats?.questionStats?.map((questionStat, index) => {
                  const question = survey.questions?.find(q => q.id === questionStat.questionId);
                  if (!question) return null;

                  return (
                    <div key={questionStat.questionId} style={{ marginBottom: 32 }}>
                      <Card 
                        title={
                          <span>
                            Q{index + 1}. {questionStat.questionTitle}
                            <Tag style={{ marginLeft: 8 }}>
                              {getQuestionTypeLabel(questionStat.questionType)}
                            </Tag>
                            <Text type="secondary" style={{ marginLeft: 8 }}>
                              共 {questionStat.totalResponses} 人回答
                            </Text>
                          </span>
                        }
                        size="small"
                      >
                        {/* 单选/多选题 - 显示柱状图和饼图 */}
                        {(questionStat.questionType === 'single' || questionStat.questionType === 'multiple') && (
                          <Row gutter={16}>
                            <Col span={12}>
                              <Title level={5} style={{ textAlign: 'center' }}>
                                柱状图
                              </Title>
                              <ReactECharts 
                                option={getBarChartOption(questionStat, question)} 
                                style={{ height: 300 }}
                              />
                            </Col>
                            <Col span={12}>
                              <Title level={5} style={{ textAlign: 'center' }}>
                                饼图
                              </Title>
                              <ReactECharts 
                                option={getPieChartOption(questionStat, question)} 
                                style={{ height: 300 }}
                              />
                            </Col>
                          </Row>
                        )}

                        {/* 评分题 */}
                        {questionStat.questionType === 'rating' && questionStat.data && (
                          <div>
                            <Row gutter={16}>
                              <Col span={8}>
                                <Card size="small">
                                  <Statistic
                                    title="平均分"
                                    value={questionStat.data.average}
                                    precision={2}
                                    suffix="分"
                                    valueStyle={{ color: '#10b981' }}
                                  />
                                </Card>
                              </Col>
                              <Col span={8}>
                                <Card size="small">
                                  <Statistic
                                    title="最低分"
                                    value={questionStat.data.min}
                                    suffix="分"
                                    valueStyle={{ color: '#f59e0b' }}
                                  />
                                </Card>
                              </Col>
                              <Col span={8}>
                                <Card size="small">
                                  <Statistic
                                    title="最高分"
                                    value={questionStat.data.max}
                                    suffix="分"
                                    valueStyle={{ color: '#ef4444' }}
                                  />
                                </Card>
                              </Col>
                            </Row>
                            <div style={{ marginTop: 16 }}>
                              <ReactECharts 
                                option={getRatingChartOption(questionStat)} 
                                style={{ height: 300 }}
                              />
                            </div>
                          </div>
                        )}

                        {/* 填空题 - 显示文本列表 */}
                        {questionStat.questionType === 'text' && questionStat.data && (
                          <div>
                            <Text type="secondary">共 {questionStat.data.length} 条回答</Text>
                            <div style={{ marginTop: 16, maxHeight: 400, overflow: 'auto' }}>
                              {questionStat.data.map((item, idx) => (
                                <Card 
                                  key={idx} 
                                  size="small" 
                                  style={{ marginBottom: 8 }}
                                >
                                  <Text>{item.value}</Text>
                                </Card>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 日期题 */}
                        {questionStat.questionType === 'date' && questionStat.data && (
                          <Table
                            dataSource={questionStat.data}
                            rowKey="date"
                            columns={[
                              {
                                title: '日期',
                                dataIndex: 'date',
                                key: 'date'
                              },
                              {
                                title: '选择人数',
                                dataIndex: 'count',
                                key: 'count'
                              }
                            ]}
                            pagination={false}
                            size="small"
                          />
                        )}
                      </Card>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </TabPane>

        {/* 回答列表标签页 */}
        <TabPane 
          tab={
            <span>
              <FileTextOutlined />
              回答列表 ({responses.length})
            </span>
          } 
          key="responses"
        >
          <Card>
            {responses.length === 0 ? (
              <Empty description="暂无回答数据" />
            ) : (
              <Table
                dataSource={responses}
                rowKey="_id"
                columns={[
                  {
                    title: '序号',
                    key: 'index',
                    width: 80,
                    render: (_, __, index) => index + 1
                  },
                  {
                    title: '提交时间',
                    dataIndex: 'createdAt',
                    key: 'createdAt',
                    render: (date) => formatDate(date)
                  },
                  {
                    title: '完成时间',
                    dataIndex: ['metadata', 'completionTime'],
                    key: 'completionTime',
                    render: (time) => time ? formatDuration(time) : '-'
                  },
                  {
                    title: '回答者',
                    key: 'respondent',
                    render: (_, record) => {
                      if (record.isAnonymous) {
                        return <Tag>匿名</Tag>;
                      }
                      if (record.respondent?.email) {
                        return <Text>{record.respondent.email}</Text>;
                      }
                      if (record.respondent?.userId) {
                        return <Tag color="blue">登录用户</Tag>;
                      }
                      return <Text type="secondary">未知</Text>;
                    }
                  },
                  {
                    title: '操作',
                    key: 'action',
                    render: (_, record) => (
                      <Button 
                        type="link" 
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => viewResponseDetail(record)}
                      >
                        查看详情
                      </Button>
                    )
                  }
                ]}
                pagination={{
                  pageSize: 10,
                  showTotal: (total) => `共 ${total} 条记录`
                }}
              />
            )}
          </Card>
        </TabPane>
      </Tabs>

      {/* 回答详情弹窗 */}
      <Modal
        title="回答详情"
        open={responseModalVisible}
        onCancel={() => setResponseModalVisible(false)}
        footer={[
          <Button 
            key="close" 
            onClick={() => setResponseModalVisible(false)}
          >
            关闭
          </Button>
        ]}
        width={700}
      >
        {selectedResponse && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <Text strong>提交时间：</Text>
              <Text>{formatDate(selectedResponse.createdAt)}</Text>
            </div>
            {selectedResponse.metadata?.completionTime && (
              <div style={{ marginBottom: 16 }}>
                <Text strong>完成时间：</Text>
                <Text>{formatDuration(selectedResponse.metadata.completionTime)}</Text>
              </div>
            )}
            <Divider />
            <Title level={5}>回答内容</Title>
            {selectedResponse.answers?.map((answer, index) => {
              const question = survey.questions?.find(q => q.id === answer.questionId);
              if (!question) return null;

              let displayValue = answer.value;
              
              // 处理单选/多选的选项文本
              if ((question.type === 'single' || question.type === 'multiple') && question.options) {
                if (question.type === 'single') {
                  const option = question.options.find(opt => opt.id === answer.value);
                  displayValue = option ? option.text : answer.value;
                } else if (question.type === 'multiple' && Array.isArray(answer.value)) {
                  displayValue = answer.value
                    .map(v => {
                      const option = question.options.find(opt => opt.id === v);
                      return option ? option.text : v;
                    })
                    .join('、');
                }
              }

              // 处理日期
              if (question.type === 'date' && answer.value) {
                displayValue = formatDate(answer.value);
              }

              return (
                <Card 
                  key={answer.questionId}
                  size="small"
                  style={{ marginBottom: 12 }}
                  title={`Q${index + 1}. ${question.title}`}
                >
                  <Text>{displayValue || '-'}</Text>
                </Card>
              );
            })}
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default SurveyStats;
