import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check, Palette } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentColor: string;
  onColorChange: (color: string) => void;
}

const colors = [
  { name: 'Professional Blue', value: '#2C7BE5' },
  { name: 'Leoforce Green', value: '#16C172' },
  { name: 'Vibrant Purple', value: '#7C3AED' },
  { name: 'Sunset Orange', value: '#F59E0B' },
  { name: 'Deep Red', value: '#DC2626' },
  { name: 'Slate Gray', value: '#475569' },
  { name: 'Midnight Navy', value: '#1E293B' },
  { name: 'Rose Pink', value: '#E11D48' },
  { name: 'Teal Ocean', value: '#0D9488' },
  { name: 'Cyan Sky', value: '#0891B2' },
  { name: 'Rainbow', value: 'rainbow' },
];

export function SettingsModal({ isOpen, onClose, currentColor, onColorChange }: SettingsModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-lg bg-paper rounded-2xl shadow-2xl border border-line overflow-hidden"
          >
            <div className="p-6 border-b border-line flex items-center justify-between bg-surface/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
                  <Palette size={20} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-ink">Appearance Settings</h2>
                  <p className="text-xs text-muted font-medium">Customize your workspace theme</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-surface rounded-lg transition-colors text-muted hover:text-ink"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-8 space-y-8">
              <section>
                <h3 className="text-sm font-bold text-ink mb-4 flex items-center gap-2">
                  Primary Accent Color
                </h3>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                  {colors.map((color) => (
                    <button
                      key={color.value}
                      onClick={() => onColorChange(color.value)}
                      className={`group relative flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all ${
                        currentColor === color.value 
                          ? 'border-accent bg-accent/5' 
                          : 'border-transparent bg-surface hover:border-line'
                      }`}
                    >
                      <div 
                        className={`w-8 h-8 rounded-full shadow-md transition-transform group-hover:scale-110 ${
                          color.value === 'rainbow' 
                            ? 'bg-gradient-to-tr from-red-500 via-green-500 to-blue-500 animate-gradient-xy' 
                            : ''
                        }`}
                        style={color.value !== 'rainbow' ? { backgroundColor: color.value } : {}}
                      />
                      <span className="text-[9px] font-bold text-ink text-center leading-tight">
                        {color.name}
                      </span>
                      {currentColor === color.value && (
                        <div className="absolute -top-2 -right-2 w-6 h-6 bg-accent text-white rounded-full flex items-center justify-center shadow-lg animate-in zoom-in">
                          <Check size={14} strokeWidth={3} />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </section>

              <div className="bg-surface rounded-xl p-4 border border-line">
                <p className="text-xs text-muted leading-relaxed">
                  Changes are applied instantly to your current session. 
                  We recommend choosing colors that maintain high contrast for better accessibility.
                </p>
              </div>
            </div>

            <div className="p-6 bg-surface/50 border-t border-line flex justify-end">
              <button
                onClick={onClose}
                className="btn-primary"
              >
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
