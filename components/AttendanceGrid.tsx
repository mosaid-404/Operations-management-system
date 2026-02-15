
import React from 'react';
import { ShiftRecord, ShiftDefinition } from '../types';

interface Props {
  currentDate: Date;
  records: ShiftRecord[];
  shifts: ShiftDefinition[];
  onToggle: (date: string, shiftId: string, type: 'morning' | 'evening') => void;
  darkMode?: boolean;
  isReadOnly?: boolean;
}

const AttendanceGrid: React.FC<Props> = ({ currentDate, records, shifts, onToggle, darkMode, isReadOnly }) => {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const d = new Date(year, month, i + 1);
    const dateStr = d.toISOString().split('T')[0];
    const dayName = d.toLocaleDateString('ar-EG', { weekday: 'long' });
    return { dateStr, dayName, dayNum: i + 1 };
  });

  const getRecord = (date: string, shiftId: string) => {
    return records.find(r => r.date === date && r.shiftId === shiftId);
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead className={`${darkMode ? 'bg-slate-800 text-slate-100' : 'bg-slate-100 text-slate-900'}`}>
          <tr>
            <th className={`p-3 text-right sticky right-0 ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'} border-b z-10 min-w-[100px]`}>التاريخ</th>
            {shifts.map(s => (
              <th key={s.id} className={`p-3 text-center border-b ${darkMode ? 'border-slate-700' : 'border-slate-200'} border-r`} colSpan={2}>
                <div className={`text-xs font-bold ${darkMode ? 'text-sky-400' : 'text-sky-800'}`}>{s.name}</div>
                <div className={`text-[10px] ${darkMode ? 'text-slate-500' : 'text-slate-500'} font-normal`}>{s.price} ج.م</div>
              </th>
            ))}
          </tr>
          <tr className={`text-[10px] uppercase font-bold ${darkMode ? 'text-slate-500 bg-slate-900/50' : 'text-slate-400 bg-slate-50'}`}>
            <th className={`sticky right-0 ${darkMode ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-200'} p-1 border-b`}></th>
            {shifts.map(s => (
              <React.Fragment key={`sub-${s.id}`}>
                <th className={`border-b ${darkMode ? 'border-slate-700' : 'border-slate-200'} border-r py-1`}>
                  {s.category === 'round' ? 'ذهاب' : 'صد'}
                </th>
                <th className={`border-b ${darkMode ? 'border-slate-700' : 'border-slate-200'} py-1`}>
                  {s.category === 'round' ? 'عودة' : 'رد'}
                </th>
              </React.Fragment>
            ))}
          </tr>
        </thead>
        <tbody className={`divide-y ${darkMode ? 'divide-slate-800' : 'divide-slate-200'}`}>
          {days.map(({ dateStr, dayName, dayNum }) => {
            const isWeekend = dayName === 'الجمعة';

            return (
              <tr key={dateStr} className={`hover:bg-sky-400/10 transition-colors ${isWeekend ? (darkMode ? 'bg-rose-950/20' : 'bg-rose-50/50') : (darkMode ? 'bg-slate-900' : 'bg-white')}`}>
                <td className={`p-3 sticky right-0 text-sm whitespace-nowrap border-l ${darkMode ? 'border-slate-800' : 'border-slate-200'} font-bold ${isWeekend ? 'text-rose-500' : (darkMode ? 'text-slate-300 bg-slate-900' : 'text-slate-900 bg-white')}`}>
                  {dayName} {dayNum}
                </td>
                
                {shifts.map(s => {
                  const rec = getRecord(dateStr, s.id);
                  return (
                    <React.Fragment key={`${dateStr}-${s.id}`}>
                      <td className={`p-2 text-center border-r ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                        <input 
                          type="checkbox" 
                          disabled={isReadOnly}
                          checked={rec?.morning || false} 
                          onChange={() => onToggle(dateStr, s.id, 'morning')}
                          className={`custom-checkbox accent-sky-500 scale-110 ${isReadOnly ? 'cursor-default opacity-60' : ''}`}
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input 
                          type="checkbox" 
                          disabled={isReadOnly}
                          checked={rec?.evening || false} 
                          onChange={() => onToggle(dateStr, s.id, 'evening')}
                          className={`custom-checkbox accent-sky-500 scale-110 ${isReadOnly ? 'cursor-default opacity-60' : ''}`}
                        />
                      </td>
                    </React.Fragment>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default AttendanceGrid;
