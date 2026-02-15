
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  UserPlus, ChevronRight, ChevronLeft, Plus, Trash2, Share2, Printer, 
  FileText, Settings2, CircleDollarSign, User, X, ArrowRight, ArrowLeft, 
  ReceiptText, Send, Lock, ShieldCheck, CheckCircle2, Edit, Search, 
  Filter, Download, Moon, Sun, Banknote, Tags, AlertCircle, Eye, 
  LogOut, Info, MinusCircle, MessageSquareQuote, FileSpreadsheet, Zap,
  CloudUpload, UserCircle, MapPin, Factory, Hash, ListTree, DownloadCloud, UploadCloud,
  IdCard, Route, Check, Repeat, MoveLeft, Building2, Upload, Image as ImageIcon,
  LogOut as LogOutIcon, CalendarDays, Calendar, KeyRound, PlusCircle as PlusIcon,
  Sparkles, Loader2
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { supabase } from './lib/supabase';
import { Driver, ShiftRecord, Deduction, Note, ShiftDefinition, NoteItem, AppSettings, ExtraWork } from './types';
import DriverForm from './components/DriverForm';
import AttendanceGrid from './components/AttendanceGrid';
import SummaryTable from './components/SummaryTable';
import Login from './components/PinLock';
import ConfirmDialog from './components/ConfirmDialog';

const DEFAULT_SHIFTS: ShiftDefinition[] = [{ id: 'default', name: 'وردية أساسية', price: 700, category: 'round' }];

const APP_TITLE = 'إدارة التشغيل';

const toEnglishDigits = (str: string) => {
  if (!str) return '';
  return str.toString().replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString());
};

const normalizeText = (text: string) => {
  if (!text) return '';
  return text
    .replace(/[أإآا]/g, 'ا')
    .replace(/[يى]/g, 'ي')
    .replace(/[ةه]/g, 'ه')
    .toLowerCase()
    .trim();
};

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(() => sessionStorage.getItem('is_auth_v3') === 'true');
  const [isReadOnly, setIsReadOnly] = useState(() => sessionStorage.getItem('is_readonly') === 'true');
  const [isGuestMode, setIsGuestMode] = useState(() => sessionStorage.getItem('is_guest') === 'true');
  
  const [settings, setSettings] = useState<AppSettings>({ adminUsername: 'admin', adminPassword: 'admin', darkMode: false, companyName: 'إدارة التشغيل' });
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [records, setRecords] = useState<ShiftRecord[]>([]);
  const [deductions, setDeductions] = useState<Deduction[]>([]);
  const [extraWorks, setExtraWorks] = useState<ExtraWork[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);

  const [currentDriverId, setCurrentDriverId] = useState<string | null>(() => {
    return sessionStorage.getItem('guest_driver_id') || localStorage.getItem('last_driver_id');
  });

  const [currentDate, setCurrentDate] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [selectedFactory, setSelectedFactory] = useState('all');
  
  const [isDriverModalOpen, setIsDriverModalOpen] = useState(false);
  const [isEditDriverModalOpen, setIsEditDriverModalOpen] = useState(false);
  const [isShiftManagerOpen, setIsShiftManagerOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [isDeductionModalOpen, setIsDeductionModalOpen] = useState(false);
  const [isExtraWorkModalOpen, setIsExtraWorkModalOpen] = useState(false);
  
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean; title: string; message: string; onConfirm: () => void;
  }>({ isOpen: false, title: '', message: '', onConfirm: () => {} });

  const [newNoteText, setNewNoteText] = useState('');
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // تحديث عنوان الصفحة برمجياً لضمان الثبات
  useEffect(() => {
    document.title = APP_TITLE;
  }, []);

  // جلب البيانات من Supabase عند التحميل
  useEffect(() => {
    const fetchAllData = async () => {
      try {
        setIsLoading(true);
        
        const [
          { data: settingsData },
          { data: driversData },
          { data: recordsData },
          { data: deductionsData },
          { data: extrasData },
          { data: notesData }
        ] = await Promise.all([
          supabase.from('settings').select('*').eq('id', 'main').single(),
          supabase.from('drivers').select('*'),
          supabase.from('shift_records').select('*'),
          supabase.from('deductions').select('*'),
          supabase.from('extra_works').select('*'),
          supabase.from('notes').select('*')
        ]);

        if (settingsData) {
          setSettings({
            adminUsername: settingsData.admin_username,
            adminPassword: settingsData.admin_password,
            darkMode: settingsData.dark_mode,
            companyName: settingsData.company_name,
            logoUrl: settingsData.logo_url
          });
        }

        if (driversData) setDrivers(driversData);
        if (recordsData) {
          setRecords(recordsData.map(r => ({
            driverId: r.driver_id,
            date: r.date,
            shiftId: r.shift_id,
            morning: r.morning,
            evening: r.evening
          })));
        }
        if (deductionsData) {
          setDeductions(deductionsData.map(d => ({
            id: d.id,
            driverId: d.driver_id,
            monthYear: d.month_year,
            amount: Number(d.amount),
            reason: d.reason
          })));
        }
        if (extrasData) {
          setExtraWorks(extrasData.map(e => ({
            id: e.id,
            driverId: e.driver_id,
            monthYear: e.month_year,
            amount: Number(e.amount),
            reason: e.reason
          })));
        }
        if (notesData) {
          setNotes(notesData.map(n => ({
            id: n.id,
            driverId: n.driver_id,
            monthYear: n.month_year,
            items: n.items
          })));
        }
      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllData();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowSearchResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const monthName = currentDate.toLocaleString('ar-EG', { month: 'long', year: 'numeric' });
  const monthYearKey = `${currentDate.getFullYear()}-${(currentDate.getMonth() + 1).toString().padStart(2, '0')}`;
  
  const currentDriver = useMemo(() => drivers.find(d => d.id === currentDriverId), [drivers, currentDriverId]);

  const factories = useMemo(() => {
    const list = drivers.map(d => d.factory).filter(Boolean);
    return Array.from(new Set(list)).sort();
  }, [drivers]);

  const filteredDrivers = useMemo(() => {
    if (isGuestMode) return drivers.filter(d => d.id === currentDriverId);
    const normalizedQuery = normalizeText(searchQuery);
    return drivers.filter(d => {
      const matchesSearch = normalizedQuery === '' || 
        normalizeText(d.name).includes(normalizedQuery) || 
        d.code.includes(searchQuery) ||
        normalizeText(d.factory || '').includes(normalizedQuery);
      const matchesFactory = selectedFactory === 'all' || d.factory === selectedFactory;
      return matchesSearch && matchesFactory;
    });
  }, [drivers, searchQuery, selectedFactory, isGuestMode, currentDriverId]);

  const handleAuthSuccess = (readOnly: boolean = false, driverCode?: string) => {
    if (driverCode) {
      const driver = drivers.find(d => d.code === toEnglishDigits(driverCode));
      if (driver) {
        setIsAuthenticated(true);
        setIsReadOnly(true);
        setIsGuestMode(true);
        setCurrentDriverId(driver.id);
        sessionStorage.setItem('is_auth_v3', 'true');
        sessionStorage.setItem('is_readonly', 'true');
        sessionStorage.setItem('is_guest', 'true');
        sessionStorage.setItem('guest_driver_id', driver.id);
      } else {
        alert('كود السائق غير موجود في قاعدة البيانات');
      }
    } else {
      setIsAuthenticated(true);
      setIsReadOnly(readOnly);
      setIsGuestMode(false);
      sessionStorage.setItem('is_auth_v3', 'true');
      sessionStorage.setItem('is_readonly', readOnly.toString());
      sessionStorage.setItem('is_guest', 'false');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setIsReadOnly(false);
    setIsGuestMode(false);
    sessionStorage.removeItem('is_auth_v3');
    sessionStorage.removeItem('is_readonly');
    sessionStorage.removeItem('is_guest');
    sessionStorage.removeItem('guest_driver_id');
  };

  // دوال الحفظ إلى Supabase
  const saveDriver = async (driver: Driver) => {
    const { error } = await supabase.from('drivers').upsert({
      id: driver.id,
      name: driver.name,
      code: driver.code,
      line: driver.line,
      factory: driver.factory,
      shifts: driver.shifts
    });
    if (error) console.error("Error saving driver:", error);
  };

  const saveShiftRecord = async (record: ShiftRecord) => {
    const { error } = await supabase.from('shift_records').upsert({
      driver_id: record.driverId,
      date: record.date,
      shift_id: record.shiftId,
      morning: record.morning,
      evening: record.evening
    }, { onConflict: 'driver_id,date,shift_id' });
    if (error) console.error("Error saving shift record:", error);
  };

  const saveDeduction = async (deduction: Deduction) => {
    const { error } = await supabase.from('deductions').upsert({
      id: deduction.id,
      driver_id: deduction.driverId,
      month_year: deduction.monthYear,
      amount: deduction.amount,
      reason: deduction.reason
    });
    if (error) console.error("Error saving deduction:", error);
  };

  const saveExtraWork = async (extra: ExtraWork) => {
    const { error } = await supabase.from('extra_works').upsert({
      id: extra.id,
      driver_id: extra.driverId,
      month_year: extra.monthYear,
      amount: extra.amount,
      reason: extra.reason
    });
    if (error) console.error("Error saving extra work:", error);
  };

  const saveNote = async (note: Note) => {
    const { error } = await supabase.from('notes').upsert({
      id: note.id,
      driver_id: note.driverId,
      month_year: note.monthYear,
      items: note.items
    }, { onConflict: 'driver_id,month_year' });
    if (error) console.error("Error saving note:", error);
  };

  const saveSettings = async (newSettings: AppSettings) => {
    const { error } = await supabase.from('settings').upsert({
      id: 'main',
      admin_username: newSettings.adminUsername,
      admin_password: newSettings.adminPassword,
      dark_mode: newSettings.darkMode,
      company_name: newSettings.companyName,
      logo_url: newSettings.logoUrl
    });
    if (error) console.error("Error saving settings:", error);
  };

  const addDeduction = (amount: number, reason: string) => {
    if (isReadOnly || !currentDriverId) return;
    const newD: Deduction = { id: Date.now().toString(), driverId: currentDriverId, monthYear: monthYearKey, amount, reason };
    setDeductions(prev => [...prev, newD]);
    saveDeduction(newD);
    setIsDeductionModalOpen(false);
  };

  const addExtraWork = (amount: number, reason: string) => {
    if (isReadOnly || !currentDriverId) return;
    const newE: ExtraWork = { id: Date.now().toString(), driverId: currentDriverId, monthYear: monthYearKey, amount, reason };
    setExtraWorks(prev => [...prev, newE]);
    saveExtraWork(newE);
    setIsExtraWorkModalOpen(false);
  };

  const addNote = () => {
    if (isReadOnly || !currentDriverId || !newNoteText.trim()) return;
    const newItem: NoteItem = { id: Date.now().toString(), content: newNoteText.trim(), timestamp: Date.now() };
    const existing = notes.find(n => n.driverId === currentDriverId && n.monthYear === monthYearKey);
    let updatedNote: Note;
    if (existing) {
      updatedNote = { ...existing, items: [...existing.items, newItem] };
      setNotes(prev => prev.map(n => n.id === existing.id ? updatedNote : n));
    } else {
      updatedNote = { id: Date.now().toString(), driverId: currentDriverId, monthYear: monthYearKey, items: [newItem] };
      setNotes(prev => [...prev, updatedNote]);
    }
    saveNote(updatedNote);
    setNewNoteText('');
    setIsNoteModalOpen(false);
  };

  const handleUpdateShifts = (newShifts: ShiftDefinition[]) => {
    if (isReadOnly || !currentDriverId || !currentDriver) return;
    const updatedDriver = { ...currentDriver, shifts: newShifts };
    setDrivers(prev => prev.map(d => d.id === currentDriverId ? updatedDriver : d));
    saveDriver(updatedDriver);
  };

  const handleDeleteDriver = () => {
    if (isReadOnly || !currentDriverId || !currentDriver) return;
    const targetId = currentDriverId;
    setConfirmDialog({
      isOpen: true,
      title: 'حذف السائق؟',
      message: `هل أنت متأكد من حذف السائق "${currentDriver.name}"؟ سيتم حذف كافة سجلاته ولا يمكن التراجع.`,
      onConfirm: async () => {
        const { error } = await supabase.from('drivers').delete().eq('id', targetId);
        if (!error) {
          setDrivers(prev => prev.filter(d => d.id !== targetId));
          setRecords(prev => prev.filter(r => r.driverId !== targetId));
          setCurrentDriverId(null);
        }
        setConfirmDialog(p => ({ ...p, isOpen: false }));
      }
    });
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-slate-950 flex flex-col items-center justify-center text-white">
        <Loader2 className="animate-spin text-sky-500 mb-4" size={48} />
        <p className="font-black text-xl animate-pulse">جاري تحميل البيانات...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login settings={settings} onSuccess={handleAuthSuccess} />;
  }

  const currentDeductions = deductions.filter(d => d.driverId === currentDriverId && d.monthYear === monthYearKey);
  const currentExtras = extraWorks.filter(e => e.driverId === currentDriverId && e.monthYear === monthYearKey);
  const currentNote = notes.find(n => n.driverId === currentDriverId && n.monthYear === monthYearKey);

  return (
    <div className={`min-h-screen pb-20 transition-colors duration-300 ${settings.darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'} font-medium`}>
      {isReadOnly && (
        <div className={`text-white p-2 text-center text-xs font-black sticky top-0 z-[60] flex items-center justify-center gap-2 shadow-lg ${isGuestMode ? 'bg-emerald-600' : 'bg-sky-600'}`}>
          {isGuestMode ? <ReceiptText size={14} /> : <Eye size={14} />} 
          {isGuestMode ? 'وضع عرض تقرير السائق' : 'وضع المراجعة'}
          <button onClick={handleLogout} className="bg-white/20 px-2 py-0.5 rounded-lg text-[10px] ml-2">خروج</button>
        </div>
      )}
      
      <header className={`${settings.darkMode ? 'bg-slate-900 border-b border-slate-800 shadow-2xl shadow-indigo-500/5' : 'bg-slate-900 shadow-2xl shadow-slate-950/20'} text-white h-20 sm:h-24 sticky ${isReadOnly ? 'top-8' : 'top-0'} z-20 no-print flex items-center overflow-hidden`}>
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2" />
        <div className="max-w-6xl mx-auto w-full px-4 flex justify-between items-center relative z-10">
          <div className="flex items-center gap-4">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-tr from-indigo-500 to-emerald-400 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-500"></div>
              <div className="relative w-12 h-12 sm:w-14 sm:h-14 bg-white/5 rounded-2xl flex items-center justify-center overflow-hidden border border-white/10 shadow-2xl backdrop-blur-sm">
                {settings.logoUrl ? (
                  <img src={settings.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  <Building2 className="text-emerald-400" size={28} />
                )}
              </div>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5 mb-0.5">
                <Sparkles size={12} className="text-amber-400 animate-pulse" />
                <span className="text-[10px] font-black opacity-40 uppercase tracking-[0.2em] leading-none">إدارة تشغيل</span>
              </div>
              <h1 className="text-lg sm:text-2xl font-black tracking-tight flex items-center gap-2">
                <span className="premium-text drop-shadow-sm">{settings.companyName || APP_TITLE}</span>
              </h1>
            </div>
          </div>
          <div className="flex gap-2.5 items-center">
            {!isReadOnly && (
              <button onClick={() => setIsSettingsOpen(true)} className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/5 transition-all duration-300 active:scale-95 group">
                <Settings2 size={20} className="text-slate-400 group-hover:text-white transition-colors" />
              </button>
            )}
            <button onClick={() => isReadOnly ? handleLogout() : setIsDriverModalOpen(true)} className={`${isReadOnly ? 'bg-rose-600' : 'bg-gradient-to-r from-emerald-600 to-teal-500'} h-12 px-6 rounded-2xl flex items-center gap-2 text-sm font-black shadow-lg transition-all duration-300 active:scale-95`}>
              {isReadOnly ? <LogOut size={18} /> : <UserPlus size={20} />}
              <span className="hidden sm:inline">{isReadOnly ? 'تسجيل الخروج' : 'سائق جديد'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 space-y-4">
        {!isGuestMode && (
          <div className={`${settings.darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-[1.5rem] p-4 border no-print shadow-sm relative`} ref={searchContainerRef}>
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="text" 
                  placeholder="بحث سريع (اسم، كود، مصنع)..." 
                  value={searchQuery} 
                  onChange={(e) => { setSearchQuery(e.target.value); setShowSearchResults(true); }} 
                  onFocus={() => setShowSearchResults(true)}
                  className={`w-full ${settings.darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'} border rounded-2xl pr-11 pl-4 py-3 text-sm font-bold outline-none focus:ring-2 focus:ring-sky-500 transition-all`} 
                />
                {showSearchResults && searchQuery.trim() !== '' && (
                  <div className={`absolute left-0 right-0 top-full mt-2 z-[100] max-h-80 overflow-y-auto border rounded-2xl shadow-2xl ${settings.darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                    {filteredDrivers.map(d => (
                      <button key={d.id} onClick={() => { setCurrentDriverId(d.id); setSearchQuery(''); setShowSearchResults(false); }} className={`w-full text-right p-4 flex items-center justify-between gap-4 border-b last:border-0 transition-colors ${settings.darkMode ? 'border-slate-800 hover:bg-slate-800' : 'border-slate-100 hover:bg-slate-50'}`}>
                        <div className="flex flex-col items-start text-right"><span className="font-black text-sm">{d.name}</span><span className="text-[10px] opacity-50 flex items-center gap-1 font-bold"><Hash size={10} /> {d.code}</span></div>
                        <div className={`p-1.5 rounded-lg ${currentDriverId === d.id ? 'bg-sky-500/20 text-sky-500' : 'opacity-10'}`}><Check size={16} /></div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="flex gap-2 mt-3 items-center">
              <select value={currentDriverId || ''} onChange={(e) => { setCurrentDriverId(e.target.value); localStorage.setItem('last_driver_id', e.target.value); }} className={`flex-1 ${settings.darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'} border rounded-2xl px-4 py-3 text-xs font-black outline-none`}>
                <option value="">-- اختر سائق ({filteredDrivers.length}) --</option>
                {filteredDrivers.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
              </select>
            </div>
          </div>
        )}

        {currentDriver && (
          <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className={`${settings.darkMode ? 'bg-gradient-to-br from-slate-900 to-slate-800 border-slate-800' : 'bg-gradient-to-br from-white to-slate-50 border-slate-200'} rounded-[2.5rem] p-6 border shadow-xl relative overflow-hidden`}>
              <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                <div className="flex flex-col gap-5 w-full">
                  <div className="flex items-center gap-5">
                    <div className={`w-16 h-16 rounded-3xl overflow-hidden border-2 ${settings.darkMode ? 'bg-slate-800 text-sky-400 border-slate-700' : 'bg-sky-100 text-sky-600 border-sky-50'} flex items-center justify-center`}>
                      <UserCircle size={40} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between sm:justify-start gap-3">
                        <h2 className="text-2xl font-black tracking-tight">{currentDriver.name}</h2>
                        {!isReadOnly && (
                          <button onClick={handleDeleteDriver} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors"><Trash2 size={18} /></button>
                        )}
                      </div>
                      <p className="text-[10px] font-black opacity-40 uppercase tracking-widest mt-1">سائق رسمي لدى {settings.companyName || APP_TITLE}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <div className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border ${settings.darkMode ? 'bg-slate-800/50 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'}`}>
                      <div className="p-1.5 bg-sky-500/15 text-sky-500 rounded-lg"><Hash size={14} /></div>
                      <div className="flex flex-col"><span className="text-[9px] font-black opacity-50 uppercase leading-none mb-0.5">الكود</span><span className="text-sm font-black leading-none">{currentDriver.code}</span></div>
                    </div>
                    <div className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border ${settings.darkMode ? 'bg-slate-800/50 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'}`}>
                      <div className="p-1.5 bg-emerald-500/15 text-emerald-500 rounded-lg"><Factory size={14} /></div>
                      <div className="flex flex-col"><span className="text-[9px] font-black opacity-50 uppercase leading-none mb-0.5">المصنع</span><span className="text-sm font-black leading-none">{currentDriver.factory || '---'}</span></div>
                    </div>
                  </div>
                </div>
                {!isReadOnly && (
                  <div className="flex flex-wrap gap-2 w-full lg:w-auto">
                    <button onClick={() => setIsNoteModalOpen(true)} className={`flex-1 sm:flex-none p-2.5 min-w-[65px] rounded-2xl border-2 transition-all active:scale-90 ${settings.darkMode ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-600'}`}><MessageSquareQuote size={18} /></button>
                    <button onClick={() => setIsDeductionModalOpen(true)} className={`flex-1 sm:flex-none p-2.5 min-w-[65px] rounded-2xl border-2 transition-all active:scale-90 ${settings.darkMode ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-rose-50 border-rose-200 text-rose-600'}`}><MinusCircle size={18} /></button>
                    <button onClick={() => setIsExtraWorkModalOpen(true)} className={`flex-1 sm:flex-none p-2.5 min-w-[65px] rounded-2xl border-2 transition-all active:scale-90 ${settings.darkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-600'}`}><Zap size={18} /></button>
                    <button onClick={() => setIsShiftManagerOpen(true)} className={`flex-1 sm:flex-none p-2.5 min-w-[65px] rounded-2xl border-2 transition-all active:scale-90 ${settings.darkMode ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400' : 'bg-indigo-50 border-indigo-200 text-indigo-600'}`}><ListTree size={18} /></button>
                    <button onClick={() => setIsEditDriverModalOpen(true)} className={`flex-1 sm:flex-none p-2.5 min-w-[65px] rounded-2xl border-2 transition-all active:scale-90 ${settings.darkMode ? 'bg-sky-500/10 border-sky-500/20 text-sky-400' : 'bg-white border-slate-200 text-slate-500'}`}><Edit size={18} /></button>
                  </div>
                )}
              </div>
            </div>

            <div className={`${settings.darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-[2rem] shadow-xl border overflow-hidden`}>
               <AttendanceGrid 
                 currentDate={currentDate} 
                 records={records.filter(r => r.driverId === currentDriverId)} 
                 shifts={currentDriver.shifts} 
                 onToggle={(date, sId, type) => {
                   if (isReadOnly) return;
                   let updatedRecord: ShiftRecord;
                   setRecords(prev => {
                     const idx = prev.findIndex(r => r.driverId === currentDriverId && r.date === date && r.shiftId === sId);
                     if (idx > -1) {
                       const upd = [...prev]; 
                       updatedRecord = { ...upd[idx], [type]: !upd[idx][type] }; 
                       upd[idx] = updatedRecord; 
                       saveShiftRecord(updatedRecord);
                       return upd;
                     }
                     updatedRecord = { driverId: currentDriverId!, date, shiftId: sId, morning: type === 'morning', evening: type === 'evening' };
                     saveShiftRecord(updatedRecord);
                     return [...prev, updatedRecord];
                   });
                 }} 
                 darkMode={settings.darkMode} 
                 isReadOnly={isReadOnly} 
               />
            </div>

            <SummaryTable 
              driver={currentDriver} 
              monthYear={monthYearKey} 
              records={records.filter(r => r.driverId === currentDriverId)} 
              shifts={currentDriver.shifts} 
              deductions={currentDeductions} 
              extraWorks={currentExtras}
              noteItems={currentNote?.items || []} 
              darkMode={settings.darkMode} 
              isReadOnly={isReadOnly} 
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 no-print pb-10">
              <button onClick={() => window.print()} className="bg-slate-900 text-white py-4 rounded-2xl flex items-center justify-center gap-3 font-black"><Printer size={22} /> طباعة التقرير</button>
              <button onClick={() => setIsExportModalOpen(true)} className="bg-emerald-600 text-white py-4 rounded-2xl flex items-center justify-center gap-3 font-black"><FileSpreadsheet size={22} /> تصدير إكسل</button>
            </div>
          </div>
        ) : (
          <div className="text-center py-32 opacity-20"><UserCircle size={64} className="mx-auto" /><p className="text-xl font-black mt-4">يرجى اختيار سائق من القائمة للبدء</p></div>
        )}
      </main>

      {isSettingsOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
          <div className={`${settings.darkMode ? 'bg-slate-900' : 'bg-white'} w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl`}>
             <div className="flex justify-between items-center mb-6"><h2 className="text-xl font-black">الإعدادات العامة</h2><button onClick={() => setIsSettingsOpen(false)}><X /></button></div>
             <div className="space-y-4">
               <input type="text" value={settings.companyName} onChange={e => { const s = { ...settings, companyName: e.target.value }; setSettings(s); saveSettings(s); }} placeholder="اسم الشركة" className={`w-full ${settings.darkMode ? 'bg-slate-800' : 'bg-slate-50'} border rounded-xl p-3 font-black outline-none`} />
               <div className="flex justify-between items-center pt-4 border-t dark:border-slate-800">
                 <span className="font-black text-sm">الوضع الليلي</span>
                 <button onClick={() => { const s = { ...settings, darkMode: !settings.darkMode }; setSettings(s); saveSettings(s); }} className={`w-14 h-8 rounded-full transition-colors relative ${settings.darkMode ? 'bg-sky-500' : 'bg-slate-300'}`}>
                   <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${settings.darkMode ? 'right-7' : 'right-1'}`} />
                 </button>
               </div>
               <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-rose-500/10 text-rose-500 font-black border border-rose-500/20">تسجيل الخروج</button>
             </div>
             <button onClick={() => setIsSettingsOpen(false)} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black mt-8">إغلاق</button>
          </div>
        </div>
      )}

      {isDriverModalOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
          <div className={`${settings.darkMode ? 'bg-slate-900' : 'bg-white'} w-full max-w-xl rounded-[2.5rem] p-8 shadow-2xl overflow-y-auto max-h-[90vh]`}>
            <h2 className="text-2xl font-black mb-6">إضافة سائق جديد</h2>
            <DriverForm darkMode={settings.darkMode} onSubmit={(d) => {
              const nD = { ...d, id: Date.now().toString(), shifts: JSON.parse(JSON.stringify(DEFAULT_SHIFTS)) };
              setDrivers(prev => [...prev, nD]); saveDriver(nD); setCurrentDriverId(nD.id); setIsDriverModalOpen(false);
            }} onCancel={() => setIsDriverModalOpen(false)} />
          </div>
        </div>
      )}

      {isNoteModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
           <div className={`${settings.darkMode ? 'bg-slate-900' : 'bg-white'} w-full max-w-md rounded-[2rem] p-8 shadow-2xl`}>
              <div className="flex justify-between items-center mb-6"><h2 className="text-xl font-black">إضافة ملاحظة</h2><button onClick={() => setIsNoteModalOpen(false)}><X /></button></div>
              <textarea autoFocus value={newNoteText} onChange={(e) => setNewNoteText(e.target.value)} className={`w-full h-32 ${settings.darkMode ? 'bg-slate-800' : 'bg-slate-50'} border rounded-2xl p-4 font-black outline-none`} />
              <button onClick={addNote} className="w-full bg-amber-500 text-white py-4 rounded-2xl font-black mt-4">حفظ</button>
           </div>
        </div>
      )}

      {isDeductionModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
           <div className={`${settings.darkMode ? 'bg-slate-900' : 'bg-white'} w-full max-w-md rounded-[2rem] p-8 shadow-2xl`}>
              <div className="flex justify-between items-center mb-6"><h2 className="text-xl font-black">تسجيل خصم</h2><button onClick={() => setIsDeductionModalOpen(false)}><X /></button></div>
              <form onSubmit={(e) => { e.preventDefault(); const f = e.target as any; addDeduction(Number(toEnglishDigits(f.amount.value)), f.reason.value); }}>
                <input name="amount" type="text" inputMode="numeric" placeholder="المبلغ" className={`w-full ${settings.darkMode ? 'bg-slate-800' : 'bg-slate-50'} border rounded-2xl p-4 font-black mb-4 outline-none`} required />
                <input name="reason" type="text" placeholder="السبب" className={`w-full ${settings.darkMode ? 'bg-slate-800' : 'bg-slate-50'} border rounded-2xl p-4 font-black mb-4 outline-none`} required />
                <button type="submit" className="w-full bg-rose-600 text-white py-4 rounded-2xl font-black">تأكيد الخصم</button>
              </form>
           </div>
        </div>
      )}

      {isExtraWorkModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
           <div className={`${settings.darkMode ? 'bg-slate-900' : 'bg-white'} w-full max-w-md rounded-[2rem] p-8 shadow-2xl`}>
              <div className="flex justify-between items-center mb-6"><h2 className="text-xl font-black">إضافة شغل إضافي</h2><button onClick={() => setIsExtraWorkModalOpen(false)}><X /></button></div>
              <form onSubmit={(e) => { e.preventDefault(); const f = e.target as any; addExtraWork(Number(toEnglishDigits(f.amount.value)), f.reason.value); }}>
                <input name="amount" type="text" inputMode="numeric" placeholder="المبلغ" className={`w-full ${settings.darkMode ? 'bg-slate-800' : 'bg-slate-50'} border rounded-2xl p-4 font-black mb-4 outline-none`} required />
                <input name="reason" type="text" placeholder="السبب" className={`w-full ${settings.darkMode ? 'bg-slate-800' : 'bg-slate-50'} border rounded-2xl p-4 font-black mb-4 outline-none`} required />
                <button type="submit" className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-black">إضافة</button>
              </form>
           </div>
        </div>
      )}

      <ConfirmDialog isOpen={confirmDialog.isOpen} title={confirmDialog.title} message={confirmDialog.message} onConfirm={confirmDialog.onConfirm} onCancel={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))} />
    </div>
  );
};

export default App;
