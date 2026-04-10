import React, { useState, useMemo, useEffect } from 'react';
import { useDebounce } from 'use-debounce';
import { Plus, Filter, ChevronLeft, ChevronRight, Search, Mail, Phone, FileImage, UserPlus, Trash2, Pencil, Download, FileX, ChevronDown, Check, Zap, Briefcase, Clock, Users as UsersIcon, Lock, MapPin, Building2, LayoutGrid, RotateCcw, Eye, FileText, FolderOpen, Globe, Star, BarChart3 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, addDoc, writeBatch, doc, increment, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Candidate } from '../types';
import { ResumePreviewModal } from './modals/ResumePreviewModal';
import { ConfirmModal } from './modals/ConfirmModal';
import { useCandidates } from '../hooks/useCandidates';
import { useJobs } from '../hooks/useJobs';
import { useClients } from '../hooks/useClients';
import { usePipelineSettings } from '../hooks/usePipelineSettings';
import { downloadCSV } from '../utils/csv';
import { Settings } from 'lucide-react';
import { DateFilter, DateFilterValue } from './ui/DateFilter';

interface SearchableDropdownProps {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  icon?: React.ReactNode;
  placeholder?: string;
  allLabel: string;
}

function SearchableDropdown({ label, options, value, onChange, icon, placeholder = "Search...", allLabel }: SearchableDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filteredOptions = options.filter(opt => 
    opt.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={`relative ${isOpen ? 'z-50' : 'z-0'}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 bg-paper border border-line rounded-lg py-1.5 px-2.5 text-[11px] font-bold focus:ring-2 focus:ring-accent/10 outline-none cursor-pointer text-ink hover:border-accent transition-colors min-w-[110px] max-w-[180px] justify-between shadow-sm"
      >
        <div className="flex items-center gap-1.5 truncate">
          {icon}
          <span className="truncate">{value === allLabel ? label : value}</span>
        </div>
        <ChevronDown size={12} className={`text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute left-0 mt-2 w-64 bg-paper border border-line rounded-xl shadow-xl z-50 overflow-hidden"
            >
              <div className="p-2 border-b border-line bg-surface/30">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    autoFocus
                    type="text"
                    placeholder={placeholder}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full bg-paper border border-line rounded-lg py-1.5 pl-9 pr-3 text-xs focus:ring-2 focus:ring-accent/10 focus:border-accent transition-all outline-none text-ink"
                  />
                </div>
              </div>
              <div className="max-h-80 overflow-y-auto custom-scrollbar pr-1">
                <button
                  onClick={() => {
                    onChange(allLabel);
                    setIsOpen(false);
                    setSearch('');
                  }}
                  className={`w-full text-left px-4 py-2.5 text-xs font-bold hover:bg-accent/5 transition-colors ${value === allLabel ? 'text-accent bg-accent/5' : 'text-ink'}`}
                >
                  {allLabel}
                </button>
                {filteredOptions.map((option) => (
                  <button
                    key={option}
                    onClick={() => {
                      onChange(option);
                      setIsOpen(false);
                      setSearch('');
                    }}
                    className={`w-full text-left px-4 py-2.5 text-xs font-medium hover:bg-accent/5 transition-colors truncate ${value === option ? 'text-accent bg-accent/5' : 'text-ink'}`}
                  >
                    {option}
                  </button>
                ))}
                {filteredOptions.length === 0 && search && (
                  <div className="px-4 py-4 text-center text-xs text-muted italic">
                    No results found
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

const validateBooleanQuery = (query: string): { isValid: boolean; error?: string } => {
  if (!query.trim()) return { isValid: true };
  let depth = 0;
  for (const char of query) {
    if (char === '(') depth++;
    else if (char === ')') depth--;
    if (depth < 0) return { isValid: false, error: "Unbalanced parentheses" };
  }
  if (depth > 0) return { isValid: false, error: "Unbalanced parentheses" };
  return { isValid: true };
};

const evaluateBooleanSearch = (query: string, checkTerm: (term: string) => boolean): boolean => {
  const q = query.trim();
  if (!q) return true;

  const evaluate = (expr: string): boolean => {
    expr = expr.trim();
    if (!expr) return true;

    // Handle Parentheses
    let depth = 0;
    let firstParenStart = -1;
    for (let i = 0; i < expr.length; i++) {
      if (expr[i] === '(') {
        if (depth === 0) firstParenStart = i;
        depth++;
      } else if (expr[i] === ')') {
        depth--;
        if (depth === 0 && firstParenStart !== -1) {
          const subExpr = expr.substring(firstParenStart + 1, i);
          const result = evaluate(subExpr);
          const newExpr = expr.substring(0, firstParenStart) + (result ? " __TRUE__ " : " __FALSE__ ") + expr.substring(i + 1);
          return evaluate(newExpr);
        }
      }
    }

    // OR (lowest precedence)
    const orParts = expr.split(/\s+OR\s+/i);
    if (orParts.length > 1) {
      return orParts.some(part => evaluate(part));
    }

    // AND
    const andParts = expr.split(/\s+AND\s+/i);
    if (andParts.length > 1) {
      return andParts.every(part => evaluate(part));
    }

    // NOT
    if (expr.toUpperCase().startsWith('NOT ')) {
      return !evaluate(expr.substring(4));
    }

    // Base Case
    const term = expr.trim().toLowerCase();
    if (term === "__true__") return true;
    if (term === "__false__") return false;
    if (!term) return true;
    
    // Handle implicit AND for multiple words
    const words = term.split(/\s+/).filter(Boolean);
    if (words.length > 1) {
      return words.every(word => checkTerm(word));
    }

    return checkTerm(term);
  };

  try {
    return evaluate(q);
  } catch (e) {
    return true;
  }
};

export default function Pipeline({ 
  onOpenNewTalent,
  onEditCandidate,
  initialJobFilter,
  selectedJob,
  onClearFilter
}: { 
  onOpenNewTalent: () => void,
  onEditCandidate: (candidate: Candidate) => void,
  initialJobFilter?: string | null,
  selectedJob?: any | null,
  onClearFilter?: () => void
}) {
  const { candidates, totalCount, loadMore, updateCandidateStage, updateCandidateRecruiter, updateCandidateClient, deleteCandidate } = useCandidates();
  const { jobs, loading: jobsLoading } = useJobs();
  const { clients: clientList } = useClients();
  const { stages, updateStages } = usePipelineSettings();
  
  const canEdit = true;
  const isManager = true;

  const [filterStatus, setFilterStatus] = useState('All Status');
  const [filterRecruiter, setFilterRecruiter] = useState('All Recruiters');
  const [filterLocation, setFilterLocation] = useState('All Locations');
  const [filterClient, setFilterClient] = useState('All Clients');
  const [filterNoticePeriod, setFilterNoticePeriod] = useState('All Availability');
  const [filterSource, setFilterSource] = useState('All Sources');
  const [filterExperience, setFilterExperience] = useState('All Experience');
  const [filterSkill, setFilterSkill] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const [debouncedFilterSkill] = useDebounce(filterSkill, 300);
  const [dateFilter, setDateFilter] = useState<DateFilterValue>({ mode: 'all' });
  const [previewResume, setPreviewResume] = useState<{ url: string; name: string } | null>(null);
  const [candidateToDelete, setCandidateToDelete] = useState<string | null>(null);
  const [selectedCandidates, setSelectedCandidates] = useState<string[]>([]);
  const [isBulkActionOpen, setIsBulkActionOpen] = useState(false);
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [isDownloadOptionsOpen, setIsDownloadOptionsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [newStageName, setNewStageName] = useState('');
  const [editingStageIndex, setEditingStageIndex] = useState<number | null>(null);
  const [editingStageName, setEditingStageName] = useState('');

  const handleAddStage = async () => {
    if (!newStageName.trim()) return;
    if (stages.includes(newStageName.trim())) return;
    await updateStages([...stages, newStageName.trim()]);
    setNewStageName('');
  };

  const handleRemoveStage = async (stageToRemove: string) => {
    if (stages.length <= 1) return;
    await updateStages(stages.filter(s => s !== stageToRemove));
  };

  const handleUpdateStage = async (index: number) => {
    if (!editingStageName.trim()) return;
    const newStages = [...stages];
    newStages[index] = editingStageName.trim();
    await updateStages(newStages);
    setEditingStageIndex(null);
  };

  const handleSelectCandidate = (id: string) => {
    setSelectedCandidates(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (filteredCandidates: Candidate[]) => {
    if (selectedCandidates.length === filteredCandidates.length) {
      setSelectedCandidates([]);
    } else {
      setSelectedCandidates(filteredCandidates.map(c => c.id));
    }
  };

  const activeFiltersCount = [
    filterStatus !== 'All Status',
    filterRecruiter !== 'All Recruiters',
    filterLocation !== 'All Locations',
    filterClient !== 'All Clients',
    filterNoticePeriod !== 'All Availability',
    filterSource !== 'All Sources',
    filterExperience !== 'All Experience',
    dateFilter.mode !== 'all'
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setFilterStatus('All Status');
    setFilterRecruiter('All Recruiters');
    setFilterLocation('All Locations');
    setFilterClient('All Clients');
    setFilterNoticePeriod('All Availability');
    setFilterSource('All Sources');
    setFilterExperience('All Experience');
    setFilterSkill('');
    setSearchTerm('');
    setDateFilter({ mode: 'all' });
  };

  const hasActiveFilters = filterStatus !== 'All Status' || 
                           filterRecruiter !== 'All Recruiters' || 
                           filterLocation !== 'All Locations' || 
                           filterClient !== 'All Clients' || 
                           filterSkill !== '' ||
                           searchTerm !== '' ||
                           dateFilter.mode !== 'all';

  const handleStageChange = async (candidateId: string, newStage: string) => {
    const candidate = candidates.find(c => c.id === candidateId);
    await updateCandidateStage(candidateId, newStage as Candidate['stage']);

    // Log activity
    await addDoc(collection(db, 'activities'), {
      user: 'Guest User',
      action: 'moved',
      target: candidate?.name || 'Candidate',
      candidateId: candidateId,
      jobId: candidate?.jobId,
      role: candidate?.role,
      to: newStage,
      timestamp: new Date().toISOString(),
      color: 'bg-blue-500'
    });
  };

  const handleAvailabilityChange = async (candidateId: string, newAvailability: string) => {
    const candidate = candidates.find(c => c.id === candidateId);
    const candidateRef = doc(db, 'candidates', candidateId);
    await updateDoc(candidateRef, { 
      noticePeriod: newAvailability,
      updatedAt: new Date().toISOString()
    });

    // Log activity
    await addDoc(collection(db, 'activities'), {
      user: 'Guest User',
      action: 'updated availability',
      target: candidate?.name || 'Candidate',
      candidateId: candidateId,
      jobId: candidate?.jobId,
      role: candidate?.role,
      to: newAvailability,
      timestamp: new Date().toISOString(),
      color: 'bg-teal-500'
    });
  };

  const handleDelete = async (candidateId: string) => {
    const candidate = candidates.find(c => c.id === candidateId);
    await deleteCandidate(candidateId);

    // Log activity
    await addDoc(collection(db, 'activities'), {
      user: 'Guest User',
      action: 'removed',
      target: candidate?.name || 'Candidate',
      candidateId: candidateId,
      jobId: candidate?.jobId,
      role: candidate?.role,
      timestamp: new Date().toISOString(),
      color: 'bg-red-500'
    });
    setCandidateToDelete(null);
  };

  const handleBulkStageChange = async (newStage: string) => {
    try {
      const batch = writeBatch(db);
      const timestamp = new Date().toISOString();
      const userName = 'Guest User';

      const activityPromises = [];

      for (const id of selectedCandidates) {
        const candidate = candidates.find(c => c.id === id);
        const docRef = doc(db, 'candidates', id);
        batch.update(docRef, { 
          stage: newStage,
          updatedAt: timestamp
        });

        // Log activity for each
        activityPromises.push(addDoc(collection(db, 'activities'), {
          user: userName,
          action: 'moved',
          target: candidate?.name || 'Candidate',
          candidateId: id,
          jobId: candidate?.jobId,
          role: candidate?.role,
          to: newStage,
          timestamp: timestamp,
          color: 'bg-blue-500'
        }));
      }

      await Promise.all([batch.commit(), ...activityPromises]);
      setSelectedCandidates([]);
      setIsBulkActionOpen(false);
    } catch (err) {
      console.error('Bulk stage change error:', err);
      // You could add a toast here
    }
  };

  const handleBulkDelete = async () => {
    try {
      const batch = writeBatch(db);
      const timestamp = new Date().toISOString();
      const userName = 'Guest User';

      const activityPromises = [];

      for (const id of selectedCandidates) {
        const candidate = candidates.find(c => c.id === id);
        const docRef = doc(db, 'candidates', id);
        batch.delete(docRef);

        if (candidate?.jobId) {
          const jobRef = doc(db, 'jobs', candidate.jobId);
          batch.update(jobRef, {
            applicants: increment(-1)
          });
        }

        // Log activity
        activityPromises.push(addDoc(collection(db, 'activities'), {
          user: userName,
          action: 'removed',
          target: candidate?.name || 'Candidate',
          candidateId: id,
          jobId: candidate?.jobId,
          role: candidate?.role,
          timestamp: timestamp,
          color: 'bg-red-500'
        }));
      }

      await Promise.all([batch.commit(), ...activityPromises]);
      setSelectedCandidates([]);
      setIsBulkDeleteConfirmOpen(false);
      setIsBulkActionOpen(false);
    } catch (err) {
      console.error('Bulk delete error:', err);
    }
  };

  const getStageConfig = (stage: string) => {
    switch (stage) {
      case 'Applied': return { icon: Clock, color: 'bg-slate-100 text-slate-600 dark:bg-slate-500/10 dark:text-slate-400 border-slate-200 dark:border-slate-500/20' };
      case 'Screening': return { icon: Search, color: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/20' };
      case 'Interview': return { icon: UsersIcon, color: 'bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400 border-blue-200 dark:border-blue-500/20' };
      case 'Offer': return { icon: Zap, color: 'bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400 border-amber-200 dark:border-amber-500/20' };
      case 'Hired': return { icon: Check, color: 'bg-accent/10 text-accent border-accent/20' };
      case 'Rejected': return { icon: FileX, color: 'bg-rose-100 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400 border-rose-200 dark:border-rose-500/20' };
      case 'Hold': return { icon: Clock, color: 'bg-gray-100 text-gray-600 dark:bg-gray-500/10 dark:text-gray-400 border-gray-200 dark:border-gray-500/20' };
      default: return { icon: Clock, color: 'bg-surface text-muted border-line' };
    }
  };

  const recruiters = Array.from(new Set(candidates.map(c => c.recruiter).filter(Boolean))).sort();
  const locations = Array.from(new Set(candidates.map(c => c.location).filter(Boolean))).sort();
  const sources = Array.from(new Set(candidates.map(c => c.source).filter(Boolean))).sort();
  const noticePeriods = ['Immediate', '15 Days', '30 Days', '45 Days', '60 Days', '90 Days'];
  const experienceLevels = ['0-2 Years', '3-5 Years', '6-10 Years', '10+ Years'];
  const clients = Array.from(new Set([
    ...clientList.map(c => c.name),
    ...candidates.map(c => c.client).filter(Boolean)
  ])).sort();

  const searchValidation = useMemo(() => validateBooleanQuery(searchTerm), [searchTerm]);
  const skillValidation = useMemo(() => validateBooleanQuery(filterSkill), [filterSkill]);

  const filteredCandidates = useMemo(() => {
    if (!searchValidation.isValid || !skillValidation.isValid) return [];
    
    return candidates.filter(candidate => {
      const matchesSearch = evaluateBooleanSearch(debouncedSearchTerm, (term) => {
        return candidate.name.toLowerCase().includes(term) ||
               candidate.role.toLowerCase().includes(term) ||
               candidate.email.toLowerCase().includes(term) ||
               (candidate.location?.toLowerCase().includes(term)) ||
               (candidate.recruiter?.toLowerCase().includes(term)) ||
               (candidate.client?.toLowerCase().includes(term));
      });
      
      const matchesSkill = evaluateBooleanSearch(debouncedFilterSkill, (term) => {
        const candidateSkills = (candidate.skills || []).map(s => s.toLowerCase());
        return candidateSkills.some(s => s.includes(term));
      });

      const matchesStatus = filterStatus === 'All Status' || candidate.stage === filterStatus;
      const matchesRecruiter = filterRecruiter === 'All Recruiters' || candidate.recruiter === filterRecruiter;
      const matchesLocation = filterLocation === 'All Locations' || candidate.location === filterLocation;
      const matchesClient = filterClient === 'All Clients' || candidate.client === filterClient;
      const matchesNoticePeriod = filterNoticePeriod === 'All Availability' || candidate.noticePeriod === filterNoticePeriod;
      const matchesSource = filterSource === 'All Sources' || candidate.source === filterSource;
      
      const matchesExperience = (() => {
        if (filterExperience === 'All Experience') return true;
        const expStr = candidate.experience || '0';
        const years = parseInt(expStr.split(' ')[0]) || 0;
        
        if (filterExperience === '0-2 Years') return years <= 2;
        if (filterExperience === '3-5 Years') return years >= 3 && years <= 5;
        if (filterExperience === '6-10 Years') return years >= 6 && years <= 10;
        if (filterExperience === '10+ Years') return years > 10;
        return true;
      })();

      const matchesJob = !initialJobFilter || candidate.jobId === initialJobFilter;
      
      const matchesDate = (() => {
        if (dateFilter.mode === 'all') return true;
        if (!candidate.createdAt) return false;
        const date = new Date(candidate.createdAt);
        
        if (dateFilter.mode === 'day' && dateFilter.day) {
          const filterDate = new Date(dateFilter.day);
          return date.toDateString() === filterDate.toDateString();
        }
        
        if (dateFilter.mode === 'month' && dateFilter.month) {
          const [year, month] = dateFilter.month.split('-').map(Number);
          return date.getFullYear() === year && (date.getMonth() + 1) === month;
        }
        
        if (dateFilter.mode === 'range') {
          const start = dateFilter.start ? new Date(dateFilter.start) : null;
          const end = dateFilter.end ? new Date(dateFilter.end) : null;
          if (start) start.setHours(0, 0, 0, 0);
          if (end) end.setHours(23, 59, 59, 999);
          
          if (start && end) return date >= start && date <= end;
          if (start) return date >= start;
          if (end) return date <= end;
          return true;
        }
        
        return true;
      })();
      
      return matchesSearch && matchesSkill && matchesStatus && matchesRecruiter && matchesLocation && matchesClient && matchesJob && matchesDate && matchesNoticePeriod && matchesSource && matchesExperience;
    });
  }, [candidates, debouncedSearchTerm, debouncedFilterSkill, filterStatus, filterRecruiter, filterLocation, filterClient, filterNoticePeriod, filterSource, filterExperience, initialJobFilter, dateFilter]);

  const totalPages = Math.ceil(totalCount / itemsPerPage);
  const paginatedCandidates = filteredCandidates.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      const nextPage = currentPage + 1;
      if (nextPage * itemsPerPage > candidates.length) {
        loadMore();
      }
      setCurrentPage(nextPage);
    }
  };

  const handleDownload = (type: 'all' | 'page' | 'selected') => {
    let dataToDownload = [];
    if (type === 'all') {
      dataToDownload = filteredCandidates;
    } else if (type === 'page') {
      dataToDownload = paginatedCandidates;
    } else if (type === 'selected') {
      dataToDownload = filteredCandidates.filter(c => selectedCandidates.includes(c.id));
    }
    
    if (dataToDownload.length > 0) {
      downloadCSV(dataToDownload, `talent_pipeline_${type}`);
    }
    setIsDownloadOptionsOpen(false);
  };

  const activeJob = selectedJob || (initialJobFilter ? jobs.find(j => j.id === initialJobFilter) : null);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 max-w-full">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 mb-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-ink tracking-tight">Talent Pipeline</h1>
          <p className="text-muted font-medium mt-1 text-sm sm:text-base">Monitoring all qualified leads across departments</p>
        </div>
        <div className="flex items-center gap-4">
          {canEdit && (
            <button 
              onClick={onOpenNewTalent}
              className="bg-transparent border border-line text-ink px-6 py-3 rounded-2xl font-bold text-sm hover:bg-accent/5 hover:border-accent/30 transition-all flex items-center gap-2 shadow-sm active:scale-95"
            >
              <UserPlus size={18} className="text-accent" />
              <span>New Talent</span>
            </button>
          )}
        </div>
      </div>

      <div className="glass-card rounded-xl border border-line overflow-hidden bg-paper shadow-sm">
        {initialJobFilter && (
          <div className="px-4 py-3 bg-surface border-b border-line flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-accent/5 flex items-center justify-center text-accent">
                <Briefcase size={16} />
              </div>
              <div>
                <span className="text-[10px] font-bold tracking-tight text-muted uppercase opacity-70">
                  {(jobsLoading && !selectedJob) ? 'Loading job details...' : (activeJob ? `Filtering by ${activeJob.title}` : 'Filtering by Job ID')}
                </span>
                <p className="text-xs font-bold text-ink tracking-tight">
                  {(jobsLoading && !selectedJob) ? '...' : (activeJob?.displayId ? `#${activeJob.displayId}` : `#${initialJobFilter}`)}
                </p>
              </div>
            </div>
            <button 
              onClick={onClearFilter}
              className="text-[10px] font-bold tracking-tight text-accent hover:text-accent/80 transition-colors uppercase flex items-center gap-2"
            >
              Clear Filter
              <Plus size={14} className="rotate-45" />
            </button>
          </div>
        )}
        <div className="p-3 border-b border-line bg-surface/50">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-[300px]">
              <Search size={14} className={`absolute left-3 top-1/2 -translate-y-1/2 ${!searchValidation.isValid ? 'text-red-500' : 'text-muted'}`} />
              <input 
                type="text" 
                placeholder="Search candidates..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-full bg-paper border rounded-lg py-1.5 pl-9 pr-3 text-xs transition-all outline-none text-ink placeholder:text-muted/50 shadow-sm ${
                  !searchValidation.isValid 
                    ? 'border-red-500 focus:ring-red-500/10' 
                    : 'border-line focus:ring-2 focus:ring-accent/10 focus:border-accent'
                }`}
                title={searchValidation.error}
              />
              {!searchValidation.isValid && (
                <div className="absolute -bottom-5 left-0 text-[10px] font-bold text-red-500 animate-in fade-in slide-in-from-top-1">
                  {searchValidation.error}
                </div>
              )}
            </div>
            
            <div className="relative flex-1 min-w-[200px] max-w-[300px] group">
              <Zap size={14} className={`absolute left-3 top-1/2 -translate-y-1/2 ${!skillValidation.isValid ? 'text-red-500' : 'text-accent'}`} />
              <input 
                type="text" 
                placeholder="Filter by skills..." 
                value={filterSkill}
                onChange={(e) => setFilterSkill(e.target.value)}
                className={`w-full bg-paper border rounded-lg py-1.5 pl-9 pr-3 text-xs transition-all outline-none text-ink placeholder:text-muted/50 shadow-sm ${
                  !skillValidation.isValid 
                    ? 'border-red-500 focus:ring-red-500/10' 
                    : 'border-line focus:ring-2 focus:ring-accent/10 focus:border-accent hover:border-accent/30'
                }`}
                title={skillValidation.error}
              />
              {!skillValidation.isValid && (
                <div className="absolute -bottom-5 left-0 text-[10px] font-bold text-red-500 animate-in fade-in slide-in-from-top-1">
                  {skillValidation.error}
                </div>
              )}
            </div>

            <SearchableDropdown 
              label="Recruiter"
              options={recruiters}
              value={filterRecruiter}
              onChange={setFilterRecruiter}
              icon={<UsersIcon size={14} className="text-accent" />}
              allLabel="All Recruiters"
            />

            <SearchableDropdown 
              label="Location"
              options={locations}
              value={filterLocation}
              onChange={setFilterLocation}
              icon={<MapPin size={14} className="text-accent" />}
              allLabel="All Locations"
            />

            <SearchableDropdown 
              label="Client"
              options={clients}
              value={filterClient}
              onChange={setFilterClient}
              icon={<Building2 size={14} className="text-accent" />}
              allLabel="All Clients"
            />

            <SearchableDropdown 
              label="Availability"
              options={noticePeriods}
              value={filterNoticePeriod}
              onChange={setFilterNoticePeriod}
              icon={<Clock size={14} className="text-accent" />}
              allLabel="All Availability"
            />

            <SearchableDropdown 
              label="Source"
              options={sources}
              value={filterSource}
              onChange={setFilterSource}
              icon={<Globe size={14} className="text-accent" />}
              allLabel="All Sources"
            />

            <SearchableDropdown 
              label="Experience"
              options={experienceLevels}
              value={filterExperience}
              onChange={setFilterExperience}
              icon={<BarChart3 size={14} className="text-accent" />}
              allLabel="All Experience"
            />

            <SearchableDropdown 
              label="Status"
              options={stages}
              value={filterStatus}
              onChange={setFilterStatus}
              icon={<LayoutGrid size={14} className="text-accent" />}
              allLabel="All Status"
            />

            <DateFilter 
              value={dateFilter}
              onChange={setDateFilter}
            />

            {hasActiveFilters && (
              <button 
                onClick={handleResetFilters}
                className="flex items-center gap-2 px-4 py-2 text-xs font-bold bg-accent/10 text-accent hover:bg-accent/20 rounded-xl transition-all uppercase tracking-wider border border-accent/20 shadow-sm animate-in fade-in zoom-in-95 duration-200"
              >
                <RotateCcw size={14} />
                Reset Filters
              </button>
            )}

            <div className="h-6 w-px bg-line mx-0.5" />

            {isManager && (
              <div className="flex items-center gap-1.5">
                <div className="relative">
                  <button 
                    onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                    className="p-2 text-muted hover:text-accent hover:bg-accent/5 rounded-lg transition-all border border-line hover:border-accent/30 bg-paper shadow-sm"
                    title="Pipeline Settings"
                  >
                    <Settings size={16} />
                  </button>

                  <AnimatePresence>
                    {isSettingsOpen && (
                      <>
                        <div 
                          className="fixed inset-0 z-40" 
                          onClick={() => setIsSettingsOpen(false)} 
                        />
                        <motion.div
                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 10, scale: 0.95 }}
                          className="absolute right-0 mt-2 w-80 bg-paper border border-line rounded-2xl shadow-2xl z-50 overflow-hidden"
                        >
                          <div className="p-4 border-b border-line bg-surface">
                            <h3 className="text-sm font-bold text-ink">Pipeline Stages</h3>
                            <p className="text-[10px] text-muted font-medium mt-1">Customize your recruitment workflow</p>
                          </div>
                          
                          <div className="p-4 space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar">
                            <div className="space-y-2">
                              {stages.map((stage, index) => (
                                <div key={stage} className="flex items-center justify-between gap-2 p-2 bg-surface rounded-lg border border-line group">
                                  {editingStageIndex === index ? (
                                    <div className="flex-1 flex items-center gap-2">
                                      <input 
                                        autoFocus
                                        className="flex-1 bg-paper border border-accent/30 rounded px-2 py-1 text-xs font-bold text-ink outline-none"
                                        value={editingStageName}
                                        onChange={(e) => setEditingStageName(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleUpdateStage(index)}
                                      />
                                      <button onClick={() => handleUpdateStage(index)} className="text-accent hover:bg-accent/10 p-1 rounded">
                                        <Check size={14} />
                                      </button>
                                    </div>
                                  ) : (
                                    <>
                                      <span className="text-xs font-bold text-ink">{stage}</span>
                                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button 
                                          onClick={() => {
                                            setEditingStageIndex(index);
                                            setEditingStageName(stage);
                                          }}
                                          className="p-1 text-muted hover:text-accent hover:bg-accent/10 rounded"
                                        >
                                          <Pencil size={12} />
                                        </button>
                                        <button 
                                          onClick={() => handleRemoveStage(stage)}
                                          className="p-1 text-muted hover:text-red-500 hover:bg-red-500/10 rounded"
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      </div>
                                    </>
                                  )}
                                </div>
                              ))}
                            </div>

                            <div className="pt-2 border-t border-line">
                              <div className="flex items-center gap-2">
                                <input 
                                  placeholder="New stage name..."
                                  className="flex-1 bg-surface border border-line rounded-lg px-3 py-2 text-xs font-medium text-ink outline-none focus:border-accent transition-colors"
                                  value={newStageName}
                                  onChange={(e) => setNewStageName(e.target.value)}
                                  onKeyDown={(e) => e.key === 'Enter' && handleAddStage()}
                                />
                                <button 
                                  onClick={handleAddStage}
                                  className="bg-accent text-white p-2 rounded-lg hover:bg-accent/90 transition-all shadow-sm"
                                >
                                  <Plus size={16} />
                                </button>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>

                <div className="relative">
                  <button 
                    onClick={() => setIsDownloadOptionsOpen(!isDownloadOptionsOpen)}
                    className="p-2 text-muted hover:text-accent hover:bg-accent/5 rounded-lg transition-all border border-line flex items-center gap-1.5 bg-paper shadow-sm"
                    title="Download CSV"
                  >
                    <Download size={16} />
                    <ChevronDown size={12} className={`transition-transform ${isDownloadOptionsOpen ? 'rotate-180' : ''}`} />
                  </button>
                  
                  <AnimatePresence>
                    {isDownloadOptionsOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute right-0 top-full mt-2 w-48 bg-paper border border-line rounded-2xl shadow-2xl z-50 overflow-hidden"
                      >
                        <div className="p-2 flex flex-col gap-1">
                          <button
                            onClick={() => handleDownload('all')}
                            className="w-full text-left px-4 py-2 text-xs font-bold tracking-widest text-muted hover:bg-accent/5 hover:text-accent rounded-xl transition-all uppercase"
                          >
                            Whole Data
                          </button>
                          <button
                            onClick={() => handleDownload('page')}
                            className="w-full text-left px-4 py-2 text-xs font-bold tracking-widest text-muted hover:bg-accent/5 hover:text-accent rounded-xl transition-all uppercase"
                          >
                            Current Page ({currentPage})
                          </button>
                          {selectedCandidates.length > 0 && (
                            <button
                              onClick={() => handleDownload('selected')}
                              className="w-full text-left px-4 py-2 text-xs font-bold tracking-widest text-muted hover:bg-accent/5 hover:text-accent rounded-xl transition-all uppercase"
                            >
                              Selected ({selectedCandidates.length})
                            </button>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface border-b border-line">
                <th className="w-16 px-6 py-5">
                  <motion.div
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: isSelectionMode ? 60 : 0, opacity: isSelectionMode ? 1 : 0 }}
                    transition={{ type: "spring", damping: 25, stiffness: 200 }}
                  >
                    <div className="px-6 py-5">
                      <div 
                        onClick={() => handleSelectAll(filteredCandidates)}
                        className={`w-5 h-5 rounded-md border-2 flex items-center justify-center cursor-pointer transition-all ${
                          selectedCandidates.length === filteredCandidates.length && filteredCandidates.length > 0
                            ? 'bg-accent border-accent text-white'
                            : 'border-line bg-paper hover:border-accent/50'
                        }`}
                      >
                        {selectedCandidates.length === filteredCandidates.length && filteredCandidates.length > 0 && <Check size={14} strokeWidth={3} />}
                      </div>
                    </div>
                  </motion.div>
                </th>
                <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">
                  {canEdit && (
                    <button 
                      onClick={() => {
                        setIsSelectionMode(!isSelectionMode);
                        if (isSelectionMode) setSelectedCandidates([]);
                      }}
                      className={`p-1.5 rounded-lg transition-all border shadow-sm active:scale-95 ${
                        isSelectionMode 
                          ? 'bg-accent text-white border-accent shadow-accent/20' 
                          : 'bg-paper text-muted border-line hover:border-accent/30 hover:bg-accent/5 hover:text-accent'
                      }`}
                      title={isSelectionMode ? "Disable Batch Selection" : "Enable Batch Selection"}
                    >
                      <LayoutGrid size={14} />
                    </button>
                  )}
                </th>
                <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Candidate</th>
                <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Email</th>
                <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Client</th>
                <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Contact</th>
                <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">CV</th>
                <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Role</th>
                <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Salary</th>
                <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Exp</th>
                <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Availability</th>
                <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Stage</th>
                <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Recruiter</th>
                <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="">
                <AnimatePresence mode="popLayout">
                  {paginatedCandidates.length === 0 ? (
                    <tr>
                      <td colSpan={13} className="px-6 py-24 text-center text-muted italic text-sm">
                        No candidates found matching your criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedCandidates.map((candidate, index) => (
                  <tr 
                    key={candidate.id}
                    className={`transition-all duration-300 group cursor-pointer border-l-4 border-b border-slate-300 dark:border-slate-700 ${
                      selectedCandidates.includes(candidate.id) 
                        ? 'bg-accent/5 dark:bg-accent/10 border-accent' 
                        : 'bg-paper border-l-transparent'
                    } hover:bg-accent/[0.04] hover:border-accent/50`}
                    onClick={() => isSelectionMode && handleSelectCandidate(candidate.id)}
                  >
                        <td className="p-0 overflow-hidden">
                          <div
                            style={{ width: isSelectionMode ? 60 : 0, opacity: isSelectionMode ? 1 : 0 }}
                            className="transition-all duration-300"
                          >
                            <div className="px-6 py-4">
                              <div 
                                className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
                                  selectedCandidates.includes(candidate.id)
                                    ? 'bg-accent border-accent text-white'
                                    : 'border-line bg-surface group-hover:border-accent/50'
                                }`}
                              >
                                {selectedCandidates.includes(candidate.id) && <Check size={14} strokeWidth={3} />}
                              </div>
                            </div>
                          </div>
                        </td>
                          <td className="px-6 py-4">
                            <span className="text-xs font-bold text-muted font-mono opacity-50">#{index + 1}</span>
                          </td>
                          <td className="px-6 py-6">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center text-sm font-bold shadow-lg shadow-accent/5 group-hover:scale-110 transition-transform">
                                {candidate.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="flex flex-col">
                                <span className="font-bold text-sm text-ink group-hover:text-accent transition-colors tracking-tight">{candidate.name}</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 text-sm font-medium text-muted tracking-tight">
                              <Mail size={12} className="text-accent" />
                              {candidate.email}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <Briefcase size={12} className="text-accent" />
                              <select
                                disabled={!canEdit}
                                value={candidate.client || ''}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => updateCandidateClient(candidate.id, e.target.value)}
                                className={`bg-transparent border-none p-0 text-sm font-bold text-ink tracking-tight focus:ring-0 outline-none w-24 appearance-none ${canEdit ? 'cursor-pointer' : 'cursor-default'}`}
                              >
                                <option value="" className="bg-paper text-ink">N/A</option>
                                {clientList.map((client) => (
                                  <option key={client.id} value={client.name} className="bg-paper text-ink">
                                    {client.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 text-sm font-medium text-muted tracking-tight">
                              <Phone size={12} className="text-accent" />
                              {candidate.phone || 'N/a'}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            {(() => {
                              const url = candidate.resumeUrl;
                              const isInvalid = !url || 
                                               url.trim() === '' || 
                                               url === '/' || 
                                               url === 'null' || 
                                               url === 'undefined' ||
                                               url.startsWith('https://ais-') || 
                                               url.includes('.run.app') ||
                                               ['/dashboard', '/pipeline', '/jobs', '/clients', '/team', '/settings'].some(route => url === route || url.startsWith(route + '/')) ||
                                               (url.startsWith('/') && !url.startsWith('/uploads/'));

                              const hasValidExtension = url && /\.(pdf|doc|docx|txt|rtf|odt|png|jpg|jpeg)$/i.test(url.split('?')[0]);
                              const isBlob = url && url.startsWith('blob:');
                              
                              const isValidResume = !isInvalid && (isBlob || hasValidExtension);

                              if (isValidResume) {
                                return (
                                  <button 
                                    onClick={(e) => { e.stopPropagation(); setPreviewResume({ url: url!, name: candidate.name }); }}
                                    className="p-2 text-accent hover:bg-accent/10 rounded-xl transition-all shadow-sm hover:scale-110 active:scale-95"
                                    title="View Resume"
                                  >
                                    <FileText size={18} />
                                  </button>
                                );
                              }
                              return null;
                            })()}
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm font-medium text-ink px-3 py-1 bg-surface rounded-full w-fit tracking-tight border border-line">{candidate.role}</span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="text-sm font-bold text-ink tracking-tight">{candidate.expectedSalary || 'N/A'}</span>
                              <span className="text-xs text-muted font-medium">Expected</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm font-medium text-muted tracking-tight">{candidate.experience || 'N/a'}</span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="relative group/avail w-fit">
                              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-line bg-surface text-xs font-bold text-ink tracking-tight transition-all hover:border-accent/50">
                                <Clock size={12} className="text-accent" />
                                <span>{candidate.noticePeriod || 'N/A'}</span>
                                {canEdit && <ChevronDown size={10} className="opacity-50 group-hover/avail:opacity-100 transition-opacity" />}
                              </div>
                              {canEdit && (
                                <select
                                  value={candidate.noticePeriod || ''}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => handleAvailabilityChange(candidate.id, e.target.value)}
                                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                >
                                  <option value="" className="bg-paper text-ink">Select...</option>
                                  <option value="Immediate" className="bg-paper text-ink">Immediate</option>
                                  <option value="15 Days" className="bg-paper text-ink">15 Days</option>
                                  <option value="30 Days" className="bg-paper text-ink">30 Days</option>
                                  <option value="2 Months" className="bg-paper text-ink">2 Months</option>
                                  <option value="3 Months" className="bg-paper text-ink">3 Months</option>
                                </select>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            {(() => {
                              const config = getStageConfig(candidate.stage);
                              return (
                                <div className="relative group/stage w-fit">
                                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-bold tracking-tight transition-all capitalize ${config.color}`}>
                                    <config.icon size={12} />
                                    <span>{candidate.stage}</span>
                                    {canEdit && <ChevronDown size={10} className="opacity-50 group-hover/stage:opacity-100 transition-opacity" />}
                                  </div>
                                  {canEdit && (
                                    <select
                                      value={candidate.stage}
                                      onClick={(e) => e.stopPropagation()}
                                      onChange={(e) => handleStageChange(candidate.id, e.target.value)}
                                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                    >
                                      {stages.map(stage => (
                                        <option key={stage} value={stage} className="bg-paper text-ink">
                                          {stage}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                          <td className="px-6 py-4">
                            <input
                              disabled={!canEdit}
                              type="text"
                              value={candidate.recruiter || ''}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => updateCandidateRecruiter(candidate.id, e.target.value)}
                              className={`bg-surface border border-line rounded-xl py-1.5 px-3 text-sm font-medium tracking-tight focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none text-ink w-32 ${!canEdit ? 'opacity-70' : ''}`}
                            />
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {canEdit && (
                                <>
                                  <button 
                                    onClick={(e) => { e.stopPropagation(); onEditCandidate(candidate); }}
                                    className="p-2.5 text-muted hover:text-accent hover:bg-accent/5 rounded-2xl transition-all opacity-0 group-hover:opacity-100 shadow-sm hover:scale-110 active:scale-95"
                                    title="Edit"
                                  >
                                    <Pencil size={18} />
                                  </button>
                                  <button 
                                    onClick={(e) => { e.stopPropagation(); setCandidateToDelete(candidate.id); }}
                                    className="p-2.5 text-muted hover:text-red-500 hover:bg-red-500/10 rounded-2xl transition-all opacity-0 group-hover:opacity-100 shadow-sm hover:scale-110 active:scale-95"
                                    title="Delete"
                                  >
                                    <Trash2 size={18} />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                </AnimatePresence>
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-line flex items-center justify-between bg-surface/30">
          <span className="text-xs text-muted font-medium">
            Page {currentPage} of {totalPages || 1}
          </span>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="p-2 text-muted hover:text-ink disabled:opacity-20 transition-colors"
            >
              <ChevronLeft size={18} />
            </button>
            <button 
              onClick={handleNextPage}
              disabled={currentPage === totalPages || totalPages === 0}
              className="p-2 text-muted hover:text-ink disabled:opacity-20 transition-colors"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {selectedCandidates.length > 0 && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 bg-accent text-white px-8 py-4 rounded-[2rem] shadow-2xl flex items-center gap-8 border border-white/20 backdrop-blur-xl"
          >
            <div className="flex items-center gap-3 pr-8 border-r border-white/20">
              <div className="w-8 h-8 bg-white text-accent rounded-lg flex items-center justify-center text-xs font-bold">
                {selectedCandidates.length}
              </div>
              <span className="text-xs font-bold tracking-widest text-white/80">Selected</span>
            </div>

            <div className="flex items-center gap-6">
              <div className="relative group">
                <button className="flex items-center gap-2 text-xs font-bold tracking-widest hover:text-white transition-colors">
                  Move to Stage <ChevronDown size={14} />
                </button>
                <div className="absolute bottom-full mb-4 left-0 w-48 bg-paper text-ink rounded-2xl shadow-2xl border border-line p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                  {stages.map(stage => (
                    <button
                      key={stage}
                      onClick={() => handleBulkStageChange(stage)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold tracking-widest text-muted hover:bg-accent/5 hover:text-accent rounded-xl transition-all text-left"
                    >
                      {stage}
                    </button>
                  ))}
                </div>
              </div>

              <button 
                onClick={() => setIsBulkDeleteConfirmOpen(true)}
                className="flex items-center gap-2 text-xs font-bold tracking-widest text-white hover:text-red-200 transition-colors"
              >
                <Trash2 size={14} />
                Delete
              </button>

              <button 
                onClick={() => setSelectedCandidates([])}
                className="flex items-center gap-2 text-xs font-bold tracking-widest text-white/60 hover:text-white transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ResumePreviewModal 
        isOpen={!!previewResume}
        onClose={() => setPreviewResume(null)}
        url={previewResume?.url || ''}
        name={previewResume?.name || ''}
      />

      <ConfirmModal 
        isOpen={!!candidateToDelete}
        onClose={() => setCandidateToDelete(null)}
        onConfirm={() => candidateToDelete && handleDelete(candidateToDelete)}
        title="Remove Candidate"
        message="Are you sure you want to remove this candidate from the database? This action cannot be undone."
        confirmText="Remove Candidate"
      />

      <ConfirmModal 
        isOpen={isBulkDeleteConfirmOpen}
        onClose={() => setIsBulkDeleteConfirmOpen(false)}
        onConfirm={handleBulkDelete}
        title="Remove Multiple Candidates"
        message={`Are you sure you want to remove ${selectedCandidates.length} candidates from the database? This action cannot be undone.`}
        confirmText="Remove Candidates"
      />
    </div>
  );
}
