//商户端界面路由分发中心
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '../components/MainLayout';
import ProfileSettings from '../components/ProfileSettings';
import HotelList from '../components/HotelList'; 
import { Card, Empty } from 'antd';

const MerchantInfo = ({ menu }) => {
  return (
    <MainLayout menuItems={menu} title="易宿商户管理系统">
      <Routes>
        {/* 匹配 /merchant/info */}
        <Route path="info" element={<HotelList />} />
        {/* 匹配 /merchant/setting */}
        <Route path="setting" element={<ProfileSettings />} />
        {/* 匹配 /merchant/orders 和 /merchant/data */}
        <Route path="orders" element={<Card><Empty description="订单管理模块开发中" /></Card>} />
        <Route path="data" element={<Card><Empty description="数据统计模块开发中" /></Card>} />
        {/* 默认跳转 */}
        <Route path="/" element={<Navigate to="info" replace />} />
      </Routes>
    </MainLayout>
  );
};

export default MerchantInfo;