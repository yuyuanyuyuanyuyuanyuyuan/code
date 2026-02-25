项目根目录
├── backend/          # 后端服务（Node.js）
├── frontend/         # Web 前端（React + Vite）
├── frontend_mobile/  # 移动端（React + Vite + Capacitor）
├── data_db/          # 数据库文件
└── .git/             # Git 版本控制


技术栈

后端	Node.js + Express	RESTful API 服务
Web前端	React 18 + Vite 5	快速构建，热更新
移动端	React + Vite + Capacitor	打包原生App
数据库	MySQL	关系型数据库
版本控制	Git	代码管理

后端运行:
cd backend   
node index.js
Web前端:
cd frontend
npm run dev
移动端:
cd frontend_mobile
npm run dev(在浏览器运行）
npm run build
npx cap copy
./gradlew assembleDebug(重新打包apk文件）
