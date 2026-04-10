import React, { useState } from 'react';
import { Plus, Search, Building2, User, Mail, MapPin, Trash2, Pencil, Globe, Phone, ExternalLink, Lock, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useClients } from '../hooks/useClients';
import { Client } from '../types';
import { ConfirmModal } from './modals/ConfirmModal';

interface ClientsProps {
  onAddClient: () => void;
  onEditClient: (client: Client) => void;
}

export default function Clients({ onAddClient, onEditClient }: ClientsProps) {
  const { clients, loading, error, deleteClient } = useClients();
  const [searchTerm, setSearchTerm] = useState('');
  const [clientToDelete, setClientToDelete] = useState<string | null>(null);

  const isManager = true;
  const isRecruiter = true;
  const isClient = false;

  const filteredClients = clients.filter(client => {
    const name = client.name || '';
    const pocName = client.pocName || '';
    const pocEmail = client.pocEmail || '';
    const location = client.location || '';
    const search = searchTerm.toLowerCase();
    
    return name.toLowerCase().includes(search) ||
           pocName.toLowerCase().includes(search) ||
           pocEmail.toLowerCase().includes(search) ||
           location.toLowerCase().includes(search);
  });

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-16 h-16 border-4 border-accent/10 border-t-accent rounded-full animate-spin mb-4" />
        <p className="text-sm font-bold text-muted tracking-tight uppercase opacity-50 animate-pulse">Loading Client Portfolio...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[400px] p-8 text-center">
        <div className="w-20 h-20 bg-red-50 rounded-[2rem] flex items-center justify-center text-red-500 mb-6 border border-red-100">
          <AlertTriangle size={32} strokeWidth={1.5} />
        </div>
        <h3 className="text-xl font-black tracking-tight text-ink mb-2">Failed to load clients</h3>
        <p className="text-muted text-sm max-w-xs font-medium mb-8">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-8 py-3 bg-ink text-white rounded-xl font-bold text-sm hover:scale-105 transition-transform"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="p-10 pb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <h1 className="text-5xl font-black tracking-tighter text-ink mb-2">Clients</h1>
            <p className="text-muted text-sm font-medium opacity-70">Manage your business partnerships</p>
          </div>
          {isManager && (
            <button 
              onClick={onAddClient}
              className="bg-transparent border border-line text-ink px-5 py-2.5 rounded-lg font-semibold text-sm hover:bg-accent/5 hover:border-accent/30 transition-all flex items-center gap-2 shadow-sm active:scale-95"
            >
              <Plus size={18} className="text-accent" />
              <span>Add New Client</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-4 bg-paper p-1.5 rounded-xl border border-line shadow-sm">
          <div className="flex-1 relative group">
            <Search size={18} className="absolute left-6 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-accent transition-colors" />
            <input 
              type="text" 
              placeholder="Search clients by name, POC, or location..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-surface border-none rounded-lg py-3 pl-16 pr-6 text-sm font-medium focus:ring-0 outline-none transition-all text-ink placeholder:text-muted/30"
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden px-10 pb-10">
        <div className="glass-card rounded-xl border border-line overflow-hidden bg-paper h-full flex flex-col shadow-sm">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface border-b border-line">
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">#</th>
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Client</th>
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Industry</th>
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">POC</th>
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Email</th>
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Contact</th>
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Location</th>
                  <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight">Status</th>
                  {isManager && <th className="px-6 py-5 text-sm font-bold text-ink tracking-tight text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <AnimatePresence mode="popLayout">
                  {filteredClients.length === 0 ? (
                    <motion.tr 
                      key="empty-state"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <td colSpan={isManager ? 9 : 8} className="px-6 py-24 text-center">
                        <div className="flex flex-col items-center justify-center text-center">
                          <div className="w-20 h-20 bg-surface rounded-[2rem] flex items-center justify-center text-muted mb-6 border border-line">
                            <Building2 size={32} strokeWidth={1.5} />
                          </div>
                          <h3 className="text-xl font-black tracking-tight text-ink mb-2">No clients found</h3>
                          <p className="text-muted text-xs max-w-xs font-medium">Try adjusting your search or add a new client to your portfolio.</p>
                        </div>
                      </td>
                    </motion.tr>
                  ) : (
                    filteredClients.map((client, index) => (
                      <motion.tr 
                        key={client.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ duration: 0.4, ease: "easeOut" }}
                        className="hover:bg-surface/50 dark:hover:bg-white/5 transition-colors group cursor-pointer"
                      >
                        <td className="px-6 py-4">
                          <span className="text-xs font-bold text-muted font-mono opacity-50">#{index + 1}</span>
                        </td>
                        <td className="px-6 py-6">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center text-sm font-bold shadow-lg shadow-accent/5 group-hover:scale-110 transition-transform">
                              {(client.name || '?').charAt(0).toUpperCase()}
                            </div>
                            <div className="flex flex-col">
                              <span className="font-bold text-sm text-ink group-hover:text-accent transition-colors tracking-tight">{client.name || 'Unknown Client'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-medium text-muted tracking-tight">{client.industry || 'N/A'}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-sm font-bold text-ink tracking-tight">
                            <User size={12} className="text-accent" />
                            {client.pocName || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-sm font-medium text-muted tracking-tight">
                            <Mail size={12} className="text-accent" />
                            {client.pocEmail || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-sm font-medium text-muted tracking-tight">
                            <Phone size={12} className="text-accent" />
                            {client.pocPhone || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-sm font-medium text-muted tracking-tight">
                            <MapPin size={12} className="text-accent" />
                            {client.location || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`text-xs font-black capitalize px-3 py-1 rounded-full border ${
                            client.status === 'Active' ? 'bg-accent/10 text-accent border-accent/20' :
                            client.status === 'Inactive' ? 'bg-slate-500/10 text-slate-500 border-slate-500/20' :
                            'bg-amber-500/10 text-amber-500 border-amber-500/20'
                          }`}>
                            {client.status || 'Active'}
                          </span>
                        </td>
                        {isManager && (
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button 
                                onClick={() => onEditClient(client)}
                                className="p-2 text-muted hover:text-accent hover:bg-accent/5 rounded-xl transition-all"
                                title="Edit Client"
                              >
                                <Pencil size={16} />
                              </button>
                              <button 
                                onClick={() => setClientToDelete(client.id)}
                                className="p-2 text-muted hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                                title="Delete Client"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        )}
                      </motion.tr>
                    ))
                  )}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Removed redundant empty state div */}

      <ConfirmModal
        isOpen={!!clientToDelete}
        onClose={() => setClientToDelete(null)}
        onConfirm={() => {
          if (clientToDelete) {
            deleteClient(clientToDelete);
            setClientToDelete(null);
          }
        }}
        title="Delete Client"
        message="Are you sure you want to delete this client? This action cannot be undone and may affect associated job requisitions."
        confirmText="Delete Client"
        type="danger"
      />
    </div>
  );
}
