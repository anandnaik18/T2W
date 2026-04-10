import React, { useState, useEffect } from 'react';
import { X, Briefcase, Target, ChevronRight, Zap, MapPin, DollarSign } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { addDoc, collection, doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Job, Client } from '../../types';
import { AlertModal } from './AlertModal';
import { useJobs } from '../../hooks/useJobs';
import { useClients } from '../../hooks/useClients';
import { getSkillColor } from '../../utils/colors';

interface JobModalProps {
  isOpen: boolean;
  onClose: () => void;
  job?: Job | null;
  initialTab?: 'general' | 'details';
  readOnly?: boolean;
}

export function JobModal({ isOpen, onClose, job, initialTab = 'general', readOnly = false }: JobModalProps) {
  const { jobs } = useJobs();
  const { clients: clientList } = useClients();
  const [activeTab, setActiveTab] = useState<'general' | 'details'>(initialTab);
  const [formData, setFormData] = useState({
    displayId: '',
    title: '',
    department: 'Engineering',
    client: '',
    clientId: '',
    location: 'Remote',
    type: 'Full-time',
    remotePolicy: 'Fully Remote' as 'Fully Remote' | 'Hybrid' | 'On-site',
    mustHaveSkills: [] as string[],
    salary: '',
    description: '',
    status: 'Open' as 'Open' | 'Closed' | 'On Hold',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [skillInput, setSkillInput] = useState('');
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
    if (job) {
      setFormData({
        displayId: job.displayId || '',
        title: job.title || '',
        department: job.department || 'Engineering',
        client: job.client || '',
        clientId: job.clientId || '',
        location: job.location || 'Remote',
        remotePolicy: job.remotePolicy || 'Fully Remote',
        mustHaveSkills: job.mustHaveSkills || [],
        type: job.type || 'Full-time',
        salary: job.salary || '',
        description: job.description || '',
        status: job.status || 'Open',
      });
    } else {
      // For new jobs, find the highest displayId and increment
      const maxId = jobs.reduce((max, j) => {
        const idNum = parseInt(j.displayId);
        return !isNaN(idNum) && idNum > max ? idNum : max;
      }, 0);
      
      setFormData({
        displayId: (maxId + 1).toString(),
        title: '',
        department: 'Engineering',
        client: '',
        clientId: '',
        location: 'Remote',
        remotePolicy: 'Fully Remote',
        mustHaveSkills: [],
        type: 'Full-time',
        salary: '',
        description: '',
        status: 'Open',
      });
    }
  }, [job, isOpen, jobs.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!formData.title || !formData.location || !formData.department || !formData.type || !formData.displayId || !formData.remotePolicy || !formData.salary) {
      setAlertMessage('Please fill in all required fields (Job Id, Title, Location, Department, Type, Remote Policy, Salary).');
      setShowAlert(true);
      setActiveTab('general');
      return;
    }
    
    setIsSubmitting(true);
    try {
      const now = new Date().toISOString();
      if (job) {
        const jobRef = doc(db, 'jobs', job.id);
        await updateDoc(jobRef, {
          ...formData,
          createdAt: job.createdAt || now,
          updatedAt: now,
        });

        // Log activity
        await addDoc(collection(db, 'activities'), {
          user: 'Guest User',
          action: 'updated',
          target: formData.title,
          jobId: formData.displayId,
          role: formData.title,
          to: formData.status,
          timestamp: now,
          color: 'bg-indigo-500'
        });
      } else {
        await addDoc(collection(db, 'jobs'), {
          ...formData,
          applicants: 0,
          createdAt: now,
          updatedAt: now,
        });

        // Log activity
        await addDoc(collection(db, 'activities'), {
          user: 'Guest User',
          action: 'posted',
          target: formData.title,
          jobId: formData.displayId,
          role: formData.title,
          to: 'Open',
          timestamp: now,
          color: 'bg-accent'
        });
      }
      onClose();
    } catch (error) {
      console.error('Job submission error:', error);
      handleFirestoreError(error, job ? OperationType.UPDATE : OperationType.CREATE, 'jobs');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddSkill = (e?: React.FormEvent | React.KeyboardEvent) => {
    if (e && 'key' in e && e.key !== 'Enter') return;
    if (e) e.preventDefault();
    
    const trimmed = skillInput.trim();
    if (trimmed && !formData.mustHaveSkills.includes(trimmed)) {
      setFormData(prev => ({
        ...prev,
        mustHaveSkills: [...prev.mustHaveSkills, trimmed]
      }));
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setFormData(prev => ({
      ...prev,
      mustHaveSkills: prev.mustHaveSkills.filter(s => s !== skill)
    }));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div key="job-modal-container" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            key="job-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
          />
          
          <motion.div
            key="job-modal-content"
            initial={{ opacity: 0, scale: 0.95, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 30 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative glass-card w-full max-w-3xl rounded-[3rem] border border-line shadow-2xl overflow-hidden flex flex-col h-[80vh]"
          >
            <div className="p-10 pb-0 bg-paper/50">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-4xl font-bold tracking-tighter text-ink">
                    {readOnly ? 'Job Description' : (job ? 'Edit Job Requisition' : 'New Job Requisition')}
                  </h2>
                </div>
                <button onClick={onClose} className="p-3 hover:bg-accent/5 rounded-2xl transition-all group">
                  <X size={24} className="text-ink group-hover:text-accent transition-colors" />
                </button>
              </div>

              {/* Tabs Navigation */}
              {!readOnly && (
                <div className="flex items-center gap-2 p-1.5 bg-surface rounded-2xl mb-8 w-fit">
                  {[
                    { id: 'general', label: 'General Info', icon: Briefcase },
                    { id: 'details', label: 'Job Details', icon: Target },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 ${
                        activeTab === tab.id 
                          ? 'bg-accent text-white shadow-lg shadow-accent/10' 
                          : 'text-muted hover:text-accent hover:bg-accent/5'
                      }`}
                    >
                      <tab.icon size={14} />
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 p-10 pt-0 overflow-y-auto bg-paper/50">
                <AnimatePresence mode="wait">
                  {activeTab === 'general' && (
                    <motion.div
                      key="general"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="space-y-8"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="space-y-2">
                          <label className="mono-label text-[10px] text-muted ml-1">Job Id (Unique)</label>
                          {readOnly ? (
                            <div className="w-full bg-surface/50 border border-line rounded-2xl px-5 py-4 font-bold text-ink">
                              {formData.displayId}
                            </div>
                          ) : (
                            <input
                              required
                              type="text"
                              placeholder="e.g. 1"
                              className="w-full bg-surface border border-line rounded-2xl px-5 py-4 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight text-ink"
                              value={formData.displayId}
                              onChange={(e) => setFormData({ ...formData, displayId: e.target.value })}
                            />
                          )}
                        </div>
                        <div className="md:col-span-2 space-y-2">
                          <label className="mono-label text-[10px] text-muted ml-1">Position title</label>
                          {readOnly ? (
                            <div className="w-full bg-surface/50 border border-line rounded-2xl px-5 py-4 font-bold text-ink">
                              {formData.title}
                            </div>
                          ) : (
                            <input
                              required
                              type="text"
                              placeholder="e.g. Principal product designer"
                              className="w-full bg-surface border border-line rounded-2xl px-5 py-4 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight text-ink"
                              value={formData.title}
                              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            />
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-2">
                            <label className="mono-label text-[10px] text-muted ml-1">Department unit</label>
                            {readOnly ? (
                              <div className="w-full bg-surface/50 border border-line rounded-2xl px-5 py-4 font-bold text-ink">
                                {formData.department}
                              </div>
                            ) : (
                              <select
                                className="w-full bg-surface border border-line rounded-2xl px-5 py-4 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight appearance-none text-ink"
                                value={formData.department}
                                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                              >
                                <option className="bg-paper text-ink">Engineering</option>
                                <option className="bg-paper text-ink">Product</option>
                                <option className="bg-paper text-ink">Design</option>
                                <option className="bg-paper text-ink">Marketing</option>
                                <option className="bg-paper text-ink">Sales</option>
                                <option className="bg-paper text-ink">Operations</option>
                              </select>
                            )}
                          </div>
                          <div className="space-y-2">
                            <label className="mono-label text-[10px] text-muted ml-1">Client</label>
                            {readOnly ? (
                              <div className="w-full bg-surface/50 border border-line rounded-2xl px-5 py-4 font-bold text-ink">
                                {formData.client || 'N/A'}
                              </div>
                            ) : (
                              <div className="relative">
                                <select
                                  className="w-full bg-surface border border-line rounded-2xl px-5 py-4 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight appearance-none text-ink"
                                  value={formData.client}
                                  onChange={(e) => {
                                    const selectedClientName = e.target.value;
                                    const selectedClient = clientList.find(c => c.name === selectedClientName);
                                    setFormData({ 
                                      ...formData, 
                                      client: selectedClientName,
                                      clientId: selectedClient?.id || ''
                                    });
                                  }}
                                >
                                  <option value="" className="bg-paper text-ink">Select client...</option>
                                  {clientList.map((client) => (
                                    <option key={client.id} value={client.name} className="bg-paper text-ink">
                                      {client.name}
                                    </option>
                                  ))}
                                </select>
                                <ChevronRight size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                              </div>
                            )}
                          </div>
                        <div className="space-y-2">
                          <label className="mono-label text-[10px] text-muted ml-1">Geographic location</label>
                          {readOnly ? (
                            <div className="w-full bg-surface/50 border border-line rounded-2xl px-5 py-4 font-bold text-ink">
                              {formData.location}
                            </div>
                          ) : (
                            <input
                              required
                              type="text"
                              placeholder="e.g. San Francisco or Remote"
                              className="w-full bg-surface border border-line rounded-2xl px-5 py-4 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight text-ink"
                              value={formData.location}
                              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                            />
                          )}
                        </div>
                        <div className="space-y-2">
                          <label className="mono-label text-[10px] text-muted ml-1">Remote Policy</label>
                          {readOnly ? (
                            <div className="w-full bg-surface/50 border border-line rounded-2xl px-5 py-4 font-bold text-ink">
                              {formData.remotePolicy}
                            </div>
                          ) : (
                            <select
                              className="w-full bg-surface border border-line rounded-2xl px-5 py-4 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight appearance-none text-ink"
                              value={formData.remotePolicy}
                              onChange={(e) => setFormData({ ...formData, remotePolicy: e.target.value as any })}
                            >
                              <option className="bg-paper text-ink">Fully Remote</option>
                              <option className="bg-paper text-ink">Hybrid</option>
                              <option className="bg-paper text-ink">On-site</option>
                            </select>
                          )}
                        </div>
                        <div className="space-y-2">
                          <label className="mono-label text-[10px] text-muted ml-1">Salary range estimate</label>
                          {readOnly ? (
                            <div className="w-full bg-surface/50 border border-line rounded-2xl px-5 py-4 font-bold text-ink flex items-center gap-2">
                              <DollarSign size={14} className="text-accent" />
                              {formData.salary || 'Not specified'}
                            </div>
                          ) : (
                            <div className="relative">
                              <input
                                required
                                type="text"
                                placeholder="e.g. $140k - $180k"
                                className="w-full bg-surface border border-line rounded-2xl px-5 py-4 pl-12 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight text-ink"
                                value={formData.salary}
                                onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
                              />
                              <DollarSign size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {(activeTab === 'details' || readOnly) && (
                    <motion.div
                      key="details"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="space-y-8"
                    >
                      {!readOnly && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-2">
                            <label className="mono-label text-[10px] text-muted ml-1">Employment type</label>
                            <select
                              className="w-full bg-surface border border-line rounded-2xl px-5 py-4 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight appearance-none text-ink"
                              value={formData.type}
                              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                            >
                              <option className="bg-paper text-ink">Full-time</option>
                              <option className="bg-paper text-ink">Contract</option>
                              <option className="bg-paper text-ink">Part-time</option>
                            </select>
                          </div>
                        </div>
                      )}

                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <label className="mono-label text-[10px] text-muted ml-1 uppercase tracking-widest opacity-50">Must Have Skills</label>
                          {readOnly && (
                            <div className="flex items-center gap-4">
                              <div className="flex items-center gap-2 px-4 py-2 bg-accent/5 rounded-xl">
                                <MapPin size={14} className="text-accent" />
                                <span className="text-[10px] font-bold text-accent uppercase tracking-tight">{formData.location}</span>
                              </div>
                              {formData.client && (
                                <div className="flex items-center gap-2 px-4 py-2 bg-indigo-500/5 rounded-xl">
                                  <Briefcase size={14} className="text-indigo-500" />
                                  <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-tight">{formData.client}</span>
                                </div>
                              )}
                              <div className="flex items-center gap-2 px-4 py-2 bg-accent/5 rounded-xl">
                                <DollarSign size={14} className="text-accent" />
                                <span className="text-[10px] font-bold text-accent uppercase tracking-tight">{formData.salary || 'N/A'}</span>
                              </div>
                            </div>
                          )}
                        </div>
                        {!readOnly && (
                          <div className="flex gap-4">
                            <div className="relative flex-1">
                              <input
                                type="text"
                                placeholder="Add a skill (e.g. React, Node.js, Figma)..."
                                className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm placeholder:text-muted/30"
                                value={skillInput}
                                onChange={(e) => setSkillInput(e.target.value)}
                                onKeyDown={handleAddSkill}
                              />
                              <Zap size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-accent" strokeWidth={3} />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleAddSkill()}
                              className="px-8 py-4 bg-ink text-paper rounded-2xl font-bold text-xs tracking-tight hover:bg-ink/90 transition-all shadow-xl shadow-ink/20"
                            >
                              Add
                            </button>
                          </div>
                        )}

                        <div className={`flex flex-wrap gap-3 min-h-[80px] p-6 bg-surface/50 rounded-[32px] shadow-inner ${readOnly ? 'bg-paper/30' : ''}`}>
                          {formData.mustHaveSkills.length === 0 ? (
                            <div className="w-full flex items-center justify-center text-muted italic text-[10px] font-bold tracking-tight opacity-30">
                              No skills listed.
                            </div>
                          ) : (
                            <AnimatePresence>
                              {formData.mustHaveSkills.map((skill) => {
                                const color = getSkillColor(skill);
                                return (
                                  <motion.div
                                    key={skill}
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.8 }}
                                    className={`flex items-center gap-2 px-4 py-2 ${color.bg} border ${color.border} rounded-xl shadow-sm group/tag`}
                                  >
                                    <span className={`text-xs font-bold ${color.text}`}>{skill}</span>
                                    {!readOnly && (
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveSkill(skill)}
                                        className={`hover:text-red-500 transition-colors ${color.text} opacity-50 hover:opacity-100`}
                                      >
                                        <X size={14} strokeWidth={3} />
                                      </button>
                                    )}
                                  </motion.div>
                                );
                              })}
                            </AnimatePresence>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="mono-label text-[10px] text-muted ml-1 uppercase tracking-widest opacity-50">Job description manifesto</label>
                        {readOnly ? (
                          <div className="w-full bg-surface/30 border border-line rounded-2xl px-6 py-6 font-medium text-ink whitespace-pre-wrap leading-relaxed min-h-[200px]">
                            {formData.description || 'No description provided.'}
                          </div>
                        ) : (
                          <textarea
                            required
                            rows={6}
                            placeholder="Define the mission and requirements..."
                            className="w-full bg-surface border border-line rounded-2xl px-5 py-4 focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all font-bold tracking-tight resize-none text-ink"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          />
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="p-10 bg-paper/50 border-t border-line flex items-center justify-between">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-8 py-4 rounded-2xl font-bold text-xs tracking-widest text-muted hover:text-accent hover:bg-accent/5 transition-all"
                >
                  {readOnly ? 'Close' : 'Cancel'}
                </button>
                <div className="flex gap-4">
                  {!readOnly && (
                    <>
                      {activeTab === 'general' ? (
                        <button
                          type="button"
                          onClick={() => setActiveTab('details')}
                          className="px-8 py-4 bg-accent text-white rounded-2xl font-bold flex items-center gap-2 hover:bg-accent/90 transition-all shadow-lg shadow-accent/10 group"
                        >
                          Next Step
                          <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
                        </button>
                      ) : (
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="px-10 py-4 bg-accent text-white rounded-2xl font-bold flex items-center gap-3 shadow-xl shadow-accent/30 hover:bg-accent/90 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 min-w-[220px] justify-center"
                        >
                          {isSubmitting ? (
                            <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                          ) : (
                            <>
                              <Zap size={20} fill="currentColor" />
                              <span className="text-xs tracking-widest">{job ? 'Update Requisition' : 'Publish Requisition'}</span>
                            </>
                          )}
                        </button>
                      )}
                    </>
                  )}
                  {readOnly && (
                    <button
                      type="button"
                      onClick={() => {
                        // Allow switching to edit mode if needed? 
                        // For now just close or maybe an edit button
                        onClose();
                      }}
                      className="px-10 py-4 bg-accent text-white rounded-2xl font-bold flex items-center gap-3 shadow-xl shadow-accent/20 hover:bg-accent/90 transition-all"
                    >
                      <Zap size={20} fill="currentColor" className="text-white" />
                      <span className="text-xs tracking-widest">Done</span>
                    </button>
                  )}
                </div>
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
