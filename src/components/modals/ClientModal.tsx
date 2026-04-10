import React, { useState, useEffect } from 'react';
import { X, Briefcase, User, Mail, Phone, MapPin, Zap, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { addDoc, collection, doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Client } from '../../types';
import { AlertModal } from './AlertModal';

interface ClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  client?: Client | null;
}

export function ClientModal({ isOpen, onClose, client }: ClientModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    pocName: '',
    pocEmail: '',
    pocPhone: '',
    location: '',
    industry: '',
    status: 'Active' as 'Active' | 'Inactive' | 'Prospect',
    notes: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  useEffect(() => {
    if (client) {
      setFormData({
        name: client.name || '',
        pocName: client.pocName || '',
        pocEmail: client.pocEmail || '',
        pocPhone: client.pocPhone || '',
        location: client.location || '',
        industry: client.industry || '',
        status: client.status || 'Active',
        notes: client.notes || '',
      });
    } else {
      setFormData({
        name: '',
        pocName: '',
        pocEmail: '',
        pocPhone: '',
        location: '',
        industry: '',
        status: 'Active',
        notes: '',
      });
    }
  }, [client, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!formData.name || !formData.pocName || !formData.pocEmail || !formData.location) {
      setAlertMessage('Please fill in all required fields (Client Name, POC Name, POC Email, Location).');
      setShowAlert(true);
      return;
    }
    
    setIsSubmitting(true);
    try {
      const now = new Date().toISOString();
      if (client) {
        const clientRef = doc(db, 'clients', client.id);
        await updateDoc(clientRef, {
          ...formData,
          updatedAt: now,
        });

        // Log activity
        await addDoc(collection(db, 'activities'), {
          user: 'Guest User',
          action: 'updated',
          target: formData.name,
          timestamp: now,
          color: 'bg-indigo-500'
        });
      } else {
        await addDoc(collection(db, 'clients'), {
          ...formData,
          createdAt: now,
          updatedAt: now,
        });

        // Log activity
        await addDoc(collection(db, 'activities'), {
          user: 'Guest User',
          action: 'added',
          target: formData.name,
          timestamp: now,
          color: 'bg-accent'
        });
      }
      onClose();
    } catch (error) {
      console.error('Client submission error:', error);
      handleFirestoreError(error, client ? OperationType.UPDATE : OperationType.CREATE, 'clients');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 30 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative glass-card w-full max-w-2xl rounded-[3rem] border border-line shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="p-10 pb-6 bg-paper/50">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-4xl font-bold tracking-tighter text-ink">
                    {client ? 'Edit Client' : 'New Client'}
                  </h2>
                  <p className="text-muted text-[10px] font-bold tracking-[0.3em] mt-2 uppercase">Client Management</p>
                </div>
                <button onClick={onClose} className="p-3 hover:bg-accent/5 rounded-2xl transition-all group">
                  <X size={24} className="text-ink group-hover:text-accent transition-colors" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
              <div className="p-10 pt-0 space-y-8 overflow-y-auto max-h-[60vh]">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="mono-label text-[10px] text-muted ml-1">Client Name</label>
                    <div className="relative">
                      <input
                        required
                        type="text"
                        placeholder="e.g. Acme Corporation"
                        className="w-full bg-surface border border-line rounded-2xl px-5 py-4 pl-12 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight text-ink"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      />
                      <Briefcase size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="mono-label text-[10px] text-muted ml-1">Point of Contact Name</label>
                      <div className="relative">
                        <input
                          required
                          type="text"
                          placeholder="e.g. John Doe"
                          className="w-full bg-surface border border-line rounded-2xl px-5 py-4 pl-12 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight text-ink"
                          value={formData.pocName}
                          onChange={(e) => setFormData({ ...formData, pocName: e.target.value })}
                        />
                        <User size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="mono-label text-[10px] text-muted ml-1">Contact Email</label>
                      <div className="relative">
                        <input
                          required
                          type="email"
                          placeholder="e.g. john@acme.com"
                          className="w-full bg-surface border border-line rounded-2xl px-5 py-4 pl-12 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight text-ink"
                          value={formData.pocEmail}
                          onChange={(e) => setFormData({ ...formData, pocEmail: e.target.value })}
                        />
                        <Mail size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="mono-label text-[10px] text-muted ml-1">Contact Phone</label>
                      <div className="relative">
                        <input
                          type="tel"
                          placeholder="e.g. +1 (555) 000-0000"
                          className="w-full bg-surface border border-line rounded-2xl px-5 py-4 pl-12 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight text-ink"
                          value={formData.pocPhone}
                          onChange={(e) => setFormData({ ...formData, pocPhone: e.target.value })}
                        />
                        <Phone size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="mono-label text-[10px] text-muted ml-1">Location</label>
                      <div className="relative">
                        <input
                          required
                          type="text"
                          placeholder="e.g. New York, NY"
                          className="w-full bg-surface border border-line rounded-2xl px-5 py-4 pl-12 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight text-ink"
                          value={formData.location}
                          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        />
                        <MapPin size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="mono-label text-[10px] text-muted ml-1">Industry</label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="e.g. Technology"
                          className="w-full bg-surface border border-line rounded-2xl px-5 py-4 pl-12 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight text-ink"
                          value={formData.industry}
                          onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                        />
                        <Globe size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="mono-label text-[10px] text-muted ml-1">Status</label>
                      <select
                        className="w-full bg-surface border border-line rounded-2xl px-5 py-4 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight appearance-none text-ink"
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                      >
                        <option className="bg-paper text-ink">Active</option>
                        <option className="bg-paper text-ink">Inactive</option>
                        <option className="bg-paper text-ink">Prospect</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="mono-label text-[10px] text-muted ml-1">Notes</label>
                    <textarea
                      rows={3}
                      placeholder="Additional information about the client..."
                      className="w-full bg-surface border border-line rounded-2xl px-5 py-4 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight resize-none text-ink"
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="p-10 bg-paper/50 border-t border-line flex items-center justify-between">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-8 py-4 rounded-2xl font-bold text-xs tracking-widest text-muted hover:text-accent hover:bg-accent/5 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-10 py-4 bg-accent text-white rounded-2xl font-bold flex items-center gap-3 shadow-xl shadow-accent/30 hover:bg-accent/90 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 min-w-[200px] justify-center"
                >
                  {isSubmitting ? (
                    <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Zap size={20} fill="currentColor" />
                      <span className="text-xs tracking-widest">{client ? 'Update Client' : 'Add Client'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
      <AlertModal 
        isOpen={showAlert}
        onClose={() => setShowAlert(false)}
        title="Missing Information"
        message={alertMessage}
      />
    </AnimatePresence>
  );
}
