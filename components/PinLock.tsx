
import React, { useState } from 'react';
import { Lock, User as UserIcon, Eye, EyeOff, ShieldCheck, KeyRound } from 'lucide-react';

interface Props {
  settings: { adminUsername: string; adminPassword: string; companyName?: string };
  onSuccess: (readOnly: boolean, driverCode?: string) => void;
}

const Login: React.FC<Props> = ({ settings, onSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(false);

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username === settings.adminUsername && password === settings.adminPassword) {
      onSuccess(false);
    } else {
      setError(true);
      setTimeout(() => setError(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-center p-6 text-white overflow-hidden">
      {/* Decorative Background Elements */}
      <div className="absolute top-[-10%] right-[-10%] w-[400px] h-[400px] bg-sky-500/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[300px] h-[300px] bg-indigo-500/5 blur-[100px] rounded-full" />
      
      <div className="w-full max-w-[380px] text-center relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="mb-8">
          <div className="bg-sky-500/20 p-5 rounded-3xl inline-block mb-4 border border-sky-500/20 shadow-2xl">
            <ShieldCheck size={48} className="text-sky-400" />
          </div>
          <h1 className="text-2xl font-black mb-1">{settings.companyName || 'نظام إدارة التشغيل'}</h1>
          <h2 className="text-lg font-bold text-slate-400">تسجيل دخول الإدارة</h2>
        </div>

        <form onSubmit={handleAdminLogin} className="space-y-4">
          <div className="relative">
            <UserIcon className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
            <input 
              type="text" 
              placeholder="اسم المستخدم" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={`w-full bg-slate-900 border-2 ${error ? 'border-rose-500/50' : 'border-slate-800 focus:border-sky-500'} rounded-2xl py-4 pr-12 pl-4 text-right font-bold outline-none transition-all`}
              required
            />
          </div>
          <div className="relative">
            <KeyRound className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
            <input 
              type={showPassword ? "text" : "password"} 
              placeholder="كلمة المرور" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`w-full bg-slate-900 border-2 ${error ? 'border-rose-500/50' : 'border-slate-800 focus:border-sky-500'} rounded-2xl py-4 pr-12 pl-12 text-right font-bold outline-none transition-all`}
              required
            />
            <button 
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
          
          {error && (
            <div className="text-rose-500 text-xs font-black animate-pulse py-1">خطأ في اسم المستخدم أو كلمة المرور</div>
          )}

          <button 
            type="submit" 
            className="w-full bg-sky-600 hover:bg-sky-500 text-white py-4 rounded-2xl font-black text-lg shadow-xl shadow-sky-900/20 active:scale-95 transition-all mt-4"
          >
            دخول الإدارة
          </button>
        </form>

        <div className="mt-10 pt-6 border-t border-slate-900/50">
          <p className="text-slate-600 font-bold text-[10px] uppercase tracking-widest">
            جميع الحقوق محفوظة &copy; {new Date().getFullYear()}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
