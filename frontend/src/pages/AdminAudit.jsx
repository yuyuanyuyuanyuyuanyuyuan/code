//审核端界面路由分发中心
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '../components/MainLayout';
import ProfileSettings from '../components/ProfileSettings'; // 商户和管理员共用同一个修改密码组件
import AuditList from '../components/AuditList'; 
import { Card, Empty } from 'antd';

const AdminAudit = ({ menu }) => {
  return (
    <MainLayout menuItems={menu} title="易宿平台管理后台">
      <Routes>
        {/* 对应 /admin/audit */}
        <Route path="audit" element={<AuditList />} />
        
        {/* 对应 /admin/setting  */}
        <Route path="setting" element={<ProfileSettings />} />
        
        {/* 默认重定向到审核页 */}
        <Route path="/" element={<Navigate to="audit" replace />} />
        
        {/* 兜底显示 */}
        <Route path="*" element={<Card><Empty description="页面不存在" /></Card>} />
      </Routes>
    </MainLayout>
  );
};

export default AdminAudit;