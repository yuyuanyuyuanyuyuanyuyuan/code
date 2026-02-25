import React, { useState, useEffect } from 'react';
import { Swiper, Toast, Image } from 'antd-mobile';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const AdCarousel = () => {
  const [items, setItems] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAds = async () => {
      try {
        const res = await axios.get('http://175.178.92.216:3001/api/mobile/ads');
        if (res.data.success) {
          setItems(res.data.data);
        }
      } catch (error) {
        console.error("加载广告失败", error);
        // 广告加载失败不影响主流程，可以不弹窗打扰用户
      }
    };
    fetchAds();
  }, []);

  // 如果没有广告数据，就不渲染任何东西，避免空白占位
  if (items.length === 0) return null;

  const itemsHtml = items.map((item, index) => (
    <Swiper.Item key={item.id}>
      <div
        onClick={() => {
          // 点击跳转到详情页，假设你的详情页路由是 /detail/:id
          // 如果你的详情页路由不同，请修改这里
          navigate(`/detail/${item.id}`); 
        }}
        style={{ 
            height: '200px', // 轮播图高度
            width: '100%', 
            position: 'relative' 
        }}
      >
        <Image 
            src={item.ad_image} 
            fit='cover' 
            style={{ width: '100%', height: '100%', borderRadius: '8px' }} 
        />
        {/* 可选：在图片上显示酒店名称 */}
        <div style={{
            position: 'absolute',
            bottom: 10,
            left: 10,
            color: 'white',
            background: 'rgba(0,0,0,0.5)',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px'
        }}>
            {item.name}
        </div>
      </div>
    </Swiper.Item>
  ));

  return (
    <div style={{ padding: '10px 10px 0 10px' }}>
      <Swiper autoplay loop style={{ borderRadius: '8px', overflow: 'hidden' }}>
        {itemsHtml}
      </Swiper>
    </div>
  );
};

export default AdCarousel;