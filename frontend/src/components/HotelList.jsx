import React, { useState, useEffect, useRef } from 'react';
import { Table, Button, Tag, Card, Modal, Form, Input, Rate, Select, Space, Row, Col, DatePicker, Upload, message, InputNumber, Divider, Tooltip } from 'antd';
import { PlusOutlined, UploadOutlined, MinusCircleOutlined, RobotOutlined, EnvironmentOutlined, SearchOutlined, FileExcelOutlined, DownloadOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import axios from 'axios';
import dayjs from 'dayjs';
import * as XLSX from 'xlsx'; 

const { confirm } = Modal;

//酒店列表及录入编辑组件
const HotelList = () => {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingData, setEditingData] = useState(null);
  const [form] = Form.useForm();
  
  // 地图相关状态
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markerInstance = useRef(null);
  // 获取当前用户信息
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // 清理与重置地图函数
  const handleMapClose = () => {
    setIsMapModalOpen(false);
    if (mapInstance.current) {
      mapInstance.current.destroy(); // 销毁高德地图实例
      mapInstance.current = null;    
      markerInstance.current = null; 
    }
    // 移除搜索建议生成的 DOM 节点（防止多次打开产生冗余）
    const searchTips = document.querySelectorAll('.amap-sug-result');
    searchTips.forEach(el => el.remove());
  };

  // 初始化地图
  const initMap = () => {
    if (!window.AMap || !mapRef.current) return;
    
    if (mapInstance.current) {
        mapInstance.current.destroy();
    }

    const map = new window.AMap.Map(mapRef.current, {
      zoom: 13,
      center: [116.397428, 39.90923], // 默认北京
    });

    // 加载搜索相关插件
    window.AMap.plugin(['AMap.AutoComplete', 'AMap.PlaceSearch', 'AMap.Geocoder'], function() {
      const autoOptions = { input: "map-search-input" };
      const autoComplete = new window.AMap.AutoComplete(autoOptions);
      const placeSearch = new window.AMap.PlaceSearch({ map: map });

      autoComplete.on("select", function(e) {
        placeSearch.setCity(e.poi.adcode);
        placeSearch.search(e.poi.name);
        mapRef.current.tempAddress = e.poi.district + e.poi.address + e.poi.name;
      });

      const geocoder = new window.AMap.Geocoder();
      map.on('click', (e) => {
        const { lng, lat } = e.lnglat;
        updateMarker(map, lng, lat);
        geocoder.getAddress([lng, lat], (status, result) => {
          if (status === 'complete' && result.regeocode) {
            const address = result.regeocode.formattedAddress;
            mapRef.current.tempAddress = address;
          }
        });
      });
    });
    mapInstance.current = map;
  };

  const updateMarker = (map, lng, lat) => {
    if (markerInstance.current) {
      markerInstance.current.setPosition([lng, lat]);
    } else {
      markerInstance.current = new window.AMap.Marker({
        position: [lng, lat],
        map: map,
      });
    }
    map.setCenter([lng, lat]);
  };

  const handleMapOk = () => {
    if (mapRef.current.tempAddress) {
      form.setFieldsValue({ address: mapRef.current.tempAddress });
    }
    handleMapClose();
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

  // 组件加载时获取酒店列表
  useEffect(() => {
    fetchHotels();
  }, []);

  // 处理上传组件的值
  const normFile = (e) => (Array.isArray(e) ? e : e?.fileList);
// 保存酒店信息
  const handleSave = async (values) => {
    try {
        setLoading(true);
        const formattedTags = Array.isArray(values.tags) ? values.tags.join(',') : values.tags;
        let img = editingData?.image_url || '';
        if (values.image_url && values.image_url[0]) {
            img = values.image_url[0].thumbUrl || values.image_url[0].url || img;
        }

        const payload = {
            id: editingData?.id,
            merchant_id: user.id,
            name: values.name,
            name_en: values.name_en,
            star: values.star,
            opening_date: values.opening_date.format('YYYY-MM-DD'),
            tags: formattedTags,
            address: values.address,
            detail: values.detail || "暂无简介",
            image_url: img,
            room_info: values.room_info || [] 
        };

        const res = await axios.post('http://localhost:3001/api/hotels/save', payload);
        if (res.data.success) {
            message.success('保存成功');
            setIsModalOpen(false);
            fetchHotels();
        }
    } catch (err) {
        message.error(err.response?.data?.message || "服务器内部错误");
    } finally {
        setLoading(false);
    }
  };

  // 处理彻底删除酒店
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
    const headers = ['中文名称', '英文名称', '星级等级', '开业时间', '酒店标签', '酒店封面', '详细地址', '详细简介'];
    const data = [
      headers,
      ['示例酒店', 'Example Hotel', 5, '2024-01-01', '免费WiFi,停车场', 'https://example.com/h.jpg', '上海市黄浦区南京东路1号', '这是一个优美的酒店简介...']
    ];
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "模板");
    XLSX.writeFile(wb, "酒店信息批量录入模板.xlsx");
  };

  // 处理 Excel 批量上传
  const handleExcelUpload = (file) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        setLoading(true);
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { 
          type: 'array', 
          cellDates: true, 
          cellNF: false, 
          cellText: false 
        });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        let successCount = 0;
        for (const row of jsonData) {
          let rawDate = row['开业时间'];
          let formattedDate = dayjs().format('YYYY-MM-DD');

          if (rawDate) {
            let d = dayjs(rawDate);
            if (d.isValid()) {
              formattedDate = d.add(12, 'hour').format('YYYY-MM-DD');
            }
          }

          const payload = {
            merchant_id: user.id,
            name: row['中文名称'],
            name_en: row['英文名称'],
            star: Number(row['星级等级']) || 3,
            opening_date: formattedDate,
            tags: row['酒店标签'] || '',
            image_url: row['酒店封面'] || '',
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

  // 定义表格列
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
            let roomInfoParsed = [];
            try {
                if (Array.isArray(r.room_info)) {
                    roomInfoParsed = r.room_info;
                } else if (typeof r.room_info === 'string' && r.room_info.trim() !== '') {
                    const parsed = JSON.parse(r.room_info);
                    if (Array.isArray(parsed)) roomInfoParsed = parsed;
                }
            } catch (e) { roomInfoParsed = []; }

            setIsModalOpen(true);
            setTimeout(() => {
              form.setFieldsValue({
                ...r, 
                opening_date: r.opening_date ? dayjs(r.opening_date, 'YYYY-MM-DD') : null,
                tags: r.tags ? (typeof r.tags === 'string' ? r.tags.split(',') : r.tags) : [],
                image_url: r.image_url ? [{ uid: '-1', status: 'done', url: r.image_url, thumbUrl: r.image_url }] : [],
                room_info: roomInfoParsed 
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
          <Upload 
            accept=".xlsx, .xls" 
            showUploadList={false} 
            beforeUpload={handleExcelUpload}
          >
            <Button icon={<FileExcelOutlined />}>批量录入</Button>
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
        destroyOnClose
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

          <Form.Item name="image_url" label="酒店封面" valuePropName="fileList" getValueFromEvent={normFile} rules={[{ required: true }]}>
            <Upload beforeUpload={() => false} maxCount={1} listType="picture"><Button icon={<UploadOutlined />}>更换图片</Button></Upload>
          </Form.Item>
          
          <Form.Item 
            name="address" 
            label="详细地址" 
            rules={[{ required: true }]}
          >
            <Input 
              suffix={
                <Tooltip title="从地图选点">
                  <EnvironmentOutlined 
                    style={{ color: '#1890ff', cursor: 'pointer' }} 
                    onClick={() => {
                      setIsMapModalOpen(true);
                      setTimeout(() => initMap(), 300); 
                    }} 
                  />
                </Tooltip>
              } 
            />
          </Form.Item>

          <Form.Item 
            name="detail" 
            label={
              <Space>
                <span>详细简介</span>
                <Tooltip title="使用 DeepSeek AI 智能美化或撰写简介">
                  <Button 
                    type="link" 
                    size="small" 
                    icon={<RobotOutlined />} 
                    loading={aiLoading}
                    onClick={handleAiGenerate}
                    style={{ padding: 0, height: 'auto' }}
                  >
                    AI 智能撰写
                  </Button>
                </Tooltip>
              </Space>
            } 
          >
            <Input.TextArea rows={6} placeholder="请输入简介或点击上方 AI 按钮辅助撰写..." />
          </Form.Item>

          <Divider orientation="left">房间配置信息</Divider>
          <Form.List name="room_info">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Space key={key} style={{ display: 'flex', marginBottom: 8 }} align="baseline">
                    <Form.Item {...restField} name={[name, 'type']} rules={[{ required: true }]}><Input placeholder="房型" style={{ width: 160 }} /></Form.Item>
                    <Form.Item {...restField} name={[name, 'price']} rules={[{ required: true }]}><InputNumber placeholder="价格" prefix="￥" style={{ width: 120 }} /></Form.Item>
                    <Form.Item {...restField} name={[name, 'total']} rules={[{ required: true }]}><InputNumber placeholder="总间数" style={{ width: 100 }} /></Form.Item>
                    <MinusCircleOutlined onClick={() => remove(name)} style={{ color: 'red' }} />
                  </Space>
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
        destroyOnClose
      >
        <div style={{ marginBottom: '10px' }}>
          <Input 
            id="map-search-input" 
            placeholder="输入关键字进行搜索，如：酒店名、道路、标志性建筑" 
            prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
            allowClear
          />
        </div>
        <div ref={mapRef} style={{ width: '100%', height: '400px', backgroundColor: '#f0f0f0' }}></div>
        <p style={{ marginTop: 10, color: '#666' }}>提示：先搜索大致位置，再点击地图进行精准定位</p>
      </Modal>
    </Card>
  );
};

export default HotelList;