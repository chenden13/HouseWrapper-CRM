import React from 'react';
import type { Customer } from '../types';
import { 
  TINT_BRANDS, 
  TINT_MODELS_BY_BRAND
} from '../data/tintConfig';
import { Sun } from 'lucide-react';

interface WindowTintSectionProps {
  formData: Partial<Customer>;
  onChange: (updates: Partial<Customer>) => void;
  carModel?: string;
}

export const WindowTintSection: React.FC<WindowTintSectionProps> = ({
  formData,
  onChange
}) => {
  // 當勾選/取消天窗時
  const handleSunroofToggle = (checked: boolean) => {
    onChange({ hasSunroof: checked });
  };

  // 部位更改
  const handlePartChange = (
    part: 'FrontWind' | 'FrontSeat' | 'RearSeat' | 'RearWind' | 'Sunroof',
    field: 'Brand' | 'Model' | 'Depth',
    value: string
  ) => {
    const fieldKey = `tint${field}${part}` as keyof Customer;
    const updates: Partial<Customer> = { [fieldKey]: value };

    // 如果改了品牌，且原本型號不在新品牌的列表中，可引導歸空或切換
    if (field === 'Brand') {
      const modelKey = `tintModel${part}` as keyof Customer;
      const validModels = TINT_MODELS_BY_BRAND[value] || [];
      const currentModel = (formData[modelKey] as string) || '';
      if (!validModels.includes(currentModel) && validModels.length > 0) {
        updates[modelKey] = validModels[0];
      }
    }

    onChange(updates);
  };

  const partsList: { id: 'FrontWind' | 'FrontSeat' | 'RearSeat' | 'RearWind' | 'Sunroof'; label: string; icon: string }[] = [
    { id: 'FrontWind', label: '前擋', icon: '🚗' },
    { id: 'FrontSeat', label: '前座', icon: '🪟' },
    { id: 'RearSeat', label: '後座', icon: '🪟' },
    { id: 'RearWind', label: '後擋', icon: '🛡️' },
    { id: 'Sunroof', label: '天窗', icon: '☀️' },
  ];

  return (
    <div 
      className="col-span-12"
      style={{
        width: '100%',
        gridColumn: '1 / -1',
        borderLeft: '4px solid #3b82f6',
        background: '#f8fafc',
        padding: '16px',
        borderRadius: '12px',
        marginBottom: '16px',
        marginTop: '16px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        boxSizing: 'border-box'
      }}
    >
      {/* 標題與天窗勾選 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sun size={18} color="#2563eb" />
          <span style={{ fontWeight: '800', color: '#1e3a8a', fontSize: '0.95rem' }}>隔熱紙 - 施工與選用設定</span>
        </div>

        <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px', color: '#0369a1', cursor: 'pointer', fontWeight: '700' }}>
          <input 
            type="checkbox" 
            name="hasSunroof" 
            checked={formData.hasSunroof || false} 
            onChange={(e) => handleSunroofToggle(e.target.checked)} 
          /> 
          包含天窗施工
        </label>
      </div>

      {/* 自訂名稱 / 舊紀錄備註 */}
      <div style={{ marginBottom: '14px' }}>
        <label className="form-label" style={{ fontWeight: '700', fontSize: '0.8rem', color: '#334155' }}>
          自訂名稱 / 舊紀錄備註 (完整保留舊資料)
        </label>
        <input
          type="text"
          className="form-control"
          placeholder="例如: RR+XC 或 自訂組合說明"
          value={formData.windowTintCustomName || ''}
          onChange={(e) => onChange({ windowTintCustomName: e.target.value })}
        />
      </div>

      {/* 施工價格與進場時段 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '12px', marginBottom: '16px', background: '#ffffff', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
        <div className="col-span-3">
          <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '2px', color: '#475569', fontWeight: 'bold' }}>施工金額 ($)</label>
          <input 
            type="number" 
            name="windowTintPrice" 
            className="form-control" 
            value={formData.windowTintPrice ?? ''} 
            onChange={(e) => onChange({ windowTintPrice: Number(e.target.value) || 0 })} 
            placeholder="$ 施工價格" 
            style={{ fontWeight: 'bold', color: '#166534' }}
          />
        </div>

        <div className="col-span-3">
          <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '2px', color: '#475569' }}>預計進場日期</label>
          <input 
            type="date" 
            name="windowTintDate" 
            className="form-control" 
            value={formData.windowTintDate || ''} 
            onChange={(e) => onChange({ windowTintDate: e.target.value })} 
          />
        </div>

        <div className="col-span-3">
          <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '2px', color: '#475569' }}>預計時段</label>
          <select 
            name="windowTintScheduledTime" 
            className="form-control" 
            value={formData.windowTintScheduledTime || ''} 
            onChange={(e) => onChange({ windowTintScheduledTime: e.target.value })}
          >
            <option value="">選擇時段</option>
            {["11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00"].map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div className="col-span-3">
          <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '2px', color: '#475569', fontWeight: 'bold' }}>施工廠商</label>
          <select 
            name="windowTintVendor" 
            className="form-control" 
            value={
              !formData.windowTintVendor ? '' :
              ['麟光', '昆哥'].includes(formData.windowTintVendor) ? formData.windowTintVendor : '其他'
            } 
            onChange={(e) => {
              const val = e.target.value;
              if (val === '其他') {
                onChange({ windowTintVendor: '其他' });
              } else {
                onChange({ windowTintVendor: val });
              }
            }}
          >
            <option value="">選擇廠商</option>
            <option value="麟光">麟光</option>
            <option value="昆哥">昆哥</option>
            <option value="其他">其他 (自訂手動填寫)</option>
          </select>

          {(!formData.windowTintVendor || !['麟光', '昆哥', ''].includes(formData.windowTintVendor)) && (
            <input
              type="text"
              className="form-control"
              style={{ marginTop: '6px', fontSize: '0.75rem', background: '#f0f9ff', borderColor: '#0284c7', color: '#0369a1', fontWeight: 'bold' }}
              placeholder="請輸入自訂廠商名稱"
              value={formData.windowTintVendor === '其他' ? '' : (formData.windowTintVendor || '')}
              onChange={(e) => onChange({ windowTintVendor: e.target.value || '其他' })}
            />
          )}
        </div>
      </div>

      {/* 5部位獨立配置卡片 */}
      <div style={{ marginBottom: '6px' }}>
        <div style={{ fontSize: '0.78rem', fontWeight: '700', color: '#1e40af', marginBottom: '8px' }}>
          各部位獨立品牌、型號與深度 (VLT%) 配置
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '10px' }}>
          {partsList.map((p) => {
            const brandKey = `tintBrand${p.id}` as keyof Customer;
            const modelKey = `tintModel${p.id}` as keyof Customer;
            const depthKey = `tintDepth${p.id}` as keyof Customer;

            const currentBrand = (formData[brandKey] as string) || '';
            const currentModel = (formData[modelKey] as string) || '';
            const currentDepth = (formData[depthKey] as string) || '';

            const availableModels = TINT_MODELS_BY_BRAND[currentBrand] || [];

            return (
              <div 
                key={p.id} 
                style={{ 
                  background: '#ffffff', 
                  border: '1px solid #cbd5e1', 
                  borderRadius: '10px', 
                  padding: '10px', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '6px' 
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '800', fontSize: '0.82rem', color: '#0f172a' }}>
                  <span>{p.icon}</span>
                  <span>{p.label}</span>
                </div>

                {/* 品牌選擇 */}
                <div>
                  <label style={{ fontSize: '0.68rem', color: '#64748b', marginBottom: '2px', display: 'block' }}>品牌</label>
                  <select
                    className="form-control"
                    style={{ fontSize: '0.75rem', padding: '4px 6px', height: '30px' }}
                    value={currentBrand}
                    onChange={(e) => handlePartChange(p.id, 'Brand', e.target.value)}
                  >
                    <option value="">選擇品牌</option>
                    {TINT_BRANDS.map(b => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>

                {/* 型號選擇/自訂 */}
                <div>
                  <label style={{ fontSize: '0.68rem', color: '#64748b', marginBottom: '2px', display: 'block' }}>型號</label>
                  {currentBrand === '其他' || availableModels.length === 0 ? (
                    <input
                      type="text"
                      className="form-control"
                      style={{ fontSize: '0.75rem', padding: '4px 6px', height: '30px' }}
                      placeholder="型號"
                      value={currentModel}
                      onChange={(e) => handlePartChange(p.id, 'Model', e.target.value)}
                    />
                  ) : (
                    <select
                      className="form-control"
                      style={{ fontSize: '0.75rem', padding: '4px 6px', height: '30px' }}
                      value={currentModel}
                      onChange={(e) => handlePartChange(p.id, 'Model', e.target.value)}
                    >
                      <option value="">選擇型號</option>
                      {availableModels.map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                      <option value="其他">其他</option>
                    </select>
                  )}
                </div>

                {/* 深度/透光率數字 */}
                <div>
                  <label style={{ fontSize: '0.68rem', color: '#64748b', marginBottom: '2px', display: 'block' }}>透光度 (深度)</label>
                  <input
                    type="text"
                    className="form-control"
                    style={{ fontSize: '0.78rem', padding: '4px 6px', height: '30px', fontWeight: 'bold' }}
                    placeholder="如: 70 / 40"
                    value={currentDepth}
                    onChange={(e) => handlePartChange(p.id, 'Depth', e.target.value)}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
