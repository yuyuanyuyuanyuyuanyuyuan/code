import React, { useEffect, useState, useCallback, useRef } from 'react';
import { NavBar, SearchBar, Loading, Empty, Popup, CalendarPickerView, Input, Picker, Button, Space, Tag, Slider, Stepper, PickerView } from 'antd-mobile';
import { DownOutline, LeftOutline, AddOutline, MinusOutline, CheckOutline, EnvironmentOutline, CalendarOutline, UserOutline } from 'antd-mobile-icons';
import { useNavigate, useLocation } from 'react-router-dom';
import dayjs from 'dayjs';
import { getHotels } from '../../services/api.js';
import HotelCard from '../../components/HotelCard/index.jsx';


const cityOptions = [[{ label: '北京', value: '北京' }, { label: '上海', value: '上海' }, { label: '南京', value: '南京' }, { label: '广州', value: '广州' }, { label: '杭州', value: '杭州' }, { label: '成都', value: '成都' }]];
const starOptions = [[{ label: '不限星级', value: '不限' }, { label: '二星及以下', value: '二星及以下' }, { label: '三星', value: '三星' }, { label: '四星', value: '四星' }, { label: '五星', value: '五星' }]];
const quickTags = ['含早餐', '免费取消', '停车场', '健身房', '洗衣房', '宠物友好', '亲子优选', '海景房'];

const List = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageNum, setPageNum] = useState(1); 
  const [pageSize, setPageSize] = useState(10); 
  const [hasMore, setHasMore] = useState(true); 
  const [isLoadingMore, setIsLoadingMore] = useState(false); 
  const listRef = useRef(null);
  const requestLock = useRef(false);
  const [customTagInput, setCustomTagInput] = useState('');

  const queryParams = new URLSearchParams(location.search);
  
  const [searchCity, setSearchCity] = useState(queryParams.get('city') || '上海');
  const [searchKey, setSearchKey] = useState(queryParams.get('keyword') || '');
  
  const startParam = queryParams.get('start');
  const endParam = queryParams.get('end');
  const [dateRange, setDateRange] = useState([
    startParam ? dayjs(startParam).toDate() : new Date(),
    endParam ? dayjs(endParam).toDate() : dayjs().add(1, 'day').toDate()
  ]);

  const [roomConfig, setRoomConfig] = useState({
    rooms: 1,
    adults: 1,
    children: 0
  });

  const priceParam = queryParams.get('price') || '0-1000';
  const initialPrice = priceParam.split('-').map(Number);
  const [filterPrice, setFilterPrice] = useState(initialPrice.length === 2 ? initialPrice : [0, 1000]);

  const [filterStar, setFilterStar] = useState([queryParams.get('star') || '不限']);
  const [selectedTags, setSelectedTags] = useState(queryParams.get('tags') ? queryParams.get('tags').split(',') : []);

  const [cityPopupVisible, setCityPopupVisible] = useState(false);
  const [pricePopupVisible, setPricePopupVisible] = useState(false); 
  const [starPickerVisible, setStarPickerVisible] = useState(false);
  const [dateVisible, setDateVisible] = useState(false);
  const [tagPopupVisible, setTagPopupVisible] = useState(false);

  // 温暖橙色系配色
  const colors = {
    bg: 'linear-gradient(145deg, #fdf5ed 0%, #fff 100%)',  // 暖白渐变背景
    primary: '#e67e22',                    // 温暖橙
    primaryDark: '#d35400',                 // 深橙
    primaryLight: '#fef1e6',                // 浅橙
    secondary: '#f39c12',                   // 金色
    text: '#4a4a4a',                        // 深灰
    textLight: '#9b9b9b',                    // 中灰
    border: '#f0e0d0',                       // 暖色边框
    shadow: 'rgba(230, 126, 34, 0.12)',      // 橙色阴影
    card: '#ffffff'                          // 白色卡片
  };

  const loadData = useCallback(async (city, kw, pr, st, tg, dates, page = 1, isLoadMore = false) => {
    if (requestLock.current) return;
    requestLock.current = true;

    if (isLoadMore) {
      setIsLoadingMore(true);
    } else {
      setLoading(true);
      setPageNum(1); 
      setHasMore(true);
    }

    try {
      const tagStr = Array.isArray(tg) ? tg.join(',') : tg;
      const startDate = dayjs(dates[0]).format('YYYY-MM-DD');
      const endDate = dayjs(dates[1]).format('YYYY-MM-DD');
      
      const res = await getHotels(
        city.trim(), 
        kw.trim(), 
        pr, 
        st, 
        tagStr, 
        startDate, 
        endDate,
        page,
        pageSize
      );
      
      if (res.success) {
        const processedHotels = res.data.map(hotel => {
          const API_BASE_URL = 'http://175.178.92.216:3001'; 
          let processedImageUrl = hotel.image_url;
          if (processedImageUrl && !processedImageUrl.startsWith('data:image') && !processedImageUrl.startsWith('http')) {
            const firstImage = processedImageUrl.split(',')[0];
            processedImageUrl = firstImage.startsWith('/') ? `${API_BASE_URL}${firstImage}` : `${API_BASE_URL}/${firstImage}`;
          }
          return { ...hotel, image_url: processedImageUrl };
        });

        setHotels(prev => {
          if (isLoadMore) {
            const existingIds = new Set(prev.map(item => item.id));
            const newUniqueHotels = processedHotels.filter(item => !existingIds.has(item.id));
            return [...prev, ...newUniqueHotels];
          } else {
            return processedHotels;
          }
        });
        
        if (res.pagination?.total) {
          setHasMore(page * pageSize < res.pagination.total);
        } else {
          setHasMore(processedHotels.length === pageSize);
        }
      }
    } catch (error) {
      console.error("加载数据失败", error);
    } finally {
      requestLock.current = false;
      if (isLoadMore) {
        setIsLoadingMore(false);
      } else {
        setLoading(false);
      }
    }
  }, [pageSize]); 

  const loadMore = () => {
    if (isLoadingMore || !hasMore || requestLock.current) return;
    const nextPage = pageNum + 1;
    
    loadData(
      searchCity, 
      searchKey, 
      `${filterPrice[0]}-${filterPrice[1]}`, 
      filterStar[0], 
      selectedTags, 
      dateRange, 
      nextPage,
      true
    );
    
    setPageNum(nextPage);
  };

  useEffect(() => {
    const listContainer = listRef.current;
    if (!listContainer) return;

    let timer = null;
    const handleScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const { scrollTop, scrollHeight, clientHeight } = listContainer;
        if (scrollTop + clientHeight >= scrollHeight - 20) {
          loadMore();
        }
      }, 50);
    };

    listContainer.addEventListener('scroll', handleScroll);
    return () => {
      clearTimeout(timer);
      listContainer.removeEventListener('scroll', handleScroll);
    };
  }, [isLoadingMore, hasMore, loadMore]);

  const handleRefreshSearch = (newCity, newKey, newPriceRange, newStar, newTags, newDates) => {
    const priceStr = `${newPriceRange[0]}-${newPriceRange[1]}`;
    const starVal = Array.isArray(newStar) ? newStar[0] : newStar;
    const tagStr = Array.isArray(newTags) ? newTags.join(',') : newTags;
    const startDate = dayjs(newDates[0]).format('YYYY-MM-DD');
    const endDate = dayjs(newDates[1]).format('YYYY-MM-DD');

    const params = new URLSearchParams({
      city: newCity,
      keyword: newKey,
      price: priceStr,
      star: starVal, 
      tags: tagStr,
      start: startDate,
      end: endDate
    });
    
    navigate(`/list?${params.toString()}`, { replace: true });
    
    loadData(
      newCity, 
      newKey, 
      priceStr, 
      starVal, 
      Array.isArray(newTags) ? newTags : newTags.split(','), 
      newDates, 
      1,
      false
    );
  };

  useEffect(() => {
    loadData(
      searchCity, 
      searchKey, 
      `${filterPrice[0]}-${filterPrice[1]}`, 
      filterStar[0], 
      selectedTags, 
      dateRange, 
      1
    );
  //}, [searchCity, searchKey,  filterStar, selectedTags, dateRange, loadData]);
    },[]);

  const renderPriceLabel = () => {
    if (filterPrice[0] === 0 && filterPrice[1] >= 1000) return '价格不限';
    if (filterPrice[1] >= 1000) return `¥${filterPrice[0]}+`;
    return `¥${filterPrice[0]} - ¥${filterPrice[1]}`;
  };

  return (
    <div style={{ 
      height: '100vh', 
      display: 'flex', 
      flexDirection: 'column', 
      background: colors.bg,
      position: 'relative'
    }}>
      
      {/* 装饰性背景元素 */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '200px',
        background: `radial-gradient(circle at 20% 30%, ${colors.primaryLight} 0%, transparent 50%)`,
        pointerEvents: 'none'
      }} />
      
      {/* 顶部安全区 */}
      <div style={{ height: 'env(safe-area-inset-top, 44px)' }} />
      
      {/* 顶部搜索区域 - 磨砂玻璃效果 */}
      <div style={{ 
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(10px)',
        padding: '12px 16px 8px 16px', 
        position: 'sticky', 
        top: 0, 
        zIndex: 100,
        borderBottom: `1px solid ${colors.border}`
      }}>
        
        {/* 第一行：返回按钮 + 城市选择 + 搜索框 */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          background: colors.primaryLight,
          borderRadius: '40px',
          padding: '6px 6px 6px 16px',
          boxShadow: `0 4px 12px ${colors.shadow}`,
          border: `1px solid ${colors.border}`,
          marginBottom: '12px' // 添加下边距与第二行分开
        }}>
          <LeftOutline 
            onClick={() => navigate('/')} 
            style={{ 
              fontSize: '20px', 
              marginRight: '12px',
              color: colors.primary,
              cursor: 'pointer'
            }} 
          />
          
          <div 
            onClick={() => setCityPopupVisible(true)} 
            style={{ 
              fontSize: '16px', 
              fontWeight: '600',
              color: colors.text,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              cursor: 'pointer',
              padding: '4px 8px',
              borderRadius: '20px',
              background: 'rgba(230, 126, 34, 0.1)',
              whiteSpace: 'nowrap'
            }}
          >
            <EnvironmentOutline style={{ fontSize: 16, color: colors.primary }} />
            {searchCity}
          </div>
          
          <div style={{ width: '1px', height: '24px', background: colors.border, margin: '0 12px' }} />
          
          <SearchBar 
            placeholder='搜索酒店、品牌或位置' 
            value={searchKey} 
            onChange={setSearchKey} 
            onSearch={() => handleRefreshSearch(searchCity, searchKey, filterPrice, filterStar[0], selectedTags, dateRange)}
            showCancelButton={false} 
            style={{ 
              flex: 1, 
              '--background': 'transparent', 
              '--padding-left': '0',
              '--placeholder-color': colors.textLight,
              '--font-size': '14px'
            }} 
          />
        </div>

        {/* 第二行：日期和人数信息  */}
        <div 
          onClick={() => setDateVisible(true)} 
          style={{ 
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: colors.primaryLight,
            borderRadius: '30px',
            padding: '8px 16px',
            marginBottom: '12px',
            border: `1px solid ${colors.border}`,
            boxShadow: `0 2px 8px ${colors.shadow}`,
            cursor: 'pointer'
          }}
        >
          <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 4,
              fontSize: '13px',
              fontWeight: '500',
              color: colors.text
            }}>
              <CalendarOutline style={{ fontSize: 14, color: colors.primary }} />
              <span>{dayjs(dateRange[0]).format('MM月DD日')} - <br></br>{dayjs(dateRange[1]).format('MM月DD日')}</span>
          </div>
          {/* 右侧：房间和人数信息 */}
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 12,
            fontSize: '13px',
            color: colors.text
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span>{roomConfig.rooms}间房</span>
              
            </div>
             
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span>{roomConfig.adults + roomConfig.children}人</span>
              {roomConfig.children > 0 && (
                <span style={{ fontSize: '11px', color: colors.primary }}>(含{roomConfig.children}儿童)</span>
              )}
            </div>
          </div>
          <DownOutline style={{ fontSize: 14, color: colors.primary }} />
        </div>
        
        {/* 筛选标签栏 - 卡片式设计 */}
        <div style={{ 
          display: 'flex', 
          padding: '4px 0 8px', 
          gap: '12px', 
          fontSize: '14px',
          flexWrap: 'wrap'
        }}>
          <div 
            onClick={() => setPricePopupVisible(true)} 
            style={{ 
              padding: '8px 16px',
              background: filterPrice[0] > 0 || filterPrice[1] < 1000 ? colors.primary : colors.primaryLight,
              borderRadius: '30px',
              border: `1px solid ${filterPrice[0] > 0 || filterPrice[1] < 1000 ? colors.primary : colors.border}`,
              color: filterPrice[0] > 0 || filterPrice[1] < 1000 ? '#fff' : colors.text,
              fontWeight: filterPrice[0] > 0 || filterPrice[1] < 1000 ? '600' : '400',
              cursor: 'pointer',
              boxShadow: filterPrice[0] > 0 || filterPrice[1] < 1000 ? `0 4px 8px ${colors.shadow}` : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            {renderPriceLabel()} <DownOutline fontSize={10} style={{ marginLeft: 4 }} />
          </div>
          
          <div 
            onClick={() => setStarPickerVisible(true)} 
            style={{ 
              padding: '8px 16px',
              background: filterStar[0] !== '不限' ? colors.primary : colors.primaryLight,
              borderRadius: '30px',
              border: `1px solid ${filterStar[0] !== '不限' ? colors.primary : colors.border}`,
              color: filterStar[0] !== '不限' ? '#fff' : colors.text,
              fontWeight: filterStar[0] !== '不限' ? '600' : '400',
              cursor: 'pointer',
              boxShadow: filterStar[0] !== '不限' ? `0 4px 8px ${colors.shadow}` : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            {filterStar[0] === '不限' ? '星级' : filterStar[0]} <DownOutline fontSize={10} style={{ marginLeft: 4 }} />
          </div>
          
          <div 
            onClick={() => setTagPopupVisible(true)} 
            style={{ 
              padding: '8px 16px',
              background: selectedTags.length > 0 ? colors.primary : colors.primaryLight,
              borderRadius: '30px',
              border: `1px solid ${selectedTags.length > 0 ? colors.primary : colors.border}`,
              color: selectedTags.length > 0 ? '#fff' : colors.text,
              fontWeight: selectedTags.length > 0 ? '600' : '400',
              cursor: 'pointer',
              boxShadow: selectedTags.length > 0 ? `0 4px 8px ${colors.shadow}` : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            {selectedTags.length === 0 ? '标签' : `${selectedTags.length}个筛选`} <DownOutline fontSize={10} style={{ marginLeft: 4 }} />
          </div>
        </div>
      </div>

      {/* 酒店列表内容 */}
      <div 
        ref={listRef} 
        style={{ 
          flex: 1, 
          overflowY: 'auto', 
          padding: '16px',
          position: 'relative',
          zIndex: 1
        }}
      >
        {loading ? (
          <div style={{ 
            textAlign: 'center', 
            marginTop: 50,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 12
          }}>
            <Loading color={colors.primary} />
            <span style={{ color: colors.textLight }}>正在为您寻找心仪酒店...</span>
          </div>
        ) : (
          <>
            {/* 结果统计 */}
            {hotels.length > 0 && (
              <div style={{ 
                marginBottom: 16,
                fontSize: 14,
                color: colors.textLight,
                padding: '0 4px'
              }}>
                找到 <span style={{ color: colors.primary, fontWeight: 600 }}>{hotels.length}</span> 家酒店
              </div>
            )}
            
            {hotels.length > 0 ? (
              hotels.map((hotel, index) => (
                <div key={hotel.id} style={{ marginBottom: 16 }}>
                  <HotelCard hotel={hotel} />
                </div>
              ))
            ) : (
              <Empty 
                description="暂无符合条件的酒店" 
                style={{ marginTop: 40 }}
              />
            )}
            
            <div style={{ 
              textAlign: 'center', 
              padding: '20px 0', 
              fontSize: '14px', 
              color: colors.textLight,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 8
            }}>
              {isLoadingMore ? (
                <>
                  <Loading color={colors.primary} size="small" />
                  <span>加载更多...</span>
                </>
              ) : hasMore ? (
                <span style={{ color: colors.primary }}>上拉加载更多</span>
              ) : (
                <span>—— 已经到底啦 ——</span>
              )}
            </div>
          </>
        )}
      </div>

      {/* 城市选择弹窗 */}
      {/* 城市选择弹窗 - 修改版 */}
      <Popup
        visible={cityPopupVisible}
        onMaskClick={() => setCityPopupVisible(false)}
        position='top'
        bodyStyle={{ 
          borderTopLeftRadius: '32px', 
          borderTopRightRadius: '32px', 
          padding: '24px',
          background: '#fff',
          boxShadow: `0 -10px 30px ${colors.shadow}`
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: '600', fontSize: '18px', color: colors.text }}>选择城市</span>
            <Button 
              color='primary' 
              fill='none' 
              onClick={() => {
                setCityPopupVisible(false);
                handleRefreshSearch(searchCity, searchKey, filterPrice, filterStar[0], selectedTags, dateRange);
              }}
              style={{ color: colors.primary, fontSize: '16px' }}
            >
              确定
            </Button>
          </div>
          
          {/* 手动输入城市名称 */}
          <Input
            placeholder='请输入城市名称'
            value={searchCity}
            onChange={setSearchCity}
            style={{ 
              background: colors.primaryLight,
              borderRadius: '40px',
              padding: '12px 16px',
              border: `1px solid ${colors.border}`,
              '--placeholder-color': colors.textLight,
              fontSize: '16px'
            }}
          />
          
          {/* 热门城市快速选择（可选） */}
          <div>
            <div style={{ fontSize: '14px', color: colors.textLight, marginBottom: '12px' }}>热门城市</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {['上海', '北京', '广州', '深圳', '杭州', '南京', '成都', '重庆'].map(city => (
                <span
                  key={city}
                  onClick={() => setSearchCity(city)}
                  style={{
                    padding: '8px 16px',
                    background: searchCity === city ? colors.primary : colors.primaryLight,
                    color: searchCity === city ? '#fff' : colors.text,
                    borderRadius: '30px',
                    fontSize: '14px',
                    cursor: 'pointer',
                    border: `1px solid ${searchCity === city ? colors.primary : colors.border}`,
                    transition: 'all 0.2s'
                  }}
                >
                  {city}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Popup>
      
      {/* 价格筛选弹窗 */}
      <Popup
        visible={pricePopupVisible}
        onMaskClick={() => setPricePopupVisible(false)}
        bodyStyle={{ 
          borderTopLeftRadius: '32px', 
          borderTopRightRadius: '32px', 
          padding: '24px',
          background: '#fff',
          boxShadow: `0 -10px 30px ${colors.shadow}`
        }}
      >
        <div>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            marginBottom: 32 
          }}>
            <span style={{ fontSize: 18, fontWeight: '600', color: colors.text }}>价格筛选</span>
            <span style={{ 
              color: colors.primary, 
              fontWeight: '600',
              background: colors.primaryLight,
              padding: '6px 16px',
              borderRadius: '30px'
            }}>
              {renderPriceLabel()}
            </span>
          </div>
          
          <div style={{ padding: '0 8px' }}>
            <Slider
              range
              min={0}
              max={1000}
              step={50}
              value={filterPrice}
              onChange={setFilterPrice}
              style={{
                '--fill-color': colors.primary,
                '--track-width': '6px'
              }}
            />
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              color: colors.textLight, 
              fontSize: 13, 
              marginTop: 16,
              padding: '0 4px'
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
              height: 52,
              borderRadius: 40,
              background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 100%)`,
              border: 'none',
              color: '#fff',
              fontSize: 16,
              fontWeight: '600',
              boxShadow: `0 10px 20px ${colors.shadow}`
            }} 
            onClick={() => {
              setPricePopupVisible(false);
              handleRefreshSearch(searchCity, searchKey, filterPrice, filterStar[0], selectedTags, dateRange);
            }}
          >
            查看结果
          </Button>
        </div>
      </Popup>
      
      {/* 星级选择器 */}
      <Picker 
        columns={starOptions} 
        visible={starPickerVisible} 
        onClose={() => setStarPickerVisible(false)} 
        onConfirm={v => {
          setFilterStar(v); 
          handleRefreshSearch(searchCity, searchKey, filterPrice, v[0], selectedTags, dateRange);
        }}
      />

      {/* 日期和人数选择弹窗 */}
      <Popup 
        visible={dateVisible} 
        onMaskClick={() => setDateVisible(false)} 
        bodyStyle={{ 
          height: '80vh', 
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
              onClick={() => setDateVisible(false)}
            >
              取消
            </span>
            <span style={{ fontWeight: '600', fontSize: '18px', color: colors.text }}>选择日期与人数</span>
            <span 
              style={{ color: colors.primary, fontSize: '15px', fontWeight: '600', cursor: 'pointer' }} 
              onClick={() => {
                setDateVisible(false);
                handleRefreshSearch(searchCity, searchKey, filterPrice, filterStar[0], selectedTags, dateRange);
              }}
            >
              确定
            </span>
          </div>
          
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {/* 人数配置卡片 */}
            <div style={{ 
              background: colors.primaryLight,
              padding: '20px',
              borderRadius: '24px',
              marginBottom: '20px',
              marginTop: '8px'
            }}>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                marginBottom: '16px' 
              }}>
                <span style={{ fontWeight: '500', color: colors.text }}>房间数</span>
                <Stepper 
                  value={roomConfig.rooms} 
                  min={1} 
                  max={10} 
                  onChange={v => setRoomConfig(prev => ({...prev, rooms: v}))}
                  style={{
                    '--border-color': colors.border,
                    '--active-border-color': colors.primary
                  }}
                />
              </div>
              
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                marginBottom: '16px' 
              }}>
                <span style={{ fontWeight: '500', color: colors.text }}>成人</span>
                <Stepper 
                  value={roomConfig.adults} 
                  min={1} 
                  max={20} 
                  onChange={v => setRoomConfig(prev => ({...prev, adults: v}))}
                />
              </div>
              
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center' 
              }}>
                <span style={{ fontWeight: '500', color: colors.text }}>儿童</span>
                <Stepper 
                  value={roomConfig.children} 
                  min={0} 
                  max={10} 
                  onChange={v => setRoomConfig(prev => ({...prev, children: v}))}
                />
              </div>
            </div>
            
            {/* 日期选择 */}
            <CalendarPickerView 
              selectionMode='range' 
              value={dateRange} 
              min={new Date()} 
              onChange={val => setDateRange(val)}
              style={{
                '--cell-border-radius': '12px',
                '--cell-selected-bg': colors.primary,
                '--cell-selected-color': '#fff'
              }}
            />
          </div>
        </div>
      </Popup>
      
      {/* 标签筛选弹窗 */}
      <Popup
        visible={tagPopupVisible}
        onMaskClick={() => setTagPopupVisible(false)}
        bodyStyle={{ 
          borderTopLeftRadius: '32px', 
          borderTopRightRadius: '32px', 
          padding: '24px',
          background: '#fff',
          boxShadow: `0 -10px 30px ${colors.shadow}`
        }}
      >
        <div>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            marginBottom: 24 
          }}>
            <span style={{ fontSize: 18, fontWeight: '600', color: colors.text }}>标签筛选</span>
            <span style={{ 
              color: colors.primary, 
              fontWeight: '500',
              background: colors.primaryLight,
              padding: '6px 16px',
              borderRadius: '30px'
            }}>
              {selectedTags.length > 0 ? selectedTags.join('、') : '未选择'}
            </span>
          </div>
           {/* 简洁输入框 */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
            <input
              placeholder="输入自定义标签"
              value={customTagInput}
              onChange={(e) => setCustomTagInput(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && customTagInput.trim()) {
                  setSelectedTags(prev => [...prev, customTagInput.trim()]);
                  setCustomTagInput('');
                }
              }}
              style={{
                flex: 1,
                borderRadius: '30px',
                padding: '10px 16px',
                border: `1px solid ${colors.border}`,
                fontSize: '14px',
                outline: 'none'
              }}
            />
            <Button
              onClick={() => {
                if (customTagInput.trim()) {
                  setSelectedTags(prev => [...prev, customTagInput.trim()]);
                  setCustomTagInput('');
                }
              }}
              style={{
                borderRadius: '30px',
                padding: '0 20px',
                background: colors.primary,
                border: 'none',
                color: '#fff',
                fontSize: '14px',
                cursor: 'pointer'
              }}
            >
              添加
            </Button>
          </div>
          {/* 已选自定义标签展示 - 可删除 */}
          {selectedTags.filter(tag => !quickTags.includes(tag)).length > 0 && (
            <div style={{ 
              marginBottom: '20px',
              padding: '12px',
              background: colors.primaryLight,
              borderRadius: '20px'
            }}>
              <div style={{ 
                fontSize: '13px', 
                color: colors.textLight,
                marginBottom: '8px'
              }}>
                已添加的自定义标签：
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {selectedTags.filter(tag => !quickTags.includes(tag)).map(tag => (
                  <div
                    key={tag}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '6px 12px',
                      background: colors.primary,
                      borderRadius: '30px',
                      fontSize: '13px',
                      color: '#fff'
                    }}
                  >
                    {tag}
                    <span
                      onClick={() => {
                        setSelectedTags(prev => prev.filter(t => t !== tag));
                      }}
                      style={{
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        background: 'rgba(255,255,255,0.2)',
                        fontSize: '14px',
                        lineHeight: '1'
                      }}
                    >
                      ×
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <Space wrap style={{ gap: '12px', marginBottom: '30px' }}>
            {quickTags.map(tag => (
              <Tag
                key={tag}
                color={selectedTags.includes(tag) ? colors.primary : colors.primaryLight}
                fill={selectedTags.includes(tag) ? 'solid' : 'outline'}
                onClick={() => {
                  setSelectedTags(prev => 
                    prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
                  );
                }}
                style={{ 
                  borderRadius: '30px', 
                  padding: '8px 18px', 
                  fontSize: '14px',
                  border: selectedTags.includes(tag) ? 'none' : `1px solid ${colors.border}`,
                  color: selectedTags.includes(tag) ? '#fff' : colors.text,
                  fontWeight: '500',
                  cursor: 'pointer',
                  boxShadow: selectedTags.includes(tag) ? `0 4px 8px ${colors.shadow}` : 'none',
                  transition: 'all 0.2s ease'
                }}
              >
                {selectedTags.includes(tag) && <CheckOutline fontSize={12} style={{ marginRight: '4px' }} />}
                {tag}
              </Tag>
            ))}
          </Space>
          
          <Button 
            block 
            style={{ 
              height: 52,
              borderRadius: 40,
              background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 100%)`,
              border: 'none',
              color: '#fff',
              fontSize: 16,
              fontWeight: '600',
              boxShadow: `0 10px 20px ${colors.shadow}`
            }} 
            onClick={() => {
              setTagPopupVisible(false);
              handleRefreshSearch(searchCity, searchKey, filterPrice, filterStar[0], selectedTags, dateRange);
            }}
          >
            查看结果
          </Button>
        </div>
      </Popup>
    </div>
  );
};

export default List;