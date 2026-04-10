import React from 'react';
import { X, AlertCircle, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  type?: "danger" | "warning" | "info";
}

export function ConfirmModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title, 
  message, 
  confirmText = "Confirm", 
  type = "danger" 
}: ConfirmModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div key="confirm-modal-container" className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            key="confirm-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
          />
          
          <motion.div
            key="confirm-modal-content"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative glass-card w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden"
          >
            <div className="p-8 text-center space-y-6">
              <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center ${
                type === 'danger' ? 'bg-red-500/10 text-red-500' : 
                type === 'warning' ? 'bg-orange-500/10 text-orange-500' : 
                'bg-blue-500/10 text-blue-500'
              }`}>
                {type === 'danger' ? <Trash2 size={32} /> : <AlertCircle size={32} />}
              </div>
              
              <div className="space-y-2">
                <h2 className="text-2xl font-bold tracking-tight text-ink">{title}</h2>
                <p className="text-sm text-muted font-medium leading-relaxed">{message}</p>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  onClick={onClose}
                  className="flex-1 px-8 py-4 rounded-2xl font-bold text-xs tracking-widest text-muted hover:text-accent hover:bg-accent/5 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    onConfirm();
                    onClose();
                  }}
                  className={`flex-1 px-8 py-4 rounded-2xl font-bold text-xs tracking-widest text-paper transition-all shadow-lg ${
                    type === 'danger' ? 'bg-red-500 hover:bg-red-600 shadow-red-500/20' : 
                    type === 'warning' ? 'bg-orange-500 hover:bg-orange-600 shadow-orange-500/20' : 
                    'bg-blue-500 hover:bg-blue-600 shadow-blue-500/20'
                  }`}
                >
                  {confirmText}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
