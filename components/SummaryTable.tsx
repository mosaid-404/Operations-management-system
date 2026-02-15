
import React from 'react';
import { Driver, ShiftRecord, Deduction, ShiftDefinition, NoteItem, ExtraWork } from '../types';
import { 
  FileSpreadsheet, MessageSquareQuote, PlusCircle, MinusCircle
} from 'lucide-react';

interface Props {
  driver: Driver;
  monthYear: string;
  records: ShiftRecord[];
  shifts: ShiftDefinition[];
  deductions: Deduction[];
  extraWorks: ExtraWork[];
  noteItems: NoteItem[];
  darkMode?: boolean;
  isReadOnly?: boolean;
}

const SummaryTable: React.FC<Props> = ({ driver, monthYear, records, shifts, deductions, extraWorks, noteItems, darkMode, isReadOnly }) => {
  const getShiftCount = (shiftId: string) => {
    return records
      .filter(r => r.shiftId === shiftId)
      .reduce((acc, r) => acc + (r.morning ? 0.5 : 0) + (r.evening ? 0.5 : 0), 0);
  };

  const shiftDetails = shifts.map(s => {
    const count = getShiftCount(s.id);
    return {
      ...s,
      count,
      total: count * s.price
    };
  });

  const shiftPayTotal = shiftDetails.reduce((acc, s) => acc + s.total, 0);
  const extraWorkTotal = extraWorks.reduce((acc, e) => acc + e.amount, 0);
  const grossPay = shiftPayTotal + extraWorkTotal;
  const totalDeductions = deductions.reduce((acc, d) => acc + d.amount, 0);
  const netPay = grossPay - totalDeductions;

  return (
    <div className="space-y-4 mt-6 max-w-4xl mx-auto">
      {/* 📄 Elegant & Muted Statement Table */}
      <div className={`${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-2xl shadow-md border overflow-hidden`}>
        {/* Subtle Header */}
        <div className={`px-5 py-3 border-b ${darkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'} flex justify-between items-center`}>
           <div className="flex items-center gap-2">
              <FileSpreadsheet size={16} className={`${darkMode ? 'text-indigo-400' : 'text-indigo-600'}`} />
              <h3 className={`text-xs font-black tracking-tight ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>بيان التصفية المالية والتشغيل</h3>
           </div>
           <div className={`text-[10px] font-black ${darkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-200 text-slate-600'} px-3 py-1 rounded-full`}>
             {monthYear}
           </div>
        </div>

        {/* Compressed Table Body */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className={`text-[10px] font-black uppercase ${darkMode ? 'bg-slate-800/40 text-slate-400 border-b border-slate-700' : 'bg-slate-50 text-slate-500 border-b border-slate-100'}`}>
                <th className="px-5 py-2.5 text-right">البند / الخدمة</th>
                <th className="px-5 py-2.5 text-center">العدد</th>
                <th className="px-5 py-2.5 text-center">الفئة</th>
                <th className="px-5 py-2.5 text-center">الإجمالي</th>
              </tr>
            </thead>
            <tbody className={`text-xs divide-y ${darkMode ? 'divide-slate-800' : 'divide-slate-100'}`}>
              {/* Shift Items */}
              {shiftDetails.map(s => (
                <tr key={s.id} className={`${darkMode ? 'hover:bg-slate-800/30' : 'hover:bg-indigo-50/30'} transition-colors`}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className={`font-black ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>{s.name}</span>
                      <span className={`text-[8px] px-1.5 py-0.5 rounded font-black ${
                        s.category === 'round' 
                          ? (darkMode ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-50 text-indigo-600') 
                          : (darkMode ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-50 text-amber-600')
                      }`}>
                        {s.category === 'round' ? 'ذهاب/ع' : 'صد/رد'}
                      </span>
                    </div>
                  </td>
                  <td className={`px-5 py-3 text-center font-black ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>{s.count}</td>
                  <td className={`px-5 py-3 text-center text-[10px] font-bold ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>{s.price.toLocaleString()}</td>
                  <td className={`px-5 py-3 text-center font-black text-lg ${darkMode ? 'text-indigo-400' : 'text-indigo-700'}`}>{s.total.toLocaleString()}</td>
                </tr>
              ))}

              {/* Extras */}
              {extraWorks.map(e => (
                <tr key={e.id} className={`${darkMode ? 'bg-emerald-500/5' : 'bg-emerald-50/30'}`}>
                  <td className="px-5 py-2 text-emerald-600 dark:text-emerald-400 font-black flex items-center gap-2 text-[10px]">
                    <PlusCircle size={12} className="opacity-70" /> إضافي: {e.reason}
                  </td>
                  <td className="px-5 py-2 text-center opacity-20">--</td>
                  <td className="px-5 py-2 text-center opacity-20">--</td>
                  <td className="px-5 py-2 text-center font-black text-emerald-600 dark:text-emerald-400">+{e.amount.toLocaleString()}</td>
                </tr>
              ))}

              {/* Deductions */}
              {deductions.map(d => (
                <tr key={d.id} className={`${darkMode ? 'bg-rose-500/5' : 'bg-rose-50/30'}`}>
                  <td className="px-5 py-2 text-rose-500 dark:text-rose-400 font-black flex items-center gap-2 text-[10px] italic">
                    <MinusCircle size={12} className="opacity-70" /> خصم: {d.reason || 'تسويه مالي'}
                  </td>
                  <td className="px-5 py-2 text-center opacity-20">--</td>
                  <td className="px-5 py-2 text-center opacity-20">--</td>
                  <td className="px-5 py-2 text-center font-black text-rose-500 dark:text-rose-400">-{d.amount.toLocaleString()}</td>
                </tr>
              ))}

              {/* Final Footer Result - Clear & Bold */}
              <tr className={`${darkMode ? 'bg-slate-800' : 'bg-slate-900'} text-white font-black`}>
                <td className="px-6 py-4 rounded-br-xl" colSpan={3}>
                  <div className="flex items-center gap-3">
                    <div className="w-1 h-6 bg-emerald-500 rounded-full" />
                    <div>
                      <span className="text-[11px] block uppercase tracking-wide text-slate-400">الصافي النهائي للاستلام</span>
                      <span className="text-[9px] font-normal opacity-40">خالص كافة الضرائب والتسويات المالية</span>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-center rounded-bl-xl">
                  <div className="flex flex-col items-center">
                    <span className="text-2xl tracking-tighter text-emerald-400 drop-shadow-sm">{netPay.toLocaleString()}</span>
                    <span className="text-[8px] opacity-40 font-bold">جنيه مصري</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 🗒️ Minimal Notes Section */}
      {noteItems.length > 0 && (
        <div className={`${darkMode ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'} border-r-4 border-amber-500 p-5 rounded-xl shadow-sm no-print`}>
           <h4 className={`font-black flex items-center gap-2 mb-2 text-[10px] uppercase tracking-widest ${darkMode ? 'text-amber-400' : 'text-amber-700'}`}>
             <MessageSquareQuote size={14} />
             ملاحظات إضافية على الصرف
           </h4>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5">
             {noteItems.map(item => (
               <div key={item.id} className="flex items-start gap-2 py-0.5 group">
                 <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                 <span className="text-[11px] font-bold leading-relaxed">{item.content}</span>
               </div>
             ))}
           </div>
        </div>
      )}
    </div>
  );
};

export default SummaryTable;
