import React, { useState } from 'react';
import { X, User, Mail, ShieldCheck, UserPlus, Phone, Building2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { addDoc, collection, doc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { UserProfile } from '../../types';
import { useClients } from '../../hooks/useClients';

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: UserProfile | null;
}

export function UserModal({ isOpen, onClose, user: editingUser }: UserModalProps) {
  const { clients } = useClients();
  const [formData, setFormData] = useState<{
    name: string;
    email: string;
    contact: string;
    role: string;
    clientId: string;
  }>({
    name: editingUser?.name || '',
    email: editingUser?.email || '',
    contact: editingUser?.contact || '',
    role: editingUser?.role || 'recruiter',
    clientId: editingUser?.clientId || '',
  });

  React.useEffect(() => {
    if (editingUser) {
      setFormData({
        name: editingUser.name || '',
        email: editingUser.email || '',
        contact: editingUser.contact || '',
        role: editingUser.role || 'recruiter',
        clientId: editingUser.clientId || '',
      });
    } else {
      setFormData({ name: '', email: '', contact: '', role: 'recruiter', clientId: '' });
    }
  }, [editingUser]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const userRef = editingUser ? doc(db, 'users', editingUser.uid) : doc(collection(db, 'users'));
      const userUid = userRef.id;
      const now = new Date().toISOString();
      
      const activityRef = collection(db, 'activities');

      await Promise.all([
        setDoc(userRef, {
          uid: userUid,
          ...formData,
          ...(editingUser ? {} : { createdAt: now }),
          updatedAt: now,
          photoUrl: editingUser?.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userUid}`,
        }, { merge: true }),
        addDoc(activityRef, {
          user: 'Guest User',
          action: editingUser ? 'updated team member' : 'added team member',
          target: formData.name,
          to: formData.role,
          timestamp: now,
          color: editingUser ? 'bg-amber-500' : 'bg-blue-500'
        })
      ]);

      onClose();
      if (!editingUser) {
        setFormData({ name: '', email: '', contact: '', role: 'recruiter', clientId: '' });
      }
    } catch (error) {
      console.error('User operation error:', error);
      setSubmitError(`Failed to ${editingUser ? 'update' : 'add'} team member. Please try again.`);
      try {
        handleFirestoreError(error, editingUser ? OperationType.WRITE : OperationType.CREATE, 'users');
      } catch (e) {
        console.error('Logged Firestore Error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div key="user-modal-container" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            key="user-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
          />
          
          <motion.div
            key="user-modal-content"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative glass-card w-full max-w-lg rounded-[2.5rem] border border-line shadow-2xl overflow-hidden bg-paper"
          >
              <div className="p-8 border-b border-line bg-paper/50 flex items-center justify-between">
                <div>
                  <div className="mono-label text-accent mb-2">Team protocol 04</div>
                  <h2 className="text-3xl font-bold tracking-tighter text-ink">{editingUser ? 'Edit Team Member' : 'Add Team Member'}</h2>
                </div>
                <button onClick={onClose} className="p-3 hover:bg-accent/5 rounded-2xl transition-all group">
                  <X size={24} className="text-ink group-hover:text-accent transition-colors" />
                </button>
              </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-8">
              {submitError && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-600 text-xs font-bold flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  {submitError}
                </div>
              )}
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="mono-label text-[10px] text-muted ml-1">Full name identity</label>
                  <div className="relative">
                    <User className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" size={18} />
                    <input
                      required
                      type="text"
                      placeholder="e.g. Alexander Von Humboldt"
                      className="w-full bg-surface border border-line rounded-2xl pl-12 pr-5 py-4 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight text-ink"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="mono-label text-[10px] text-muted ml-1">Email comm address</label>
                  <div className="relative">
                    <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" size={18} />
                    <input
                      required
                      type="email"
                      placeholder="name@domain.com"
                      className="w-full bg-surface border border-line rounded-2xl pl-12 pr-5 py-4 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight text-ink"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="mono-label text-[10px] text-muted ml-1">Contact Number</label>
                  <div className="relative">
                    <Phone className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" size={18} />
                    <input
                      type="tel"
                      placeholder="+1 (555) 000-0000"
                      className="w-full bg-surface border border-line rounded-2xl pl-12 pr-5 py-4 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight text-ink"
                      value={formData.contact}
                      onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="mono-label text-[10px] text-muted ml-1">Access role protocol</label>
                  <div className="relative">
                    <ShieldCheck className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" size={18} />
                    <input
                      required
                      type="text"
                      placeholder="e.g. Recruiter, Manager, etc."
                      className="w-full bg-surface border border-line rounded-2xl pl-12 pr-5 py-4 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight text-ink"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="mono-label text-[10px] text-muted ml-1">Associated Client Company</label>
                  <div className="relative">
                    <Building2 className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" size={18} />
                    <select
                      className="w-full bg-surface border border-line rounded-2xl pl-12 pr-5 py-4 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight appearance-none text-ink"
                      value={formData.clientId}
                      onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                    >
                      <option value="" className="bg-paper text-muted">No Client Association</option>
                      {clients.map(client => (
                        <option key={client.id} value={client.id} className="bg-paper text-ink">
                          {client.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 px-8 py-4 rounded-2xl font-bold text-xs tracking-widest text-muted hover:text-accent hover:bg-accent/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 bg-accent text-white px-8 py-4 rounded-2xl font-bold flex items-center justify-center gap-3 shadow-lg shadow-accent/20 hover:bg-accent/90 transition-all disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        {editingUser ? <ShieldCheck size={20} /> : <UserPlus size={20} />}
                        <span className="text-xs tracking-widest">{editingUser ? 'Update Member' : 'Add Member'}</span>
                      </>
                    )}
                  </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
