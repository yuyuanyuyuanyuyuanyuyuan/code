import React, { useEffect, useState } from 'react';
import { Layout, Menu, Button, Avatar, Dropdown, message, Typography } from 'antd';
import { UserOutlined, LogoutOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const { Header, Content, Sider } = Layout;
const { Title } = Typography;

const Dashboard: React.FC = () => {
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    } else {
      navigate('/login');
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    message.success('已退出登录');
    navigate('/login');
  };

  const userMenuItems = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];

  if (!user) return null;

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        background: '#fff',
        boxShadow: '0 2px 8px #f0f1f2',
        padding: '0 24px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <Title level={3} style={{ marginBottom: 0, color: '#1890ff' }}>
            易宿酒店管理平台
          </Title>
        </div>
        
        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
          <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
            <Avatar icon={<UserOutlined />} style={{ marginRight: 8 }} />
            <span style={{ marginRight: 8 }}>{user.username}</span>
            <span style={{ 
              padding: '2px 8px', 
              background: user.role === 'admin' ? '#f5222d' : '#52c41a',
              color: '#fff',
              borderRadius: 10,
              fontSize: 12
            }}>
              {user.role === 'admin' ? '管理员' : '商户'}
            </span>
          </div>
        </Dropdown>
      </Header>

      <Layout>
        <Sider width={200} style={{ background: '#fff' }}>
          <Menu
            mode="inline"
            defaultSelectedKeys={['1']}
            items={[
              { key: '1', label: '酒店管理' },
              { key: '2', label: '订单管理' },
              { key: '3', label: '数据统计' },
              { key: '4', label: '系统设置' },
            ]}
            style={{ height: '100%', borderRight: 0 }}
          />
        </Sider>
        
        <Layout style={{ padding: '24px' }}>
          <Content style={{ 
            background: '#fff', 
            padding: 24, 
            margin: 0, 
            minHeight: 280,
            borderRadius: 8
          }}>
            <Title level={4}>欢迎回来，{user.role === 'admin' ? '管理员' : '商户'} {user.username}！</Title>
            <p>这是您的仪表板，您可以在这里管理酒店信息。</p>
          </Content>
        </Layout>
      </Layout>
    </Layout>
  );
};

export default Dashboard;