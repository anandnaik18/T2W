import React from 'react';
import { AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
}

export function AlertModal({ 
  isOpen, 
  onClose, 
  title, 
  message 
}: AlertModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div key="alert-modal-container" className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            key="alert-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
          />
          
          <motion.div
            key="alert-modal-content"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative glass-card w-full max-w-md rounded-[2.5rem] border border-line shadow-2xl overflow-hidden bg-paper"
          >
            <div className="p-8 text-center space-y-6">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center">
                <AlertCircle size={32} />
              </div>
              
              <div className="space-y-2">
                <h2 className="text-2xl font-bold tracking-tight text-ink">{title}</h2>
                <p className="text-sm text-muted font-medium leading-relaxed">{message}</p>
              </div>

              <div className="pt-4">
                <button
                  onClick={onClose}
                  className="w-full px-8 py-4 bg-accent text-white rounded-2xl font-bold text-xs tracking-widest hover:bg-accent/90 transition-all shadow-lg shadow-accent/20"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
