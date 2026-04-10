import React, { useState, useRef, useEffect } from 'react';
import { X, Target, User, Award, Briefcase, Phone, Mail, DollarSign, Eye, Upload, UserPlus, ChevronRight, Zap, MapPin, Users, Search, Plus, Clock, Globe, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { addDoc, collection, doc, updateDoc, query, where, orderBy, limit, onSnapshot, increment, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Candidate, Client } from '../../types';
import { useJobs } from '../../hooks/useJobs';
import { useClients } from '../../hooks/useClients';
import { usePipelineSettings } from '../../hooks/usePipelineSettings';
import { ResumePreviewModal } from './ResumePreviewModal';
import { Timeline } from './Timeline';
import { COMMON_SKILLS } from '../../constants/skills';
import { getSkillColor } from '../../utils/colors';

interface TalentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  candidate?: Candidate | null;
  initialTab?: 'general' | 'evaluation' | 'resume';
  readOnly?: boolean;
}

export function TalentModal({ isOpen, onClose, onSuccess, candidate, initialTab = 'general', readOnly = false }: TalentModalProps) {
  const [activeTab, setActiveTab] = useState<'general' | 'evaluation' | 'resume'>(initialTab);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: '',
    currentSalary: '',
    expectedSalary: '',
    location: '',
    evaluationNotes: '',
    matchScore: 0,
    jobId: '',
    client: '',
    clientId: '',
    stage: 'Applied',
    recruiter: '',
    recruiterId: '',
    resumeUrl: '',
    noticePeriod: '',
    source: '',
    rating: 0,
    skills: [] as string[],
  });

  const [skillInput, setSkillInput] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [existingSkills, setExistingSkills] = useState<string[]>([]);
  const suggestionRef = useRef<HTMLDivElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { jobs } = useJobs();
  const { clients: clientList } = useClients();
  const { stages } = usePipelineSettings();
  const [activities, setActivities] = useState<any[]>([]);

  useEffect(() => {
    if (isOpen) {
      setSubmitError(null);
      setSubmitSuccess(false);
      setIsSubmitting(false);
      setUploadProgress(0);
      setFile(null);
      setActiveTab(initialTab);

      if (candidate) {
        setFormData({
          name: candidate.name || '',
          email: candidate.email || '',
          phone: candidate.phone || '',
          role: candidate.role || '',
          currentSalary: candidate.currentSalary || '',
          expectedSalary: candidate.expectedSalary || '',
          location: candidate.location || '',
          evaluationNotes: candidate.evaluationNotes || '',
          matchScore: candidate.matchScore || 0,
          jobId: candidate.jobId || '',
          client: candidate.client || '',
          clientId: candidate.clientId || '',
          stage: candidate.stage || 'Applied',
          recruiter: candidate.recruiter || '',
          recruiterId: candidate.recruiterId || '',
          resumeUrl: candidate.resumeUrl || '',
          noticePeriod: candidate.noticePeriod || '',
          source: candidate.source || '',
          rating: candidate.rating || 0,
          skills: candidate.skills || [],
        });

        // Fetch activities for this candidate
        const q = query(
          collection(db, 'activities'),
          where('candidateId', '==', candidate.id),
          orderBy('timestamp', 'desc'),
          limit(20)
        );
        
        const unsubscribe = onSnapshot(q, (snapshot) => {
          const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setActivities(docs);
        }, (error) => {
          console.error('Error fetching activities:', error);
        });

        return () => unsubscribe();
      } else {
        setFormData({
          name: '',
          email: '',
          phone: '',
          role: '',
          currentSalary: '',
          expectedSalary: '',
          location: '',
          evaluationNotes: '',
          matchScore: 0,
          jobId: '',
          client: '',
          clientId: '',
          stage: 'Applied',
          recruiter: 'Guest User',
          recruiterId: 'guest-user-id',
          resumeUrl: '',
          noticePeriod: '',
          source: '',
          rating: 0,
          skills: [],
        });
        setActivities([]);
      }
    }
  }, [candidate, isOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setUploadProgress(0);
    setSubmitError(null);
  };

  const handleRemoveFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFile(null);
    setUploadProgress(0);
    setFormData(prev => ({ ...prev, resumeUrl: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  useEffect(() => {
    // Fetch all existing skills from candidates for suggestions
    const unsubscribe = onSnapshot(collection(db, 'candidates'), (snapshot) => {
      const allSkills = new Set<string>();
      snapshot.docs.forEach(doc => {
        const skills = doc.data().skills as string[] || [];
        skills.forEach(skill => allSkills.add(skill));
      });
      setExistingSkills(Array.from(allSkills));
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionRef.current && !suggestionRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (skillInput.trim()) {
      const combinedSkills = Array.from(new Set([...COMMON_SKILLS, ...existingSkills]));
      const filtered = combinedSkills
        .filter(skill => 
          skill.toLowerCase().includes(skillInput.toLowerCase()) && 
          !formData.skills.includes(skill)
        )
        .slice(0, 8);
      setSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [skillInput, existingSkills, formData.skills]);

  const handleAddSkill = (e: React.KeyboardEvent | React.MouseEvent, skillOverride?: string) => {
    if ('key' in e && e.key !== 'Enter') return;
    e.preventDefault();
    
    const skillToAdd = (skillOverride || skillInput).trim();
    if (skillToAdd && !formData.skills.includes(skillToAdd)) {
      setFormData(prev => ({
        ...prev,
        skills: [...prev.skills, skillToAdd]
      }));
      setSkillInput('');
      setShowSuggestions(false);
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.filter(s => s !== skillToRemove)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    
    setSubmitError(null);

    if (!formData.name || !formData.email || !formData.role || !formData.location) {
      setSubmitError('Please fill in all required fields (Name, Email, Role, Location).');
      setActiveTab('general');
      return;
    }
    
    setIsSubmitting(true);
    try {
      let resumeUrl = formData.resumeUrl;

      if (file) {
        // Validate file size (e.g., 5MB limit)
        const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
        if (file.size > MAX_FILE_SIZE) {
          setSubmitError('File is too large. Maximum size is 5MB.');
          setIsSubmitting(false);
          return;
        }

        // Validate file type
        const allowedTypes = [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'text/plain',
          'image/jpeg',
          'image/png'
        ];
        if (!allowedTypes.includes(file.type)) {
          setSubmitError('Invalid file type. Please upload a PDF, Word document, or Image.');
          setIsSubmitting(false);
          return;
        }

        try {
          const formDataUpload = new FormData();
          formDataUpload.append('file', file);

          // Use the current origin for the proxy call
          const uploadResponse = await fetch(`${window.location.origin}/api/upload`, {
            method: 'POST',
            body: formDataUpload,
          });

          if (!uploadResponse.ok) {
            const errorData = await uploadResponse.json();
            throw new Error(errorData.error || 'Failed to upload file to server');
          }

          const { url } = await uploadResponse.json();
          resumeUrl = url;
          setUploadProgress(100);
        } catch (uploadErr) {
          setSubmitError('Failed to upload file. Please try again or use a smaller file.');
          setIsSubmitting(false);
          return;
        }
      }

      const now = new Date().toISOString();
      const candidateData = {
        ...formData,
        resumeUrl,
        updatedAt: now,
      };

      if (candidate && candidate.id) {
        const candidateRef = doc(db, 'candidates', candidate.id);
        
        // Check if jobId has changed to update applicant counts
        const oldJobId = candidate.jobId;
        const newJobId = formData.jobId;
        
        const { id, ...restCandidate } = candidate;
        const updatePayload = {
          ...restCandidate,
          ...candidateData,
          createdAt: candidate.createdAt || now,
        };
        
        console.log('Updating candidate:', candidate.id, updatePayload);
        
        const operations: Promise<any>[] = [
          updateDoc(candidateRef, updatePayload).catch(err => {
            console.error('Candidate update failed:', err);
            throw err;
          }),
          addDoc(collection(db, 'activities'), {
            user: 'Guest User',
            action: 'updated',
            target: formData.name,
            candidateId: candidate.id,
            jobId: formData.jobId,
            role: formData.role,
            to: formData.stage,
            timestamp: now,
            color: 'bg-amber-500'
          }).catch(err => {
            console.error('Activity creation failed:', err);
            throw err;
          })
        ];

        if (oldJobId !== newJobId) {
          if (oldJobId) {
            console.log('Decrementing applicants for job:', oldJobId);
            operations.push(updateDoc(doc(db, 'jobs', oldJobId), {
              applicants: increment(-1)
            }).catch(err => {
              console.error('Job decrement failed:', err);
              throw err;
            }));
          }
          if (newJobId) {
            console.log('Incrementing applicants for job:', newJobId);
            operations.push(updateDoc(doc(db, 'jobs', newJobId), {
              applicants: increment(1)
            }).catch(err => {
              console.error('Job increment failed:', err);
              throw err;
            }));
          }
        }

        await Promise.all(operations);
      } else {
        console.log('Creating new candidate:', formData.name);
        const newCandidateRef = await addDoc(collection(db, 'candidates'), {
          ...candidateData,
          recruiter: 'Guest User',
          createdAt: now,
          updatedAt: now,
        }).catch(err => {
          console.error('Candidate creation failed:', err);
          throw err;
        });

        const operations: Promise<any>[] = [
          addDoc(collection(db, 'activities'), {
            user: 'Guest User',
            action: 'ingested',
            target: formData.name,
            candidateId: newCandidateRef.id,
            jobId: formData.jobId,
            role: formData.role,
            to: formData.stage,
            timestamp: now,
            color: 'bg-indigo-500'
          }).catch(err => {
            console.error('Activity creation failed:', err);
            throw err;
          })
        ];

        if (formData.jobId) {
          console.log('Incrementing applicants for job:', formData.jobId);
          operations.push(updateDoc(doc(db, 'jobs', formData.jobId), {
            applicants: increment(1)
          }).catch(err => {
            console.error('Job increment failed:', err);
            throw err;
          }));
        }

        await Promise.all(operations);
      }
      
      setSubmitSuccess(true);
      if (onSuccess) onSuccess();
      
      // Reset local states
      setFile(null);
      setUploadProgress(0);
      
      // Close the modal
      onClose();
    } catch (error: any) {
      console.error('Submission error in catch block:', error);
      
      let errorMessage = 'Failed to save profile. Please check your connection and try again.';
      
      if (error?.message) {
        try {
          // Check if it's a JSON error from handleFirestoreError
          const parsedError = JSON.parse(error.message);
          if (parsedError.error) {
            if (parsedError.error.includes('permission-denied')) {
              errorMessage = 'Permission denied. You may not have the necessary rights to perform this action.';
            } else if (parsedError.error.includes('invalid-argument')) {
              errorMessage = 'Invalid data provided. Please check all fields and try again.';
            } else {
              errorMessage = `Error: ${parsedError.error}`;
            }
          }
        } catch (e) {
          // Not a JSON error, use the message directly if it's helpful
          if (error.message.includes('permission-denied')) {
            errorMessage = 'Permission denied. You may not have the necessary rights to perform this action.';
          } else if (error.message.includes('quota-exceeded')) {
            errorMessage = 'Storage quota exceeded. Please try again later.';
          }
        }
      }
      
      setSubmitError(errorMessage);
      
      try {
        handleFirestoreError(error, candidate ? OperationType.UPDATE : OperationType.CREATE, 'candidates');
      } catch (e) {
        console.error('Logged Firestore Error:', e);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div key="talent-modal-container" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            key="talent-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
          />
          
          <motion.div
            key="talent-modal-content"
            initial={{ opacity: 0, scale: 0.95, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 30 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative glass-card w-full max-w-6xl rounded-[2rem] border border-line shadow-2xl overflow-hidden flex flex-col h-[90vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-line bg-paper">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-accent/10 dark:bg-accent/10 text-accent rounded-xl flex items-center justify-center">
                  <UserPlus size={24} />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-ink leading-tight">{candidate ? 'Edit Talent Profile' : 'New Talent Entry'}</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[11px] font-semibold text-muted tracking-wider uppercase opacity-60">Candidate Protocol</span>
                    <div className="w-1 h-1 bg-line rounded-full" />
                    <span className="text-[11px] font-bold text-accent tracking-wider uppercase opacity-80">{formData.stage}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="bg-surface text-muted px-3 py-1 rounded-lg text-[11px] font-semibold tracking-wider uppercase opacity-60 border border-line">
                  Portal v6.0
                </div>
                <button onClick={onClose} className="p-2 hover:bg-accent/5 rounded-xl transition-all group">
                  <X size={20} className="text-muted group-hover:text-accent transition-colors" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
              {/* Tabs Navigation */}
              <div className="px-10 py-5 border-b border-line bg-surface/30 flex items-center gap-3">
                {[
                  { id: 'general', label: 'General Info', icon: User },
                  { id: 'evaluation', label: 'Evaluation', icon: Target },
                  { id: 'resume', label: 'Resume & Skills', icon: Eye },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[11px] font-semibold tracking-wide transition-all duration-200 ${
                      activeTab === tab.id 
                        ? 'bg-accent text-white shadow-lg shadow-accent/10 ring-1 ring-white/10' 
                        : 'text-muted hover:text-accent hover:bg-accent/5 border border-transparent hover:border-accent/10'
                    }`}
                  >
                    <tab.icon size={14} strokeWidth={3} />
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex-1 flex overflow-hidden">
                {/* Left Column: Form Content */}
                <div className="flex-1 overflow-y-auto p-12 border-r border-line bg-paper custom-scrollbar">
                  {submitError && (
                    <div className="p-5 mb-10 bg-red-50 border border-red-100 rounded-3xl text-red-600 text-[10px] font-bold tracking-tight flex items-center gap-4 animate-in fade-in slide-in-from-top-2">
                      <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                      {submitError}
                    </div>
                  )}

                  <AnimatePresence mode="wait">
                    {activeTab === 'general' && (
                      <motion.div
                        key="general"
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="space-y-12"
                      >
                        <div className="space-y-8">
                          <h3 className="text-[11px] font-bold text-ink tracking-widest uppercase opacity-60">Basic Information</h3>

                          <div className="grid grid-cols-2 gap-8">
                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <Target size={14} className="text-accent" strokeWidth={3} />
                                Target Job Position
                              </label>
                              <div className="flex items-center gap-4">
                                <div className="relative flex-1">
                                  <select
                                    className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink appearance-none focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm"
                                    value={formData.jobId}
                                    onChange={(e) => {
                                      const selectedJobId = e.target.value;
                                      const selectedJob = jobs.find(j => j.id === selectedJobId);
                                      setFormData({ 
                                        ...formData, 
                                        jobId: selectedJobId,
                                        client: selectedJob?.client || formData.client,
                                        clientId: selectedJob?.clientId || formData.clientId
                                      });
                                    }}
                                  >
                                    <option value="" className="bg-paper text-ink">Select active job...</option>
                                    {jobs.map((job) => (
                                      <option key={job.id} value={job.id} className="bg-paper text-ink">{job.title}</option>
                                    ))}
                                  </select>
                                  <ChevronRight size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                                </div>
                                <div className="px-5 py-2.5 bg-accent/5 text-accent border border-accent/20 border-dashed rounded-2xl text-[10px] font-bold tracking-tight shadow-sm">
                                  {formData.jobId ? 'Linked' : 'None'}
                                </div>
                              </div>
                            </div>

                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <Users size={14} className="text-accent" strokeWidth={3} />
                                Assigned Recruiter
                              </label>
                              <input
                                required
                                disabled={readOnly}
                                type="text"
                                placeholder="Recruiter Name"
                                className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm placeholder:text-muted/30 disabled:opacity-70"
                                value={formData.recruiter}
                                onChange={(e) => setFormData({ ...formData, recruiter: e.target.value })}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-8">
                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <User size={14} className="text-accent" strokeWidth={3} />
                                Full Name
                              </label>
                              <input
                                required
                                disabled={readOnly}
                                type="text"
                                placeholder="e.g. John Doe"
                                className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm placeholder:text-muted/30 disabled:opacity-70"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                              />
                            </div>
                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <Briefcase size={14} className="text-accent" strokeWidth={3} />
                                Display Role
                              </label>
                              <input
                                required
                                disabled={readOnly}
                                type="text"
                                placeholder="e.g. Senior Frontend Engineer"
                                className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm placeholder:text-muted/30 disabled:opacity-70"
                                value={formData.role}
                                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-8">
                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <Mail size={14} className="text-accent" strokeWidth={3} />
                                Professional Email
                              </label>
                              <input
                                required
                                disabled={readOnly}
                                type="email"
                                placeholder="name@company.com"
                                className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm placeholder:text-muted/30 disabled:opacity-70"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                              />
                            </div>
                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <Phone size={14} className="text-accent" strokeWidth={3} />
                                Contact Number
                              </label>
                              <input
                                disabled={readOnly}
                                type="tel"
                                placeholder="+1 (555) 000-0000"
                                className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm placeholder:text-muted/30 disabled:opacity-70"
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-8">
                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <DollarSign size={14} className="text-accent" strokeWidth={3} />
                                Current Salary
                              </label>
                              <input
                                disabled={readOnly}
                                type="text"
                                placeholder="e.g. 80,000"
                                className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm placeholder:text-muted/30 disabled:opacity-70"
                                value={formData.currentSalary}
                                onChange={(e) => setFormData({ ...formData, currentSalary: e.target.value })}
                              />
                            </div>
                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[10px] font-bold text-ink tracking-tight uppercase opacity-70">
                                <DollarSign size={14} className="text-accent" strokeWidth={3} />
                                Expected Salary
                              </label>
                              <input
                                disabled={readOnly}
                                type="text"
                                placeholder="e.g. 120,000"
                                className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm placeholder:text-muted/30 disabled:opacity-70"
                                value={formData.expectedSalary}
                                onChange={(e) => setFormData({ ...formData, expectedSalary: e.target.value })}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-8">
                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <Briefcase size={14} className="text-accent" strokeWidth={3} />
                                Client Name
                              </label>
                              <div className="relative">
                                <select
                                  disabled={readOnly}
                                  className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink appearance-none focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm disabled:opacity-70"
                                  value={formData.client}
                                  onChange={(e) => {
                                    const selectedClientName = e.target.value;
                                    const selectedClient = clientList.find(c => c.name === selectedClientName);
                                    setFormData({ 
                                      ...formData, 
                                      client: selectedClientName,
                                      clientId: selectedClient?.id || formData.clientId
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
                            </div>
                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <MapPin size={14} className="text-accent" strokeWidth={3} />
                                Current Location
                              </label>
                              <input
                                required
                                disabled={readOnly}
                                type="text"
                                placeholder="e.g. San Francisco, CA"
                                className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm placeholder:text-muted/30 disabled:opacity-70"
                                value={formData.location}
                                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-8">
                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <Zap size={14} className="text-accent" strokeWidth={3} />
                                Current Stage
                              </label>
                              <div className="relative">
                                <select
                                  disabled={readOnly}
                                  className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink appearance-none focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm disabled:opacity-70"
                                  value={formData.stage}
                                  onChange={(e) => setFormData({ ...formData, stage: e.target.value })}
                                >
                                  {stages.map((stage) => (
                                    <option key={stage} value={stage} className="bg-paper text-ink">
                                      {stage}
                                    </option>
                                  ))}
                                </select>
                                <ChevronRight size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                              </div>
                            </div>

                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <Clock size={14} className="text-accent" strokeWidth={3} />
                                Availability (Notice Period)
                              </label>
                              <div className="relative">
                                <select
                                  disabled={readOnly}
                                  className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink appearance-none focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm disabled:opacity-70"
                                  value={formData.noticePeriod}
                                  onChange={(e) => setFormData({ ...formData, noticePeriod: e.target.value })}
                                >
                                  <option value="" className="bg-paper text-ink">Select availability...</option>
                                  <option value="Immediate" className="bg-paper text-ink">Immediate</option>
                                  <option value="15 Days" className="bg-paper text-ink">15 Days</option>
                                  <option value="30 Days" className="bg-paper text-ink">30 Days</option>
                                  <option value="2 Months" className="bg-paper text-ink">2 Months</option>
                                  <option value="3 Months" className="bg-paper text-ink">3 Months</option>
                                </select>
                                <ChevronRight size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-8">
                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <Globe size={14} className="text-accent" strokeWidth={3} />
                                Candidate Source
                              </label>
                              <input
                                disabled={readOnly}
                                type="text"
                                placeholder="e.g. LinkedIn, Referral"
                                className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm placeholder:text-muted/30 disabled:opacity-70"
                                value={formData.source}
                                onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                              />
                            </div>
                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <Star size={14} className="text-accent" strokeWidth={3} />
                                Rating (1-5)
                              </label>
                              <input
                                disabled={readOnly}
                                type="number"
                                min="1"
                                max="5"
                                className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm placeholder:text-muted/30 disabled:opacity-70"
                                value={formData.rating}
                                onChange={(e) => setFormData({ ...formData, rating: parseInt(e.target.value) || 0 })}
                              />
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {activeTab === 'evaluation' && (
                      <motion.div
                        key="evaluation"
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="space-y-12"
                      >
                        <div className="space-y-8">
                          <h3 className="text-[11px] font-bold text-ink tracking-widest uppercase opacity-60">Compensation & Score</h3>
                          <div className="grid grid-cols-3 gap-8">
                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <DollarSign size={14} className="text-accent" strokeWidth={3} />
                                Current Salary
                              </label>
                              <input
                                disabled={readOnly}
                                type="text"
                                placeholder="e.g. 80000"
                                className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm placeholder:text-muted/30 disabled:opacity-70"
                                value={formData.currentSalary}
                                onChange={(e) => setFormData({ ...formData, currentSalary: e.target.value })}
                              />
                            </div>
                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <DollarSign size={14} className="text-accent" strokeWidth={3} />
                                Expected Salary
                              </label>
                              <input
                                disabled={readOnly}
                                type="text"
                                placeholder="e.g. 100000"
                                className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm placeholder:text-muted/30 disabled:opacity-70"
                                value={formData.expectedSalary}
                                onChange={(e) => setFormData({ ...formData, expectedSalary: e.target.value })}
                              />
                            </div>
                            <div className="space-y-4">
                              <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                                <Award size={14} className="text-accent" strokeWidth={3} />
                                Match Score
                              </label>
                              <input
                                disabled={readOnly}
                                type="number"
                                min="0"
                                max="100"
                                className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm placeholder:text-muted/30 disabled:opacity-70"
                                value={formData.matchScore}
                                onChange={(e) => setFormData({ ...formData, matchScore: parseInt(e.target.value) || 0 })}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="space-y-6">
                          <h3 className="text-[11px] font-bold text-ink tracking-widest uppercase opacity-60">Evaluation Notes</h3>
                          <div className="relative">
                            <textarea
                              disabled={readOnly}
                              rows={8}
                              placeholder="Internal feedback and assessment..."
                              className="w-full bg-surface border border-line rounded-[32px] px-8 py-6 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none resize-none shadow-sm placeholder:text-muted/30 disabled:opacity-70"
                              value={formData.evaluationNotes}
                              onChange={(e) => setFormData({ ...formData, evaluationNotes: e.target.value })}
                            />
                            <div className="absolute bottom-6 left-8 flex items-center gap-2 text-accent">
                              <Mail size={14} strokeWidth={3} />
                              <span className="text-[11px] font-semibold tracking-wider uppercase opacity-60">Active Assessment</span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {activeTab === 'resume' && (
                      <motion.div
                        key="resume"
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="space-y-12"
                      >
                        <div className="space-y-8">
                          <h3 className="text-[11px] font-bold text-ink tracking-widest uppercase opacity-60">Resume & Skills</h3>
                          
                          <div className="space-y-4">
                            <label className="flex items-center gap-2 text-[11px] font-semibold text-ink tracking-wider uppercase opacity-80">
                              <Eye size={14} className="text-accent" strokeWidth={3} />
                              Resume Document
                            </label>
                            
                            <div 
                              onClick={() => !isSubmitting && !readOnly && fileInputRef.current?.click()}
                              className={`flex items-center gap-6 p-6 bg-surface border border-line rounded-[32px] shadow-sm hover:border-accent/50 transition-all relative overflow-hidden ${readOnly ? 'cursor-default' : 'cursor-pointer group/upload'}`}
                            >
                              <div className={`w-12 h-12 bg-paper border border-line rounded-2xl flex items-center justify-center text-accent shadow-sm transition-transform overflow-hidden ${!readOnly && 'group-hover/upload:scale-110'}`}>
                                {(() => {
                                  const url = file ? URL.createObjectURL(file) : formData.resumeUrl;
                                  const isImage = url && /\.(png|jpg|jpeg|gif|webp)$/i.test(url.split('?')[0]);
                                  if (isImage) {
                                    return <img src={url} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />;
                                  }
                                  return <Upload size={20} strokeWidth={3} />;
                                })()}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-xs font-bold text-ink truncate tracking-tight">
                                  {file ? file.name : formData.resumeUrl ? 'Resume available' : 'Upload Resume'}
                                </div>
                                <div className="text-[11px] text-muted font-semibold tracking-wider uppercase opacity-60 mt-1">
                                  {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : formData.resumeUrl ? 'Click to replace' : 'PDF, DOCX, TXT (Max 5MB)'}
                                </div>
                                {isSubmitting && uploadProgress > 0 && uploadProgress < 100 && (
                                  <div className="mt-3 w-full bg-paper border border-line rounded-full h-1.5 overflow-hidden">
                                    <motion.div 
                                      className="h-full bg-accent"
                                      initial={{ width: 0 }}
                                      animate={{ width: `${uploadProgress}%` }}
                                    />
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                {(() => {
                                  const url = formData.resumeUrl;
                                  const hasFile = !!file;
                                  const hasUrl = url && 
                                                url.trim() !== '' && 
                                                url !== '/' && 
                                                url !== 'null' && 
                                                url !== 'undefined';
                                  
                                  const isPreviewable = hasFile || (hasUrl && (url.startsWith('blob:') || /\.(pdf|doc|docx|txt|rtf|odt|png|jpg|jpeg)$/i.test(url.split('?')[0])));

                                  if (isPreviewable) {
                                    return (
                                      <>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setShowPreview(true);
                                          }}
                                          className="p-3 text-accent hover:bg-accent/10 rounded-2xl transition-all"
                                          title="Preview Resume"
                                        >
                                          <Eye size={18} strokeWidth={3} />
                                        </button>
                                        {!readOnly && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleRemoveFile(e);
                                            }}
                                            className="p-3 text-muted hover:text-red-500 hover:bg-red-500/10 rounded-2xl transition-all"
                                            title="Remove file"
                                          >
                                            <X size={18} strokeWidth={3} />
                                          </button>
                                        )}
                                      </>
                                    );
                                  } else if ((hasUrl || hasFile) && !readOnly) {
                                     return (
                                       <button
                                         type="button"
                                         onClick={(e) => {
                                           e.stopPropagation();
                                           handleRemoveFile(e);
                                         }}
                                         className="p-3 text-muted hover:text-red-500 hover:bg-red-500/10 rounded-2xl transition-all"
                                         title="Remove file"
                                       >
                                         <X size={18} strokeWidth={3} />
                                       </button>
                                     );
                                  }
                                  return null;
                                })()}
                                <div className="p-3 text-muted group-hover/upload:text-accent transition-colors">
                                  <ChevronRight size={20} />
                                </div>
                              </div>
                              <input 
                                type="file" 
                                ref={fileInputRef} 
                                className="hidden" 
                                disabled={isSubmitting}
                                onChange={handleFileChange} 
                              />
                            </div>
                          </div>

                          <div className="space-y-6 mt-12">
                            <h3 className="text-[11px] font-bold text-ink tracking-widest uppercase opacity-60">Technical Skills</h3>
                            <div className="space-y-6">
                              <div className="flex gap-4">
                                <div className="relative flex-1" ref={suggestionRef}>
                                  <input
                                    disabled={readOnly}
                                    type="text"
                                    placeholder="Add a skill (e.g. React, Python)..."
                                    className="w-full bg-surface border border-line rounded-2xl px-6 py-4 text-sm font-bold text-ink focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all outline-none shadow-sm placeholder:text-muted/30 disabled:opacity-70"
                                    value={skillInput}
                                    onChange={(e) => setSkillInput(e.target.value)}
                                    onKeyDown={handleAddSkill}
                                    onFocus={() => skillInput.trim() && setShowSuggestions(suggestions.length > 0)}
                                  />
                                  <Zap size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-accent" strokeWidth={3} />
                                  
                                  {/* Suggestions Dropdown */}
                                  <AnimatePresence>
                                    {showSuggestions && (
                                      <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        className="absolute left-0 right-0 mt-2 bg-paper border border-line rounded-2xl shadow-2xl z-50 overflow-hidden"
                                      >
                                        <div className="p-2">
                                          {suggestions.map((skill) => (
                                            <button
                                              key={skill}
                                              type="button"
                                              onClick={(e) => handleAddSkill(e, skill)}
                                              className="w-full text-left px-4 py-3 hover:bg-accent/5 rounded-xl transition-colors flex items-center justify-between group"
                                            >
                                              <span className="text-sm font-bold text-ink">{skill}</span>
                                              <Plus size={14} className="text-muted group-hover:text-accent" />
                                            </button>
                                          ))}
                                        </div>
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </div>
                                <button
                                  type="button"
                                  onClick={handleAddSkill}
                                  className="px-8 py-4 bg-accent text-white rounded-2xl font-bold text-xs tracking-tight hover:bg-accent/90 transition-all shadow-xl shadow-accent/20"
                                >
                                  Add
                                </button>
                              </div>

                              <div className="flex flex-wrap gap-3 min-h-[120px] p-6 bg-surface border border-line border-dashed rounded-[32px] shadow-inner">
                                {formData.skills.length === 0 ? (
                                  <div className="w-full flex items-center justify-center text-muted italic text-[11px] font-semibold tracking-wider opacity-40">
                                    No skills added yet. Press Enter to add.
                                  </div>
                                ) : (
                                  <AnimatePresence>
                                    {formData.skills.map((skill) => {
                                      const color = getSkillColor(skill);
                                      return (
                                        <motion.div
                                          key={skill}
                                          initial={{ opacity: 0, scale: 0.8 }}
                                          animate={{ opacity: 1, scale: 1 }}
                                          exit={{ opacity: 0, scale: 0.8 }}
                                          className={`flex items-center gap-2 px-4 py-2 ${color.bg} border ${color.border} rounded-xl shadow-sm group`}
                                        >
                                          <span className={`text-xs font-bold ${color.text} tracking-wider`}>{skill}</span>
                                          <button
                                            type="button"
                                            onClick={() => handleRemoveSkill(skill)}
                                            className={`p-1 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-500 rounded-lg transition-all ${color.text} opacity-50 hover:opacity-100`}
                                          >
                                            <X size={12} />
                                          </button>
                                        </motion.div>
                                      );
                                    })}
                                  </AnimatePresence>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Right Column: Timeline & Activity */}
                {(() => {
                  const selectedJob = jobs.find(j => j.id === formData.jobId);
                  return (
                    <Timeline 
                      activities={activities} 
                      jobId={selectedJob?.displayId || formData.jobId}
                      role={selectedJob?.title || formData.role}
                    />
                  );
                })()}
              </div>

              {/* Footer */}
              <div className="p-6 border-t border-line bg-paper flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  {activeTab !== 'general' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (activeTab === 'evaluation') setActiveTab('general');
                        if (activeTab === 'resume') setActiveTab('evaluation');
                      }}
                      className="px-6 py-4 text-xs font-bold text-muted hover:text-accent transition-all flex items-center gap-2"
                    >
                      <ChevronRight size={16} className="rotate-180" />
                      Back
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-8 py-4 text-sm font-bold text-muted hover:text-accent transition-all"
                  >
                    Cancel
                  </button>
                <div className="flex items-center gap-3">
                  {!readOnly && (
                    <button
                      type="submit"
                      disabled={isSubmitting || submitSuccess}
                      className="px-12 py-4 bg-accent text-white rounded-2xl font-bold text-sm shadow-lg shadow-accent/20 hover:bg-accent/90 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 flex items-center gap-2"
                    >
                      {isSubmitting ? (
                        <span>{candidate ? 'Saving...' : 'Submitting...'}</span>
                      ) : (
                        candidate ? 'Save Changes' : 'Submit Candidate'
                      )}
                    </button>
                  )}
                </div>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      <ResumePreviewModal 
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
        url={(() => {
          const url = formData.resumeUrl;
          const isValid = url && url.trim() !== '' && url !== '/' && url !== 'null' && url !== 'undefined';
          return isValid ? url : (file ? URL.createObjectURL(file) : '');
        })()}
        name={formData.name || 'Candidate'}
      />
    </AnimatePresence>
  );
}
