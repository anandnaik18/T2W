import React, { useState, useEffect } from 'react';
import { Plus, Filter, MoreHorizontal, ChevronLeft, ChevronRight, Briefcase, Building2, DollarSign, Users, Trash2, Pencil, Search, FileImage, MapPin, Download, ChevronDown } from 'lucide-react';
import { collection, onSnapshot, query, orderBy, doc, deleteDoc, addDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Job } from '../types';
import { ConfirmModal } from './modals/ConfirmModal';
import { useJobs } from '../hooks/useJobs';
import { useClients } from '../hooks/useClients';
import { downloadCSV } from '../utils/csv';
import { motion, AnimatePresence } from 'motion/react';
import { DateFilter, DateFilterValue } from './ui/DateFilter';
import { RotateCcw } from 'lucide-react';

export default function Jobs({ 
  onOpenNewJob,
  onEditJob,
  onViewJD,
  onViewApplicants
}: { 
  onOpenNewJob: () => void,
  onEditJob: (job: Job) => void,
  onViewJD: (job: Job) => void,
  onViewApplicants: (job: Job) => void
}) {
  const { jobs, totalCount, loadMore, updateJobStatus, updateJobClient, deleteJob } = useJobs();
  const { clients: clientList } = useClients();

  const canEdit = true;
  const isManager = true;

  const [jobToDelete, setJobToDelete] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [minSalary, setMinSalary] = useState<string>('');
  const [maxSalary, setMaxSalary] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<DateFilterValue>({ mode: 'all' });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [isDownloadOptionsOpen, setIsDownloadOptionsOpen] = useState(false);

  const parseSalary = (salaryStr: string): number => {
    // Remove non-numeric characters except 'k' and '.'
    const clean = salaryStr.toLowerCase().replace(/[^\d.k]/g, '');
    if (clean.includes('k')) {
      return parseFloat(clean.replace('k', '')) * 1000;
    }
    return parseFloat(clean) || 0;
  };

  const handleDelete = async (jobId: string) => {
    const job = jobs.find(j => j.id === jobId);
    await deleteJob(jobId);

    // Log activity
    await addDoc(collection(db, 'activities'), {
      user: 'Guest User',
      action: 'removed job',
      target: job?.title || 'Unknown Job',
      jobId: job?.displayId,
      role: job?.title,
      timestamp: new Date().toISOString(),
      color: 'bg-red-500'
    });
  };

  const handleStatusChange = async (jobId: string, newStatus: string) => {
    const job = jobs.find(j => j.id === jobId);
    await updateJobStatus(jobId, newStatus as Job['status']);

    // Log activity
    await addDoc(collection(db, 'activities'), {
      user: 'Guest User',
      action: 'updated status',
      target: job?.title || 'Unknown Job',
      jobId: job?.displayId,
      role: job?.title,
      to: newStatus,
      timestamp: new Date().toISOString(),
      color: 'bg-indigo-500'
    });
  };

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (job.client && job.client.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesLocation = !locationFilter || 
      job.location.toLowerCase().includes(locationFilter.toLowerCase());
    
    const salaryValue = parseSalary(job.salary);
    const min = minSalary ? parseFloat(minSalary) : 0;
    const max = maxSalary ? parseFloat(maxSalary) : Infinity;
    
    const matchesSalary = salaryValue >= min && salaryValue <= max;
    
    const matchesDate = (() => {
      if (dateFilter.mode === 'all') return true;
      if (!job.createdAt) return false;
      const date = new Date(job.createdAt);
      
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
    
    return matchesSearch && matchesLocation && matchesSalary && matchesDate;
  });

  const totalPages = Math.ceil(totalCount / itemsPerPage);
  const paginatedJobs = filteredJobs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      const nextPage = currentPage + 1;
      if (nextPage * itemsPerPage > jobs.length) {
        loadMore();
      }
      setCurrentPage(nextPage);
    }
  };

  const handleDownload = (type: 'all' | 'page') => {
    let dataToDownload = [];
    if (type === 'all') {
      dataToDownload = filteredJobs;
    } else if (type === 'page') {
      dataToDownload = paginatedJobs;
    }
    
    if (dataToDownload.length > 0) {
      downloadCSV(dataToDownload, `jobs_list_${type}`);
    }
    setIsDownloadOptionsOpen(false);
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setLocationFilter('');
    setMinSalary('');
    setMaxSalary('');
    setDateFilter({ mode: 'all' });
  };

  const hasActiveFilters = searchTerm !== '' || 
                           locationFilter !== '' || 
                           minSalary !== '' || 
                           maxSalary !== '' || 
                           dateFilter.mode !== 'all';

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-end justify-between pb-4 mb-4">
        <div>
          <h1 className="text-4xl font-black text-ink tracking-tighter">Job Openings</h1>
          <p className="text-muted font-medium mt-1">Manage corporate requirements and open positions.</p>
        </div>
        <div className="flex items-center gap-4">
          {canEdit && (
            <button 
              onClick={onOpenNewJob}
              className="bg-transparent border border-line text-ink px-6 py-3 rounded-2xl font-bold text-sm hover:bg-accent/5 hover:border-accent/30 transition-all flex items-center gap-2 shadow-sm active:scale-95"
            >
              <Plus size={18} className="text-accent" />
              <span>New Position</span>
            </button>
          )}
        </div>
      </div>

      <div className="glass-card rounded-2xl border border-line overflow-hidden bg-paper/40 backdrop-blur-md">
        <div className="p-4 border-b border-line bg-surface/20 flex flex-wrap items-center gap-6">
          <div className="relative max-w-md flex-1 min-w-[300px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input 
              type="text" 
              placeholder="Search jobs by title or department..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-surface/50 border border-line rounded-xl py-2 pl-10 pr-4 text-[10px] font-bold tracking-widest focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none text-ink uppercase"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black text-muted tracking-widest uppercase font-sans">Location</span>
              <input 
                type="text" 
                placeholder="Filter by location..." 
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="bg-surface/50 border border-line rounded-xl px-3 py-1.5 text-[10px] font-bold tracking-widest focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none text-ink placeholder:text-muted/50 w-32"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black text-muted tracking-widest uppercase font-sans">Salary Range</span>
              <div className="flex items-center gap-2 bg-surface/50 border border-line rounded-xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-accent/20 focus-within:border-accent transition-all">
                <DollarSign size={12} className="text-accent" />
                <input 
                  type="number" 
                  placeholder="Min" 
                  value={minSalary}
                  onChange={(e) => setMinSalary(e.target.value)}
                  className="w-20 bg-transparent border-none text-[10px] font-bold tracking-widest outline-none text-ink placeholder:text-muted/50"
                />
                <span className="text-muted text-[10px] font-bold">-</span>
                <input 
                  type="number" 
                  placeholder="Max" 
                  value={maxSalary}
                  onChange={(e) => setMaxSalary(e.target.value)}
                  className="w-20 bg-transparent border-none text-[10px] font-bold tracking-widest outline-none text-ink placeholder:text-muted/50"
                />
              </div>
            </div>
            <div className="h-8 w-px bg-line" />

            <DateFilter 
              value={dateFilter}
              onChange={setDateFilter}
            />

            {hasActiveFilters && (
              <button 
                onClick={handleResetFilters}
                className="flex items-center gap-1.5 text-[10px] font-black text-accent hover:text-accent/80 transition-colors px-3 py-2 rounded-xl hover:bg-accent/5 border border-accent/20 uppercase tracking-widest"
                title="Reset all filters"
              >
                <RotateCcw size={14} />
                <span>Reset</span>
              </button>
            )}
            <div className="relative">
              <button 
                onClick={() => setIsDownloadOptionsOpen(!isDownloadOptionsOpen)}
                className="p-2 text-muted hover:text-accent hover:bg-accent/5 rounded-xl transition-all border border-line flex items-center gap-2"
                title="Download CSV"
              >
                <Download size={18} />
                <ChevronDown size={14} className={`transition-transform ${isDownloadOptionsOpen ? 'rotate-180' : ''}`} />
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
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface/10 border-b border-line">
                <th className="px-6 py-4 text-xs font-bold text-ink tracking-tight">ID</th>
                <th className="px-6 py-4 text-xs font-bold text-ink tracking-tight">Position Details</th>
                <th className="px-6 py-4 text-xs font-bold text-ink tracking-tight">Policy</th>
                <th className="px-6 py-4 text-xs font-bold text-ink tracking-tight">JD</th>
                <th className="px-6 py-4 text-xs font-bold text-ink tracking-tight">Location</th>
                <th className="px-6 py-4 text-xs font-bold text-ink tracking-tight">Salary</th>
                <th className="px-6 py-4 text-xs font-bold text-ink tracking-tight">Department</th>
                <th className="px-6 py-4 text-xs font-bold text-ink tracking-tight">Client</th>
                <th className="px-6 py-4 text-xs font-bold text-ink tracking-tight">Talent</th>
                <th className="px-6 py-4 text-xs font-bold text-ink tracking-tight">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-ink tracking-tight text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="">
              {paginatedJobs.length === 0 ? (
                <tr key="empty-state">
                  <td colSpan={9} className="px-6 py-24 text-center text-muted italic text-[10px] font-bold tracking-widest uppercase">
                    No active job requisitions found.
                  </td>
                </tr>
              ) : (
                paginatedJobs.map((job, index) => (
                  <tr 
                    key={job.id} 
                    className={`transition-all duration-300 group cursor-pointer border-l-4 border-b border-slate-300 dark:border-slate-700 bg-paper border-l-transparent hover:bg-accent/[0.04] hover:border-accent/50`}
                  >
                    <td className="px-6 py-4">
                      <span className="text-xs font-medium text-muted tracking-tight">#{job.displayId || 'N/a'}</span>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-2xl bg-accent/10 text-accent flex items-center justify-center text-xs font-bold shadow-lg shadow-accent/5 group-hover:scale-110 transition-transform">
                          <Briefcase size={20} />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-bold text-sm text-ink group-hover:text-accent transition-colors tracking-tight">{job.title}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-muted tracking-tight">{job.type}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-medium text-ink px-3 py-1 bg-surface rounded-full w-fit tracking-tight border border-line">
                        {job.remotePolicy || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button 
                        onClick={(e) => { e.stopPropagation(); onViewJD(job); }}
                        className="p-2 text-muted hover:text-accent hover:bg-accent/5 rounded-xl transition-all shadow-sm hover:scale-110 active:scale-95" 
                        title="View JD"
                      >
                        <FileImage size={18} />
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <a 
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.location)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-2 text-accent hover:bg-accent/10 rounded-xl transition-all"
                          title="View on Map"
                        >
                          <MapPin size={16} />
                        </a>
                        <span className="text-xs font-medium text-muted tracking-tight">{job.location}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-medium text-muted tracking-tight">{job.salary}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-medium text-ink px-3 py-1 bg-surface rounded-full w-fit tracking-tight border border-line">{job.department}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <select
                          disabled={!canEdit}
                          value={job.client || ''}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => updateJobClient(job.id, e.target.value)}
                          className={`bg-transparent border-none p-0 text-xs font-medium text-muted tracking-tight focus:ring-0 outline-none w-24 appearance-none ${canEdit ? 'cursor-pointer' : 'cursor-default'}`}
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
                      <button 
                        onClick={(e) => { e.stopPropagation(); onViewApplicants(job); }}
                        className="flex items-center gap-2 text-muted hover:text-accent transition-colors group/talent opacity-0 group-hover:opacity-100"
                        title="View Applicants"
                      >
                        <Users size={14} className="text-accent group-hover/talent:scale-110 transition-transform" />
                        <span className="text-xs font-medium tracking-tight">{job.applicants || 0}</span>
                        <div className="opacity-0 group-hover/talent:opacity-100 transition-opacity ml-1">
                          <ChevronRight size={12} />
                        </div>
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <select
                        disabled={!canEdit}
                        value={job.status}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleStatusChange(job.id, e.target.value)}
                        className={`px-4 py-2 rounded-2xl text-xs font-semibold tracking-tight border border-line focus:ring-4 focus:ring-accent/10 appearance-none transition-all shadow-sm ${
                          job.status === 'Open' ? 'bg-accent/10 text-accent border-accent/20' :
                          job.status === 'On Hold' ? 'bg-orange-50 dark:bg-orange-500/10 text-orange-500 dark:text-orange-400 border-orange-100 dark:border-orange-500/20' :
                          'bg-surface/50 text-muted border-line'
                        } ${canEdit ? 'cursor-pointer' : 'cursor-default'}`}
                      >
                        <option value="Open" className="bg-paper text-ink">OPEN</option>
                        <option value="Closed" className="bg-paper text-ink">CLOSED</option>
                        <option value="On Hold" className="bg-paper text-ink">ON HOLD</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {canEdit && (
                          <>
                            <button 
                              onClick={(e) => { e.stopPropagation(); onEditJob(job); }}
                              className="p-2.5 text-muted hover:text-accent hover:bg-accent/5 rounded-2xl transition-all opacity-0 group-hover:opacity-100 shadow-sm hover:scale-110 active:scale-95"
                              title="Edit"
                            >
                              <Pencil size={18} />
                            </button>
                            <button 
                              onClick={(e) => { e.stopPropagation(); setJobToDelete(job.id); }}
                              className="p-2.5 text-muted hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-2xl transition-all opacity-0 group-hover:opacity-100 shadow-sm hover:scale-110 active:scale-95"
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
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-line flex items-center justify-between bg-surface/10">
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

      <ConfirmModal 
        isOpen={!!jobToDelete}
        onClose={() => setJobToDelete(null)}
        onConfirm={() => jobToDelete && handleDelete(jobToDelete)}
        title="Delete Job Requisition"
        message="Are you sure you want to remove this job requisition? This action cannot be undone."
        confirmText="Delete Requisition"
      />
    </div>
  );
}
