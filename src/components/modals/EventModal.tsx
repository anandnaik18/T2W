import React, { useState } from 'react';
import { X, Calendar as CalendarIcon, Clock, User, Briefcase, Zap, Building2, Users, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../../firebase';
import { CalendarEvent } from '../../types';

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function EventModal({ isOpen, onClose }: EventModalProps) {
  const [newEvent, setNewEvent] = useState({
    title: '',
    candidate: '',
    client: '',
    contact: '',
    recruiter: '',
    time: '10:00',
    type: 'Interview' as CalendarEvent['type'],
    date: new Date().toISOString().split('T')[0]
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await addDoc(collection(db, 'calendar_events'), {
        ...newEvent,
        createdAt: new Date().toISOString()
      });
      onClose();
      setNewEvent({
        title: '',
        candidate: '',
        client: '',
        contact: '',
        recruiter: '',
        time: '10:00',
        type: 'Interview',
        date: new Date().toISOString().split('T')[0]
      });
    } catch (error) {
      console.error("Error adding event:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="bg-paper rounded-[32px] border border-line shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="p-8 border-b border-line bg-surface/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-accent/10 text-accent rounded-2xl flex items-center justify-center shadow-lg shadow-accent/5">
                  <CalendarIcon size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-xl text-ink tracking-tight">Schedule Event</h3>
                  <p className="text-[10px] text-muted font-bold tracking-tight uppercase opacity-70">New Recruitment Activity</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2.5 hover:bg-surface rounded-2xl transition-all text-muted hover:text-ink">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-black text-muted tracking-widest uppercase mb-2 block ml-1">Event Title</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-accent transition-colors">
                      <Zap size={18} />
                    </div>
                    <input 
                      required
                      type="text" 
                      value={newEvent.title}
                      onChange={e => setNewEvent({...newEvent, title: e.target.value})}
                      placeholder="e.g. Technical Interview"
                      className="w-full bg-surface border border-line rounded-2xl py-3.5 pl-12 pr-4 text-sm font-medium outline-none focus:ring-4 focus:ring-accent/10 focus:border-accent transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-muted tracking-widest uppercase mb-2 block ml-1">Candidate Name</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-accent transition-colors">
                      <User size={18} />
                    </div>
                    <input 
                      required
                      type="text" 
                      value={newEvent.candidate}
                      onChange={e => setNewEvent({...newEvent, candidate: e.target.value})}
                      placeholder="e.g. John Doe"
                      className="w-full bg-surface border border-line rounded-2xl py-3.5 pl-12 pr-4 text-sm font-medium outline-none focus:ring-4 focus:ring-accent/10 focus:border-accent transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-muted tracking-widest uppercase mb-2 block ml-1">Client</label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-accent transition-colors">
                        <Building2 size={18} />
                      </div>
                      <input 
                        type="text" 
                        value={newEvent.client}
                        onChange={e => setNewEvent({...newEvent, client: e.target.value})}
                        placeholder="e.g. TechCorp"
                        className="w-full bg-surface border border-line rounded-2xl py-3.5 pl-12 pr-4 text-sm font-medium outline-none focus:ring-4 focus:ring-accent/10 focus:border-accent transition-all"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-muted tracking-widest uppercase mb-2 block ml-1">Candidate Contact</label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-accent transition-colors">
                        <Users size={18} />
                      </div>
                      <input 
                        type="text" 
                        value={newEvent.contact}
                        onChange={e => setNewEvent({...newEvent, contact: e.target.value})}
                        placeholder="e.g. +1 234 567 890"
                        className="w-full bg-surface border border-line rounded-2xl py-3.5 pl-12 pr-4 text-sm font-medium outline-none focus:ring-4 focus:ring-accent/10 focus:border-accent transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-muted tracking-widest uppercase mb-2 block ml-1">Date</label>
                    <input 
                      required
                      type="date" 
                      value={newEvent.date}
                      onChange={e => setNewEvent({...newEvent, date: e.target.value})}
                      className="w-full bg-surface border border-line rounded-2xl py-3.5 px-4 text-sm font-medium outline-none focus:ring-4 focus:ring-accent/10 focus:border-accent transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-muted tracking-widest uppercase mb-2 block ml-1">Time</label>
                    <input 
                      required
                      type="time" 
                      value={newEvent.time}
                      onChange={e => setNewEvent({...newEvent, time: e.target.value})}
                      className="w-full bg-surface border border-line rounded-2xl py-3.5 px-4 text-sm font-medium outline-none focus:ring-4 focus:ring-accent/10 focus:border-accent transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-muted tracking-widest uppercase mb-2 block ml-1">Recruiter</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-accent transition-colors">
                      <ShieldCheck size={18} />
                    </div>
                    <input 
                      type="text" 
                      value={newEvent.recruiter}
                      onChange={e => setNewEvent({...newEvent, recruiter: e.target.value})}
                      placeholder="e.g. Alex Johnson"
                      className="w-full bg-surface border border-line rounded-2xl py-3.5 pl-12 pr-4 text-sm font-medium outline-none focus:ring-4 focus:ring-accent/10 focus:border-accent transition-all"
                    />
                  </div>
                </div>
              </div>

              <button 
                type="submit"
                disabled={loading}
                className="w-full bg-accent text-white py-4 rounded-[20px] font-bold text-sm hover:bg-accent/90 transition-all shadow-xl shadow-accent/20 mt-4 disabled:opacity-50 active:scale-[0.98]"
              >
                {loading ? 'Scheduling...' : 'Confirm Schedule'}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
