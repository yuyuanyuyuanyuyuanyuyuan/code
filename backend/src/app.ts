import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
// 在 API 路由前添加测试路由
app.get('/api/test', (req, res) => {
  res.json({
    success: true,
    message: 'API 测试成功',
    timestamp: new Date().toISOString()
  });
});

// 中间件
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API 路由
app.use('/api/auth', authRoutes);

// 测试路由
app.get('/', (req, res) => {
  res.json({ 
    message: '酒店预订平台后端API已启动！',
    timestamp: new Date().toISOString(),
    status: '运行中',
    version: '1.0.0'
  });
});

// 健康检查
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK',
    service: 'hotel-booking-api',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// 404 处理
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API路由不存在'
  });
});

// 错误处理中间件
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: '服务器内部错误',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`🚀 服务器运行在 http://localhost:${PORT}`);
  console.log(`📊 健康检查: http://localhost:${PORT}/health`);
  console.log(`🔑 认证API: http://localhost:${PORT}/api/auth`);
});