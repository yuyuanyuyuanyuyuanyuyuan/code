//登陆注册页面
import React, { useState } from 'react';
import { Card, Form, Input, Button, Select, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const navigate = useNavigate();

  const onFinish = async (v) => {
    try {
      const url = isLogin ? 'http://175.178.92.216:3001/api/login' : 'http://175.178.92.216:3001/api/register';
      const res = await axios.post(url, v);
      if (res.data.success) {
        message.success(isLogin ? '登录成功' : '注册成功');
        if (isLogin) {
          localStorage.setItem('user', JSON.stringify(res.data.user));
          navigate(res.data.user.role === 'admin' ? '/admin/audit' : '/merchant/info');
        } else { setIsLogin(true); }
      }
    } catch (err) { message.error(err.response?.data?.message || '操作失败'); }
  };

  return (
    <div className="auth-container">
      <Card className="auth-card" title={<h2 style={{textAlign:'center'}}>{isLogin ? '系统登录' : '注册账号'}</h2>}>
        <Form onFinish={onFinish} layout="vertical" size="large">
          <Form.Item name="username" label="用户名" rules={[{ required: true, message: '此项必填' }]}>
            <Input prefix={<UserOutlined />} placeholder="用户名" />
          </Form.Item>

          {!isLogin && (
            <Form.Item name="role" label="身份" rules={[{ required: true, message: '请选择注册身份' }]}>
              {/* 修改处：移除 Select.Option，改用 options 属性 */}
              <Select 
                placeholder="请选择注册身份" 
                options={[
                  { value: 'merchant', label: '酒店商户' },
                  { value: 'admin', label: '平台管理员' }
                ]}
              />
            </Form.Item>
          )}

          <Form.Item name="password" label="密码" rules={[{ required: true, min: 6, message: '密码至少6位' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="密码" />
          </Form.Item>

          {!isLogin && (
            <Form.Item name="confirm" label="确认密码" dependencies={['password']} rules={[
              { required: true, message: '请确认密码' },
              ({ getFieldValue }) => ({
                validator(_, v) { return !v || getFieldValue('password') === v ? Promise.resolve() : Promise.reject(new Error('两次密码不一致')); }
              })
            ]}>
              <Input.Password prefix={<LockOutlined />} placeholder="确认密码" />
            </Form.Item>
          )}

          <Button type="primary" htmlType="submit" block size="large" style={{ marginTop: 10 }}>
            {isLogin ? '登录' : '立即注册'}
          </Button>
          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <a onClick={() => setIsLogin(!isLogin)}>{isLogin ? '没有账号？立即注册' : '已有账号？返回登录'}</a>
          </div>
        </Form>
      </Card>
    </div>
  );
};

export default AuthPage;