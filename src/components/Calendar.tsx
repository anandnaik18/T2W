import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, User, Plus, X, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, onSnapshot, addDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { CalendarEvent } from '../types';

export default function Calendar({ onViewFull }: { onViewFull?: () => void }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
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

  useEffect(() => {
    const path = 'calendar_events';
    const q = query(collection(db, path), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const eventData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as CalendarEvent[];
      setEvents(eventData);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    });
    return () => unsubscribe();
  }, []);

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'calendar_events'), {
        ...newEvent,
        createdAt: new Date().toISOString()
      });
      setShowAddModal(false);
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
    }
  };

  const handleDeleteEvent = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'calendar_events', id));
    } catch (error) {
      console.error("Error deleting event:", error);
    }
  };

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
  
  const monthNames = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const days = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(<div key={`empty-${i}`} className="h-24 border-b border-r border-line/30" />);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = new Date(currentDate.getFullYear(), currentDate.getMonth(), d).toISOString().split('T')[0];
    const dayEvents = events.filter(e => e.date === dateStr);
    const isToday = d === new Date().getDate() && currentDate.getMonth() === new Date().getMonth();

    days.push(
      <div key={d} className={`h-24 border-b border-r border-line/30 p-2 transition-colors hover:bg-surface/30 ${isToday ? 'bg-accent/5' : ''}`}>
        <div className="flex justify-between items-start">
          <span className={`text-xs font-bold ${isToday ? 'text-accent bg-accent/10 w-6 h-6 flex items-center justify-center rounded-full' : 'text-muted'}`}>
            {d}
          </span>
        </div>
        <div className="mt-1 space-y-1 overflow-y-auto max-h-[60px] custom-scrollbar">
          {dayEvents.map(event => (
            <div 
              key={event.id} 
              className={`text-[8px] p-1 rounded border truncate font-bold tracking-tight relative group/event ${
                event.type === 'Interview' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' :
                event.type === 'Screening' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
              }`}
            >
              {event.time} - {event.candidate}
              <button 
                onClick={() => handleDeleteEvent(event.id)}
                className="absolute right-0 top-0 opacity-0 group-hover/event:opacity-100 bg-red-500 text-white p-0.5 rounded-bl"
              >
                <X size={8} />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const todayEvents = events.filter(e => e.date === todayStr);

  return (
    <div className="bg-paper rounded-3xl border border-line shadow-sm overflow-hidden flex flex-col h-full relative">
      <div className="p-6 border-b border-line bg-surface/20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-accent/10 text-accent rounded-xl flex items-center justify-center">
            <CalendarIcon size={20} />
          </div>
          <div>
            <h3 className="font-bold text-lg text-ink">{monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}</h3>
            <p className="text-[10px] text-muted font-bold tracking-tight uppercase opacity-70">Recruitment Schedule</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {onViewFull && (
            <button 
              onClick={onViewFull}
              className="text-[10px] font-black text-accent tracking-widest uppercase hover:underline"
            >
              View Full
            </button>
          )}
          <button 
            onClick={() => setShowAddModal(true)}
            className="bg-accent text-white px-4 py-2 rounded-xl font-bold text-xs hover:bg-accent/90 transition-all flex items-center gap-2 shadow-lg shadow-accent/20"
          >
            <Plus size={14} />
            <span>Add Event</span>
          </button>
          <div className="flex items-center gap-2">
            <button onClick={prevMonth} className="p-2 hover:bg-surface rounded-lg transition-colors text-muted">
              <ChevronLeft size={18} />
            </button>
            <button onClick={nextMonth} className="p-2 hover:bg-surface rounded-lg transition-colors text-muted">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-7 bg-surface/10 border-b border-line">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="py-2 text-center text-[10px] font-black text-muted tracking-widest uppercase border-r border-line/30">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 flex-1 overflow-y-auto custom-scrollbar">
        {days}
      </div>

      <div className="p-4 bg-surface/10 border-t border-line">
        <h4 className="text-[10px] font-black text-muted tracking-widest uppercase mb-3">Upcoming Today</h4>
        <div className="space-y-2">
          {todayEvents.length === 0 ? (
            <p className="text-[10px] text-muted italic p-4 text-center">No events scheduled for today.</p>
          ) : (
            todayEvents.map(event => (
              <div key={event.id} className="flex items-center justify-between p-3 bg-paper border border-line rounded-xl hover:border-accent/30 transition-all cursor-pointer group">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    event.type === 'Interview' ? 'bg-blue-500/10 text-blue-500' : 'bg-amber-500/10 text-amber-500'
                  }`}>
                    <Clock size={14} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-ink group-hover:text-accent transition-colors">{event.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <User size={10} className="text-muted" />
                      <span className="text-[10px] font-medium text-muted">{event.candidate}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xs font-bold text-ink">{event.time}</p>
                    <p className="text-[10px] font-medium text-muted">{event.type}</p>
                  </div>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleDeleteEvent(event.id); }}
                    className="p-2 text-muted hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add Event Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-paper rounded-3xl border border-line shadow-2xl w-full max-w-md overflow-hidden"
            >
              <div className="p-6 border-b border-line bg-surface/20 flex items-center justify-between">
                <h3 className="font-bold text-lg text-ink">Schedule Event</h3>
                <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-surface rounded-xl transition-colors">
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleAddEvent} className="p-6 space-y-4">
                <div>
                  <label className="text-[10px] font-black text-muted tracking-widest uppercase mb-1.5 block">Event Title</label>
                  <input 
                    required
                    type="text" 
                    value={newEvent.title}
                    onChange={e => setNewEvent({...newEvent, title: e.target.value})}
                    placeholder="e.g. Technical Interview"
                    className="w-full bg-surface border border-line rounded-xl py-2.5 px-4 text-sm font-medium outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-muted tracking-widest uppercase mb-1.5 block">Candidate Name</label>
                  <input 
                    required
                    type="text" 
                    value={newEvent.candidate}
                    onChange={e => setNewEvent({...newEvent, candidate: e.target.value})}
                    placeholder="e.g. John Doe"
                    className="w-full bg-surface border border-line rounded-xl py-2.5 px-4 text-sm font-medium outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-muted tracking-widest uppercase mb-1.5 block">Client</label>
                    <input 
                      type="text" 
                      value={newEvent.client}
                      onChange={e => setNewEvent({...newEvent, client: e.target.value})}
                      placeholder="e.g. TechCorp"
                      className="w-full bg-surface border border-line rounded-xl py-2.5 px-4 text-sm font-medium outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-muted tracking-widest uppercase mb-1.5 block">Candidate Contact</label>
                    <input 
                      type="text" 
                      value={newEvent.contact}
                      onChange={e => setNewEvent({...newEvent, contact: e.target.value})}
                      placeholder="e.g. +1 234 567 890"
                      className="w-full bg-surface border border-line rounded-xl py-2.5 px-4 text-sm font-medium outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-muted tracking-widest uppercase mb-1.5 block">Date</label>
                    <input 
                      required
                      type="date" 
                      value={newEvent.date}
                      onChange={e => setNewEvent({...newEvent, date: e.target.value})}
                      className="w-full bg-surface border border-line rounded-xl py-2.5 px-4 text-sm font-medium outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-muted tracking-widest uppercase mb-1.5 block">Time</label>
                    <input 
                      required
                      type="time" 
                      value={newEvent.time}
                      onChange={e => setNewEvent({...newEvent, time: e.target.value})}
                      className="w-full bg-surface border border-line rounded-xl py-2.5 px-4 text-sm font-medium outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-muted tracking-widest uppercase mb-1.5 block">Recruiter</label>
                  <input 
                    type="text" 
                    value={newEvent.recruiter}
                    onChange={e => setNewEvent({...newEvent, recruiter: e.target.value})}
                    placeholder="e.g. Alex Johnson"
                    className="w-full bg-surface border border-line rounded-xl py-2.5 px-4 text-sm font-medium outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full bg-accent text-white py-3 rounded-2xl font-bold text-sm hover:bg-accent/90 transition-all shadow-lg shadow-accent/20 mt-4"
                >
                  Confirm Schedule
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
