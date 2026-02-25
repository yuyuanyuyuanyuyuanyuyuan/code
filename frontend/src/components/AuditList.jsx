import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Table, Button, Tag, Modal, Descriptions, message, Input, Image, Space, Empty, Rate } from 'antd';
import { SearchOutlined } from '@ant-design/icons'; 
import axios from 'axios';

const AuditList = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [current, setCurrent] = useState(null);
  const [isRejectModal, setIsRejectModal] = useState(false);
  const [reason, setReason] = useState('');

  const searchInput = useRef(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get('	http://175.178.92.216:3001/api/hotels/all');
      const list = Array.isArray(res.data) ? res.data : (res.data.data || []);
      setData(list);
    } catch (err) {
      console.error("请求失败详情:", err);
      message.error("无法连接到服务器，请检查后端 index.js 是否启动");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAuditAction = async (status) => {
    if (status === 'rejected' && !reason) return message.warning("请填写拒绝理由");
    try {
      await axios.post('http://localhost:3001/api/hotels/audit', { 
        hotel_id: current.id, 
        status, 
        reject_reason: status === 'rejected' ? reason : '' 
      });
      message.success(status === 'offline' ? "酒店已成功下线" : "审核操作已完成");
      setDetailVisible(false);
      setIsRejectModal(false);
      setReason('');
      fetchData(); 
    } catch (err) {
      message.error("审核同步失败");
    }
  };

  const getColumnSearchProps = (dataIndex, title) => ({
    filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
      <div style={{ padding: 8 }}>
        <Input
          ref={searchInput}
          placeholder={`搜索 ${title}`}
          value={selectedKeys[0]}
          onChange={e => setSelectedKeys(e.target.value ? [e.target.value] : [])}
          onPressEnter={() => confirm()}
          style={{ marginBottom: 8, display: 'block' }}
        />
        <Space>
          <Button type="primary" onClick={() => confirm()} icon={<SearchOutlined />} size="small" style={{ width: 90 }}>搜索</Button>
          <Button onClick={() => clearFilters()} size="small" style={{ width: 90 }}>重置</Button>
        </Space>
      </div>
    ),
    filterIcon: filtered => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
    onFilter: (value, record) => record[dataIndex] ? record[dataIndex].toString().toLowerCase().includes(value.toLowerCase()) : '',
  });

  const columns = [
    { 
      title: '酒店名称', 
      dataIndex: 'name', 
      key: 'name',
      ...getColumnSearchProps('name', '酒店名称'),
      render: (text, record) => (
        <Space direction="vertical" size={0}>
          <span style={{ fontWeight: 'bold' }}>{text || '未命名酒店'}</span>
          <small style={{ color: '#999' }}>{record.name_en || 'No English Name'}</small>
        </Space>
      )
    },
    { 
      title: '申请商户', 
      dataIndex: 'merchant_name', 
      key: 'merchant_name',
      ...getColumnSearchProps('merchant_name', '商户名称'),
      render: (name) => <Tag color="cyan">{name || '未知商户'}</Tag>
    },
    { 
      title: '当前状态', 
      dataIndex: 'status', 
      key: 'status', 
      filters: [
        { text: '待审核', value: 'pending' },
        { text: '已上线', value: 'active' },
        { text: '已拒绝', value: 'rejected' },
        { text: '已下线', value: 'offline' },
      ],
      onFilter: (value, record) => record.status === value,
      render: s => {
        const config = {
          active: { color: 'green', text: '已上线' },
          rejected: { color: 'red', text: '已拒绝' },
          pending: { color: 'orange', text: '待审核' },
          offline: { color: 'default', text: '已下线' }
        };
        const item = config[s] || { color: 'default', text: s };
        return <Tag color={item.color}>{item.text}</Tag>;
      }
    },
    { 
      title: '操作', 
      key: 'action', 
      render: (_, r) => (
        <Button type="primary" size="small" onClick={() => { setCurrent(r); setDetailVisible(true); }}>
          详情审核
        </Button>
      )
    }
  ];

  return (
    <div style={{ background: '#fff', padding: '20px', borderRadius: '8px' }}>
      <Table 
        dataSource={data} 
        columns={columns} 
        rowKey="id" 
        loading={loading}
        locale={{ emptyText: <Empty description="暂无符合条件的酒店信息" /> }}
      />

      <Modal 
        title="入驻全项审核" 
        open={detailVisible} 
        width={750} 
        onCancel={() => setDetailVisible(false)}
        footer={[
          <Button key="offline" danger ghost onClick={() => handleAuditAction('offline')}>强制下线</Button>,
          <Button key="rej" danger onClick={() => setIsRejectModal(true)}>拒绝</Button>,
          <Button key="ok" type="primary" onClick={() => handleAuditAction('active')}>准予上线</Button>
        ]}
      >
        {current && (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="中文名称">{current.name}</Descriptions.Item>
            <Descriptions.Item label="英文名称">{current.name_en || '-'}</Descriptions.Item>
            
            <Descriptions.Item label="酒店星级" >
              <Rate disabled value={current.star} />
            </Descriptions.Item>

            <Descriptions.Item label="开业时间">{current.opening_date}</Descriptions.Item>
            <Descriptions.Item label="详情地址" >{current.address}</Descriptions.Item>
            <Descriptions.Item label="标签" >
              {current.tags ? current.tags.split(',').map(t => <Tag key={t}>{t}</Tag>) : '无'}
            
            </Descriptions.Item>
            
            <Descriptions.Item label="房间配置" span={2}>
            {(() => {
              let rooms = [];
              try {
                if (Array.isArray(current.room_info)) {
                    rooms = current.room_info;
                } 
                else if (typeof current.room_info === 'string' && current.room_info.trim()) {
                    rooms = JSON.parse(current.room_info);
                }
              } catch(e) { rooms = []; }

              if (!rooms || rooms.length === 0) return <span style={{ color: '#ccc' }}>未配置房间信息</span>;

              return (
                <Table 
                  dataSource={rooms}
                  pagination={false}
                  size="small"
                  bordered
                  rowKey={(record, index) => index} 
                  style={{ marginTop: 10, width: '100%' }}
                  columns={[
                    { title: '房型', dataIndex: 'type', key: 'type' },
                    { title: '价格', dataIndex: 'price', key: 'price', render: t => <span style={{color: '#f50'}}>￥{t}</span> },
                    { title: '总间数', dataIndex: 'total', key: 'total' },
                    { 
                        title: '房型图', 
                        dataIndex: 'image', 
                        key: 'image',
                        render: (src) => src ? <Image src={src} width={50} height={50} style={{objectFit: 'cover'}} /> : '无图'
                    }
                  ]}
                />
              );
            })()}
          </Descriptions.Item>

            <Descriptions.Item label="列表封面" span={2}>
              {current.image_url ? <Image src={current.image_url} width={150} /> : '未上传'}
            </Descriptions.Item>
            <Descriptions.Item label="搜索广告图" span={2}>
              {current.ad_image ? <Image src={current.ad_image} width={150} /> : '未上传'}
            </Descriptions.Item>
            <Descriptions.Item label="详情轮播图" span={2}>
              {(() => {
                  let imgs = [];
                  try {
                      if(Array.isArray(current.detail_images)) imgs = current.detail_images;
                      else if(typeof current.detail_images === 'string') imgs = JSON.parse(current.detail_images);
                  } catch(e) {}
                  
                  return imgs.length > 0 ? (
                      <Space wrap>{imgs.map((src, i) => <Image key={i} src={src} width={100} height={80} style={{objectFit:'cover'}} />)}</Space>
                  ) : '未上传';
              })()}
            </Descriptions.Item>

            <Descriptions.Item label="简介" span={2}>{current.detail || '无简介'}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>

      <Modal 
        title="拒绝原因" 
        open={isRejectModal} 
        onOk={() => handleAuditAction('rejected')} 
        onCancel={() => setIsRejectModal(false)}
      >
        <Input.TextArea 
          placeholder="说明理由..." 
          value={reason} 
          onChange={e => setReason(e.target.value)} 
          rows={4} 
        />
      </Modal>
    </div>
  );
};

export default AuditList;