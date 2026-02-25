import axios from 'axios';

const API_BASE = 'http://175.178.92.216:3001/api/mobile';

export const getHotels = async (city, keyword, price, star, tags, start, end, page = 1, pageSize = 10) => {
  try {
    console.log(`[API Request] 正在请求酒店列表, 城市: ${city}, 关键字: ${keyword}, 价格: ${price}, 星级: ${star}, 标签: ${tags}, 页码: ${page}, 页大小: ${pageSize}`);
    
    const res = await axios.get(`${API_BASE}/hotels`, { 
      params: { 
        city, 
        keyword,
        price,  
        star,   
        tags,   
        start,  
        end,    
        page,   // 分页：当前页码
        pageSize, // 分页：每页条数
        _t: Date.now() 
      } 
    });
    return res.data;
  } catch (error) {
    console.error("API Error:", error.message);
    // 失败时返回空数据+总条数0，方便前端统一处理
    return { success: false, data: [], pagination: { total: 0, totalPages: 0 } };
  }
};


// getHotelDetail 保持原样即可
export const getHotelDetail = async (id) => {
  try {
    const res = await axios.get(`${API_BASE}/hotels/${id}`);
    return res.data;
  } catch (error) {
    console.error("API Error:", error);
    return { success: false, data: null };
  }
};