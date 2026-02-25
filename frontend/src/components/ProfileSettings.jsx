//个人信息设置界面
import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Card, message, Typography, Divider } from 'antd';
import { UserOutlined, LockOutlined, SaveOutlined } from '@ant-design/icons';
import axios from 'axios';

const { Title, Text } = Typography;

const ProfileSettings = () => {
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      form.setFieldsValue({ username: parsedUser.username });
    }
  }, [form]);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const res = await axios.put('	http://175.178.92.216:3001/api/auth/profile', values);
      if (res.data.success) {
        message.success('个人信息更新成功！');
        localStorage.setItem('user', JSON.stringify(res.data.data));
      }
    } catch (error) {
      message.error('更新失败，请检查后端接口');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card variant="borderless" style={{ maxWidth: 600, margin: '0 auto' }}>
      <Title level={4}>系统设置</Title>
      <Text type="secondary">您可以在此处修改您的登录账号和密码</Text>
      <Divider />
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Form.Item name="username" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}>
          <Input prefix={<UserOutlined />} size="large" />
        </Form.Item>
        <Form.Item name="password" label="新密码" rules={[{ min: 6, message: '至少6个字符' }]}>
          <Input.Password prefix={<LockOutlined />} placeholder="若不修改请留空" size="large" />
        </Form.Item>
        <Form.Item name="confirmPassword" label="确认新密码" dependencies={['password']} rules={[
          ({ getFieldValue }) => ({
            validator(_, value) {
              if (!value || getFieldValue('password') === value) return Promise.resolve();
              return Promise.reject(new Error('两次输入的密码不一致'));
            },
          }),
        ]}>
          <Input.Password prefix={<LockOutlined />} size="large" />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={loading} icon={<SaveOutlined />} size="large" block>保存修改</Button>
      </Form>
    </Card>
  );
};

export default ProfileSettings;