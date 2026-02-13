import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AuthPage from './pages/AuthPage';
import MerchantInfo from './pages/MerchantInfo';
import AdminAudit from './pages/AdminAudit';
import './App.css';

const App = () => {
  // 定义菜单路径
  const merchantMenu = [
    { key: '/merchant/info', label: '酒店信息录入' },
    { key: '/merchant/orders', label: '订单管理' },
    { key: '/merchant/data', label: '数据统计' },
    { key: '/merchant/setting', label: '系统设置' },
  ];

  const adminMenu = [
    { key: '/admin/audit', label: '酒店信息审核' },
    { key: '/admin/setting', label: '系统设置' },
  ];

  return (
    <BrowserRouter>
<Routes>
  <Route path="/" element={<AuthPage />} />
  {/* 允许子路由生效 */}
  <Route path="/merchant/*" element={<MerchantInfo menu={merchantMenu} />} />
  <Route path="/admin/*" element={<AdminAudit menu={adminMenu} />} />
</Routes>
    </BrowserRouter>
  );
};

export default App;