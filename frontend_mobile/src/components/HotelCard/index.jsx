import React from 'react';
import { Image, Tag, Rate } from 'antd-mobile';
import { EnvironmentOutline } from 'antd-mobile-icons';
import { useNavigate } from 'react-router-dom';

const HotelCard = ({ hotel }) => {
  const navigate = useNavigate();

  // 1. 安全解析 room_info
  let rooms = [];
  try {
    if (typeof hotel.room_info === 'string') {
      rooms = JSON.parse(hotel.room_info || '[]');
    } else if (Array.isArray(hotel.room_info)) {
      rooms = hotel.room_info;
    }
  } catch (e) {
    console.error('HotelCard parse error:', e);
    rooms = [];
  }

  // 2. 计算最低价
  const minPrice = rooms.length > 0 
    ? Math.min(...rooms.map(r => parseFloat(r.price)).filter(p => !isNaN(p))) 
    : '暂无报价';

  // 3. 处理图片
  // 这里的 hotel.image_url 已经是完整的 Base64 字符串了，不会再是坏掉的
  const coverImage = hotel.image_url || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400';

  // 4. 处理标签
  const tags = hotel.tags ? hotel.tags.split(/,|，/) : [];

  // 5. 兼容星级字段
  const starCount = hotel.star_rating || hotel.star || 3;

  return (
    <div 
      onClick={() => navigate(`/detail/${hotel.id}`)}
      style={{ 
        background: 'white', 
        borderRadius: 8, 
        overflow: 'hidden', 
        marginBottom: 12,
        display: 'flex',
        boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
        padding: 0 
      }}
    >
      {/* 左侧图片 */}
      <div style={{ width: 110, height: 140, flexShrink: 0 }}>
        <Image 
          src={coverImage} 
          width='100%' 
          height='100%' 
          fit='cover' 
          lazy 
        />
      </div>
      
      {/* 右侧内容 */}
      <div style={{ flex: 1, padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 'bold', color: '#333', lineHeight: 1.2, marginBottom: 4 }}>
            {hotel.name}
          </div>
          
          {/* 评分行 */}
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 6 }}>
             <div style={{ background: '#0086F6', color: 'white', fontSize: 12, padding: '0 4px', borderRadius: '4px 0 4px 0', fontWeight: 'bold', marginRight: 4 }}>
                4.8分
             </div>
             <Rate readOnly value={starCount} style={{ '--star-size': '10px' }} />
          </div>
          
          {/* 地址 */}
          <div style={{ display: 'flex', alignItems: 'center', fontSize: 11, color: '#666', marginBottom: 6 }}>
            <EnvironmentOutline style={{ marginRight: 2 }} />
            <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 160 }}>
              {hotel.address}
            </div>
          </div>

          {/* 标签 */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {tags.slice(0, 3).map((tag, index) => (
              <Tag key={index} color='primary' fill='outline' style={{ fontSize: 10, padding: '1px 4px' }}>
                {tag}
              </Tag>
            ))}
          </div>
        </div>

        {/* 价格 */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-end' }}>
          <div style={{ color: '#ff4d4f', fontWeight: 'bold' }}>
            {typeof minPrice === 'number' ? (
              <>
                <span style={{ fontSize: 11 }}>￥</span>
                <span style={{ fontSize: 18 }}>{minPrice}</span>
                <span style={{ fontSize: 11, color: '#999', fontWeight: 'normal' }}> 起</span>
              </>
            ) : (
              <span style={{ fontSize: 14, color: '#999' }}>{minPrice}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HotelCard;