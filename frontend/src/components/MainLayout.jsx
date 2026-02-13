//商户和管理员通用界面布局
import React from 'react';
import { Layout, Menu, Avatar, Button, Space, message } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import { LogoutOutlined, UserOutlined } from '@ant-design/icons';

const { Header, Sider, Content } = Layout;

const MainLayout = ({ children, menuItems, title }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const handleLogout = () => {
    localStorage.clear();
    message.success('已安全退出');
    navigate('/', { replace: true });
  };

  return (
    <Layout style={{ minHeight: '100vh', background: '#f5f7fa' }}>
      <Header style={{ background: '#033361', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 20px' }}>
        <div style={{ color: '#fff', fontSize: '18px', fontWeight: 'bold' }}>{title}</div>
        <div style={{ color: '#fff' }}>
          <Space size="middle">
            <Avatar icon={<UserOutlined />} style={{ backgroundColor: '#1890ff' }} />
            <span>{user.username} ({user.role === 'admin' ? '管理员' : '商户'})</span>
            <Button type="primary" danger size="small" icon={<LogoutOutlined />} onClick={handleLogout}>退出登录</Button>
          </Space>
        </div>
      </Header>
      <Layout>
        <Sider width={200} theme="light">
          <Menu
            mode="inline"
            selectedKeys={[location.pathname]}
            style={{ height: '100%', borderRight: 0 }}
            items={menuItems}
            onClick={({ key }) => navigate(key)}
          />
        </Sider>
        <Content style={{ padding: 24, margin: 0, minHeight: 280 }}>
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout; 