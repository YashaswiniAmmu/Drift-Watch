import React from 'react';
import { C } from '../constants';

export const Spinner = ({ size = 20, color = "#007AFF" }: { size?: number, color?: string }) => (
  <div 
    className="animate-spin rounded-full border-2 border-t-transparent"
    style={{ width: size, height: size, borderColor: `${color}33`, borderTopColor: color }}
  />
);

export const Badge2 = ({ children, color = "#007AFF" }: { children: any, color?: string }) => (
  <span 
    className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest"
    style={{ backgroundColor: `${color}20`, color }}
  >
    {children}
  </span>
);

export const Card = ({ children, className = "", noPadding = false, ...props }: { children: any, className?: string, noPadding?: boolean, [key: string]: any }) => (
  <div className={`bg-[#141417] border border-[#232328] rounded-3xl overflow-hidden ${className}`} {...props}>
    <div className={noPadding ? "" : "p-6"}>
      {children}
    </div>
  </div>
);

export const Input = ({ label, ...props }: { label?: any, [key: string]: any }) => (
  <div className="space-y-2">
    {label && <label className="text-[10px] font-black text-[#8E8E93] uppercase tracking-widest ml-1">{label}</label>}
    <input 
      {...props}
      className={`w-full bg-[#1C1C1E] border border-[#2C2C2E] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF] focus:border-transparent transition-all text-white placeholder:text-[#48484A] ${props.className || ""}`}
    />
  </div>
);

export const Select2 = ({ label, options, ...props }: { label?: any, options: any[], [key: string]: any }) => (
  <div className="space-y-2">
    {label && <label className="text-[10px] font-black text-[#8E8E93] uppercase tracking-widest ml-1">{label}</label>}
    <div className="relative">
      <select 
        {...props}
        className={`w-full bg-[#1C1C1E] border border-[#2C2C2E] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF] focus:border-transparent transition-all text-white appearance-none cursor-pointer pr-10 ${props.className || ""}`}
      >
        {options.map(opt => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#8E8E93]">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
      </div>
    </div>
  </div>
);

export const Btn = ({ children, variant = 'primary', className = "", icon: Icon, loading, ...props }: { children: any, variant?: string, className?: string, icon?: any, loading?: any, [key: string]: any }) => {
  const variants: any = {
    primary: "bg-[#007AFF] text-white hover:bg-[#007AFF]ee shadow-lg shadow-[#007AFF]20",
    secondary: "bg-[#5856D6] text-white hover:bg-[#5856D6]ee shadow-lg shadow-[#5856D6]20",
    outline: "bg-transparent border border-[#2C2C2E] text-white hover:bg-[#1C1C1E]",
    ghost: "bg-transparent text-[#8E8E93] hover:text-white hover:bg-[#1C1C1E]",
    danger: "bg-[#FF3B30] text-white hover:bg-[#FF3B30]ee shadow-lg shadow-[#FF3B30]20",
    purple: "bg-[#AF52DE] text-white hover:bg-[#AF52DE]ee shadow-lg shadow-[#AF52DE]20"
  };

  return (
    <button 
      {...props}
      disabled={loading || props.disabled}
      className={`flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100 ${variants[variant] || variants.primary} ${className}`}
    >
      {loading ? <Spinner size={16} color="white" /> : (
        <>
          {Icon && <Icon size={18} />}
          {children}
        </>
      )}
    </button>
  );
};

export const Modal = ({ isOpen, onClose, title, children }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-[#141417] border border-[#232328] rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-[#232328] flex items-center justify-between bg-[#1C1C1E]">
          <h3 className="font-bold text-lg">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-[#2C2C2E] rounded-xl text-[#8E8E93] hover:text-white transition-all">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
        <div className="p-6 overflow-y-auto max-h-[80vh] custom-scrollbar">
          {children}
        </div>
      </div>
    </div>
  );
};
