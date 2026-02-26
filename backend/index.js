const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');
const axios = require('axios');

const app = express();
const PORT = 3001;

// 中间件
app.use(cors());
app.use((req, res, next) => {
    console.log(`[来自前端的访问] 时刻: ${new Date().toLocaleString()} | 方法: ${req.method} | 路径: ${req.url}`);
    next();
});
app.use(bodyParser.json({ limit: '100mb' })); 

// 数据库连接配置
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',      
    password: '123456', 
    database: 'hotel_db',
    
});

db.connect(err => {
    if (err) {
        console.error('MySQL 连接失败:', err.code);
    } else {
        console.log('MySQL 数据库连接成功');
    }
});

// 1. 登录接口 (保持不变)
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const sql = 'SELECT * FROM users WHERE username = ? AND password = ?';
    db.query(sql, [username, password], (err, results) => {
        if (err || results.length === 0) return res.status(401).json({ success: false, message: '用户名或密码错误' });
        const user = results[0];
        res.json({ success: true, user: { id: user.id, username: user.username, role: user.role } });
    });
});

// AI 中转接口 (保持不变)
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

// 2. 录入/保存接口 (保持不变)
app.post('/api/hotels/save', (req, res) => {
    const { 
        id, merchant_id, name, name_en, star, 
        opening_date, tags, image_url, address, detail,
        room_info, detail_images, ad_image 
    } = req.body;

    let roomInfoJSON = '[]';
    try {
        if (Array.isArray(room_info)) roomInfoJSON = JSON.stringify(room_info);
        else if (typeof room_info === 'string') roomInfoJSON = room_info;
    } catch (e) { roomInfoJSON = '[]'; }

    let detailImagesStr = '[]';
    try {
        if (Array.isArray(detail_images)) detailImagesStr = JSON.stringify(detail_images);
        else if (typeof detail_images === 'string') detailImagesStr = detail_images;
    } catch (e) { detailImagesStr = '[]'; }

    if (id) {
        const sql = `UPDATE hotels SET name=?, name_en=?, star=?, opening_date=?, tags=?, image_url=?, address=?, detail=?, room_info=?, detail_images=?, ad_image=?, status='pending' WHERE id=?`;
        db.query(sql, [name, name_en, star, opening_date, tags, image_url, address, detail, roomInfoJSON, detailImagesStr, ad_image, id], (err) => {
            if (err) return res.status(500).json({ success: false, message: err.message });
            res.json({ success: true, message: '更新成功' });
        });
    } else {
        const sql = `INSERT INTO hotels (merchant_id, name, name_en, star, opening_date, tags, image_url, address, detail, room_info, detail_images, ad_image, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`;
        db.query(sql, [merchant_id, name, name_en, star, opening_date, tags, image_url, address, detail, roomInfoJSON, detailImagesStr, ad_image], (err) => {
            if (err) return res.status(500).json({ success: false, message: err.message });
            res.json({ success: true, message: '录入成功' });
        });
    }
});

// 新增：彻底删除酒店接口 (保持不变)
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

// 3. [商户] 获取自己的酒店列表 (保持不变)
app.get('/api/hotels/my', (req, res) => {
    const { merchant_id } = req.query;
    const sql = `SELECT id, merchant_id, name, name_en, star, DATE_FORMAT(opening_date, '%Y-%m-%d') as opening_date, tags, image_url, address, detail, room_info, detail_images, ad_image, status, reject_reason, is_deleted, created_at FROM hotels WHERE merchant_id = ? AND is_deleted = 0 ORDER BY created_at DESC`;
    db.query(sql, [merchant_id], (err, results) => {
        if (err) return res.status(500).json({ success: false });
        res.json({ success: true, data: results });
    });
});

// 4. [管理员] 获取所有酒店列表 (保持不变)
app.get('/api/hotels/all', (req, res) => {
    const sql = `SELECT h.id, h.merchant_id, h.name, h.name_en, h.star, DATE_FORMAT(h.opening_date, '%Y-%m-%d') as opening_date, h.tags, h.image_url, h.address, h.detail, h.room_info, h.detail_images, h.ad_image, h.status, h.reject_reason, u.username as merchant_name FROM hotels h LEFT JOIN users u ON h.merchant_id = u.id WHERE h.is_deleted = 0 ORDER BY h.created_at DESC`;
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ success: false });
        res.json({ success: true, data: results });
    });
});

// 5. [管理员] 审核操作 (保持不变)
app.post('/api/hotels/audit', (req, res) => {
    const { hotel_id, status, reject_reason } = req.body;
    const sql = 'UPDATE hotels SET status = ?, reject_reason = ? WHERE id = ?';
    db.query(sql, [status, reject_reason || '', hotel_id], (err) => {
        if (err) return res.status(500).json({ success: false });
        res.json({ success: true, message: '操作成功' });
    });
});

// 6. [系统设置] 修改个人资料 (保持不变)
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

// 1. 获取移动端酒店列表（支持搜索、筛选、分页）- 加固分页逻辑
app.get('/api/mobile/hotels', (req, res) => {
    const { 
        city, keyword, price, star, tags, 
        page = 1, pageSize = 10 
    } = req.query;
    
    // 严格的参数校验和转换
    const currentPage = Math.max(parseInt(page, 10) || 1, 1); // 确保页码≥1
    const currentPageSize = Math.max(parseInt(pageSize, 10) || 10, 1); // 确保页大小≥1
    
    console.log('[分页参数] 页码:', currentPage, '页大小:', currentPageSize);
    console.log('[星级筛选-接收参数]', star, '类型:', typeof star);
    
    // --- 第一步：SQL拼接（过滤city/keyword/star） ---
    let sql = "SELECT * FROM hotels WHERE 1=1 AND is_deleted = 0 AND status = 'active'";
    const params = [];

    if (city) {
        sql += " AND address LIKE ?";
        params.push(`%${city}%`);
    }
    if (keyword) {
        sql += " AND (name LIKE ? OR address LIKE ?)";
        params.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (star && star !== '不限' && star !== '星级') {
        const starMap = { '五星': 5, '四星': 4, '三星': 3, '二星及以下': 2 };
        console.log('[星级筛选-映射值]', starMap[star]);
        
        if (star === '二星及以下') {
            sql += " AND star <= 2"; 
        } else if (starMap[star]) {
            sql += " AND star = ?";
            params.push(starMap[star]);
        }
    }

    // --- 第二步：查询数据库并过滤price/tags ---
    db.query(sql, params, (err, results) => {
        if (err) {
            console.error('查询错误:', err);
            return res.json({ 
                success: false, 
                msg: '数据库查询失败', 
                data: [], 
                pagination: { total: 0, totalPages: 0 } 
            });
        }

        // 1. 计算酒店最低价（用于价格过滤）
        let filteredData = results.map(hotel => {
            let rooms = [];
            try {
                rooms = typeof hotel.room_info === 'string' ? JSON.parse(hotel.room_info) : (hotel.room_info || []);
            } catch (e) {
                rooms = [];
            }
            const prices = (rooms || []).map(r => Number(r.price)).filter(p => !isNaN(p) && p > 0);
            const minP = prices.length > 0 ? Math.min(...prices) : null; 
            return { ...hotel, hotel_min_price: minP };
        });

        // 2. 价格区间过滤
        if (price && price !== '0-1000' && price !== '不限') {
            const [minFilter, maxFilter] = price.split('-').map(Number);
            filteredData = filteredData.filter(h => {
                if (h.hotel_min_price === null) return false;
                if (maxFilter >= 1000) {
                    return h.hotel_min_price >= minFilter;
                }
                return h.hotel_min_price >= minFilter && h.hotel_min_price <= maxFilter;
            });
        }

        // 3. 标签过滤
        if (tags) {
            const tagList = tags.split(',');
            filteredData = filteredData.filter(h => {
                return tagList.every(t => (h.tags || '').includes(t));
            });
        }

        // --- 第三步：分页处理（加固） ---
        const total = filteredData.length; 
        const totalPages = Math.ceil(total / currentPageSize); 
        // 防止页码超出范围
        const safePage = Math.min(currentPage, totalPages);
        const offset = (safePage - 1) * currentPageSize; 
        const paginatedData = filteredData.slice(offset, offset + currentPageSize);

        // --- 返回结果（包含分页信息） ---
        res.json({ 
            success: true, 
            data: paginatedData, 
            pagination: {
                page: safePage,       
                pageSize: currentPageSize, 
                total: total,           
                totalPages: totalPages  
            } 
        });
    });
});

// 2. 获取移动端酒店详情 (保持不变)
app.get('/api/mobile/hotels/:id', (req, res) => {
    const { id } = req.params;
    const sql = "SELECT * FROM hotels WHERE id = ?";
    db.query(sql, [id], (err, results) => {
        if (err || results.length === 0) return res.status(404).json({ success: false, msg: '酒店不存在' });
        res.json({ success: true, data: results[0] });
    });
});

// --- 新增接口：获取移动端首页轮播广告（随机3个） ---
app.get('/api/mobile/ads', (req, res) => {
    const sql = "SELECT id, name, ad_image FROM hotels WHERE ad_image IS NOT NULL AND ad_image != '' ORDER BY RAND() LIMIT 3";
    
    db.query(sql, (err, results) => {
        if (err) {
            console.error('获取广告失败:', err);
            return res.json({ success: false, message: '获取广告失败' });
        }
        res.json({ success: true, data: results });
    });
});

app.listen(PORT, () => {
    console.log(`后端服务已启动: http://localhost:${PORT}`);
});

// 2. 注册接口（新增）
app.post('/api/register', (req, res) => {
    const { username, password, role } = req.body;
    // 1. 校验必填参数
    if (!username || !password || !role) {
        return res.status(400).json({ 
            success: false, 
            message: '用户名、密码、身份均为必填项' 
        });
    }
    // 2. 先检查用户名是否已存在
    const checkSql = 'SELECT * FROM users WHERE username = ?';
    db.query(checkSql, [username], (err, results) => {
        if (err) {
            console.error('查询用户名失败:', err);
            return res.status(500).json({ 
                success: false, 
                message: '服务器错误' 
            });
        }
        // 用户名已存在
        if (results.length > 0) {
            return res.status(409).json({ 
                success: false, 
                message: '用户名已存在，请更换' 
            });
        }
        // 3. 插入新用户（用户名不存在）
        const insertSql = 'INSERT INTO users (username, password, role) VALUES (?, ?, ?)';
        db.query(insertSql, [username, password, role], (err, result) => {
            if (err) {
                console.error('注册失败:', err);
                return res.status(500).json({ 
                    success: false, 
                    message: '注册失败，请重试' 
                });
            }
            // 注册成功
            res.json({ 
                success: true, 
                message: '注册成功',
                user: { id: result.insertId, username, role } 
            });
        });
    });
});