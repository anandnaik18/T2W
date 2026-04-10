import React, { useState, useEffect } from 'react';
import { 
  Users, Briefcase, Zap, TrendingUp, ArrowUpRight, 
  Clock, UserPlus, ChevronRight, Activity as ActivityIcon,
  Target, Award, BarChart3, MoreHorizontal, Users2, ShieldCheck,
  Phone, Mail, Calendar as CalendarIcon
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, AreaChart, Area, Cell, PieChart, Pie
} from 'recharts';
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { motion } from 'motion/react';
import { Candidate, Job, Activity, UserProfile } from '../types';
import { useDashboard } from '../hooks/useDashboard';
import ScheduledEvents from './ScheduledEvents';

export default function Dashboard({ onOpenNewJob, onOpenNewTalent, onGoToTeam, onAddEvent }: { 
  onOpenNewJob: () => void, 
  onOpenNewTalent: () => void, 
  onGoToTeam: () => void,
  onAddEvent: () => void
}) {
  const { counts, teamMembers, chartData, loading } = useDashboard();

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header Section */}
      <div className="flex items-end justify-between pb-4 mb-4">
        <div>
          <h1 className="text-4xl font-bold text-ink tracking-tight mb-1">Recruitment Insights</h1>
          <p className="text-muted font-medium">Recruitment Intelligence Platform for real-time workforce performance metrics.</p>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-4">
            <button 
              onClick={onAddEvent}
              className="bg-transparent border border-line text-ink px-6 py-3 rounded-2xl font-bold text-sm hover:bg-accent/5 hover:border-accent/30 transition-all flex items-center gap-2 shadow-sm active:scale-95"
            >
              <CalendarIcon size={18} className="text-accent" />
              <span>Add Event</span>
            </button>
            <button 
              onClick={onOpenNewTalent}
              className="bg-transparent border border-line text-ink px-6 py-3 rounded-2xl font-bold text-sm hover:bg-accent/5 hover:border-accent/30 transition-all flex items-center gap-2 shadow-sm active:scale-95"
            >
              <UserPlus size={18} className="text-indigo-600" />
              <span>New Talent</span>
            </button>
            <button 
              onClick={onOpenNewJob}
              className="bg-transparent border border-line text-ink px-6 py-3 rounded-2xl font-bold text-sm hover:bg-accent/5 hover:border-accent/30 transition-all flex items-center gap-2 shadow-sm active:scale-95"
            >
              <Briefcase size={18} className="text-emerald-600" />
              <span>New Position</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Total Talent" value={counts.talent} icon={<Users size={24} />} />
        <StatCard label="Active Candidates" value={counts.active} icon={<Clock size={24} />} />
        <StatCard label="Open Roles" value={counts.roles} icon={<Briefcase size={24} />} />
        <StatCard label="Total Hires" value={counts.hired} icon={<Award size={24} />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Chart Section */}
        <div className="bg-paper rounded-3xl p-8 border border-line shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-surface text-muted rounded-xl flex items-center justify-center">
                <BarChart3 size={20} />
              </div>
              <h3 className="font-bold text-lg text-ink">Recruitment Trends</h3>
            </div>
            <div className="flex items-center gap-4">
              <LegendItem color="var(--color-accent)" label="Hires" />
              <LegendItem color="var(--color-ink)" label="Interviews" />
              <LegendItem color="#F43F5E" label="Rejections" />
            </div>
          </div>
          
          <div className="h-[350px] relative group/chart flex items-center justify-center">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={8} barCategoryGap={32}>
                  <defs>
                    <linearGradient id="hiresGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-accent)" stopOpacity={1} />
                      <stop offset="100%" stopColor="var(--color-accent)" stopOpacity={0.4} />
                    </linearGradient>
                    <linearGradient id="interviewsGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-ink)" stopOpacity={1} />
                      <stop offset="100%" stopColor="var(--color-ink)" stopOpacity={0.4} />
                    </linearGradient>
                    <linearGradient id="rejectsGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F43F5E" stopOpacity={1} />
                      <stop offset="100%" stopColor="#F43F5E" stopOpacity={0.4} />
                    </linearGradient>
                    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur in="SourceAlpha" stdDeviation="3" />
                      <feOffset dx="0" dy="4" result="offsetblur" />
                      <feComponentTransfer>
                        <feFuncA type="linear" slope="0.2" />
                      </feComponentTransfer>
                      <feMerge>
                        <feMergeNode />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-line)" opacity={0.3} />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fontSize: 10, fill: 'var(--color-muted)', fontWeight: 700}} 
                    dy={10}
                  />
                  <YAxis hide />
                  <Tooltip 
                    cursor={{fill: 'var(--color-surface)', opacity: 0.6, radius: 10}}
                    contentStyle={{ 
                      backgroundColor: 'var(--color-paper)',
                      borderRadius: '24px', 
                      border: '1px solid var(--color-line)', 
                      boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)', 
                      padding: '20px',
                      backdropFilter: 'blur(8px)'
                    }}
                    itemStyle={{ color: 'var(--color-ink)', fontSize: '13px', fontWeight: '800' }}
                    labelStyle={{ color: 'var(--color-muted)', fontWeight: '800', marginBottom: '12px', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em' }}
                  />
                  <Bar 
                    dataKey="hires" 
                    fill="url(#hiresGradient)" 
                    radius={[8, 8, 0, 0]} 
                    barSize={14} 
                    activeBar={{ opacity: 1, stroke: 'var(--color-accent)', strokeWidth: 2 }}
                    filter="url(#shadow)"
                  />
                  <Bar 
                    dataKey="interviews" 
                    fill="url(#interviewsGradient)" 
                    radius={[8, 8, 0, 0]} 
                    barSize={14} 
                    activeBar={{ opacity: 1, stroke: 'var(--color-ink)', strokeWidth: 2 }}
                    filter="url(#shadow)"
                  />
                  <Bar 
                    dataKey="rejects" 
                    fill="url(#rejectsGradient)" 
                    radius={[8, 8, 0, 0]} 
                    barSize={14} 
                    activeBar={{ opacity: 1, stroke: '#F43F5E', strokeWidth: 2 }}
                    filter="url(#shadow)"
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center gap-4 text-center">
                <div className="w-16 h-16 bg-surface rounded-2xl flex items-center justify-center text-muted/30">
                  <BarChart3 size={32} />
                </div>
                <div>
                  <p className="text-sm font-bold text-ink">No Trend Data Yet</p>
                  <p className="text-xs text-muted font-medium mt-1">Add candidates to see recruitment metrics.</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Scheduled Events Section */}
        <div className="h-full min-h-[500px]">
          <ScheduledEvents />
        </div>
      </div>

      {/* Job Postings Section */}
      <div className="bg-paper rounded-3xl p-8 border border-line shadow-sm">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-surface text-muted rounded-xl flex items-center justify-center">
              <Briefcase size={20} />
            </div>
            <h3 className="font-bold text-lg text-ink">Job Postings Overview</h3>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-accent/5 dark:bg-accent/10 rounded-2xl border border-accent/10 dark:border-accent/20 flex items-center justify-between group hover:scale-[1.02] transition-transform cursor-pointer">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-accent text-white rounded-xl flex items-center justify-center shadow-lg shadow-accent/20">
                <Zap size={18} />
              </div>
              <div>
                <p className="text-sm font-bold text-ink">Open Positions</p>
                <p className="text-[10px] text-accent font-bold tracking-tight uppercase opacity-70">Actively Hiring</p>
              </div>
            </div>
            <span className="text-2xl font-bold text-accent">{counts.openJobs || 0}</span>
          </div>

          <div className="p-6 bg-muted/5 dark:bg-muted/10 rounded-2xl border border-line flex items-center justify-between group hover:scale-[1.02] transition-transform cursor-pointer">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-muted/20 text-muted rounded-xl flex items-center justify-center">
                <Clock size={18} />
              </div>
              <div>
                <p className="text-sm font-bold text-ink">On Hold</p>
                <p className="text-[10px] text-muted font-bold tracking-tight uppercase opacity-70">Paused Requisitions</p>
              </div>
            </div>
            <span className="text-2xl font-bold text-muted">{counts.holdJobs || 0}</span>
          </div>

          <div className="p-6 bg-rose-500/5 dark:bg-rose-500/10 rounded-2xl border border-rose-500/10 dark:border-rose-500/20 flex items-center justify-between group hover:scale-[1.02] transition-transform cursor-pointer">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-rose-500 text-white rounded-xl flex items-center justify-center shadow-lg shadow-rose-500/20">
                <ShieldCheck size={18} />
              </div>
              <div>
                <p className="text-sm font-bold text-ink">Closed</p>
                <p className="text-[10px] text-rose-500 font-bold tracking-tight uppercase opacity-70">Filled Or Cancelled</p>
              </div>
            </div>
            <span className="text-2xl font-bold text-rose-500">{counts.closedJobs || 0}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function LegendItem({ color, label }: { color: string, label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
      <span className="text-[10px] font-bold tracking-tight uppercase opacity-50 text-muted font-sans">{label}</span>
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string, value: string | number, icon: React.ReactNode }) {
  return (
    <div className="glass-card p-10 relative overflow-hidden group hover:border-accent/30 transition-all hover:shadow-xl hover:shadow-ink/5">
      <div className="absolute top-8 right-8 p-3 bg-surface rounded-2xl text-muted group-hover:text-accent group-hover:bg-accent/5 transition-all">
        {icon}
      </div>
      <div className="space-y-1">
        <p className="text-[10px] font-bold text-muted tracking-tight uppercase opacity-50 font-sans">{label}</p>
        <h2 className="text-5xl font-bold text-ink tracking-tight tabular-nums">{value}</h2>
      </div>
    </div>
  );
}
