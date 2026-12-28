import React, { useState } from 'react';
import type { FilmInventory, InventoryLog, Role, PurchaseRecord } from '../types';
import { 
  Plus, MapPin, Trash2, 
  Box, Warehouse, Clock, History as HistoryIcon,
  ArrowUpRight, ArrowDownRight, RefreshCw, ShoppingCart, Search
} from 'lucide-react';

interface InventoryPageProps {
  inventory: FilmInventory[];
  inventoryLogs?: InventoryLog[];
  purchaseRecords?: PurchaseRecord[];
  userRole?: Role;
  onUpdateInventory: (item: FilmInventory, detailsOverride?: string) => void;
  onAddInventory: (item: FilmInventory) => void;
  onRemoveInventory: (id: string) => void;
  onAddPurchaseRecord: (record: PurchaseRecord) => void;
  onBack: () => void;
}


interface ZoneConfigItem {
  sections: number;
  slots: number;
  name: string;
  getSlots?: (section: number) => number;
}

const ZONE_CONFIG: Record<'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H', ZoneConfigItem> = {
  A: { sections: 3, slots: 20, name: '牆面 (A1~A3)' },
  B: { sections: 2, slots: 20, name: '靠牆兩層架 (B1~B2)' },
  C: { 
    sections: 12, 
    slots: 24, 
    name: '倒V型貨架 (C1~C12)'
  },
  D: { sections: 8, slots: 50, name: '直立層架1 (D1~D8)' },
  E: { sections: 5, slots: 30, name: '直立層架2 (E1~E5)' },
  F: { sections: 5, slots: 30, name: '直立層架3 (F1~F5)' },
  G: { sections: 1, slots: 30, name: '未拆區域 (全新)' },
  H: { sections: 10, slots: 30, name: '新購買鐵架 (H1~H10)' }
};

type ZoneKey = keyof typeof ZONE_CONFIG;

const getSlotCount = (zone: ZoneKey, section: number): number => {
  const config = ZONE_CONFIG[zone];
  if (!config) return 24;
  if (config.getSlots) {
    return config.getSlots(section);
  }
  return config.slots;
};

// 智慧合併分組顯示輔助函數
const getSubGroups = (zone: ZoneKey) => {
  const config = ZONE_CONFIG[zone];
  if (config.sections === 12) {
    return [
      { label: `${zone}1 ~ ${zone}4`, sections: [1, 2, 3, 4] },
      { label: `${zone}5 ~ ${zone}8`, sections: [5, 6, 7, 8] },
      { label: `${zone}9 ~ ${zone}12`, sections: [9, 10, 11, 12] }
    ];
  } else if (config.sections === 10) {
    return [
      { label: `${zone}1 ~ ${zone}5`, sections: [1, 2, 3, 4, 5] },
      { label: `${zone}6 ~ ${zone}10`, sections: [6, 7, 8, 9, 10] }
    ];
  } else if (config.sections === 8) {
    return [
      { label: `${zone}1 ~ ${zone}4`, sections: [1, 2, 3, 4] },
      { label: `${zone}5 ~ ${zone}8`, sections: [5, 6, 7, 8] }
    ];
  } else if (config.sections <= 3) {
    return [{
      label: `${zone}1 ~ ${zone}${config.sections}`,
      sections: Array.from({ length: config.sections }, (_, i) => i + 1)
    }];
  } else if (config.sections === 6) {
    return [
      { label: `${zone}1 ~ ${zone}3`, sections: [1, 2, 3] },
      { label: `${zone}4 ~ ${zone}6`, sections: [4, 5, 6] }
    ];
  } else {
    // 直立層架 sections 為 5
    return [
      { label: `${zone}1 ~ ${zone}3`, sections: [1, 2, 3] },
      { label: `${zone}4 ~ ${zone}5`, sections: [4, 5] }
    ];
  }
};


const PRESET_LENGTHS = [
  { label: '全新', value: 15 },
  { label: '1米', value: 1 },
  { label: '2米', value: 2 },
  { label: '2.6米', value: 2.6 },
  { label: '3米', value: 3 },
  { label: '4米', value: 4 },
  { label: '5米', value: 5 },
  { label: '6米', value: 6 },
  { label: '7米', value: 7 },
  { label: '8米', value: 8 },
  { label: '9米', value: 9 },
  { label: '10米', value: 10 },
];

const WIDTH_OPTIONS = [150, 140, 130, 120, 110, 100, 90, 80, 75, 70, 60, 50, 40, 30, 20, 10];
const PRESET_BRANDS = ['AX', '3M', 'STEK', '禿鷹', '8BIT'];

export const getItemWidth = (item?: Partial<FilmInventory> | null): number => {
  if (!item) return 150;
  if (item.width !== undefined && !isNaN(Number(item.width))) {
    const w = Number(item.width);
    if (w >= 10 && w <= 150) return w;
  }
  const loc = (item.location || {}) as any;
  if (loc.width !== undefined && !isNaN(Number(loc.width))) {
    const w = Number(loc.width);
    if (w >= 10 && w <= 150) return w;
  }
  if (item.size) {
    const str = String(item.size).trim();
    const match = str.match(/([0-9.]+)\s*m/i);
    if (match) {
      const meters = parseFloat(match[1]);
      if (meters > 0 && meters <= 3) {
        const cm = Math.round(meters * 100);
        if (cm >= 150) return 150;
        if (cm >= 10) return cm;
      }
    }
    const parsed = parseInt(str, 10);
    if (!isNaN(parsed) && parsed >= 10 && parsed <= 150) return parsed;
  }
  return 150;
};

export const formatFilmDisplay = (item?: Partial<FilmInventory> | null): string => {
  if (!item) return '';
  const meters = item.currentMeters !== undefined ? item.currentMeters : 15;
  if (meters >= 15) {
    return '全新';
  }
  const w = getItemWidth(item);
  return `${meters}米x${w}`;
};

export const InventoryPage: React.FC<InventoryPageProps> = ({ 
  inventory, inventoryLogs = [], purchaseRecords = [], userRole, onUpdateInventory, onAddInventory, onRemoveInventory, onAddPurchaseRecord, onBack 
}) => {
  const [activeTab, setActiveTab] = useState<'storage' | 'history' | 'purchases'>('storage');
  const [activeZone, setActiveZone] = useState<ZoneKey>('A');

  const [activeSubGroupIndex, setActiveSubGroupIndex] = useState(0);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<FilmInventory> | null>(null);
  const [isCustomLength, setIsCustomLength] = useState(false);
  const [isCustomBrand, setIsCustomBrand] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // New states for purchase form
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [purchaseForm, setPurchaseForm] = useState({
    itemName: '',
    quantity: '1 捲',
    notes: '',
    orderDate: new Date().toISOString().split('T')[0]
  });

  const getInventoryAt = (zone: string, section: number, slot: number) => {
    if (!inventory || !Array.isArray(inventory)) return undefined;
    return inventory.find(item => {
      if (!item || !item.location) return false;
      const itemZone = String(item.location.zone || item.zone || '').trim().toUpperCase();
      const targetZone = String(zone || '').trim().toUpperCase();
      const itemSection = Number(item.location.section !== undefined ? item.location.section : item.section);
      const itemSlot = Number(item.location.slot !== undefined ? item.location.slot : item.slot);
      return itemZone === targetZone && itemSection === Number(section) && itemSlot === Number(slot);
    });
  };

  const handleSlotClick = (zone: ZoneKey, section: number, slot: number) => {
    const existing = getInventoryAt(zone, section, slot);
    if (existing) {
      setEditingItem(existing);
      const isPreset = PRESET_LENGTHS.some(p => p.value === existing.currentMeters);
      setIsCustomLength(!isPreset);
      const existingBrand = (existing.brand || '').trim();
      const isBrandPreset = PRESET_BRANDS.some(b => b.toLowerCase() === existingBrand.toLowerCase());
      setIsCustomBrand(!isBrandPreset);
    } else {
      setEditingItem({
        id: `INV-${Date.now()}`,
        brand: 'AX',
        color: '',
        size: '150',
        width: 150,
        currentMeters: 15, // 預設一捲約 15 米
        location: { zone, section, slot },
        lastUpdated: new Date().toISOString().split('T')[0]
      });
      setIsCustomLength(false);
      setIsCustomBrand(false);
    }
    setIsEditModalOpen(true);
  };

  const handleAdjustMeters = (item: FilmInventory, amount: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    // 使用 Math.round(val * 100) / 100 處理浮點數精度，確保 CM 計算準確
    const newMeters = Math.max(0, Math.round(((item.currentMeters || 0) + amount) * 100) / 100);
    const action = amount > 0 ? '增加' : '使用';
    
    // 格式化細項，如果小於 1M 則顯示 CM
    const absAmount = Math.abs(amount);
    const amountStr = absAmount < 1 ? `${Math.round(absAmount * 100)}cm` : `${absAmount}M`;
    
    const details = `${action} ${item.brand} ${item.color} ${amountStr} (餘: ${newMeters}M)`;
    onUpdateInventory({ ...item, currentMeters: newMeters, lastUpdated: new Date().toISOString().split('T')[0] }, details);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingItem && editingItem.id) {
      const w = getItemWidth(editingItem);
      const itemToSave: FilmInventory = {
        ...(editingItem as FilmInventory),
        width: w,
        size: String(w),
        currentMeters: editingItem.currentMeters !== undefined ? editingItem.currentMeters : 15,
        lastUpdated: new Date().toISOString().split('T')[0]
      };
      const isNew = !inventory.find(i => i.id === editingItem.id);
      if (isNew) {
        onAddInventory(itemToSave);
      } else {
        onUpdateInventory(itemToSave);
      }
      setIsEditModalOpen(false);
      setEditingItem(null);
    }
  };

  const handlePurchaseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('InventoryPage: 提交表單内容', purchaseForm);
    const newRecord: PurchaseRecord = {
      id: `PUR-${Date.now()}`,
      orderDate: purchaseForm.orderDate,
      itemName: purchaseForm.itemName,
      quantity: purchaseForm.quantity,
      price: 0,
      status: 'ordered',
      notes: purchaseForm.notes,
      operator: '系統成員'
    };
    onAddPurchaseRecord(newRecord);
    setIsPurchaseModalOpen(false);
    setPurchaseForm({
      itemName: '',
      quantity: '1 捲',
      notes: '',
      orderDate: new Date().toISOString().split('T')[0]
    });
  };


  console.log('InventoryPage Received PurchaseRecords:', purchaseRecords?.length);

  return (
    <div style={{ padding: '16px 24px', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <button onClick={onBack} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', padding: 0, marginBottom: '8px', fontWeight: 'bold' }}>
            ← 返回看板
          </button>
          <h1 style={{ margin: 0, fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Warehouse color="var(--primary)" size={32} /> 膜料庫存管理
          </h1>
          <p style={{ color: '#64748b', margin: '4px 0 0 0' }}>管理店內存料位置與叫貨採購紀錄</p>
        </div>


          <div style={{ display: 'flex', background: '#f1f5f9', padding: '4px', borderRadius: '12px', gap: '4px' }}>
            <button 
              onClick={() => setActiveTab('storage')}
              style={{
                border: 'none', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold',
                background: activeTab === 'storage' ? '#fff' : 'transparent',
                color: activeTab === 'storage' ? 'var(--primary)' : '#64748b',
                boxShadow: activeTab === 'storage' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none',
                display: 'flex', alignItems: 'center', gap: '6px'
              }}
            >
              <Box size={16} /> 儲位圖
            </button>
            <button 
              onClick={() => setActiveTab('purchases')}
              style={{
                border: 'none', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold',
                background: activeTab === 'purchases' ? '#fff' : 'transparent',
                color: activeTab === 'purchases' ? 'var(--primary)' : '#64748b',
                boxShadow: activeTab === 'purchases' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none',
                display: 'flex', alignItems: 'center', gap: '6px'
              }}
            >
              <ShoppingCart size={16} /> 叫貨登記
            </button>
            <button 
              onClick={() => setActiveTab('history')}
              style={{
                border: 'none', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold',
                background: activeTab === 'history' ? '#fff' : 'transparent',
                color: activeTab === 'history' ? 'var(--primary)' : '#64748b',
                boxShadow: activeTab === 'history' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none',
                display: 'flex', alignItems: 'center', gap: '6px'
              }}
            >
              <HistoryIcon size={16} /> 庫存異動
            </button>
          </div>

      </header>

      {/* 搜尋條 */}
      <div style={{ position: 'relative', marginBottom: '20px', maxWidth: '500px' }}>
        <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={18} />
        <input
          type="text"
          placeholder="搜尋膜料廠牌或顏色..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ width: '100%', padding: '10px 12px 10px 40px', borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '0.9rem', outline: 'none', background: '#fff' }}
        />
        {searchQuery && (
          <button 
            onClick={() => setSearchQuery('')}
            style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold' }}
          >
            清除
          </button>
        )}
      </div>

      {/* 搜尋結果 */}
      {searchQuery.trim() && (() => {
        const searchResults = inventory.filter(item => 
          (item.brand || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (item.color || '').toLowerCase().includes(searchQuery.toLowerCase())
        );
        return (
          <div className="glass-panel" style={{ padding: '20px', borderRadius: '16px', marginBottom: '24px' }}>
            <h3 style={{ margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)' }}>
              <Search size={18} /> 搜尋結果 ({searchResults.length} 筆)
            </h3>
            {searchResults.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                {searchResults.map(item => (
                  <div 
                    key={item.id}
                    onClick={() => handleSlotClick(item.location.zone as ZoneKey, item.location.section, item.location.slot)}
                    style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px', cursor: 'pointer', transition: 'all 0.2s', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.transform = 'none'; }}
                  >
                    <div>
                      <div style={{ fontWeight: '800', fontSize: '0.95rem', color: '#1e293b' }}>{item.color}</div>
                      <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>{item.brand} (寬度: {getItemWidth(item)})</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 'bold', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={12} /> {item.location.zone}區 - {item.location.zone}{item.location.section}貨架 - #{item.location.slot}儲位
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0, paddingLeft: '12px' }}>
                      <div style={{ fontWeight: '900', color: (item.currentMeters || 0) >= 15 ? '#059669' : 'var(--primary)', fontSize: (item.currentMeters || 0) >= 15 ? '1.15rem' : '1rem' }}>
                        {formatFilmDisplay(item)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: '#64748b', fontSize: '0.9rem', padding: '10px 0' }}>無符合該名稱或廠牌的膜料項目。</div>
            )}
          </div>
        );
      })()}

      <div style={{ position: 'relative' }}>
        {activeTab === 'storage' && (
          /* Original Storage View code */
          <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: '16px' }}>
            <aside style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
              {Object.entries(ZONE_CONFIG).map(([key, config]) => (
                <button 
                  key={key}
                  onClick={() => { setActiveZone(key as ZoneKey); setActiveSubGroupIndex(0); }}
                  style={{
                    display: 'flex', flexDirection: 'column', padding: '10px 12px', borderRadius: '10px', textAlign: 'left',
                    background: activeZone === key ? 'var(--primary)' : '#fff',
                    color: activeZone === key ? '#fff' : '#1e293b',
                    border: '1px solid',
                    borderColor: activeZone === key ? 'var(--primary)' : '#e2e8f0',
                    cursor: 'pointer', transition: 'all 0.2s',
                    boxShadow: activeZone === key ? '0 2px 6px rgba(59, 130, 246, 0.15)' : 'none'
                  }}
                >
                  <div style={{ fontWeight: '800', fontSize: '0.95rem', marginBottom: '2px' }}>區域 {key}</div>
                  <div style={{ fontSize: '0.72rem', opacity: activeZone === key ? 0.9 : 0.6, wordBreak: 'break-all' }}>{config.name}</div>
                </button>
              ))}
            </aside>

            <main className="glass-panel" style={{ padding: '20px', minHeight: '600px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <MapPin color="var(--primary)" size={20} />
                  <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>當前區域：{ZONE_CONFIG[activeZone].name}</span>
                </div>
                
                <div style={{ display: 'flex', gap: '8px' }}>
                  {getSubGroups(activeZone).map((group, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveSubGroupIndex(idx)}
                      style={{
                        padding: '8px 20px', borderRadius: '8px', border: '1px solid',
                        background: activeSubGroupIndex === idx ? '#1e293b' : '#fff',
                        color: activeSubGroupIndex === idx ? '#fff' : '#64748b',
                        borderColor: activeSubGroupIndex === idx ? '#1e293b' : '#e2e8f0',
                        cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem',
                        boxShadow: activeSubGroupIndex === idx ? '0 2px 4px rgba(0,0,0,0.1)' : 'none',
                        transition: 'all 0.2s'
                      }}
                    >
                      {group.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: `repeat(${Math.min((getSubGroups(activeZone)[activeSubGroupIndex] || getSubGroups(activeZone)[0])?.sections?.length || 1, 5)}, minmax(0, 1fr))`, 
                gap: '14px',
                width: '100%',
                alignItems: 'flex-start',
                overflowX: 'auto',
                paddingBottom: '16px'
              }}>
                {((getSubGroups(activeZone)[activeSubGroupIndex] || getSubGroups(activeZone)[0])?.sections || [1]).map(sectionNum => (
                  <div key={sectionNum} style={{ minWidth: '240px', display: 'flex', flexDirection: 'column', gap: '10px', background: '#f8fafc', padding: '12px 14px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                    <h3 style={{ margin: '0 0 6px 0', color: '#1e293b', fontSize: '1.15rem', fontWeight: '800', borderLeft: '4px solid var(--primary)', paddingLeft: '8px' }}>
                      貨架編號：{activeZone}{sectionNum}
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {Array.from({ length: getSlotCount(activeZone, sectionNum) }, (_, i) => i + 1).map(slotNum => {
                        const item = getInventoryAt(activeZone, sectionNum, slotNum);
                        return (
                          <div 
                            key={slotNum}
                            onClick={() => handleSlotClick(activeZone, sectionNum, slotNum)}
                            style={{
                              display: 'flex', alignItems: 'center', gap: '8px', borderRadius: '10px', border: '1px solid',
                              borderColor: item ? 'var(--primary)' : '#e2e8f0',
                              background: item ? '#eff6ff' : '#fff',
                              padding: '8px 10px', cursor: 'pointer', transition: 'all 0.2s',
                              boxShadow: item ? '0 2px 4px rgba(59, 130, 246, 0.05)' : 'none',
                              position: 'relative'
                            }}
                          >
                            <div style={{ width: '30px', fontWeight: '800', color: '#94a3b8', fontSize: '0.85rem', flexShrink: 0 }}>
                              #{slotNum}
                            </div>
                            
                            {item ? (
                              <div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: '8px', minWidth: 0 }}>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div 
                                    style={{ 
                                      fontWeight: '800', 
                                      fontSize: '0.92rem', 
                                      color: '#1e293b', 
                                      whiteSpace: 'nowrap', 
                                      overflow: 'hidden', 
                                      textOverflow: 'ellipsis', 
                                      lineHeight: '1.2' 
                                    }}
                                    title={item.color}
                                  >
                                    {item.color}
                                  </div>
                                  <div 
                                    style={{ 
                                      fontSize: '0.75rem', 
                                      color: '#64748b', 
                                      marginTop: '2px', 
                                      whiteSpace: 'nowrap', 
                                      overflow: 'hidden', 
                                      textOverflow: 'ellipsis' 
                                    }}
                                    title={item.brand}
                                  >
                                    {item.brand}
                                  </div>
                                </div>
                                
                                {/* Meter adjustment controls */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#fff', padding: '2px 5px', borderRadius: '20px', border: '1px solid #e2e8f0', flexShrink: 0 }}>
                                   <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                     <button 
                                       onClick={(e) => handleAdjustMeters(item, -0.1, e)}
                                       style={{ width: '25px', height: '15px', borderRadius: '3px', border: '1px solid #e2e8f0', background: '#fff', color: '#64748b', fontSize: '0.52rem', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}
                                       title="減少 10cm"
                                     >-0.1</button>
                                     <button 
                                       onClick={(e) => handleAdjustMeters(item, -1, e)}
                                       style={{ width: '25px', height: '15px', borderRadius: '3px', border: '1px solid #e2e8f0', background: '#fee2e2', color: '#dc2626', fontSize: '0.58rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}
                                       title="減少 1M"
                                     >-1</button>
                                   </div>

                                   <div style={{ minWidth: '48px', textAlign: 'center', padding: '0 2px' }}>
                                     <div style={{ 
                                       fontWeight: '900', 
                                       color: (item.currentMeters || 0) >= 15 ? '#059669' : 'var(--primary)', 
                                       fontSize: (item.currentMeters || 0) >= 15 ? '0.9rem' : '0.82rem',
                                       whiteSpace: 'nowrap'
                                     }}>
                                       {formatFilmDisplay(item)}
                                     </div>
                                   </div>

                                   <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                     <button 
                                       onClick={(e) => handleAdjustMeters(item, 0.1, e)}
                                       style={{ width: '25px', height: '15px', borderRadius: '3px', border: '1px solid #e2e8f0', background: '#fff', color: '#64748b', fontSize: '0.52rem', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}
                                       title="增加 10cm"
                                     >+0.1</button>
                                     <button 
                                       onClick={(e) => handleAdjustMeters(item, 1, e)}
                                       style={{ width: '25px', height: '15px', borderRadius: '3px', border: '1px solid #e2e8f0', background: '#ecfdf5', color: '#059669', fontSize: '0.58rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}
                                       title="增加 1M"
                                     >+1</button>
                                   </div>
                                </div>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'space-between', color: '#cbd5e1' }}>
                                <span style={{ fontSize: '0.85rem' }}>尚未存放</span>
                                <Plus size={16} />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>


            </main>
          </div>
        )}
        
        {activeTab === 'purchases' && (
          /* Purchase Records View */
          <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
               <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px', color: '#1e293b' }}>
                 <ShoppingCart size={20} color="var(--primary)" /> 叫貨採購登記
               </h3>
               <button className="btn" onClick={() => setIsPurchaseModalOpen(true)} style={{ background: 'var(--primary)', color: '#fff', fontSize: '0.85rem' }}>
                 <Plus size={16} /> 新增叫貨項目
               </button>
            </div>

            <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '120px 2fr 1fr 2fr', padding: '12px 20px', background: '#f8fafc', fontWeight: 'bold', fontSize: '0.8rem', color: '#64748b', borderBottom: '1px solid #e2e8f0' }}>
                <div>叫貨日期</div>
                <div>品項名稱 (膜料/配件)</div>
                <div>數量</div>
                <div>備註</div>
              </div>
              <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
                {purchaseRecords.length > 0 ? purchaseRecords.map((rec, idx) => (
                  <div key={rec.id} style={{ display: 'grid', gridTemplateColumns: '120px 2fr 1fr 2fr', padding: '16px 20px', fontSize: '0.88rem', borderBottom: '1px solid #f1f5f9', alignItems: 'center', background: idx % 2 === 0 ? '#fff' : '#fafafa' }}>
                    <div style={{ color: '#64748b' }}>{rec.orderDate}</div>
                    <div style={{ fontWeight: 'bold', color: '#1e293b' }}>{rec.itemName}</div>
                    <div>{rec.quantity}</div>
                    <div style={{ color: '#64748b' }}>{rec.notes || '-'}</div>
                  </div>
                )) : (
                  <div style={{ padding: '60px', textAlign: 'center', color: '#94a3b8' }}>尚無叫貨紀錄</div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          /* History View */
          <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px', color: '#1e293b' }}>
                <Clock size={20} color="var(--primary)" /> 庫存進出與儲位異動紀錄
              </h3>
              <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>共 {inventoryLogs.length} 筆異動</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {inventoryLogs.length > 0 ? inventoryLogs.map(log => (
                <div key={log.id} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px', borderRadius: '12px', background: '#fff', border: '1px solid #f1f5f9' }}>
                  <div style={{ 
                    width: '40px', height: '40px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: log.action === 'add' ? '#ecfdf5' : log.action === 'remove' ? '#fef2f2' : '#eff6ff',
                    color: log.action === 'add' ? '#10b981' : log.action === 'remove' ? '#ef4444' : '#3b82f6'
                  }}>
                    {log.action === 'add' ? <ArrowUpRight size={20} /> : log.action === 'remove' ? <ArrowDownRight size={20} /> : <RefreshCw size={20} />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.95rem', fontWeight: '600', color: '#334155' }}>{log.details}</div>
                    <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '4px' }}>
                      經辦人: <span style={{ color: '#64748b', fontWeight: 'bold' }}>{log.operator}</span> • {log.timestamp}
                    </div>
                  </div>
                </div>
              )) : (
                <div style={{ textAlign: 'center', padding: '48px', color: '#94a3b8' }}>尚無異動紀錄</div>
              )}
            </div>
          </div>
        )}
      </div>


      {/* Purchase Modal */}
      {isPurchaseModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-panel" style={{ width: '450px', padding: '32px' }}>
            <h2 style={{ marginBottom: '24px' }}>新增叫貨登記</h2>
            <form onSubmit={handlePurchaseSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">日期</label>
                <input type="date" className="form-control" value={purchaseForm.orderDate} onChange={e => setPurchaseForm({...purchaseForm, orderDate: e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="form-label">品項名稱 (膜料廠牌色號 / 配件名稱)</label>
                <input type="text" className="form-control" placeholder="例如: AX 亞光黑 1.52m x 15m" value={purchaseForm.itemName} onChange={e => setPurchaseForm({...purchaseForm, itemName: e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="form-label">數量 (例如: 1 捲 / 5M / 2 個)</label>
                <input type="text" className="form-control" value={purchaseForm.quantity} onChange={e => setPurchaseForm({...purchaseForm, quantity: e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="form-label">備註</label>
                <textarea className="form-control" style={{ minHeight: '80px' }} value={purchaseForm.notes} onChange={e => setPurchaseForm({...purchaseForm, notes: e.target.value})} />
              </div>
              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setIsPurchaseModalOpen(false)} style={{ flex: 1 }}>取消</button>
                <button type="submit" className="btn" style={{ flex: 2, background: 'var(--primary)', color: '#fff' }}>確認登記</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Inventory Modal */}
      {isEditModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-panel" style={{ width: '450px', padding: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ margin: 0, fontSize: '1.4rem' }}>儲位資訊：{editingItem?.location?.zone}{editingItem?.location?.section}-{editingItem?.location?.slot}</h2>
              <button onClick={() => setIsEditModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}>
                 <X size={24} color="#94a3b8" />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">膜料廠牌</label>
                <select
                  className="form-control"
                  value={
                    isCustomBrand
                      ? '其他'
                      : (PRESET_BRANDS.find(b => b.toLowerCase() === (editingItem?.brand || '').trim().toLowerCase()) || 'AX')
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '其他') {
                      setIsCustomBrand(true);
                      const currentBrand = (editingItem?.brand || '').trim();
                      const isCurrentlyPreset = PRESET_BRANDS.some(b => b.toLowerCase() === currentBrand.toLowerCase());
                      if (isCurrentlyPreset) {
                        setEditingItem(prev => prev ? { ...prev, brand: '' } : null);
                      }
                    } else {
                      setIsCustomBrand(false);
                      setEditingItem(prev => prev ? { ...prev, brand: val } : null);
                    }
                  }}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
                >
                  {PRESET_BRANDS.map(b => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                  <option value="其他">其他 (自填)</option>
                </select>
                {isCustomBrand && (
                  <input
                    type="text"
                    className="form-control"
                    placeholder="請輸入自填品牌名稱..."
                    value={editingItem?.brand || ''}
                    onChange={(e) => setEditingItem(prev => prev ? { ...prev, brand: e.target.value } : null)}
                    style={{ marginTop: '8px' }}
                    required
                  />
                )}
              </div>
              <div className="form-group">
                <label className="form-label">顏色</label>
                <input type="text" className="form-control" placeholder="冰川藍, 啞光黑..." value={editingItem?.color || ''} onChange={(e) => setEditingItem(prev => prev ? {...prev, color: e.target.value} : null)} required />
              </div>
              
              {/* 目前長度 */}
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>目前長度 (公尺/M)</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                  {PRESET_LENGTHS.map(preset => {
                    const isSelected = !isCustomLength && editingItem?.currentMeters === preset.value;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => {
                          setIsCustomLength(false);
                          setEditingItem(prev => {
                            if (!prev) return null;
                            if (preset.value === 2.6) {
                              return {
                                ...prev,
                                currentMeters: preset.value,
                                width: 75,
                                size: '75',
                                location: prev.location ? { ...prev.location, width: 75 } as any : prev.location
                              };
                            }
                            return { ...prev, currentMeters: preset.value };
                          });
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: '1px solid',
                          borderColor: isSelected ? 'var(--primary)' : '#cbd5e1',
                          background: isSelected ? 'var(--primary)' : '#fff',
                          color: isSelected ? '#fff' : '#334155',
                          fontSize: '0.85rem',
                          fontWeight: isSelected ? 'bold' : 'normal',
                          cursor: 'pointer',
                          transition: 'all 0.15s'
                        }}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setIsCustomLength(true)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid',
                      borderColor: isCustomLength ? 'var(--primary)' : '#cbd5e1',
                      background: isCustomLength ? '#eff6ff' : '#fff',
                      color: isCustomLength ? 'var(--primary)' : '#334155',
                      fontSize: '0.85rem',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      transition: 'all 0.15s'
                    }}
                  >
                    自定長度
                  </button>
                </div>

                {isCustomLength && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      className="form-control"
                      placeholder="請輸入長度 (例如: 3.5)"
                      value={editingItem?.currentMeters !== undefined ? editingItem.currentMeters : ''}
                      onChange={(e) => setEditingItem(prev => prev ? { ...prev, currentMeters: Number(e.target.value) } : null)}
                      style={{ flex: 1 }}
                    />
                    <span style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 'bold' }}>公尺 (M)</span>
                  </div>
                )}
              </div>

              {/* 寬度 */}
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 'bold', marginBottom: '6px', display: 'block' }}>寬度 (最大150，10的倍數)</label>
                <select
                  className="form-control"
                  value={getItemWidth(editingItem)}
                  onChange={(e) => {
                    const w = Number(e.target.value);
                    setEditingItem(prev => prev ? {
                      ...prev,
                      width: w,
                      size: String(w),
                      location: prev.location ? { ...prev.location, width: w } as any : prev.location
                    } : null);
                  }}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
                >
                  {WIDTH_OPTIONS.map(w => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">備註</label>
                <textarea className="form-control" style={{ minHeight: '80px' }} value={editingItem?.notes || ''} onChange={(e) => setEditingItem(prev => prev ? {...prev, notes: e.target.value} : null)} />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setIsEditModalOpen(false)} style={{ flex: 1 }}>取消</button>
                
                {inventory.find(i => i.id === editingItem?.id) && (
                  <button 
                    type="button" 
                    onClick={() => { if(window.confirm('確定要移除此儲位的膜料嗎？')) { onRemoveInventory(editingItem!.id!); setIsEditModalOpen(false); } }}
                    style={{ background: '#fee2e2', color: '#ef4444', border: 'none', padding: '0 16px', borderRadius: '8px', cursor: 'pointer' }}
                  >
                    <Trash2 size={20} />
                  </button>
                )}
                
                <button type="submit" className="btn" style={{ flex: 2, background: 'var(--primary)', color: '#fff' }}>儲存內容</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

const X = ({ size, color }: { size: number, color: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"></line>
    <line x1="6" y1="6" x2="18" y2="18"></line>
  </svg>
);
