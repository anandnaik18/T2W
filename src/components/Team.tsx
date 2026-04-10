import React, { useState } from 'react';
import { UserProfile } from '../types';
import { Mail, Shield, Search, UserPlus, Phone, Trash2, Pencil, Download, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useTeam } from '../hooks/useTeam';
import { useClients } from '../hooks/useClients';
import { downloadCSV } from '../utils/csv';

export default function Team({ onAddMember, onEditMember }: { onAddMember?: () => void, onEditMember?: (user: UserProfile) => void }) {
  const { team: users, totalCount, loadMore, loading, deleteMember } = useTeam();
  const { clients } = useClients();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('All Roles');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [isDownloadOptionsOpen, setIsDownloadOptionsOpen] = useState(false);

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.contact?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRole = filterRole === 'All Roles' || user.role === filterRole;
    
    return matchesSearch && matchesRole;
  }) || [];

  const totalPages = Math.ceil(totalCount / itemsPerPage);
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      const nextPage = currentPage + 1;
      if (nextPage * itemsPerPage > users.length) {
        loadMore();
      }
      setCurrentPage(nextPage);
    }
  };

  const handleDownload = (type: 'all' | 'page') => {
    let dataToDownload = [];
    if (type === 'all') {
      dataToDownload = filteredUsers;
    } else if (type === 'page') {
      dataToDownload = paginatedUsers;
    }
    
    if (dataToDownload.length > 0) {
      downloadCSV(dataToDownload, `team_members_${type}`);
    }
    setIsDownloadOptionsOpen(false);
  };

  const roleHierarchy: Record<string, { label: string, description: string, color: string, order: number }> = {
    'manager': { label: 'Leadership', description: 'Strategic oversight and platform administration', color: 'bg-rose-500', order: 1 },
    'recruiter': { label: 'Operations', description: 'Talent acquisition and pipeline management', color: 'bg-accent', order: 2 },
    'client': { label: 'Partner', description: 'Client-side access and collaboration', color: 'bg-indigo-500', order: 3 },
  };

  const getRoleInfo = (role: string) => {
    const r = role.toLowerCase();
    if (roleHierarchy[r]) return roleHierarchy[r];
    return { label: role, description: 'Custom team role', color: 'bg-slate-500', order: 99 };
  };

  const groupedUsers = filteredUsers.reduce((acc, user) => {
    const role = user.role?.toLowerCase() || 'recruiter';
    if (!acc[role]) acc[role] = [];
    acc[role].push(user);
    return acc;
  }, {} as Record<string, UserProfile[]>);

  const sortedRoles = Object.keys(groupedUsers).sort((a, b) => {
    const infoA = getRoleInfo(a);
    const infoB = getRoleInfo(b);
    return infoA.order - infoB.order;
  });

  const tableRows = sortedRoles.flatMap((roleKey) => {
    const roleUsers = groupedUsers[roleKey] || [];
    if (roleUsers.length === 0) return [];
    const info = getRoleInfo(roleKey);
    
    return roleUsers.map((user, idx) => ({ type: 'user' as const, user, idx, info }));
  });

  const roles = ['All Roles', ...Object.keys(roleHierarchy).map(r => roleHierarchy[r].label)];

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="flex items-end justify-between pb-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-4xl font-black text-ink tracking-tighter">Teams</h1>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => downloadCSV(filteredUsers, 'team_members')}
            className="p-2.5 text-muted hover:text-accent hover:bg-accent/5 rounded-lg transition-all border border-line bg-paper"
            title="Download CSV"
          >
            <Download size={18} />
          </button>
          <button 
            onClick={onAddMember}
            className="bg-transparent border border-line text-ink px-5 py-2.5 rounded-lg font-semibold text-sm shadow-sm hover:bg-accent/5 hover:border-accent/30 transition-all flex items-center gap-2 active:scale-95"
          >
            <UserPlus size={18} className="text-accent" />
            <span>Add Member</span>
          </button>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="flex items-center gap-4 bg-paper p-1.5 rounded-xl border border-line shadow-sm">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input 
            type="text" 
            placeholder="Search by name, email or contact..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-transparent border-none rounded-lg py-2.5 pl-12 pr-4 text-sm font-medium focus:ring-0 outline-none text-ink placeholder:text-muted/40"
          />
        </div>
        <div className="h-8 w-px bg-line" />
        <select 
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="bg-transparent border-none rounded-lg py-2.5 px-6 text-sm font-semibold focus:ring-0 outline-none cursor-pointer text-ink capitalize"
        >
          {roles.map(role => (
            <option key={role} value={role}>{role}</option>
          ))}
        </select>
      </div>

      {/* Hierarchical Sections */}
      <div className="space-y-12">
        <div className="glass-card rounded-xl border border-line overflow-hidden bg-paper shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface/50 border-b border-line">
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">#</th>
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Member</th>
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Level</th>
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Role</th>
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Client</th>
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Email</th>
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Contact</th>
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="">
                <AnimatePresence mode="popLayout">
                  {tableRows.map((row) => (
                    <motion.tr 
                      key={row.user.uid}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ duration: 0.4, ease: "easeOut" }}
                      className="hover:bg-surface/50 dark:hover:bg-white/5 transition-colors group cursor-pointer border-b border-slate-300 dark:border-slate-700"
                    >
                      <td className="px-6 py-4">
                        <span className="text-xs font-bold text-muted font-mono opacity-50">#{row.idx + 1}</span>
                      </td>
                      <td className="px-6 py-6">
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <img
                              src={row.user.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${row.user.uid}`}
                              alt={row.user.name}
                              className="w-10 h-10 rounded-xl border border-line shadow-sm group-hover:scale-110 transition-transform"
                              referrerPolicy="no-referrer"
                            />
                            <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 ${row.info.color} border-2 border-paper rounded-full`} />
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold text-sm text-ink group-hover:text-accent transition-colors tracking-tight">{row.user.name || 'Anonymous'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-xs font-black capitalize px-3 py-1 rounded-full border ${row.info.color.replace('bg-', 'bg-')}/10 ${row.info.color.replace('bg-', 'text-')} ${row.info.color.replace('bg-', 'border-')}/20`}>
                          {row.info.label}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium text-ink px-3 py-1 bg-surface rounded-full w-fit tracking-tight border border-line capitalize font-bold">
                          {row.user.role?.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-bold text-muted truncate max-w-[120px] block">
                          {row.user.clientId ? clients.find(c => c.id === row.user.clientId)?.name || 'Linked Client' : '—'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-sm font-medium text-muted tracking-tight">
                          <Mail size={12} className="text-accent" />
                          {row.user.email}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-sm font-medium text-muted tracking-tight">
                          <Phone size={12} className="text-accent" />
                          {row.user.contact || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => onEditMember?.(row.user)}
                            className="p-2 text-muted hover:text-accent hover:bg-accent/5 rounded-xl transition-all"
                            title="Edit Member"
                          >
                            <Pencil size={16} />
                          </button>
                          <button 
                            onClick={() => deleteMember(row.user.uid)}
                            className="p-2 text-muted hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                            title="Delete Member"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </div>

        {filteredUsers.length === 0 && !loading && (
          <div className="py-32 text-center">
            <div className="w-20 h-20 bg-surface rounded-[32px] flex items-center justify-center mx-auto mb-6 text-muted">
              <Search size={32} />
            </div>
            <h3 className="text-xl font-black text-ink tracking-tight">No members found</h3>
            <p className="text-muted font-medium mt-2">Try adjusting your search or filter criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
}
