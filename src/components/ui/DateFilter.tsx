import React, { useState } from 'react';
import { Calendar as CalendarIcon, ChevronDown, X, RotateCcw, Check, CalendarDays, CalendarRange } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export type DateFilterValue = {
  mode: 'all' | 'range' | 'month' | 'day';
  start?: string;
  end?: string;
  month?: string;
  day?: string;
};

interface DateFilterProps {
  value: DateFilterValue;
  onChange: (value: DateFilterValue) => void;
}

export function DateFilter({ value, onChange }: DateFilterProps) {
  const [isOpen, setIsOpen] = useState(false);

  const getLabel = () => {
    if (value.mode === 'all') return 'All Dates';
    if (value.mode === 'day') return value.day || 'Select Day';
    if (value.mode === 'month') {
      if (!value.month) return 'Select Month';
      const [year, month] = value.month.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1);
      return date.toLocaleDateString('default', { month: 'long', year: 'numeric' });
    }
    if (value.mode === 'range') {
      if (value.start && value.end) return `${value.start} to ${value.end}`;
      if (value.start) return `From ${value.start}`;
      if (value.end) return `Until ${value.end}`;
      return 'Select Range';
    }
    return 'All Dates';
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 bg-paper border border-line rounded-lg py-2 px-4 text-sm font-medium focus:ring-2 focus:ring-accent/10 outline-none cursor-pointer text-ink hover:border-accent transition-colors min-w-[160px] justify-between"
      >
        <div className="flex items-center gap-2 truncate">
          <CalendarIcon size={14} className="text-accent" />
          <span className="truncate">{getLabel()}</span>
        </div>
        <ChevronDown size={14} className={`text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute left-0 mt-2 w-72 bg-paper border border-line rounded-xl shadow-xl z-50 overflow-hidden p-4 space-y-4"
            >
              <div className="flex gap-2 p-1 bg-surface rounded-lg">
                {(['all', 'day', 'month', 'range'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => onChange({ ...value, mode: m })}
                    className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${
                      value.mode === m ? 'bg-paper text-accent shadow-sm' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {value.mode === 'day' && (
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-muted uppercase">Select Day</label>
                  <div className="relative">
                    <CalendarIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                    <input
                      type="date"
                      value={value.day || ''}
                      onChange={(e) => onChange({ ...value, day: e.target.value })}
                      className="w-full bg-paper border border-line rounded-lg py-2 pl-10 pr-3 text-sm focus:ring-2 focus:ring-accent/10 outline-none text-ink transition-all hover:border-accent/30"
                    />
                  </div>
                </div>
              )}

              {value.mode === 'month' && (
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-muted uppercase">Select Month</label>
                  <div className="relative">
                    <CalendarDays size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                    <input
                      type="month"
                      value={value.month || ''}
                      onChange={(e) => onChange({ ...value, month: e.target.value })}
                      className="w-full bg-paper border border-line rounded-lg py-2 pl-10 pr-3 text-sm focus:ring-2 focus:ring-accent/10 outline-none text-ink transition-all hover:border-accent/30"
                    />
                  </div>
                </div>
              )}

              {value.mode === 'range' && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-muted uppercase">From</label>
                    <div className="relative">
                      <CalendarRange size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                      <input
                        type="date"
                        value={value.start || ''}
                        onChange={(e) => onChange({ ...value, start: e.target.value })}
                        className="w-full bg-paper border border-line rounded-lg py-2 pl-10 pr-3 text-sm focus:ring-2 focus:ring-accent/10 outline-none text-ink transition-all hover:border-accent/30"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-muted uppercase">To</label>
                    <div className="relative">
                      <CalendarRange size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                      <input
                        type="date"
                        value={value.end || ''}
                        onChange={(e) => onChange({ ...value, end: e.target.value })}
                        className="w-full bg-paper border border-line rounded-lg py-2 pl-10 pr-3 text-sm focus:ring-2 focus:ring-accent/10 outline-none text-ink transition-all hover:border-accent/30"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-line flex justify-between items-center">
                <button
                  onClick={() => {
                    onChange({ mode: 'all' });
                    setIsOpen(false);
                  }}
                  className="flex items-center gap-1.5 text-[10px] font-bold text-muted hover:text-red-500 transition-colors uppercase"
                >
                  <RotateCcw size={12} />
                  Clear
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-1.5 bg-accent text-white px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-accent/90 transition-all shadow-sm active:scale-95"
                >
                  <Check size={12} />
                  Apply
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
