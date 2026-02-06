import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';


console.log('🚀 应用开始加载...');

// 添加全局错误捕获
window.addEventListener('error', (event) => {
  console.error('全局错误:', event.error);
});



ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);