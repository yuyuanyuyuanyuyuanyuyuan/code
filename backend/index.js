const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');
const axios = require('axios');

const app = express();
const PORT = 3001;

// 中间件
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));

// 数据库连接配置
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',      
    password: '123456', 
    database: 'hotel_db'
});

db.connect(err => {
    if (err) {
        console.error('MySQL 连接失败:', err.code);
    } else {
        console.log('MySQL 数据库连接成功');
    }
});

// 1. 登录接口
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const sql = 'SELECT * FROM users WHERE username = ? AND password = ?';
    db.query(sql, [username, password], (err, results) => {
        if (err || results.length === 0) return res.status(401).json({ success: false, message: '用户名或密码错误' });
        const user = results[0];
        res.json({ success: true, user: { id: user.id, username: user.username, role: user.role } });
    });
});

// AI 中转接口
app.post('/api/ai/generate-detail', async (req, res) => {
    const { hotelName, currentDetail } = req.body;
    if (!hotelName) return res.status(400).json({ success: false, message: '请先填写酒店名称' });

    try {
        const response = await axios({
            method: 'post',
            url: 'https://api.deepseek.com/chat/completions',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer sk-170babde355b4ae18ca9d7b0e6f84a46`
            },
            data: {
                model: "deepseek-chat",
                messages: [
                    { role: "system", content: "你是一个专业的酒店文案策划。请根据酒店名称和简要信息，撰写一段生动、高端、字数在200-500字左右的酒店介绍。直接输出内容，不要包含回复前缀。" },
                    { role: "user", content: `酒店名称：${hotelName}。现有描述：${currentDetail}。请扩充和美化。` }
                ],
                stream: false,
                temperature: 0.7
            },
            timeout: 60000 
        });

        if (response.data && response.data.choices) {
            res.json({ success: true, data: response.data.choices[0].message.content });
        } else {
            throw new Error('DeepSeek 返回数据格式异常');
        }
    } catch (err) {
        res.status(500).json({ success: false, message: "AI 服务繁忙" });
    }
});

// 2. 录入/保存接口
app.post('/api/hotels/save', (req, res) => {
    const { 
        id, merchant_id, name, name_en, star, 
        opening_date, tags, image_url, address, detail,
        room_info 
    } = req.body;

    let roomInfoJSON = '[]';
    try {
        if (Array.isArray(room_info)) roomInfoJSON = JSON.stringify(room_info);
        else if (typeof room_info === 'string') roomInfoJSON = room_info;
    } catch (e) { roomInfoJSON = '[]'; }

    if (id) {
        const sql = `UPDATE hotels SET name=?, name_en=?, star=?, opening_date=?, tags=?, image_url=?, address=?, detail=?, room_info=?, status='pending' WHERE id=?`;
        db.query(sql, [name, name_en, star, opening_date, tags, image_url, address, detail, roomInfoJSON, id], (err) => {
            if (err) return res.status(500).json({ success: false, message: err.message });
            res.json({ success: true, message: '更新成功' });
        });
    } else {
        const sql = `INSERT INTO hotels (merchant_id, name, name_en, star, opening_date, tags, image_url, address, detail, room_info, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`;
        db.query(sql, [merchant_id, name, name_en, star, opening_date, tags, image_url, address, detail, roomInfoJSON], (err) => {
            if (err) return res.status(500).json({ success: false, message: err.message });
            res.json({ success: true, message: '录入成功' });
        });
    }
});

// 新增：彻底删除酒店接口 (软删除)
app.post('/api/hotels/delete', (req, res) => {
    const { id } = req.body;
    if (!id) return res.status(400).json({ success: false, message: '缺少ID' });

    const sql = "UPDATE hotels SET is_deleted = 1 WHERE id = ?";
    db.query(sql, [id], (err, result) => {
        if (err) {
            console.error("删除失败:", err.message);
            return res.status(500).json({ success: false, message: "服务器删除失败" });
        }
        res.json({ success: true, message: '已彻底删除' });
    });
});

// 3. [商户] 获取自己的酒店列表
app.get('/api/hotels/my', (req, res) => {
    const { merchant_id } = req.query;
    const sql = `SELECT id, merchant_id, name, name_en, star, star_rating, DATE_FORMAT(opening_date, '%Y-%m-%d') as opening_date, tags, image_url, address, detail, room_info, status, reject_reason, is_deleted, created_at FROM hotels WHERE merchant_id = ? AND is_deleted = 0 ORDER BY created_at DESC`;
    db.query(sql, [merchant_id], (err, results) => {
        if (err) return res.status(500).json({ success: false });
        res.json({ success: true, data: results });
    });
});

// 4. [管理员] 获取所有酒店列表
app.get('/api/hotels/all', (req, res) => {
    const sql = `SELECT h.id, h.merchant_id, h.name, h.name_en, h.star, h.star_rating, DATE_FORMAT(h.opening_date, '%Y-%m-%d') as opening_date, h.tags, h.image_url, h.address, h.detail, h.room_info, h.status, h.reject_reason, u.username as merchant_name FROM hotels h LEFT JOIN users u ON h.merchant_id = u.id WHERE h.is_deleted = 0 ORDER BY h.created_at DESC`;
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ success: false });
        res.json({ success: true, data: results });
    });
});

// 5. [管理员] 审核操作
app.post('/api/hotels/audit', (req, res) => {
    const { hotel_id, status, reject_reason } = req.body;
    const sql = 'UPDATE hotels SET status = ?, reject_reason = ? WHERE id = ?';
    db.query(sql, [status, reject_reason || '', hotel_id], (err) => {
        if (err) return res.status(500).json({ success: false });
        res.json({ success: true, message: '操作成功' });
    });
});

// 6. [系统设置] 修改个人资料
app.put('/api/auth/profile', (req, res) => {
    const { username, password } = req.body;
    let sql = "UPDATE users SET username = ? WHERE username = ?";
    let params = [username, username];
    if(password) {
        sql = "UPDATE users SET username = ?, password = ? WHERE username = ?";
        params = [username, password, username];
    }
    db.query(sql, params, (err) => {
        if (err) return res.status(500).json({ success: false });
        res.json({ success: true, data: { username } });
    });
});

app.listen(PORT, () => {
    console.log(`后端服务已启动: http://localhost:${PORT}`);
});