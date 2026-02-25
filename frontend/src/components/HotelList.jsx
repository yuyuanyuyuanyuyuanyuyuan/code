import React, { useState, useEffect, useRef } from 'react';
import { Table, Button, Tag, Card, Modal, Form, Input, Rate, Select, Space, Row, Col, DatePicker, Upload, message, InputNumber, Image, Divider, Tooltip } from 'antd';
import { PlusOutlined, UploadOutlined, MinusCircleOutlined, RobotOutlined, EnvironmentOutlined, SearchOutlined, FileExcelOutlined, DownloadOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import axios from 'axios';
import dayjs from 'dayjs';
import * as XLSX from 'xlsx'; 

const { confirm } = Modal;

const mapStyle = `
  .amap-sug-result {
    z-index: 10050 !important;
  }
`;
// 酒店列表及录入编辑组件
const HotelList = () => {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingData, setEditingData] = useState(null);

  const [form] = Form.useForm();
  

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState('');
  const [previewTitle, setPreviewTitle] = useState('');
  // --- 预览照片相关的处理函数 ---
  const getBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
    });

    
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  // 新增状态：存储地图搜索输入的内容
  const [searchAddress, setSearchAddress] = useState('');
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markerInstance = useRef(null);
  // 新增：存储AutoComplete实例，避免重复创建
  const autoCompleteInstance = useRef(null);
  // 新增：存储PlaceSearch实例
  const placeSearchInstance = useRef(null);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

    const handleMapClose = () => {
      setIsMapModalOpen(false);
      // 销毁地图和Marker
      if (mapInstance.current) {
        mapInstance.current.destroy(); 
        mapInstance.current = null;    
        markerInstance.current = null; 
      }
      // 销毁高德插件实例
      if (autoCompleteInstance.current) {
        autoCompleteInstance.current.destroy(); // 关键：销毁AutoComplete，清除下拉框残留
        autoCompleteInstance.current = null;
      }
      if (placeSearchInstance.current) {
        placeSearchInstance.current = null;
      }
      // 清除页面残留的下拉框DOM
      const searchTips = document.querySelectorAll('.amap-sug-wrap, .amap-sug-result');
      searchTips.forEach(el => el.remove());
      // 重置地址状态
      setSearchAddress('');
      if (mapRef.current) {
        mapRef.current.tempAddress = '';
      }
    };
const initMap = () => {
  if (!window.AMap || !mapRef.current) return;

  // 销毁旧实例（避免重复创建）
  if (mapInstance.current) {
    mapInstance.current.destroy();
    markerInstance.current = null;
  }

  // 初始化地图（默认定位北京）
  const map = new window.AMap.Map(mapRef.current, {
    zoom: 12,
    center: [116.403874, 39.914885],
    resizeEnable: true
  });
  mapInstance.current = map;

  // 清除残留Marker
  if (markerInstance.current) {
    markerInstance.current.remove();
    markerInstance.current = null;
  }

  // 获取输入框DOM（必须绑定，高德才能自动填充和渲染下拉框）
  const searchInputDom = document.getElementById('map-search-input');
  if (!searchInputDom) {
    message.warning('地图搜索输入框未找到');
    return;
  }

  // 加载高德核心插件（AutoComplete + PlaceSearch + Geocoder）
  window.AMap.plugin(['AMap.AutoComplete', 'AMap.PlaceSearch', 'AMap.Geocoder'], () => {
    // ========== 1. 初始化AutoComplete（高德标准配置，不手动干预） ==========
    autoCompleteInstance.current = new window.AMap.AutoComplete({
      input: searchInputDom, // 强制绑定输入框，高德自动管理下拉框和输入框填充
      city: "全国", // 支持全国搜索
      type: 'poi', // 仅搜索POI（景点、酒店、地址等）
      dropdown: true, // 强制显示下拉框
      pageSize: 8 // 下拉框最多显示8个结果，避免过多
    });

    // ========== 2. 初始化PlaceSearch（用于精准定位，可选） ==========
    placeSearchInstance.current = new window.AMap.PlaceSearch({
      map: map,
      city: "全国",
      extensions: 'all', // 返回完整POI信息
      pageSize: 1
    });

    // ========== 3. 核心：选中下拉框选项后的处理（同步状态 + 地图定位） ==========
    autoCompleteInstance.current.on('select', (e) => {
      if (e.poi) {
        // ① 同步地址到React状态（高德已自动填充输入框，这里同步状态即可）
        const selectedAddress = e.poi.formattedAddress || e.poi.name;
        setSearchAddress(selectedAddress);
        mapRef.current.tempAddress = selectedAddress;

        // ② 地图定位到选中地点（优先用POI自带的经纬度，精准高效）
        if (e.poi.location) {
          map.setCenter(e.poi.location); // 跳转到选中地点
          map.setZoom(18); // 放大到18级，清晰显示
          updateMarker(map, e.poi.location.lng, e.poi.location.lat); // 显示Marker
        } 
        // 兜底：若POI无直接经纬度，用PlaceSearch搜索定位
        else if (e.poi.name) {
          placeSearchInstance.current.search(e.poi.name, (status, result) => {
            if (status === 'complete' && result.poiList?.pois.length > 0) {
              const poi = result.poiList.pois[0];
              map.setCenter(poi.location);
              map.setZoom(18);
              updateMarker(map, poi.location.lng, poi.location.lat);
            }
          });
        }
      }
    });

    // ========== 4. 地图点击选点（补充功能：手动点击地图也能填充地址） ==========
    const geocoder = new window.AMap.Geocoder();
    map.on('click', (e) => {
      const { lng, lat } = e.lnglat;
      updateMarker(map, lng, lat);
      map.setCenter([lng, lat]);
      map.setZoom(18);

      // 逆地理编码：将经纬度转换为具体地址
      geocoder.getAddress([lng, lat], (status, result) => {
        if (status === 'complete') {
          const addr = result.regeocode.formattedAddress;
          setSearchAddress(addr); // 同步状态
          mapRef.current.tempAddress = addr;
          searchInputDom.value = addr; // 手动填充输入框（高德不会自动处理点击事件）
        } else {
          message.warning('地址解析失败，请重新点击');
        }
      });
    });
  });
};
  // 公共方法：更新地图标记
  const updateMarker = (map, lng, lat) => {
    // 移除旧标记
    if (markerInstance.current) {
      markerInstance.current.remove();
    }
    // 添加新标记
    markerInstance.current = new window.AMap.Marker({
      position: [lng, lat],
      map: map,
      zIndex: 100
    });
  };

const handleMapOk = () => {
  if (mapRef.current.tempAddress) {
    // 将地图选点的地址设置到表单中
    form.setFieldsValue({
      address: mapRef.current.tempAddress
    });
  }
  setIsMapModalOpen(false);
};
const handleMapOpen = () => {
  setIsMapModalOpen(true);
  // 清空地址状态（初始为空）
  setSearchAddress('');
  if (mapRef.current) {
    mapRef.current.tempAddress = '';
  }
  // 延迟初始化地图（确保Modal渲染完成，输入框DOM存在）
  setTimeout(() => initMap(), 300);
};
  const handleAiGenerate = async () => {
    const values = form.getFieldsValue();
    const hotelName = values.name;
    const currentDetail = values.detail || "";
    if (!hotelName) return message.warning("请先输入酒店名称");

    setAiLoading(true);
    try {
      const res = await axios.post('http://localhost:3001/api/ai/generate-detail', { hotelName, currentDetail });
      if (res.data.success) {
        form.setFieldsValue({ detail: res.data.data });
        message.success("AI 生成成功");
      }
    } catch (err) {
      message.error(err.response?.data?.message || "请求服务器失败");
    } finally {
      setAiLoading(false);
    }
  };
  
  const fetchHotels = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`http://localhost:3001/api/hotels/my?merchant_id=${user.id}`);
      setHotels(res.data.data || []);
    } catch (err) {
      message.error("获取酒店列表失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHotels();
  }, []);

  // Upload 组件需要 fileList 格式
  const normFile = (e) => (Array.isArray(e) ? e : e?.fileList);

  // 辅助：从 Upload 值中提取 Base64/URL
  const getSingleImageFromUpload = (uploadValue) => {
    if (uploadValue && uploadValue.length > 0) {
      return uploadValue[0].thumbUrl || uploadValue[0].url || '';
    }
    return '';
  };

  // 辅助：提取多张图片
  const getMultipleImagesFromUpload = (uploadValue) => {
    if (!uploadValue || !Array.isArray(uploadValue)) return [];
    return uploadValue.map(file => file.thumbUrl || file.url).filter(Boolean);
  };

  // --- 修改后的 handlePreview 函数 ---
const handlePreview = async (file) => {
  // 1. 如果图片没有 base64 预览图，则生成一个
  if (!file.url && !file.preview) {
    file.preview = await getBase64(file.originFileObj);
  }
  setPreviewImage(file.url || file.preview);
};
// 辅助：将单个 File 对象转换为 Base64
  const getFullBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });
const handleSave = async (values) => {
  try {
    setLoading(true);

    // 处理单张图（封面和广告）的逻辑封装
    const processSingleImage = async (fileList) => {
      if (!fileList || fileList.length === 0) return '';
      const file = fileList[0];
      // 如果是新上传的(带有 originFileObj)，转大图 Base64；如果是旧的，直接用 url
      if (file.originFileObj) {
        return await getFullBase64(file.originFileObj);
      }
      return file.url || '';
    };

    // 处理多张图（轮播图）
    const detailImagesBase64 = await Promise.all(
      (values.detail_images || []).map(async (f) => {
        if (f.originFileObj) return await getFullBase64(f.originFileObj);
        return f.url || '';
      })
    );

    // 处理房型图
    const processedRoomInfo = await Promise.all(
      (values.room_info || []).map(async (r) => ({
        ...r,
        image: await processSingleImage(r.image)
      }))
    );

    const payload = {
      ...values,
      id: editingData?.id,
      merchant_id: user.id,
      opening_date: values.opening_date?.format('YYYY-MM-DD'),
      tags: Array.isArray(values.tags) ? values.tags.join(',') : values.tags,
      // 关键改动：调用处理函数获取原图
      image_url: await processSingleImage(values.image_url),
      ad_image: await processSingleImage(values.ad_image),
      detail_images: detailImagesBase64,
      room_info: processedRoomInfo
    };

    await axios.post('http://localhost:3001/api/hotels/save', payload);
    message.success('保存成功');
    setIsModalOpen(false);
    fetchHotels();
  } catch (err) {
    console.error(err);
    message.error("保存失败，请检查网络或图片大小");
  } finally {
    setLoading(false);
  }
};
  const handleDelete = (id) => {
    confirm({
      title: '您确定要彻底删除该酒店信息吗？',
      icon: <ExclamationCircleOutlined />,
      content: '删除后数据将无法恢复，相关客房信息也将一并隐藏。',
      okText: '确定删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          const res = await axios.post('http://localhost:3001/api/hotels/delete', { id });
          if (res.data.success) {
            message.success('删除成功');
            fetchHotels(); 
          }
        } catch (err) {
          message.error(err.response?.data?.message || "删除失败");
        }
      }
    });
  };

  const downloadTemplate = () => {
    const headers = ['中文名称', '英文名称', '星级等级', '开业时间', '酒店标签', '酒店封面', '详情轮播图', '详细地址', '详细简介'];
    const data = [
      headers,
      ['示例酒店', 'Example Hotel', 5, '2024-01-01', '免费WiFi,停车场', 'https://example.com/h.jpg', 'https://example.com/d1.jpg,https://example.com/d2.jpg', '上海市黄浦区南京东路1号', '这是一个优美的酒店简介...']
    ];
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "模板");
    XLSX.writeFile(wb, "酒店信息批量录入模板.xlsx");
  };

  const handleExcelUpload = (file) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        setLoading(true);
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array', cellDates: true, cellNF: false, cellText: false });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        let successCount = 0;
        for (const row of jsonData) {
          let rawDate = row['开业时间'];
          let formattedDate = dayjs().format('YYYY-MM-DD');
          if (rawDate) {
            let d = dayjs(rawDate);
            if (d.isValid()) formattedDate = d.add(12, 'hour').format('YYYY-MM-DD');
          }

          const payload = {
            merchant_id: user.id,
            name: row['中文名称'],
            name_en: row['英文名称'],
            star: Number(row['星级等级']) || 3,
            opening_date: formattedDate,
            tags: row['酒店标签'] || '',
            image_url: row['酒店封面'] || '',
            detail_images:row['详情轮播图'] || '',
            address: row['详细地址'] || '',
            detail: row['详细简介'] || "批量录入，暂无详细简介", 
            room_info: [] 
          };

          if (payload.name) {
            await axios.post('http://localhost:3001/api/hotels/save', payload);
            successCount++;
          }
        }
        message.success(`成功批量录入 ${successCount} 家酒店`);
        fetchHotels();
      } catch (error) {
        console.error("Excel Error:", error);
        message.error("Excel 解析或录入失败");
      } finally {
        setLoading(false);
      }
    };
    reader.readAsArrayBuffer(file);
    return false; 
  };

  const columns = [
    { title: '酒店名称', dataIndex: 'name', key: 'name' },
    { title: '酒店地址', dataIndex: 'address', key: 'address', ellipsis: true },
    { title: '状态', dataIndex: 'status', key: 'status', render: (s, r) => (
      <Space>
        <Tag color={s === 'active' ? 'green' : s === 'rejected' ? 'red' : s === 'offline' ? 'default' : 'orange'}>
          {s === 'active' ? '已上线' : s === 'rejected' ? '已拒绝' : s === 'offline' ? '已下线' : '审核中'}
        </Tag>
        {s === 'rejected' && (
          <Button size="small" danger ghost onClick={() => Modal.error({ title: '拒绝原因', content: r.reject_reason || '资料不全' })}>查看原因</Button>
        )}
      </Space>
    )},
    { 
      title: '操作', 
      key: 'action', 
      render: (_, r) => (
        <Space size="middle">
          <Button type="link" onClick={() => {
            setEditingData(r); 
            // 房型解析并转换为Upload组件需要的格式
            let roomInfoParsed = [];
            try {
                if (Array.isArray(r.room_info)) {
                    roomInfoParsed = r.room_info;
                } else if (typeof r.room_info === 'string' && r.room_info.trim() !== '') {
                    const parsed = JSON.parse(r.room_info);
                    if (Array.isArray(parsed)) roomInfoParsed = parsed;
                }
            } catch (e) { roomInfoParsed = []; }
            
            const roomInfoForForm = roomInfoParsed.map(item => ({
                ...item,
                image: item.image ? [{ uid: '-1', status: 'done', url: item.image, thumbUrl: item.image, name: '房型图' }] : []
            }));

            // 详情轮播图解析
            let detailImgsParsed = [];
            try {
                if(Array.isArray(r.detail_images)) detailImgsParsed = r.detail_images;
                else if (typeof r.detail_images === 'string') detailImgsParsed = JSON.parse(r.detail_images);
            } catch(e) {}
            const detailImgsForForm = detailImgsParsed.map((url, idx) => ({ uid: idx, status: 'done', url, thumbUrl: url, name: `轮播图${idx+1}` }));

            setIsModalOpen(true);
            setTimeout(() => {
              form.setFieldsValue({
                ...r, 
                opening_date: r.opening_date ? dayjs(r.opening_date, 'YYYY-MM-DD') : null,
                tags: r.tags ? (typeof r.tags === 'string' ? r.tags.split(',') : r.tags) : [],
                image_url: r.image_url ? [{ uid: '-1', status: 'done', url: r.image_url, thumbUrl: r.image_url, name: '封面图' }] : [],
                ad_image: r.ad_image ? [{ uid: '-1', status: 'done', url: r.ad_image, thumbUrl: r.ad_image, name: '广告图' }] : [],
                detail_images: detailImgsForForm,
                room_info: roomInfoForForm 
              });
            }, 100);
          }}>详情/编辑</Button>
          
          <Button type="link" danger onClick={() => handleDelete(r.id)}>彻底删除</Button>
        </Space>
      )
    }
  ];

  return (
    <Card 
      title="酒店信息管理" 
      variant="outlined"
      extra={
        <Space>
          <Button icon={<DownloadOutlined />} onClick={downloadTemplate}>下载模板</Button>
          <Upload accept=".xlsx, .xls" showUploadList={false} beforeUpload={handleExcelUpload}>
            <Button icon={<FileExcelOutlined />}>
                <Tooltip title="批量录入仅支持封面图填写网络URL，本地图片需在编辑页单独上传">
                  批量录入
                </Tooltip>
            </Button>
          </Upload>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingData(null); form.resetFields(); setIsModalOpen(true); }}>录入酒店</Button>
        </Space>
      }
    >
      <Table dataSource={hotels} columns={columns} rowKey="id" loading={loading} />

      <Modal 
        title={editingData ? "修改酒店信息" : "录入新酒店"} 
        open={isModalOpen} 
        onOk={() => form.submit()} 
        onCancel={() => { setIsModalOpen(false); setEditingData(null); form.resetFields(); }}
        width={850}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="name" label="中文名称" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="name_en" label="英文名称" rules={[{ required: true }]}><Input /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="star" label="星级等级" rules={[{ required: true }]}><Rate /></Form.Item></Col>
            <Col span={12}><Form.Item name="opening_date" label="开业时间" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
          </Row>

          <Form.Item name="tags" label="酒店标签" rules={[{ required: true }]}>
            <Select mode="tags" placeholder="选择常用标签" options={[
              { value: '免费WiFi', label: '免费WiFi' }, { value: '停车场', label: '停车场' }, { value: '近商圈', label: '近商圈' }, { value: '免费早餐', label: '免费早餐' }
            ]} />
          </Form.Item>
          <Divider orientation="left">图片资料</Divider>

          {/* 1. 封面图：独占一行，必填，限1张 */}
          <Row>
            <Col span={24}>
              <Form.Item 
                name="image_url" 
                label="酒店封面图 (必填，仅限1张)" 
                valuePropName="fileList" 
                getValueFromEvent={normFile}
                rules={[{ required: true, message: '必须上传封面图' }]}
              >
                <Upload listType="picture-card" maxCount={1} beforeUpload={() => false} onPreview={handlePreview}>
                  <div><PlusOutlined /><div>上传封面</div></div>
                </Upload>
              </Form.Item>
            </Col>
          </Row>

          {/* 2. 广告图：独占一行，选填，最多1张 */}
          <Row>
            <Col span={24}>
              <Form.Item 
                name="ad_image" 
                label="搜索页广告图 (选填，最多1张)" 
                valuePropName="fileList" 
                getValueFromEvent={normFile}
              >
                <Upload listType="picture-card" maxCount={1} beforeUpload={() => false} onPreview={handlePreview}>
                  <div><PlusOutlined /><div>上传广告</div></div>
                </Upload>
              </Form.Item>
            </Col>
          </Row>

          {/* 3. 轮播图：独占一行，必填，1-6张 */}
          <Row>
            <Col span={24}>
              <Form.Item 
                name="detail_images" 
                label="详情页轮播图 (必填，1-6张)" 
                valuePropName="fileList" 
                getValueFromEvent={normFile}
                rules={[
                  { required: true, message: '请至少上传1张轮播图' },
                  {
                    validator: (_, value) => {
                      if (value && value.length > 6) return Promise.reject('最多只能上传6张轮播图');
                      return Promise.resolve();
                    }
                  }
                ]}
              >
                <Upload listType="picture-card" multiple maxCount={6} beforeUpload={() => false} onPreview={handlePreview}>
                  <div><PlusOutlined /><div>上传轮播</div></div>
                </Upload>
              </Form.Item>
            </Col>
          </Row>
          
          <Form.Item 
            name="address" 
            label="详细地址（请务必按照省市区的顺序填写完整）" 
            rules={[{ required: true, message: '请输入或选择详细地址' }]}
          >
            <Input 
              placeholder="点击右侧图标从地图选点，或手动输入地址"
              suffix={
                <Tooltip title="从地图选点">
                  <EnvironmentOutlined 
                    style={{ color: '#1890ff', cursor: 'pointer', marginRight: 8 }} 
                    onClick={handleMapOpen} // 核心修改：替换原有匿名函数，调用统一的打开函数
                  />
                </Tooltip>
              } 
            />
          </Form.Item>

          <Form.Item name="detail" label={<Space><span>详细简介</span><Tooltip title="使用 DeepSeek AI 智能美化或撰写简介"><Button type="link" size="small" icon={<RobotOutlined />} loading={aiLoading} onClick={handleAiGenerate} style={{ padding: 0, height: 'auto' }}>AI 智能撰写</Button></Tooltip></Space>}>
            <Input.TextArea rows={6} placeholder="请输入简介或点击上方 AI 按钮辅助撰写..." />
          </Form.Item>

          <Divider orientation="left">房间配置信息 (包含房型图(必填，仅限1张))</Divider>
          <Form.List name="room_info">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Card size="small" key={key} style={{ marginBottom: 10 }}>
                    <Space align="start" style={{ display: 'flex' }}>
                        <Form.Item {...restField} name={[name, 'type']} label="房型" rules={[{ required: true }]}><Input style={{ width: 120 }} /></Form.Item>
                        <Form.Item {...restField} name={[name, 'price']} label="价格" rules={[{ required: true }]}><InputNumber prefix="￥" style={{ width: 100 }} /></Form.Item>
                        <Form.Item {...restField} name={[name, 'total']} label="间数" rules={[{ required: true }]}><InputNumber style={{ width: 80 }} /></Form.Item>
                        
                        <Form.Item {...restField} name={[name, 'image']} label="房型图" valuePropName="fileList" getValueFromEvent={normFile}>
                            <Upload beforeUpload={() => false} maxCount={1} listType="picture-card" onPreview={handlePreview}>
                                <div><PlusOutlined /></div>
                            </Upload>
                        </Form.Item>
                        <MinusCircleOutlined onClick={() => remove(name)} style={{ color: 'red', marginTop: 35 }} />
                    </Space>
                  </Card>
                ))}
                <Form.Item><Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>添加房型</Button></Form.Item>
              </>
            )}
          </Form.List>
        </Form>
      </Modal>

<Modal 
  title="地图定位选点" 
  open={isMapModalOpen} 
  onOk={handleMapOk} 
  onCancel={handleMapClose} 
  width={700}   
>
<style>{`
  .amap-sug-result {
    z-index: 10050 !important;
    width: 652px !important;      /*改为 652px (弹窗宽度700减去两侧padding) */
    max-width: 652px !important;  /* 同步最大宽度 */
    background-color: #fff !important;
    border: 1px solid #d9d9d9 !important;
    border-radius: 6px !important;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15) !important;
  }
  .amap-sug-result .auto-item {
    white-space: nowrap !important;
    overflow: hidden !important;
    text-overflow: ellipsis !important;
    box-sizing: border-box !important;
    padding: 10px 12px !important; /* 稍微增加一点内边距，让全宽的列表更大气 */
    font-size: 14px !important;
  }
`}</style>

  {/* ========== 输入框容器：确保下拉框依附正确 ========== */}
  <div className="map-search-container" style={{ width: '100%',         
    marginBottom: '16px',   
    position: 'relative' }}>
    <Input 
      id="map-search-input" 
      size="large"
      placeholder="输入关键字搜索地点（如：上海迪士尼）" 
      prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />} 
      allowClear
      value={searchAddress}
      onChange={(e) => setSearchAddress(e.target.value)}
      onPressEnter={() => {
        if (searchAddress.trim() && autoCompleteInstance.current) {
          autoCompleteInstance.current.search(searchAddress);
        }
      }}
      onClear={() => {
        setSearchAddress('');
        mapRef.current.tempAddress = '';
        if (markerInstance.current) {
          markerInstance.current.remove();
          markerInstance.current = null;
        }
      }}
    />
  </div>

  {/* 地图容器：固定高度，防止变形 */}
  <div ref={mapRef} style={{ width: '100%', height: '400px', backgroundColor: '#f0f0f0' }}></div>
</Modal>
      
<div style={{ display: 'none' }}>
  <Image
    preview={{
      visible: !!previewImage, // 只要 previewImage 有值，就显示预览层
      src: previewImage,
      onVisibleChange: (value) => {
        if (!value) setPreviewImage(''); // 关闭预览时清空地址
      },
    }}
  />
</div>


    </Card>
  );
};

export default HotelList;