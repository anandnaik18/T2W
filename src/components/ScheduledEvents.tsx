import React, { useState, useEffect } from 'react';
import { Clock, User, Calendar as CalendarIcon, Trash2, ChevronRight, AlertCircle, Building2, Users, ShieldCheck } from 'lucide-react';
import { collection, onSnapshot, query, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { CalendarEvent } from '../types';
import { motion, AnimatePresence } from 'motion/react';

export default function ScheduledEvents() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const path = 'calendar_events';
    const q = query(collection(db, path), orderBy('date', 'asc'), orderBy('time', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const eventData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as CalendarEvent[];
      
      // Filter for future events or today's events
      const today = new Date().toISOString().split('T')[0];
      const upcoming = eventData.filter(e => e.date >= today);
      
      setEvents(upcoming);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    });
    return () => unsubscribe();
  }, []);

  const handleDeleteEvent = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'calendar_events', id));
    } catch (error) {
      console.error("Error deleting event:", error);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString([], { month: 'short', day: 'numeric', weekday: 'short' });
  };

  return (
    <div className="bg-paper rounded-[32px] p-8 border border-line shadow-sm h-full flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-accent/10 text-accent rounded-2xl flex items-center justify-center shadow-lg shadow-accent/5">
            <CalendarIcon size={24} />
          </div>
          <div>
            <h3 className="font-bold text-xl text-ink tracking-tight">Scheduled Events</h3>
            <p className="text-[10px] text-muted font-bold tracking-tight uppercase opacity-70">Upcoming Recruitment Activities</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-4">
        <AnimatePresence mode="popLayout">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full py-12 text-muted">
              <div className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full animate-spin mb-4" />
              <p className="text-xs font-bold tracking-tight uppercase opacity-50">Loading Schedule...</p>
            </div>
          ) : events.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-12 text-center bg-surface/30 rounded-3xl border border-dashed border-line">
              <div className="w-12 h-12 bg-surface text-muted rounded-2xl flex items-center justify-center mb-4">
                <AlertCircle size={24} />
              </div>
              <p className="text-sm font-bold text-ink">No upcoming events</p>
              <p className="text-xs text-muted mt-1 max-w-[200px]">Your recruitment schedule is currently clear.</p>
            </div>
          ) : (
            events.map((event) => (
              <motion.div 
                key={event.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="group p-5 bg-surface/40 hover:bg-surface transition-all rounded-2xl border border-line hover:border-accent/30 relative overflow-hidden"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-sm ${
                      event.type === 'Interview' ? 'bg-blue-500/10 text-blue-500' :
                      event.type === 'Screening' ? 'bg-amber-500/10 text-amber-500' :
                      'bg-emerald-500/10 text-emerald-500'
                    }`}>
                      <Clock size={18} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-ink group-hover:text-accent transition-colors">{event.title}</h4>
                      <div className="flex items-center gap-3 mt-1">
                        <div className="flex items-center gap-1.5">
                          <User size={12} className="text-muted" />
                          <span className="text-[11px] font-bold text-muted">{event.candidate}</span>
                        </div>
                        {event.client && (
                          <>
                            <div className="w-1 h-1 rounded-full bg-line" />
                            <div className="flex items-center gap-1.5">
                              <Building2 size={12} className="text-muted" />
                              <span className="text-[11px] font-bold text-muted">{event.client}</span>
                            </div>
                          </>
                        )}
                        {event.contact && (
                          <>
                            <div className="w-1 h-1 rounded-full bg-line" />
                            <div className="flex items-center gap-1.5">
                              <Users size={12} className="text-muted" />
                              <span className="text-[11px] font-bold text-muted">{event.contact}</span>
                            </div>
                          </>
                        )}
                        {event.recruiter && (
                          <>
                            <div className="w-1 h-1 rounded-full bg-line" />
                            <div className="flex items-center gap-1.5">
                              <ShieldCheck size={12} className="text-muted" />
                              <span className="text-[11px] font-bold text-muted">{event.recruiter}</span>
                            </div>
                          </>
                        )}
                        <div className="w-1 h-1 rounded-full bg-line" />
                        <span className="text-[11px] font-bold text-accent tracking-tight">{event.type}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs font-black text-ink tracking-tight">{event.time}</p>
                      <p className="text-[10px] font-bold text-muted uppercase tracking-wider mt-0.5">{formatDate(event.date)}</p>
                    </div>
                    <button 
                      onClick={() => handleDeleteEvent(event.id)}
                      className="p-2 text-muted hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                      title="Delete Event"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
