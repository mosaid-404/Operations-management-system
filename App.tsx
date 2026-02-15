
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
  Sparkles
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { Driver, ShiftRecord, Deduction, Note, ShiftDefinition, NoteItem, AppSettings, ExtraWork } from './types';
import DriverForm from './components/DriverForm';
import AttendanceGrid from './components/AttendanceGrid';
import SummaryTable from './components/SummaryTable';
import Login from './components/PinLock';
import ConfirmDialog from './components/ConfirmDialog';

const DEFAULT_SHIFTS: ShiftDefinition[] = [{ id: 'default', name: 'وردية أساسية', price: 700, category: 'round' }];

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
  const [isAuthenticated, setIsAuthenticated] = useState(() => sessionStorage.getItem('is_auth_v3') === 'true');
  const [isReadOnly, setIsReadOnly] = useState(() => sessionStorage.getItem('is_readonly') === 'true');
  const [isGuestMode, setIsGuestMode] = useState(() => sessionStorage.getItem('is_guest') === 'true');
  
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('settings_v3');
    return saved ? JSON.parse(saved) : { adminUsername: 'admin', adminPassword: 'admin', darkMode: false, companyName: 'نظام إدارة التشغيل' };
  });

  const [drivers, setDrivers] = useState<Driver[]>(() => {
    const saved = localStorage.getItem('drivers_v3');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [currentDriverId, setCurrentDriverId] = useState<string | null>(() => {
    const saved = localStorage.getItem('last_driver_id');
    const guestId = sessionStorage.getItem('guest_driver_id');
    return guestId || saved;
  });

  const [currentDate, setCurrentDate] = useState(new Date());
  
  const [records, setRecords] = useState<ShiftRecord[]>(() => {
    const saved = localStorage.getItem('records_v3');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [deductions, setDeductions] = useState<Deduction[]>(() => {
    const saved = localStorage.getItem('deductions_v3');
    return saved ? JSON.parse(saved) : [];
  });

  const [extraWorks, setExtraWorks] = useState<ExtraWork[]>(() => {
    const saved = localStorage.getItem('extra_works_v3');
    return saved ? JSON.parse(saved) : [];
  });

  const [notes, setNotes] = useState<Note[]>(() => {
    const saved = localStorage.getItem('notes_v3');
    return saved ? JSON.parse(saved) : [];
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [selectedFactory, setSelectedFactory] = useState('all');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  
  const [isDriverModalOpen, setIsDriverModalOpen] = useState(false);
  const [isEditDriverModalOpen, setIsEditDriverModalOpen] = useState(false);
  const [isShiftManagerOpen, setIsShiftManagerOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [isDeductionModalOpen, setIsDeductionModalOpen] = useState(false);
  const [isNoteVisible, setIsNoteVisible] = useState(false);
  const [isExtraWorkModalOpen, setIsExtraWorkModalOpen] = useState(false);
  
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean; title: string; message: string; onConfirm: () => void;
  }>({ isOpen: false, title: '', message: '', onConfirm: () => {} });

  const [newNoteText, setNewNoteText] = useState('');
  const [showSaveIndicator, setShowSaveIndicator] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowSearchResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePrevMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleResetMonth = () => {
    setCurrentDate(new Date());
  };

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
        normalizeText(d.factory || '').includes(normalizedQuery) ||
        normalizeText(d.line || '').includes(normalizedQuery);
      
      const matchesFactory = selectedFactory === 'all' || d.factory === selectedFactory;
      
      return matchesSearch && matchesFactory;
    });
  }, [drivers, searchQuery, selectedFactory, isGuestMode, currentDriverId]);

  const currentDriver = useMemo(() => drivers.find(d => d.id === currentDriverId), [drivers, currentDriverId]);

  const handleNextDriver = () => {
    if (isGuestMode || filteredDrivers.length <= 1) return;
    const currentIndex = filteredDrivers.findIndex(d => d.id === currentDriverId);
    const nextIndex = (currentIndex + 1) % filteredDrivers.length;
    setCurrentDriverId(filteredDrivers[nextIndex].id);
  };

  const handlePrevDriver = () => {
    if (isGuestMode || filteredDrivers.length <= 1) return;
    const currentIndex = filteredDrivers.findIndex(d => d.id === currentDriverId);
    const prevIndex = (currentIndex - 1 + filteredDrivers.length) % filteredDrivers.length;
    setCurrentDriverId(filteredDrivers[prevIndex].id);
  };

  const handleDeleteDriver = () => {
    if (isReadOnly || !currentDriverId || !currentDriver) return;
    
    const targetId = currentDriverId;
    const targetName = currentDriver.name;

    setConfirmDialog({
      isOpen: true,
      title: 'حذف السائق؟',
      message: `هل أنت متأكد من حذف السائق "${targetName}"؟ سيتم حذف كافة سجلاته المالية والورديات ولا يمكن التراجع.`,
      onConfirm: () => {
        setDrivers(prev => prev.filter(d => d.id !== targetId));
        setRecords(prev => prev.filter(r => r.driverId !== targetId));
        setDeductions(prev => prev.filter(d => d.driverId !== targetId));
        setExtraWorks(prev => prev.filter(e => e.driverId !== targetId));
        setNotes(prev => prev.filter(n => n.driverId !== targetId));
        setCurrentDriverId(null);
        setConfirmDialog(p => ({ ...p, isOpen: false }));
      }
    });
  };

  useEffect(() => {
    if (isAuthenticated && !isReadOnly) {
      localStorage.setItem('drivers_v3', JSON.stringify(drivers));
      localStorage.setItem('records_v3', JSON.stringify(records));
      localStorage.setItem('deductions_v3', JSON.stringify(deductions));
      localStorage.setItem('extra_works_v3', JSON.stringify(extraWorks));
      localStorage.setItem('notes_v3', JSON.stringify(notes));
      localStorage.setItem('settings_v3', JSON.stringify(settings));
      if (currentDriverId) localStorage.setItem('last_driver_id', currentDriverId);
      
      setShowSaveIndicator(true);
      const timer = setTimeout(() => setShowSaveIndicator(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [drivers, records, deductions, extraWorks, notes, settings, currentDriverId, isReadOnly, isAuthenticated]);

  const monthName = currentDate.toLocaleString('ar-EG', { month: 'long', year: 'numeric' });
  const monthYearKey = `${currentDate.getFullYear()}-${(currentDate.getMonth() + 1).toString().padStart(2, '0')}`;
  
  const currentDeductions = useMemo(() => 
    deductions.filter(d => d.driverId === currentDriverId && d.monthYear === monthYearKey),
    [deductions, currentDriverId, monthYearKey]
  );

  const currentExtras = useMemo(() => 
    extraWorks.filter(e => e.driverId === currentDriverId && e.monthYear === monthYearKey),
    [extraWorks, currentDriverId, monthYearKey]
  );

  const currentNote = useMemo(() => 
    notes.find(n => n.driverId === currentDriverId && n.monthYear === monthYearKey),
    [notes, currentDriverId, monthYearKey]
  );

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
    setIsSettingsOpen(false);
    sessionStorage.removeItem('is_auth_v3');
    sessionStorage.removeItem('is_readonly');
    sessionStorage.removeItem('is_guest');
    sessionStorage.removeItem('guest_driver_id');
  };

  const addDeduction = (amount: number, reason: string) => {
    if (isReadOnly || !currentDriverId) return;
    setDeductions(prev => [...prev, { id: Date.now().toString(), driverId: currentDriverId, monthYear: monthYearKey, amount, reason }]);
    setIsDeductionModalOpen(false);
  };

  const addExtraWork = (amount: number, reason: string) => {
    if (isReadOnly || !currentDriverId) return;
    setExtraWorks(prev => [...prev, { id: Date.now().toString(), driverId: currentDriverId, monthYear: monthYearKey, amount, reason }]);
    setIsExtraWorkModalOpen(false);
  };

  const addNote = () => {
    if (isReadOnly || !currentDriverId || !newNoteText.trim()) return;
    const newItem: NoteItem = { id: Date.now().toString(), content: newNoteText.trim(), timestamp: Date.now() };
    setNotes(prev => {
      const existing = prev.find(n => n.driverId === currentDriverId && n.monthYear === monthYearKey);
      if (existing) {
        return prev.map(n => n.id === existing.id ? { ...n, items: [...n.items, newItem] } : n);
      }
      return [...prev, { id: Date.now().toString(), driverId: currentDriverId, monthYear: monthYearKey, items: [newItem] }];
    });
    setNewNoteText('');
    setIsNoteModalOpen(false);
  };

  const handleUpdateShifts = (newShifts: ShiftDefinition[]) => {
    if (isReadOnly || !currentDriverId) return;
    setDrivers(prev => prev.map(d => d.id === currentDriverId ? { ...d, shifts: newShifts } : d));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSettings(prev => ({ ...prev, logoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleShareReport = async () => {
    if (!currentDriver) return;

    const dRecords = records.filter(r => r.driverId === currentDriver.id && r.date.startsWith(monthYearKey));
    
    let shiftGross = 0;
    let shiftsText = '';
    
    currentDriver.shifts.forEach(s => {
      const count = dRecords.filter(r => r.shiftId === s.id).reduce((acc, r) => acc + (r.morning ? 0.5 : 0) + (r.evening ? 0.5 : 0), 0);
      if (count > 0) {
        const total = count * s.price;
        shiftGross += total;
        const categoryLabel = s.category === 'round' ? 'ذهاب وعودة' : 'صد رد';
        shiftsText += `• ${s.name} (${categoryLabel}): ${count} وردية × ${s.price} ج.م = ${total} ج.م\n`;
      }
    });

    const extrasTotal = currentExtras.reduce((acc, e) => acc + e.amount, 0);
    const dedTotal = currentDeductions.reduce((acc, d) => acc + d.amount, 0);
    const net = shiftGross + extrasTotal - dedTotal;

    const companyDisplayName = settings.companyName || 'نظام الإدارة';
    let text = `*📄 تقرير مالي - ${companyDisplayName}*\n`;
    text += `*السائق:* ${currentDriver.name}\n`;
    text += `*الكود:* ${currentDriver.code}\n`;
    text += `*المصنع:* ${currentDriver.factory || '---'}\n`;
    text += `*الشهر:* ${monthName}\n`;
    text += `----------------------------------\n`;
    
    if (shiftsText) {
      text += `*🗓️ تفاصيل الورديات:*\n${shiftsText}`;
    } else {
      text += `*🗓️ تفاصيل الورديات:* لا توجد ورديات مسجلة\n`;
    }
    
    if (currentExtras.length > 0) {
      text += `\n*➕ إضافات أخرى:*\n`;
      currentExtras.forEach(e => {
        text += `• ${e.reason}: ${e.amount} ج.م\n`;
      });
    }

    if (currentDeductions.length > 0) {
      text += `\n*➖ خصومات ومسحوبات:*\n`;
      currentDeductions.forEach(d => {
        text += `• ${d.reason}: ${d.amount} ج.م\n`;
      });
    }

    if (currentNote && currentNote.items.length > 0) {
      text += `\n*📝 ملاحظات:*\n`;
      currentNote.items.forEach(note => {
        text += `• ${note.content}\n`;
      });
    }

    text += `----------------------------------\n`;
    text += `💰 *إجمالي الورديات:* ${shiftGross} ج.م\n`;
    text += `💰 *إجمالي الإضافات:* ${extrasTotal} ج.م\n`;
    text += `🛑 *إجمالي الخصومات:* ${dedTotal} ج.م\n`;
    text += `----------------------------------\n`;
    text += `✅ *الصافي النهائي للدفع: ${net} ج.م*\n`;
    text += `----------------------------------\n`;
    text += `_تم توليد التقرير آلياً عبر ${companyDisplayName}_`;

    if (navigator.share) {
      try {
        await navigator.share({ title: `تقرير ${currentDriver.name} - ${monthName}`, text: text });
      } catch (e) { console.debug("Share failed", e); }
    } else {
      navigator.clipboard.writeText(text);
      alert('تم نسخ التقرير المفصل كرسالة نصية لمشاركته يدوياً');
    }
  };

  const handleExportBackup = () => {
    const fullData = {
      drivers,
      records,
      deductions,
      extraWorks,
      notes,
      settings,
      version: "3.0",
      exportDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(fullData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (imported.drivers && Array.isArray(imported.drivers)) {
          setConfirmDialog({
            isOpen: true,
            title: 'استعادة النسخة الاحتياطية؟',
            message: 'سيتم استبدال كافة البيانات الحالية بالبيانات الموجودة في الملف. هل أنت متأكد؟',
            onConfirm: () => {
              setDrivers(imported.drivers || []);
              setRecords(imported.records || []);
              setDeductions(imported.deductions || []);
              setExtraWorks(imported.extraWorks || []);
              setNotes(imported.notes || []);
              if (imported.settings) setSettings(imported.settings);
              
              setConfirmDialog(p => ({ ...p, isOpen: false }));
              alert('تمت استعادة البيانات بنجاح!');
              setIsSettingsOpen(false);
            }
          });
        } else {
          alert('ملف غير صالح أو تالف');
        }
      } catch (err) {
        alert('حدث خطأ أثناء قراءة الملف');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const exportToExcel = (monthOnly: boolean = false) => {
    const wb = XLSX.utils.book_new();
    const summaryData = drivers.map(driver => {
      const dRecords = monthOnly ? records.filter(r => r.driverId === driver.id && r.date.startsWith(monthYearKey)) : records.filter(r => r.driverId === driver.id);
      const dDeductions = monthOnly ? deductions.filter(d => d.driverId === driver.id && d.monthYear === monthYearKey) : deductions.filter(d => d.driverId === driver.id);
      const dExtras = monthOnly ? extraWorks.filter(e => e.driverId === driver.id && e.monthYear === monthYearKey) : extraWorks.filter(e => e.driverId === driver.id);

      let shiftGross = 0;
      driver.shifts.forEach(s => {
        const count = dRecords.filter(r => r.shiftId === s.id).reduce((acc, r) => acc + (r.morning ? 0.5 : 0) + (r.evening ? 0.5 : 0), 0);
        shiftGross += count * s.price;
      });

      const extrasTotal = dExtras.reduce((acc, e) => acc + e.amount, 0);
      const dedTotal = dDeductions.reduce((acc, d) => acc + d.amount, 0);
      return {
        'الاسم': driver.name,
        'الكود': driver.code,
        'المصنع': driver.factory,
        'إجمالي الورديات': shiftGross,
        'إضافات': extrasTotal,
        'خصومات': dedTotal,
        'الصافي': shiftGross + extrasTotal - dedTotal
      };
    });

    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, "ملخص مالي");
    XLSX.writeFile(wb, `${settings.companyName || 'Management-System'}-${monthOnly ? monthYearKey : 'All'}.xlsx`);
    setIsExportModalOpen(false);
  };

  if (!isAuthenticated) {
    return <Login settings={settings} onSuccess={handleAuthSuccess} />;
  }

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
        {/* Animated Header Background Pulse */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-[100px] translate-y-1/2 -translate-x-1/2" />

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
                <span className="premium-text drop-shadow-sm">{settings.companyName || 'النظام الرقمي'}</span>
              </h1>
            </div>
          </div>

          <div className="flex gap-2.5 items-center">
            {!isReadOnly && (
              <button onClick={() => setIsSettingsOpen(true)} className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/5 transition-all duration-300 active:scale-95 group">
                <Settings2 size={20} className="text-slate-400 group-hover:text-white transition-colors" />
              </button>
            )}
            
            {isGuestMode ? (
              <button onClick={handleLogout} className="bg-rose-600/10 hover:bg-rose-600 text-rose-500 hover:text-white border border-rose-600/20 h-12 px-5 rounded-2xl flex items-center gap-2 text-sm font-black transition-all duration-300 active:scale-95">
                <LogOutIcon size={18} />
                <span>خروج</span>
              </button>
            ) : (
              <button onClick={() => isReadOnly ? handleLogout() : setIsDriverModalOpen(true)} className={`${isReadOnly ? 'bg-rose-600' : 'bg-gradient-to-r from-emerald-600 to-teal-500'} h-12 px-6 rounded-2xl flex items-center gap-2 text-sm font-black shadow-lg shadow-emerald-500/10 transition-all duration-300 active:scale-95 active:shadow-none`}>
                {isReadOnly ? <LogOut size={18} /> : <UserPlus size={20} />}
                <span className="hidden sm:inline">{isReadOnly ? 'تسجيل الخروج' : 'سائق جديد'}</span>
              </button>
            )}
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
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSearchResults(true);
                  }} 
                  onFocus={() => setShowSearchResults(true)}
                  className={`w-full ${settings.darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'} border rounded-2xl pr-11 pl-4 py-3 text-sm font-bold outline-none focus:ring-2 focus:ring-sky-500 transition-all shadow-inner`} 
                />
                
                {showSearchResults && searchQuery.trim() !== '' && (
                  <div className={`absolute left-0 right-0 top-full mt-2 z-[100] max-h-80 overflow-y-auto border rounded-2xl shadow-2xl ${settings.darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'} animate-in fade-in slide-in-from-top-2 duration-200`}>
                    {filteredDrivers.length > 0 ? (
                      filteredDrivers.map(d => (
                        <button
                          key={d.id}
                          onClick={() => {
                            setCurrentDriverId(d.id);
                            setSearchQuery('');
                            setShowSearchResults(false);
                          }}
                          className={`w-full text-right p-4 flex items-center justify-between gap-4 border-b last:border-0 transition-colors ${settings.darkMode ? 'border-slate-800 hover:bg-slate-800' : 'border-slate-100 hover:bg-slate-50'}`}
                        >
                          <div className="flex flex-col items-start text-right">
                            <span className="font-black text-sm">{d.name}</span>
                            <span className="text-[10px] opacity-50 flex items-center gap-1 font-bold">
                              <Hash size={10} /> {d.code} • <Factory size={10} /> {d.factory || 'بدون مصنع'}
                            </span>
                          </div>
                          <div className={`p-1.5 rounded-lg ${currentDriverId === d.id ? 'bg-sky-500/20 text-sky-500' : 'opacity-10'}`}>
                            <Check size={16} />
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="p-8 text-center opacity-40 font-black text-sm">لا توجد نتائج مطابقة</div>
                    )}
                  </div>
                )}
              </div>
              
              <div className="flex items-center gap-2">
                <div className="relative flex-1 md:flex-none md:w-48">
                  <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <select 
                    value={selectedFactory} 
                    onChange={(e) => {
                      setSelectedFactory(e.target.value);
                      setSearchQuery('');
                    }} 
                    className={`w-full ${settings.darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'} border rounded-2xl pr-10 pl-4 py-3 text-xs font-black outline-none appearance-none shadow-inner`}
                  >
                    <option value="all">كل المصانع</option>
                    {factories.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
              </div>
            </div>
            
            <div className="flex gap-2 mt-3 items-center">
              <button 
                onClick={handlePrevDriver} 
                className={`p-3 rounded-2xl border ${settings.darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'} active:scale-95 transition-all flex items-center justify-center shadow-sm`}
                title="السابق"
              >
                <ChevronRight size={18} />
              </button>
              <select 
                value={currentDriverId || ''} 
                onChange={(e) => setCurrentDriverId(e.target.value)} 
                className={`flex-1 ${settings.darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'} border rounded-2xl px-4 py-3 text-xs font-black outline-none shadow-sm`}
              >
                <option value="">-- اختر سائق ({filteredDrivers.length}) --</option>
                {filteredDrivers.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
              </select>
              <button 
                onClick={handleNextDriver} 
                className={`p-3 rounded-2xl border ${settings.darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'} active:scale-95 transition-all flex items-center justify-center shadow-sm`}
                title="التالي"
              >
                <ChevronLeft size={18} />
              </button>
            </div>
          </div>
        )}

        {currentDriver && (
          <div className="flex items-center justify-center gap-2 no-print">
            <div className={`flex items-center gap-1 p-1 rounded-full border shadow-sm ${settings.darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <button 
                onClick={handlePrevMonth}
                className={`p-2 rounded-full transition-all active:scale-90 ${settings.darkMode ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}
                title="الشهر السابق"
              >
                <ChevronRight size={18} />
              </button>
              
              <button 
                onClick={handleResetMonth}
                className={`px-4 py-1.5 rounded-full font-black text-xs transition-all active:scale-95 flex items-center gap-2 ${settings.darkMode ? 'bg-indigo-500/10 text-indigo-400' : 'bg-indigo-50 text-indigo-700'}`}
              >
                <Calendar size={14} />
                {monthName}
              </button>

              <button 
                onClick={handleNextMonth}
                className={`p-2 rounded-full transition-all active:scale-90 ${settings.darkMode ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}
                title="الشهر التالي"
              >
                <ChevronLeft size={18} />
              </button>
            </div>
          </div>
        )}

        {currentDriver ? (
          <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-500">
            {/* Professional Receipt Header for Guest Mode */}
            {isGuestMode && (
              <div className="text-center py-6 no-print">
                <div className="inline-block p-4 bg-emerald-500/10 text-emerald-600 rounded-full mb-3">
                   <ReceiptText size={48} />
                </div>
                <h2 className="text-2xl font-black">إيصال كشف الحساب الشهري</h2>
                <p className="text-slate-500 font-bold">{monthName}</p>
              </div>
            )}

            <div className={`${settings.darkMode ? 'bg-gradient-to-br from-slate-900 to-slate-800 border-slate-800' : 'bg-gradient-to-br from-white to-slate-50 border-slate-200'} rounded-[2.5rem] p-6 border shadow-xl relative overflow-hidden`}>
              <div className="absolute top-0 left-0 w-32 h-32 bg-sky-500/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
              <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                <div className="flex flex-col gap-5 w-full">
                  <div className="flex items-center gap-5">
                    <div className={`w-16 h-16 rounded-3xl overflow-hidden border-2 ${settings.darkMode ? 'bg-slate-800 text-sky-400 border-slate-700' : 'bg-sky-100 text-sky-600 border-sky-50'} flex items-center justify-center shadow-inner`}>
                      {settings.logoUrl ? (
                         <img src={settings.logoUrl} className="w-full h-full object-cover" />
                      ) : (
                        <UserCircle size={40} />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between sm:justify-start gap-3">
                        <h2 className="text-2xl font-black tracking-tight">{currentDriver.name}</h2>
                        {!isReadOnly && (
                          <button 
                            onClick={handleDeleteDriver}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors flex items-center gap-1"
                            title="حذف السائق"
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                      <p className="text-[10px] font-black opacity-40 uppercase tracking-widest mt-1">بطاقة تعريف السائق الرسمية لدى {settings.companyName || 'الشركة'}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <div className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border ${settings.darkMode ? 'bg-slate-800/50 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700 shadow-sm'}`}>
                      <div className="p-1.5 bg-sky-500/15 text-sky-500 rounded-lg"><Hash size={14} /></div>
                      <div className="flex flex-col">
                        <span className="text-[9px] font-black opacity-50 uppercase leading-none mb-0.5">الكود</span>
                        <span className="text-sm font-black leading-none">{currentDriver.code}</span>
                      </div>
                    </div>
                    <div className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border ${settings.darkMode ? 'bg-slate-800/50 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700 shadow-sm'}`}>
                      <div className="p-1.5 bg-emerald-500/15 text-emerald-500 rounded-lg"><Factory size={14} /></div>
                      <div className="flex flex-col">
                        <span className="text-[9px] font-black opacity-50 uppercase leading-none mb-0.5">المصنع</span>
                        <span className="text-sm font-black leading-none">{currentDriver.factory || 'غير محدد'}</span>
                      </div>
                    </div>
                    <div className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border ${settings.darkMode ? 'bg-slate-800/50 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700 shadow-sm'}`}>
                      <div className="p-1.5 bg-indigo-500/15 text-indigo-500 rounded-lg"><Route size={14} /></div>
                      <div className="flex flex-col">
                        <span className="text-[9px] font-black opacity-50 uppercase leading-none mb-0.5">الخط</span>
                        <span className="text-sm font-black leading-none">{currentDriver.line || 'غير محدد'}</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {!isReadOnly && (
                  <div className="flex flex-wrap gap-2 w-full lg:w-auto mt-2 sm:mt-0">
                    <button onClick={() => setIsNoteModalOpen(true)} className={`flex-1 sm:flex-none p-2.5 min-w-[65px] rounded-2xl border-2 transition-all active:scale-90 shadow-sm flex flex-col items-center justify-center gap-1 ${settings.darkMode ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-600'}`}>
                      <MessageSquareQuote size={18} /><span className="text-[10px] font-black">ملاحظة</span>
                    </button>
                    <button onClick={() => setIsDeductionModalOpen(true)} className={`flex-1 sm:flex-none p-2.5 min-w-[65px] rounded-2xl border-2 transition-all active:scale-90 shadow-sm flex flex-col items-center justify-center gap-1 ${settings.darkMode ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-rose-50 border-rose-200 text-rose-600'}`}>
                      <MinusCircle size={18} /><span className="text-[10px] font-black">خصم</span>
                    </button>
                    <button onClick={() => setIsExtraWorkModalOpen(true)} className={`flex-1 sm:flex-none p-2.5 min-w-[65px] rounded-2xl border-2 transition-all active:scale-90 shadow-sm flex flex-col items-center justify-center gap-1 ${settings.darkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-600'}`}>
                      <Zap size={18} /><span className="text-[10px] font-black">إضافي</span>
                    </button>
                    <button onClick={() => setIsShiftManagerOpen(true)} className={`flex-1 sm:flex-none p-2.5 min-w-[65px] rounded-2xl border-2 transition-all active:scale-90 shadow-sm flex flex-col items-center justify-center gap-1 ${settings.darkMode ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400' : 'bg-indigo-50 border-indigo-200 text-indigo-600'}`}>
                      <ListTree size={18} /><span className="text-[10px] font-black">الورديات</span>
                    </button>
                    <button onClick={() => setIsEditDriverModalOpen(true)} className={`flex-1 sm:flex-none p-2.5 min-w-[65px] rounded-2xl border-2 transition-all active:scale-90 shadow-sm flex flex-col items-center justify-center gap-1 ${settings.darkMode ? 'bg-sky-500/10 border-sky-500/20 text-sky-400' : 'bg-white border-slate-200 text-slate-500'}`}>
                      <Edit size={18} /><span className="text-[10px] font-black">تعديل</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className={`${settings.darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-[2rem] shadow-xl border overflow-hidden`}>
               <div className="p-4 bg-slate-50/50 border-b flex justify-between items-center no-print">
                  <h3 className="font-black flex items-center gap-2 text-sm sm:text-base"><FileText size={18} className="text-sky-500" /> كشف الحضور اليومي - {monthName}</h3>
               </div>
               <AttendanceGrid currentDate={currentDate} records={records.filter(r => r.driverId === currentDriverId)} shifts={currentDriver.shifts} onToggle={(date, sId, type) => {
                 if (isReadOnly) return;
                 setRecords(prev => {
                   const idx = prev.findIndex(r => r.driverId === currentDriverId && r.date === date && r.shiftId === sId);
                   if (idx > -1) {
                     const upd = [...prev]; upd[idx] = { ...upd[idx], [type]: !upd[idx][type] }; return upd;
                   }
                   return [...prev, { driverId: currentDriverId!, date, shiftId: sId, morning: type === 'morning', evening: type === 'evening' }];
                 });
               }} darkMode={settings.darkMode} isReadOnly={isReadOnly} />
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
              <button onClick={() => window.print()} className="bg-slate-900 text-white py-4 rounded-2xl flex items-center justify-center gap-3 font-black transition-transform active:scale-95"><Printer size={22} /> طباعة التقرير</button>
              <button onClick={() => setIsExportModalOpen(true)} className="bg-emerald-600 text-white py-4 rounded-2xl flex items-center justify-center gap-3 font-black transition-transform active:scale-95"><FileSpreadsheet size={22} /> تصدير إكسل</button>
              <button onClick={handleShareReport} className="bg-indigo-600 text-white py-4 rounded-2xl flex items-center justify-center gap-3 font-black transition-transform active:scale-95"><Share2 size={22} /> مشاركة كصورة/نص</button>
            </div>
          </div>
        ) : (
          <div className="text-center py-32 opacity-20"><UserCircle size={64} className="mx-auto" /><p className="text-xl font-black mt-4">يرجى اختيار سائق من القائمة للبدء</p></div>
        )}
      </main>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
          <div className={`${settings.darkMode ? 'bg-slate-900' : 'bg-white'} w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl overflow-y-auto max-h-[90vh]`}>
             <div className="flex justify-between items-center mb-6"><h2 className="text-xl font-black">الإعدادات العامة</h2><button onClick={() => setIsSettingsOpen(false)}><X /></button></div>
             <div className="space-y-6">
               <div className="space-y-4 pt-2 border-t dark:border-slate-800">
                  <label className="text-[10px] font-black opacity-50 uppercase tracking-widest block mb-2">تخصيص الهوية (Branding)</label>
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold opacity-70">اسم الشركة / الجهة</label>
                      <input 
                        type="text"
                        value={settings.companyName || ''}
                        onChange={(e) => setSettings(prev => ({ ...prev, companyName: e.target.value }))}
                        placeholder="أدخل اسم شركتك"
                        className={`w-full ${settings.darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'} border rounded-xl px-4 py-2.5 font-black outline-none`}
                      />
                    </div>
                    <div className="space-y-2">
                       <label className="text-xs font-bold opacity-70">شعار الشركة (Logo)</label>
                       <div className="flex items-center gap-4">
                          <div className={`w-16 h-16 rounded-xl border-2 border-dashed ${settings.darkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'} flex items-center justify-center overflow-hidden shrink-0`}>
                            {settings.logoUrl ? (
                              <img src={settings.logoUrl} className="w-full h-full object-cover" />
                            ) : (
                              <ImageIcon className="opacity-20" size={24} />
                            )}
                          </div>
                          <button onClick={() => logoInputRef.current?.click()} className="flex-1 bg-sky-500/10 text-sky-500 border border-sky-500/20 py-3 rounded-xl font-black text-xs flex items-center justify-center gap-2">
                            <Upload size={16} /> رفع شعار جديد
                          </button>
                          <input type="file" ref={logoInputRef} onChange={handleLogoUpload} accept="image/*" className="hidden" />
                       </div>
                    </div>
                  </div>
               </div>
               
               {/* Security Section */}
               <div className="space-y-4 pt-4 border-t dark:border-slate-800">
                  <label className="text-[10px] font-black opacity-50 uppercase tracking-widest block mb-2">إعدادات الأمان (Security)</label>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold opacity-70">اسم مستخدم الإدارة</label>
                      <div className="relative">
                        <User className="absolute right-3 top-1/2 -translate-y-1/2 opacity-30" size={16} />
                        <input 
                          type="text"
                          value={settings.adminUsername}
                          onChange={(e) => setSettings(prev => ({ ...prev, adminUsername: e.target.value }))}
                          className={`w-full ${settings.darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'} border rounded-xl pr-10 pl-4 py-2.5 font-bold text-sm outline-none`}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold opacity-70">كلمة مرور الإدارة</label>
                      <div className="relative">
                        <KeyRound className="absolute right-3 top-1/2 -translate-y-1/2 opacity-30" size={16} />
                        <input 
                          type="text"
                          value={settings.adminPassword}
                          onChange={(e) => setSettings(prev => ({ ...prev, adminPassword: e.target.value }))}
                          className={`w-full ${settings.darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'} border rounded-xl pr-10 pl-4 py-2.5 font-bold text-sm outline-none`}
                        />
                      </div>
                    </div>
                  </div>
               </div>

               <div className="flex justify-between items-center pt-4 border-t dark:border-slate-800">
                 <span className="font-black text-sm">الوضع الليلي</span>
                 <button onClick={() => setSettings(p => ({ ...p, darkMode: !p.darkMode }))} className={`w-14 h-8 rounded-full transition-colors relative ${settings.darkMode ? 'bg-sky-500' : 'bg-slate-300'}`}>
                   <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${settings.darkMode ? 'right-7' : 'right-1'}`} />
                 </button>
               </div>

               {/* Backup Section */}
               <div className="pt-4 border-t dark:border-slate-800 space-y-3">
                 <label className="text-xs font-black opacity-50 block uppercase tracking-widest">النسخ الاحتياطي</label>
                 <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={handleExportBackup} 
                      className="bg-indigo-600 text-white py-4 rounded-2xl font-black flex flex-col items-center justify-center gap-1 active:scale-95 transition-all text-[10px]"
                    >
                      <DownloadCloud size={20} />
                      تصدير نسخة احتياطية
                    </button>
                    <button 
                      onClick={() => fileInputRef.current?.click()} 
                      className="bg-emerald-600 text-white py-4 rounded-2xl font-black flex flex-col items-center justify-center gap-1 active:scale-95 transition-all text-[10px]"
                    >
                      <UploadCloud size={20} />
                      استعادة نسخة احتياطية
                    </button>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleImportBackup} 
                      accept=".json" 
                      className="hidden" 
                    />
                 </div>
               </div>

               {/* Logout Button in Settings */}
               <div className="pt-6 border-t dark:border-slate-800">
                  <button 
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-rose-500/10 text-rose-500 font-black border border-rose-500/20 hover:bg-rose-500 hover:text-white transition-all active:scale-95"
                  >
                    <LogOutIcon size={18} />
                    تسجيل الخروج
                  </button>
               </div>
             </div>
             <button onClick={() => setIsSettingsOpen(false)} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black mt-8">حفظ وإغلاق</button>
          </div>
        </div>
      )}

      {/* Shift Manager Modal */}
      {isShiftManagerOpen && currentDriver && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className={`${settings.darkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'} w-full max-w-2xl rounded-[2.5rem] p-8 shadow-2xl overflow-y-auto max-h-[90vh]`}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-black flex items-center gap-2"><ListTree className="text-indigo-500" /> إدارة ورديات السائق</h2>
              <button onClick={() => setIsShiftManagerOpen(false)} className="p-2 hover:bg-slate-100 rounded-full dark:hover:bg-slate-800 transition-colors"><X /></button>
            </div>
            
            <div className="space-y-4 mb-6">
              <button 
                onClick={() => {
                  const newShift: ShiftDefinition = { 
                    id: Date.now().toString(), 
                    name: 'وردية جديدة', 
                    price: 0, 
                    category: 'round' 
                  };
                  handleUpdateShifts([...currentDriver.shifts, newShift]);
                }}
                className="w-full py-4 border-2 border-dashed border-indigo-500/30 text-indigo-500 rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-indigo-500/5 transition-all active:scale-[0.98]"
              >
                <PlusIcon size={20} /> إضافة وردية جديدة
              </button>

              <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
                {currentDriver.shifts.map((s, idx) => (
                  <div key={s.id} className={`p-4 rounded-3xl border-2 ${settings.darkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'} shadow-sm space-y-4`}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black opacity-40 uppercase tracking-widest mr-2">اسم الوردية</label>
                        <input 
                          value={s.name} 
                          onChange={(e) => {
                            const upd = [...currentDriver.shifts];
                            upd[idx] = { ...upd[idx], name: e.target.value };
                            handleUpdateShifts(upd);
                          }}
                          className={`w-full ${settings.darkMode ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'} border rounded-xl px-4 py-2.5 text-sm font-black outline-none focus:ring-2 focus:ring-indigo-500`}
                          placeholder="مثلاً: وردية الموظفين"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black opacity-40 uppercase tracking-widest mr-2">السعر (ج.م)</label>
                        <input 
                          type="text"
                          inputMode="numeric"
                          value={s.price} 
                          onChange={(e) => {
                            const val = Number(toEnglishDigits(e.target.value)) || 0;
                            const upd = [...currentDriver.shifts];
                            upd[idx] = { ...upd[idx], price: val };
                            handleUpdateShifts(upd);
                          }}
                          className={`w-full ${settings.darkMode ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'} border rounded-xl px-4 py-2.5 text-sm font-black outline-none focus:ring-2 focus:ring-indigo-500`}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className={`flex p-1 rounded-xl w-full sm:w-auto ${settings.darkMode ? 'bg-slate-900/50' : 'bg-slate-200'}`}>
                        <button 
                          onClick={() => {
                            const upd = [...currentDriver.shifts];
                            upd[idx] = { ...upd[idx], category: 'round' };
                            handleUpdateShifts(upd);
                          }}
                          className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-black transition-all ${s.category === 'round' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500'}`}
                        >
                          ذهاب وعودة
                        </button>
                        <button 
                          onClick={() => {
                            const upd = [...currentDriver.shifts];
                            upd[idx] = { ...upd[idx], category: 'return' };
                            handleUpdateShifts(upd);
                          }}
                          className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-black transition-all ${s.category === 'return' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500'}`}
                        >
                          صد رد
                        </button>
                      </div>

                      <button 
                        onClick={() => {
                          if (currentDriver.shifts.length <= 1) return;
                          handleUpdateShifts(currentDriver.shifts.filter((_, i) => i !== idx));
                        }}
                        className="p-2.5 text-rose-500 hover:bg-rose-50 rounded-xl transition-all active:scale-90 w-full sm:w-auto flex items-center justify-center gap-2 border border-rose-500/20"
                      >
                        <Trash2 size={18} />
                        <span className="sm:hidden text-xs font-black">حذف الوردية</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <button onClick={() => setIsShiftManagerOpen(false)} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black active:scale-[0.98] shadow-lg">حفظ التغييرات</button>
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
                <button type="submit" className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-black">إضافة للمستحقات</button>
              </form>
           </div>
        </div>
      )}

      {isExportModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className={`${settings.darkMode ? 'bg-slate-900' : 'bg-white'} w-full max-w-sm rounded-[2rem] p-8 shadow-2xl`}>
            <div className="flex justify-between items-center mb-6"><h2 className="text-xl font-black">تصدير إكسل</h2><button onClick={() => setIsExportModalOpen(false)}><X /></button></div>
            <div className="space-y-3">
              <button onClick={() => exportToExcel(true)} className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-black">تصدير الشهر الحالي</button>
              <button onClick={() => exportToExcel(false)} className="w-full bg-slate-800 text-white py-4 rounded-2xl font-black">تصدير كافة البيانات</button>
            </div>
          </div>
        </div>
      )}

      {isDriverModalOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
          <div className={`${settings.darkMode ? 'bg-slate-900' : 'bg-white'} w-full max-w-xl rounded-[2.5rem] p-8 shadow-2xl overflow-y-auto max-h-[90vh]`}>
            <h2 className="text-2xl font-black mb-6">إضافة سائق جديد</h2>
            <DriverForm 
              darkMode={settings.darkMode} 
              onSubmit={(d) => {
                const nD = { ...d, id: Date.now().toString(), shifts: JSON.parse(JSON.stringify(DEFAULT_SHIFTS)) };
                setDrivers(prev => [...prev, nD]); 
                setCurrentDriverId(nD.id); 
                setIsDriverModalOpen(false);
              }}
              onBulkSubmit={(newDrivers) => {
                const formatted = newDrivers.map(d => ({ 
                  ...d, 
                  id: (Date.now() + Math.random()).toString(),
                  shifts: JSON.parse(JSON.stringify(DEFAULT_SHIFTS))
                }));
                setDrivers(prev => [...prev, ...formatted]);
                if (formatted.length > 0) setCurrentDriverId(formatted[formatted.length - 1].id);
                setIsDriverModalOpen(false);
              }}
              onCancel={() => setIsDriverModalOpen(false)} 
            />
          </div>
        </div>
      )}

      {isEditDriverModalOpen && currentDriver && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
          <div className={`${settings.darkMode ? 'bg-slate-900' : 'bg-white'} w-full max-w-xl rounded-[2.5rem] p-8 shadow-2xl overflow-y-auto max-h-[90vh]`}>
            <h2 className="text-2xl font-black mb-6">تعديل بيانات السائق</h2>
            <DriverForm 
              darkMode={settings.darkMode} 
              initialData={{
                name: currentDriver.name,
                code: currentDriver.code,
                line: currentDriver.line,
                factory: currentDriver.factory
              }}
              onSubmit={(updated) => {
                setDrivers(prev => prev.map(d => d.id === currentDriverId ? { ...d, ...updated } : d));
                setIsEditDriverModalOpen(false);
              }}
              onCancel={() => setIsEditDriverModalOpen(false)} 
            />
          </div>
        </div>
      )}

      <ConfirmDialog isOpen={confirmDialog.isOpen} title={confirmDialog.title} message={confirmDialog.message} onConfirm={confirmDialog.onConfirm} onCancel={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))} />
    </div>
  );
};

export default App;
