
import React, { useState, useEffect } from 'react';
import { Driver } from '../types';
import { ClipboardList, User, XCircle, Save } from 'lucide-react';

const toEnglishDigits = (str: string) => {
  if (!str) return '';
  return str.toString().replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString());
};

interface Props {
  onSubmit: (driver: Omit<Driver, 'id' | 'shifts'>) => void;
  onBulkSubmit?: (drivers: Omit<Driver, 'id' | 'shifts'>[]) => void;
  onCancel: () => void;
  initialData?: Omit<Driver, 'id' | 'shifts'>;
  darkMode?: boolean;
}

const DriverForm: React.FC<Props> = ({ onSubmit, onBulkSubmit, onCancel, initialData, darkMode }) => {
  const [mode, setMode] = useState<'single' | 'bulk'>(initialData ? 'single' : 'single');
  const [formData, setFormData] = useState({ 
    name: initialData?.name || '', 
    code: initialData?.code || '', 
    line: initialData?.line || '', 
    factory: initialData?.factory || '' 
  });
  const [bulkText, setBulkText] = useState('');

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name,
        code: initialData.code,
        line: initialData.line,
        factory: initialData.factory
      });
    }
  }, [initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'single') {
      if (formData.name && formData.code) {
        onSubmit({
          ...formData,
          code: toEnglishDigits(formData.code)
        });
        if (!initialData) {
          setFormData({ name: '', code: '', line: '', factory: '' });
        }
      }
    } else if (onBulkSubmit) {
      const lines = bulkText.split('\n').filter(l => l.trim() !== '');
      const newDrivers = lines.map(line => {
        const parts = line.split(/[\t,;|]/).map(p => p.trim());
        return {
          name: parts[0] || 'سائق جديد',
          code: toEnglishDigits(parts[1] || Math.floor(Math.random() * 1000).toString()),
          line: parts[2] || '',
          factory: parts[3] || ''
        };
      });
      if (newDrivers.length > 0) {
        onBulkSubmit(newDrivers);
        setBulkText('');
      }
    }
  };

  return (
    <div className="space-y-6">
      {!initialData && (
        <div className={`flex ${darkMode ? 'bg-slate-800' : 'bg-slate-100'} p-1 rounded-xl`}>
          <button 
            type="button"
            onClick={() => setMode('single')} 
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${mode === 'single' ? (darkMode ? 'bg-slate-700 text-sky-400' : 'bg-white shadow-sm text-sky-700') : 'text-slate-500'}`}
          >
            <User size={16} />
            سائق واحد
          </button>
          <button 
            type="button"
            onClick={() => setMode('bulk')} 
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${mode === 'bulk' ? (darkMode ? 'bg-slate-700 text-sky-400' : 'bg-white shadow-sm text-sky-700') : 'text-slate-500'}`}
          >
            <ClipboardList size={16} />
            لصق جماعي (Excel)
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 text-right">
        {mode === 'single' ? (
          <>
            <div className="space-y-1 relative">
              <label className={`text-sm font-bold ${darkMode ? 'text-slate-300' : 'text-slate-900'}`}>اسم السائق</label>
              <div className="relative group">
                <input 
                  type="text" 
                  value={formData.name} 
                  onChange={e => setFormData({ ...formData, name: e.target.value })} 
                  className={`w-full ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl px-4 py-2.5 pl-10 font-black outline-none focus:ring-2 focus:ring-sky-500`} 
                  placeholder="أدخل الاسم" 
                  required 
                />
                {formData.name && (
                  <button 
                    type="button" 
                    onClick={() => setFormData({...formData, name: ''})} 
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500 transition-colors p-1 z-10"
                    title="مسح الاسم"
                  >
                    <XCircle size={20} />
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className={`text-sm font-bold ${darkMode ? 'text-slate-300' : 'text-slate-900'}`}>الكود</label>
                <input 
                  type="text" 
                  inputMode="numeric"
                  value={formData.code} 
                  onChange={e => setFormData({ ...formData, code: toEnglishDigits(e.target.value) })} 
                  className={`w-full ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl px-4 py-2.5 font-black outline-none focus:ring-2 focus:ring-sky-500`} 
                  placeholder="001" 
                  required 
                />
              </div>
              <div className="space-y-1 relative">
                <label className={`text-sm font-bold ${darkMode ? 'text-slate-300' : 'text-slate-900'}`}>الخط</label>
                <div className="relative group">
                  <input 
                    type="text" 
                    value={formData.line} 
                    onChange={e => setFormData({ ...formData, line: e.target.value })} 
                    className={`w-full ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl px-4 py-2.5 pl-10 font-black outline-none focus:ring-2 focus:ring-sky-500`} 
                    placeholder="اسم الخط" 
                  />
                  {formData.line && (
                    <button 
                      type="button" 
                      onClick={() => setFormData({...formData, line: ''})} 
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500 transition-colors p-1 z-10"
                      title="مسح الخط"
                    >
                      <XCircle size={20} />
                    </button>
                  )}
                </div>
              </div>
            </div>
            <div className="space-y-1">
              <label className={`text-sm font-bold ${darkMode ? 'text-slate-300' : 'text-slate-900'}`}>المصنع / الجهة</label>
              <input 
                type="text" 
                value={formData.factory} 
                onChange={e => setFormData({ ...formData, factory: e.target.value })} 
                className={`w-full ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl px-4 py-2.5 font-black outline-none focus:ring-2 focus:ring-sky-500`} 
                placeholder="اسم المصنع" 
              />
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <label className={`text-sm font-bold ${darkMode ? 'text-slate-300' : 'text-slate-900'}`}>انسخ البيانات من ملف الإكسل ثم الصقها هنا:</label>
            <textarea 
              value={bulkText}
              onChange={e => setBulkText(e.target.value)}
              className={`w-full h-40 ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} border rounded-xl px-4 py-2 text-xs font-mono`}
              placeholder="الاسم	الكود	الخط	المنطقة"
            />
          </div>
        )}
        
        <div className="flex gap-3 pt-4">
          <button type="submit" className="flex-1 bg-sky-600 text-white font-black py-3 rounded-2xl hover:bg-sky-700 shadow-lg flex items-center justify-center gap-2 border border-sky-700">
            {initialData ? <Save size={18} /> : null}
            {initialData ? 'تحديث البيانات' : (mode === 'single' ? 'حفظ السائق' : 'إضافة المجموعة')}
          </button>
          <button type="button" onClick={onCancel} className={`flex-1 ${darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700 border-slate-700' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'} border font-black py-3 rounded-2xl`}>
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
};

export default DriverForm;
