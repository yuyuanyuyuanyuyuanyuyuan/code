import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { NavBar, Swiper, Image, Button, Popup, Toast, Loading, Tag, CalendarPickerView, ImageViewer } from 'antd-mobile';
import { EnvironmentOutline, StarFill, RightOutline, CalendarOutline, CheckOutline } from 'antd-mobile-icons';
import dayjs from 'dayjs';
import { getHotelDetail } from '../../services/api';




const Detail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [hotel, setHotel] = useState(null);
  const [visible, setVisible] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  
  const [dateRange, setDateRange] = useState([new Date(), dayjs().add(1, 'day').toDate()]);
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [viewerVisible, setViewerVisible] = useState(false);
  const [imgIndex, setImgIndex] = useState(0);
  const [previewImages, setPreviewImages] = useState([]);
  
  
  // 温暖橙色系配色 - 与主页完全一致
  const colors = {
    bg: 'linear-gradient(145deg, #fdf5ed 0%, #fff 100%)',
    primary: '#e67e22',
    primaryDark: '#d35400',
    primaryLight: '#fef1e6',
    secondary: '#f39c12',
    text: '#000000',
    textLight: '#9b9b9b',
    border: '#f0e0d0',
    shadow: 'rgba(230, 126, 34, 0.12)',
    card: '#ffffff',
    rating: '#ff9c00',
    price: '#e67e22'
  };
  
  const handleRoomImageClick = (imgUrl) => {
    if (!imgUrl) return;
    setPreviewImages([imgUrl]);
    setImgIndex(0);
    setViewerVisible(true);
  };

  

  useEffect(() => {
    if (id) {
      getHotelDetail(id).then(res => {
        if (res.success) setHotel(res.data);
      });
    }
  }, [id]);

  if (!hotel) return (
    <div style={{ 
      height: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      background: colors.bg
    }}>
      <Loading color={colors.primary} />
      <span style={{ marginLeft: 12, color: colors.textLight }}>加载酒店信息...</span>
    </div>
  );

  const images = (() => {
    try {
      if (typeof hotel.detail_images === 'string') {
        return JSON.parse(hotel.detail_images);
      }
      if (Array.isArray(hotel.detail_images)) return hotel.detail_images;
    } catch (e) {
      console.error("解析轮播图失败", e);
    }
    return hotel.image_url ? [hotel.image_url] : ['https://via.placeholder.com/600x400?text=No+Image'];
  })();
  
  const tags = hotel.tags ? hotel.tags.split(/,|，/) : ['免费Wifi', '含早', '免费停车'];
  
  let rooms = [];
  try {
    let rawRooms = [];
    if (typeof hotel.room_info === 'string') {
      rawRooms = JSON.parse(hotel.room_info || '[]');
    } else if (Array.isArray(hotel.room_info)) {
      rawRooms = hotel.room_info;
    }
    rooms = rawRooms.sort((a, b) => parseFloat(a.price || 0) - parseFloat(b.price || 0));
  } catch(e) { 
    console.error('Room info parse error:', e); 
    rooms = []; 
  }

  const handleBook = (room) => {
    setSelectedRoom(room);
    setVisible(true);
  };

  const confirmBook = () => {
    Toast.show({ 
      icon: 'success', 
      content: '预订成功！',
      style: {
        '--background-color': colors.primary,
        '--text-color': '#fff'
      }
    });
    setVisible(false);
  };

  const nightCount = dayjs(dateRange[1]).diff(dayjs(dateRange[0]), 'day');
  const totalPrice = selectedRoom ? (parseFloat(selectedRoom.price || 0) * nightCount).toFixed(2) : 0;

  return (
    <div style={{ 
      height: '100vh', 
      display: 'flex', 
      flexDirection: 'column', 
      background: colors.bg,
      position: 'relative',
      overflowY: 'auto'
    }}>
      
      {/* 装饰性背景元素 */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '500px',
        background: `radial-gradient(circle at 20% 30%, ${colors.primaryLight} 0%, transparent 20%)`,
        pointerEvents: 'none'
      }} />
      
      
      {/* 顶部安全区 - 透明 */}
      <div style={{ 
        paddingTop: 'env(safe-area-inset-top, 44px)',  // 使用 paddingTop 而非 height
        background: 'transparent',
        width: '100%',
        position: 'relative',
        height:30,
        zIndex: 10
      }} />

      
      {/* 轮播图区域 -  */}
      <div style={{ position: 'relative', padding: '0 12px', marginTop: '5px' }}>
        <div style={{ borderRadius: 24, overflow: 'hidden', boxShadow: `0 20px 30px -10px ${colors.shadow}` }}>
          <Swiper loop autoplay style={{ '--border-radius': '24px' }}>
            {images.map((img, index) => (
              <Swiper.Item key={index}>
                <div style={{ position: 'relative', paddingBottom: '56.25%' }}>
                  <Image 
                    src={img} 
                    style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
                    fit='cover' 
                    onClick={() => { 
                      setPreviewImages([]);
                      setImgIndex(index); 
                      setViewerVisible(true); 
                    }} 
                  />
                </div>
              </Swiper.Item>
            ))}
          </Swiper>
          <div style={{ 
            position: 'absolute', 
            bottom: 12, 
            right: 12, 
            background: 'rgba(0,0,0,0.6)', 
            color: 'white', 
            padding: '4px 12px', 
            borderRadius: 30, 
            fontSize: 13,
            backdropFilter: 'blur(5px)'
          }}>
            相册 {images.length}
          </div>
        </div>

        {/* 导航栏 - 绝对定位，半透明，与轮播图重叠 */}
        <NavBar 
          onBack={() => navigate(-1)} 
          style={{ 
            position: 'absolute',
            top: 0,
            left: 12,
            width: 'auto',
            zIndex: 100,
            background: 'rgba(255, 255, 255, 0.7)', // 半透明白色
            backdropFilter: 'blur(10px)',
            borderRadius: 30,
            padding: '2px 8px',
            '--height': '32px', // 更小的高度
            '--font-size': '14px', // 更小的字体
            border: 'none',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            color: colors.text
          }}
        />
      </div>

      <ImageViewer
        visible={viewerVisible}
        images={images}
        index={imgIndex}
        onClose={() => setViewerVisible(false)}
      />

      {/* 酒店信息卡片 */}
      <div style={{ 
        margin: '16px 12px',
        padding: '20px',
        background: colors.card,
        borderRadius: 24,
        boxShadow: `0 10px 30px -10px ${colors.shadow}`,
        border: `1px solid ${colors.border}`
      }}>
        {/* 第一行：酒店名和星级 */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 600,color:colors.text }}>{hotel.name}</h2>
            <div style={{ fontSize: 12, color: colors.textLight, marginTop: 2 }}>
              {hotel.name_en || 'Luxury Hotel'}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <div style={{ color: colors.rating, fontSize: 12 }}>
              {[...Array(hotel.star )].map((_, i) => <StarFill key={i} style={{ fontSize: 12 }} />)}
            </div>
            <div style={{ 
              background: colors.primaryLight,
              color: colors.primary,
              fontSize: 10,
              padding: '2px 6px',
              borderRadius: 12,
              marginTop: 4,
              fontWeight: 500
            }}>
              {hotel.star_rating >= 4 ? '高档型' : '经济型'}
            </div>
          </div>
        </div>

        {/* 第二行：评分和地址分开的两个组件，中间有间隔 */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12
        }}>
          {/* 左侧：评分组件 */}
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 6,
            background: colors.primaryLight,
            padding: '6px 12px',
            borderRadius: 16,
            flex: '0 0 auto'
          }}>
            <div style={{ 
              fontWeight: 'bold', 
              fontSize: 14,
              color: colors.primary,
              lineHeight: 1
            }}>
              4.8
            </div>
            <div style={{ color: colors.primary, fontSize: 11, fontWeight: 500 }}>超棒</div>
            <div style={{ width: 1, height: 10, background: colors.border }} />
            <div style={{ color: colors.textLight, fontSize: 10, display: 'flex', alignItems: 'center', gap: 2 }}>
              <span>999+条点评</span>
              <RightOutline fontSize={7} style={{ color: colors.primary }} />
            </div>
          </div>

          {/* 右侧：地址组件 */}
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 4,
            background: colors.primaryLight,
            padding: '6px 12px',
            borderRadius: 16,
            flex: '1',
            minWidth: 0
          }}
          onClick={() => {
            alert(hotel.address || '南京市夫子庙张府园地铁站11111');
          }}
          
          >
            <EnvironmentOutline style={{ fontSize: 11, color: colors.primary, flexShrink: 0 }} />
            <span style={{ 
              fontSize: 11,
              color: colors.text,
              overflow: 'hidden', 
              textOverflow: 'ellipsis', 
              whiteSpace: 'nowrap'
            }}>
              {hotel.address || '南京市夫子庙张府园地铁站11111'}
            </span>
          </div>
        </div>  
          
        

        {/* 第三行：标签 */}
        <div style={{ marginTop: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {tags.map((tag, i) => (
            <Tag 
              key={i} 
              style={{ 
                background: colors.primaryLight,
                color: colors.primary,
                border: 'none',
                borderRadius: 16,
                padding: '4px 10px',
                fontSize: 11,
                fontWeight: 500
              }}
            >
              {tag}
            </Tag>
          ))}
        </div>
      </div>

      {/* 日期选择卡片 */}
      <div 
        onClick={() => setCalendarVisible(true)}
        style={{ 
          margin: '0 12px 16px',
          background: colors.card,
          borderRadius: 24,
          padding: '16px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          border: `1px solid ${colors.border}`,
          boxShadow: `0 5px 15px -5px ${colors.shadow}`,
          cursor: 'pointer'
        }}
      >
        <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
          <CalendarOutline style={{ fontSize: 24, color: colors.primary }} />
          <div style={{ display: 'flex', gap: 20 }}>
            <div>
              <div style={{ fontSize: 12, color: colors.textLight, marginBottom: 4 }}>入住</div>
              <div style={{ fontSize: 18, fontWeight: '600', color: colors.text }}>
                {dateRange[0] ? dayjs(dateRange[0]).format('MM/DD') : '选择'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: colors.textLight, marginBottom: 4 }}>离店</div>
              <div style={{ fontSize: 18, fontWeight: '600', color: colors.text }}>
                {dateRange[1] ? dayjs(dateRange[1]).format('MM/DD') : '选择'}
              </div>
            </div>
          </div>
        </div>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          color: colors.primary, 
          fontSize: 15,
          fontWeight: 500,
          background: colors.primaryLight,
          padding: '6px 12px',
          borderRadius: 30
        }}>
          共{nightCount}晚 <RightOutline style={{ marginLeft: 4 }} />
        </div>
      </div>

      {/* 房型列表 */}
      <div style={{ margin: '0 12px ' }}>
        <div style={{ 
          fontSize: 18, 
          fontWeight: '600', 
          color: colors.text,
          marginBottom: 16,
          paddingLeft: 4
        }}>
          房型选择
        </div>
        
        {rooms.length > 0 ? (
          rooms.map((room, index) => (
            <div 
              key={index} 
              style={{ 
                background: colors.card,
                borderRadius: 24,
                padding: 16,
                marginBottom: 12,
                display: 'flex',
                border: `1px solid ${colors.border}`,
                boxShadow: `0 5px 15px -5px ${colors.shadow}`,
                transition: 'transform 0.2s ease'
              }}
            >
              <div 
                style={{ 
                  width: 100, 
                  height: 100, 
                  borderRadius: 16, 
                  overflow: 'hidden', 
                  marginRight: 16,
                  background: colors.primaryLight,
                  boxShadow: `0 5px 10px ${colors.shadow}`,
                  cursor: 'pointer'
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleRoomImageClick(room.image);
                }}
              >
                <img 
                  src={room.image || 'https://via.placeholder.com/100?text=Room'} 
                  alt={room.type} 
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 18, fontWeight: '600', color: colors.text, marginBottom: 4 }}>
                  {room.type}
                </div>
                <div style={{ 
                  fontSize: 13, 
                  color: colors.textLight,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2
                }}>
                  <span>{room.area ? `${room.area}m²` : '25m²'} · {room.bed || '大床'}</span>
                  <span>{room.window || '有窗'} · {room.breakfast || '含早'}</span>
                </div>
              </div>
              
              <div style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'flex-end', 
                justifyContent: 'space-between'
              }}>
                <div style={{ color: colors.price, fontSize: 24, fontWeight: '700' }}>
                  <span style={{ fontSize: 14, fontWeight: '400' }}>¥</span>
                  {room.price}
                </div>
                <Button 
                  size='small'
                  onClick={() => {
                    setSelectedRoom(room);
                    setVisible(true);
                  }} 
                  style={{ 
                    borderRadius: 30,
                    padding: '4px 16px',
                    background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 100%)`,
                    border: 'none',
                    color: '#fff',
                    fontSize: 13,
                    fontWeight: '500',
                    boxShadow: `0 5px 10px ${colors.shadow}`
                  }}
                >
                  预订
                </Button>
              </div>
            </div>
          ))
        ) : (
          <div style={{ 
            padding: 40, 
            textAlign: 'center', 
            color: colors.textLight,
            background: colors.card,
            borderRadius: 24,
            border: `1px solid ${colors.border}`
          }}>
            该酒店暂无房型信息
          </div>
        )}
        <div style={{ height: '80px' }} />
        
      </div>
      

      {/* 底部固定栏 */}
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        background: 'rgba(255,255,255,0.95)',
        backdropFilter: 'blur(10px)',
        padding: '12px 20px',
        borderTop: `1px solid ${colors.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 90
      }}>
        <div>
          <div style={{ fontSize: 12, color: colors.textLight }}>最低起价</div>
          <div style={{ fontSize: 24, fontWeight: '700', color: colors.price }}>
            <span style={{ fontSize: 14, fontWeight: '400' }}>¥</span>
            {rooms.length > 0 ? Math.min(...rooms.map(r => parseFloat(r.price || 0))) : 0}
          </div>
        </div>
        <Button 
          size='large'
          onClick={() => {
            if (rooms.length > 0) {
              setSelectedRoom(rooms[0]);
              setVisible(true);
            }
          }}
          style={{
            height: 48,
            padding: '0 40px',
            borderRadius: 40,
            background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 100%)`,
            border: 'none',
            color: '#fff',
            fontSize: 16,
            fontWeight: '600',
            boxShadow: `0 10px 20px ${colors.shadow}`
          }}
        >
          立即预订
        </Button>
      </div>

      {/* 日期选择弹窗 */}
      <Popup
        visible={calendarVisible}
        onMaskClick={() => setCalendarVisible(false)}
        bodyStyle={{ 
          height: '70vh', 
          borderTopLeftRadius: '32px', 
          borderTopRightRadius: '32px',
          background: '#fff',
          boxShadow: `0 -10px 30px ${colors.shadow}`
        }}
        destroyOnClose
      >
        <div style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column' }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            paddingBottom: '16px',
            alignItems: 'center',
            borderBottom: `2px solid ${colors.border}`
          }}>
            <span 
              style={{ color: colors.textLight, fontSize: '15px', cursor: 'pointer' }} 
              onClick={() => setCalendarVisible(false)}
            >
              取消
            </span>
            <span style={{ fontWeight: '600', fontSize: '18px', color: colors.text }}>选择日期</span>
            <span 
              style={{ color: colors.primary, fontSize: '15px', fontWeight: '600', cursor: 'pointer' }} 
              onClick={() => setCalendarVisible(false)}
            >
              确定
            </span>
          </div>
          
          <div style={{ flex: 1, overflowY: 'auto', paddingTop: 16 }}>
            <CalendarPickerView
              selectionMode='range'
              value={dateRange}
              min={new Date()}
              onChange={val => {
                setDateRange(val);
                if (val && val.length === 2 && val[0] && val[1]) {
                  if (!dayjs(val[0]).isSame(val[1], 'day')) {
                    setTimeout(() => setCalendarVisible(false), 500); 
                  }
                }
              }}
              style={{
                '--cell-border-radius': '12px',
                '--cell-selected-bg': colors.primary,
                '--cell-selected-color': '#fff'
              }}
            />
          </div>
        </div>
      </Popup>

      {/* 预订确认弹窗 */}
      <Popup
        visible={visible}
        onMaskClick={() => setVisible(false)}
        bodyStyle={{ 
          minHeight: '35vh', 
          borderTopLeftRadius: 32, 
          borderTopRightRadius: 32,
          background: '#fff',
          boxShadow: `0 -10px 30px ${colors.shadow}`
        }}
      >
        <div style={{ padding: 24 }}>
          <div style={{ fontSize: 20, fontWeight: '600', color: colors.text, marginBottom: 20 }}>
            确认订单
          </div>
          
          <div style={{ 
            background: colors.primaryLight,
            padding: 20,
            borderRadius: 16,
            border: `1px solid ${colors.border}`
          }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              marginBottom: 12,
              fontSize: 15
            }}>
              <span style={{ color: colors.text }}>{selectedRoom?.type}</span>
              <span style={{ fontWeight: '600', color: colors.price }}>
                ¥{totalPrice}
              </span>
            </div>
            
            <div style={{ 
              fontSize: 13, 
              color: colors.textLight,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginTop: 8,
              paddingTop: 8,
              borderTop: `1px solid ${colors.border}`
            }}>
              <CalendarOutline style={{ color: colors.primary }} />
              <span>
                {dayjs(dateRange[0]).format('MM/DD')} - {dayjs(dateRange[1]).format('MM/DD')}
                <span style={{ color: colors.primary, marginLeft: 8 }}>共{nightCount}晚</span>
              </span>
            </div>
            
            <div style={{ 
              fontSize: 13, 
              color: colors.textLight,
              marginTop: 8,
              display: 'flex',
              justifyContent: 'space-between'
            }}>
              <span>单晚价格</span>
              <span>¥{selectedRoom?.price}</span>
            </div>
          </div>
          
          <Button 
            block 
            size='large' 
            onClick={confirmBook}
            style={{ 
              marginTop: 30,
              height: 56,
              borderRadius: 40,
              background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 100%)`,
              border: 'none',
              color: '#fff',
              fontSize: 18,
              fontWeight: '600',
              boxShadow: `0 10px 20px ${colors.shadow}`
            }}
          >
            立即支付 ¥{totalPrice}
          </Button>
          
          <div style={{ 
            textAlign: 'center', 
            marginTop: 16,
            fontSize: 12,
            color: colors.textLight
          }}>
            预订后不可取消，请确认信息
          </div>
        </div>
      </Popup>

      <ImageViewer.Multi
        images={previewImages.length > 0 ? previewImages : images}
        visible={viewerVisible}
        defaultIndex={imgIndex}
        onClose={() => {
          setViewerVisible(false);
          setPreviewImages([]);
        }}
      />
    </div>
  );
};

export default Detail;