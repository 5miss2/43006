import React from 'react';
import { Result, Button } from 'antd';
import { ArrowLeftOutlined, HomeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const NotFound = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center',
      background: '#f5f5f5'
    }}>
      <Result
        status="404"
        title="404"
        subTitle="抱歉，您访问的页面不存在"
        extra={
          <div>
            <Button 
              type="primary"
              icon={isAuthenticated() ? <HomeOutlined /> : <ArrowLeftOutlined />}
              onClick={() => navigate(isAuthenticated() ? '/dashboard' : '/login')}
              size="large"
              style={{ marginRight: 16 }}
            >
              {isAuthenticated() ? '返回首页' : '返回登录'}
            </Button>
            <Button 
              onClick={() => navigate(-1)}
              size="large"
            >
              返回上一页
            </Button>
          </div>
        }
      />
    </div>
  );
};

export default NotFound;
