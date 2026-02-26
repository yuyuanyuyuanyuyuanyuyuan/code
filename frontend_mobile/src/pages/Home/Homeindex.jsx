import React, { useState, useEffect, useRef } from 'react';
import { Button, Card, Picker, SearchBar, Popup, CalendarPickerView, Input, Tag, Space, Slider } from 'antd-mobile';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { EnvironmentOutline, RightOutline, DownOutline } from 'antd-mobile-icons';
import AdCarousel from '../../components/AdCarousel';

const Home = () => {
  const navigate = useNavigate();
  const isMounted = useRef(true);
  
  const [city, setCity] = useState(['上海']);
  const [keyword, setKeyword] = useState('');
  const [dateRange, setDateRange] = useState([new Date(), dayjs().add(1, 'day').toDate()]);
  
  const [dateVisible, setDateVisible] = useState(false);
  const [cityVisible, setCityVisible] = useState(false);
  
  const [priceRange, setPriceRange] = useState([0, 1000]); 
  const [priceVisible, setPriceVisible] = useState(false);
  
  const [star, setStar] = useState(['不限']);
  const [starVisible, setStarVisible] = useState(false);
  const [selectedTags, setSelectedTags] = useState([]); 

  const quickTags = ['含早餐', '免费取消', '停车场', '健身房', '洗衣房', '宠物友好', '亲子优选'];
  const [locatingStatus, setLocatingStatus] = useState('idle'); 
  const [dateSelectionMode, setDateSelectionMode] = useState('checkIn');

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  const hotelAds = [
    { id: 1, img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800', title: '限时特惠：海景套房 5 折起' },
    { id: 2, img: 'https://images.unsplash.com/photo-1551882547-ff43c63efeaf?w=800', title: '春季踏青：精选精品酒店预订' },
    { id: 3, img: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800', title: '会员专享：延迟退房及免费早餐' },
  ];

  const handleLocate = () => {
    if (locatingStatus === 'loading') return;
    setLocatingStatus('loading');
    if (!window.AMap) { setLocatingStatus('fail'); return; }
    window.AMap.plugin(['AMap.CitySearch'], () => {
      const citySearch = new window.AMap.CitySearch();
      citySearch.getLocalCity((status, result) => {
        if (!isMounted.current) return;
        if (status === 'complete' && result && result.city) {
          const finalCity = result.city.replace('市', '');
          setCity([finalCity]);
          setLocatingStatus('success');
        } else {
          setLocatingStatus('fail');
        }
      });
    });
  };

  const handleSearch = () => {
    const searchParams = {
      city: city[0] || '',
      keyword: keyword || '',
      price: `${priceRange[0]}-${priceRange[1]}`,
      star: star[0] === '不限' ? '' : star[0],
      tags: selectedTags.join(','),
      start: dayjs(dateRange[0]).format('YYYY-MM-DD'),
      end: dayjs(dateRange[1]).format('YYYY-MM-DD'),
    };

    const queryString = new URLSearchParams(searchParams).toString();
    navigate(`/list?${queryString}`);
  };

  const toggleTag = (tag) => {
    setSelectedTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const renderPriceText = () => {
    if (priceRange[0] === 0 && priceRange[1] >= 1000) return '不限价格';
    if (priceRange[1] >= 1000) return `¥${priceRange[0]}以上`;
    return `¥${priceRange[0]} - ¥${priceRange[1]}`;
  };

  // 更深邃优雅的配色方案 - 秋日暖阳主题
  const colors = {
    bg: 'linear-gradient(145deg, #e3771e 0%, #e1ba9a 100%)',  // 深蓝渐变背景
    card: 'rgba(255, 255, 255, 0.95)',     // 半透明磨砂白
    cardBg: '#ffffff',
    primary: '#e67e22',                    // 温暖橙
    primaryDark: '#d35400',                 // 深橙
    primaryLight: 'rgba(230, 126, 34, 0.1)', // 透明橙
    text: '#2c3e50',                        // 深蓝灰
    textLight: '#7f8c8d',                   // 中灰
    border: 'rgba(230, 126, 34, 0.2)',      // 橙色透明边框
    shadow: 'rgba(230, 126, 34, 0.15)',     // 橙色阴影
    accent: '#f39c12'                        // 金色
  };
 // 添加这个函数
const handleDateRangeChange = (val) => {
  if (!val) return;
  
  if (val.length === 2) {
    const [first, second] = val;
    
    // 直接取最小值为入住，最大值为离店
    const checkIn = dayjs(first).isBefore(second) ? first : second;
    const checkOut = dayjs(first).isBefore(second) ? second : first;
    
    setDateRange([checkIn, checkOut]);
    
    if (!dayjs(first).isSame(second, 'day')) {
      setTimeout(() => setDateVisible(false), 500);
    }
  
    
    // 自动关闭
    //setTimeout(() => setDateVisible(false), 500);
  }
};



  return (
    <div style={{ 
      minHeight: '100vh',
      background: colors.bg,
      position: 'relative',
      fontFamily: 'system-ui, -apple-system, "Helvetica Neue", sans-serif'
    }}>
      
      {/* 装饰性背景元素 - 增加层次感 */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'radial-gradient(circle at 20% 30%, rgba(255,255,255,0.1) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(255,255,255,0.1) 0%, transparent 50%)',
        pointerEvents: 'none'
      }} />
      
      {/* 顶部安全区 */}
      <div style={{ height: 'env(safe-area-inset-top, 44px)' }} />
      
      {/* 顶部轮播 - 加个半透明遮罩让融合更好 */}
      <div style={{ 
        margin: '0 0 8px 0',
        position: 'relative',
        zIndex: 2
      }}>
        <AdCarousel />
      </div>

      {/* 搜索卡片 - 磨砂玻璃效果 */}
      <Card style={{ 
        margin: '-28px 16px 24px',
        borderRadius: 32,
        background: colors.card,
        backdropFilter: 'blur(10px)',
        boxShadow: `0 25px 50px -12px ${colors.shadow}`,
        border: `1px solid ${colors.border}`,
        position: 'relative',
        zIndex: 10,
        transition: 'transform 0.3s ease, box-shadow 0.3s ease',
        ':hover': {
          transform: 'translateY(-4px)',
          boxShadow: `0 30px 60px -12px ${colors.shadow}`
        }
      }}>
        
        {/* 城市行 */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          padding: '20px 0 16px',
          borderBottom: `1px solid ${colors.border}`
        }}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
            <Input 
              placeholder='选择城市' 
              value={city[0]} 
              onChange={val => setCity([val])} 
              style={{ 
                '--font-size': '22px', 
                '--color': colors.text,
                '--placeholder-color': colors.textLight,
                fontWeight: '600',
                width: '130px'
              }} 
            />
            <div 
              onClick={() => setCityVisible(true)} 
              style={{ 
                background: colors.primary,
                width: 28,
                height: 28,
                borderRadius: 20,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginLeft: 8,
                cursor: 'pointer',
                boxShadow: `0 4px 8px ${colors.shadow}`,
                transition: 'all 0.2s ease'
              }}
            >
              <DownOutline style={{ fontSize: 16, color: '#fff' }} />
            </div>
          </div>
          
          {/* 定位按钮 - 更鲜明的状态 */}
          <div 
            onClick={handleLocate} 
            style={{ 
              display: 'flex',
              alignItems: 'center',
              padding: '8px 16px',
              background: locatingStatus === 'fail' ? '#fff2f0' : 
                         locatingStatus === 'success' ? '#f6ffed' : 
                         colors.primaryLight,
              borderRadius: 30,
              gap: 8,
              border: `1px solid ${locatingStatus === 'fail' ? '#ffccc7' : 
                                 locatingStatus === 'success' ? '#b7eb8f' : 
                                 colors.border}`,
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            <EnvironmentOutline style={{ 
              fontSize: 18, 
              color: locatingStatus === 'fail' ? '#ff4d4f' : 
                      locatingStatus === 'success' ? '#52c41a' : 
                      colors.primary 
            }} />
            <span style={{ 
              fontSize: 14, 
              fontWeight: '500',
              color: locatingStatus === 'fail' ? '#ff4d4f' : 
                     locatingStatus === 'success' ? '#52c41a' : 
                     colors.primary 
            }}>
              {locatingStatus === 'loading' ? '定位中...' : 
               locatingStatus === 'success' ? '定位成功' : 
               locatingStatus === 'fail' ? '重新定位' : '点击定位'}
            </span>
          </div>
        </div>

        {/* 日期选择 - 更突出的设计 */}
        <div 
          onClick={() => setDateVisible(true)}
          style={{ 
            padding: '18px 0', 
            borderBottom: `1px solid ${colors.border}`,
            display: 'flex', 
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
            transition: 'background 0.2s ease',
            ':hover': { background: colors.primaryLight }
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, color: colors.textLight, marginBottom: 6 }}>入住</div>
            <div style={{ fontSize: 20, fontWeight: '600', color: colors.text }}>
              {dateRange[0] ? dayjs(dateRange[0]).format('MM月DD日') : '选择日期'}
            </div>
          </div>
          
          <div style={{ 
            background: colors.primary,
            padding: '8px 18px',
            borderRadius: 30,
            margin: '0 12px',
            boxShadow: `0 4px 12px ${colors.shadow}`
          }}>
            <span style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>
              {dateRange[0] && dateRange[1] ? `${Math.abs(dayjs(dateRange[1]).diff(dayjs(dateRange[0]), 'day'))}晚` : '1晚'}
            </span>
          </div>
          
          <div style={{ textAlign: 'right', flex: 1 }}>
            <div style={{ fontSize: 13, color: colors.textLight, marginBottom: 6 }}>离店</div>
            <div style={{ fontSize: 20, fontWeight: '600', color: colors.text }}>
              {dateRange[1] ? dayjs(dateRange[1]).format('MM月DD日') : '选择日期'}
            </div>
          </div>
        </div>

        {/* 搜索框 - 内嵌设计 */}
        <div style={{ padding: '18px 0', borderBottom: `1px solid ${colors.border}` }}>
         
          <SearchBar 
            placeholder='搜索酒店、目的地或品牌' 
            value={keyword} 
            onChange={setKeyword} 
            style={{ 
              '--background': 'rgba(230, 126, 34, 0.05)',
              '--border-radius': '40px',
              '--height': '50px',
              '--placeholder-color': colors.textLight,
              '--font-size': '15px',
              border: `1px solid ${colors.border}`,
              borderRadius: '40px',
              cursor:'pointer'
            }} 
          />
        </div>

        {/* 筛选行 - 卡片式设计 */}
        <div style={{ 
          display: 'flex', 
          padding: '18px 0',
          borderBottom: `1px solid ${colors.border}`,
          gap: 12
        }}>
          <div 
            onClick={() => setPriceVisible(true)} 
            style={{ 
              flex: 1,
              background: 'rgba(230, 126, 34, 0.05)',
              borderRadius: 16,
              padding: '14px 16px',
              border: `1px solid ${colors.border}`,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              ':hover': { 
                background: colors.primaryLight,
                borderColor: colors.primary
              }
            }}
          >
            <div style={{ fontSize: 12, color: colors.textLight, marginBottom: 4 }}>价格范围</div>
            <div style={{ 
              fontSize: 15, 
              fontWeight: '600',
              color: colors.text,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <span style={{ color: colors.primary }}>{renderPriceText()}</span>
              <RightOutline style={{ fontSize: 12, color: colors.primary }} />
            </div>
          </div>
          
          <div 
            onClick={() => setStarVisible(true)} 
            style={{ 
              flex: 1,
              background: 'rgba(230, 126, 34, 0.05)',
              borderRadius: 16,
              padding: '14px 16px',
              border: `1px solid ${colors.border}`,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              ':hover': { 
                background: colors.primaryLight,
                borderColor: colors.primary
              }
            }}
          >
            <div style={{ fontSize: 12, color: colors.textLight, marginBottom: 4 }}>星级</div>
            <div style={{ 
              fontSize: 15, 
              fontWeight: '600',
              color: colors.text,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <span style={{ color: colors.primary }}>{star[0]}</span>
              <RightOutline style={{ fontSize: 12, color: colors.primary }} />
            </div>
          </div>
        </div>

        {/* 标签区 - 更醒目的设计 */}
        <div style={{ padding: '22px 0 12px' }}>
          <div style={{ 
            fontSize: 14, 
            color: colors.text, 
            marginBottom: 16,
            fontWeight: '500'
          }}>
            偏好标签 · 可多选
          </div>
          <Space wrap gap={12}>
            {quickTags.map(tag => (
              <Tag
                key={tag}
                color={selectedTags.includes(tag) ? colors.primary : 'rgba(230, 126, 34, 0.1)'}
                fill={selectedTags.includes(tag) ? 'solid' : 'outline'}
                onClick={() => toggleTag(tag)}
                style={{ 
                  borderRadius: '30px', 
                  padding: '10px 18px',
                  border: selectedTags.includes(tag) ? 'none' : `1px solid ${colors.border}`,
                  fontSize: '14px',
                  fontWeight: '500',
                  color: selectedTags.includes(tag) ? '#fff' : colors.text,
                  transition: 'all 0.2s ease',
                  cursor: 'pointer',
                  boxShadow: selectedTags.includes(tag) ? `0 6px 12px ${colors.shadow}` : 'none',
                  ':hover': {
                    transform: 'translateY(-2px)'
                  }
                }}
              >
                {tag}
              </Tag>
            ))}
          </Space>
        </div>

        {/* 搜索按钮 - 醒目渐变 */}
        <Button 
          block 
          size='large' 
          onClick={handleSearch}
          style={{ 
            borderRadius: '40px',
            marginTop: '24px',
            marginBottom: '8px',
            height: '56px',
            background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.accent} 100%)`,
            border: 'none',
            color: '#fff',
            fontSize: '18px',
            fontWeight: '600',
            letterSpacing: '1px',
            boxShadow: `0 15px 25px -8px ${colors.shadow}`,
            transition: 'all 0.3s ease',
            ':hover': {
              transform: 'scale(1.02)',
              boxShadow: `0 20px 30px -8px ${colors.shadow}`
            }
          }}
        >
          立即查找
        </Button>
      </Card>

      {/* 城市选择器 - 自定义颜色 */}
      <Picker 
        columns={[[
          { label: '北京', value: '北京' }, { label: '上海', value: '上海' }, 
          { label: '广州', value: '广州' }, { label: '深圳', value: '深圳' }, 
          { label: '杭州', value: '杭州' }, { label: '成都', value: '成都' },
          { label: '厦门', value: '厦门' }, { label: '青岛', value: '青岛' },
          { label: '西安', value: '西安' }, { label: '重庆', value: '重庆' }
        ]]} 
        visible={cityVisible} 
        onClose={() => setCityVisible(false)} 
        value={city} 
        onConfirm={setCity}
      />
      
      {/* 价格弹窗 - 加深设计 */}
      <Popup
        visible={priceVisible}
        onMaskClick={() => setPriceVisible(false)}
        bodyStyle={{ 
          borderTopLeftRadius: '32px', 
          borderTopRightRadius: '32px', 
          padding: '32px 24px',
          background: '#fff',
          boxShadow: `0 -10px 30px ${colors.shadow}`
        }}
      >
        <div>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: 32 
          }}>
            <span style={{ fontSize: 22, fontWeight: '600', color: colors.text }}>价格区间</span>
            <span style={{ 
              color: '#fff', 
              fontWeight: '600',
              fontSize: 18,
              background: colors.primary,
              padding: '8px 20px',
              borderRadius: 30,
              boxShadow: `0 6px 12px ${colors.shadow}`
            }}>
              {renderPriceText()}
            </span>
          </div>
          
          <div style={{ padding: '0 8px' }}>
            <Slider
              range
              min={0}
              max={1000}
              step={50}
              value={priceRange}
              onChange={setPriceRange}
              ticks
              style={{
                '--fill-color': colors.primary,
                '--track-width': '6px'
              }}
            />
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              color: colors.textLight, 
              fontSize: 14, 
              marginTop: 20,
              padding: '0 4px',
              fontWeight: '500'
            }}>
              <span>¥0</span>
              <span>¥500</span>
              <span>¥1000+</span>
            </div>
          </div>
          
          <Button 
            block 
            style={{ 
              marginTop: 40, 
              borderRadius: 40,
              height: 56,
              background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.accent} 100%)`,
              border: 'none',
              color: '#fff',
              fontSize: 18,
              fontWeight: '600',
              boxShadow: `0 10px 20px ${colors.shadow}`
            }} 
            onClick={() => setPriceVisible(false)}
          >
            确定
          </Button>
        </div>
      </Popup>

      {/* 星级选择器 */}
      <Picker 
        columns={[[
          { label: '不限', value: '不限' }, { label: '二星及以下', value: '二星及以下' }, 
          { label: '三星', value: '三星' }, { label: '四星', value: '四星' }, 
          { label: '五星', value: '五星' }
        ]]} 
        visible={starVisible} 
        onClose={() => setStarVisible(false)} 
        value={star} 
        onConfirm={setStar}
      />

      {/* 日期弹窗 - 加深设计 */}
      <Popup 
        visible={dateVisible} 
        onMaskClick={() => setDateVisible(false)} 
        bodyStyle={{ 
          height: '70vh', 
          borderTopLeftRadius: '32px', 
          borderTopRightRadius: '32px',
          background: '#fff',
          boxShadow: `0 -10px 30px ${colors.shadow}`
        }} 
        destroyOnClose
      >
        <div style={{ 
          padding: '20px 20px 0', 
          height: '100%', 
          display: 'flex', 
          flexDirection: 'column' 
        }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            paddingBottom: '16px',
            alignItems: 'center',
            borderBottom: `2px solid ${colors.border}`
          }}>
            <span 
              style={{ color: colors.textLight, fontSize: '16px', cursor: 'pointer', fontWeight: '500' }} 
              onClick={() => setDateVisible(false)}
            >
              取消
            </span>
            <span style={{ fontWeight: '600', fontSize: '20px', color: colors.text }}>选择日期</span>
            <span 
              style={{ color: colors.primary, fontSize: '16px', fontWeight: '600', cursor: 'pointer' }} 
              onClick={() => setDateVisible(false)}
            >
              确定
            </span>
          </div>
          
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px 0' }}>
            <CalendarPickerView 
              selectionMode='range' 
              value={dateRange} 
              min={new Date()}
              onChange={handleDateRangeChange} 
             
              style={{
                '--cell-border-radius': '12px',
                '--cell-selected-bg': colors.primary,
                '--cell-selected-color': '#fff'
              }}
            />
          </div>
        </div>
      </Popup>
    </div>
  );
};

export default Home;