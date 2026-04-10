import React from 'react';
import { Clock, ShieldCheck, History, Zap, Briefcase } from 'lucide-react';

interface Activity {
  id: string;
  candidateId?: string;
  jobId?: string;
  role?: string;
  user: string;
  action: string;
  target: string;
  from?: string;
  to?: string;
  timestamp: string;
  color?: string;
}

interface TimelineProps {
  activities: Activity[];
  jobId?: string;
  role?: string;
}

export function Timeline({ activities, jobId, role }: TimelineProps) {
  return (
    <div className="w-[400px] bg-paper p-12 flex flex-col border-l border-line overflow-hidden">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-surface rounded-xl flex items-center justify-center text-muted shadow-sm">
            <Clock size={20} strokeWidth={3} />
          </div>
          <h3 className="text-[10px] font-black text-ink tracking-[0.3em]">Timeline & Activity</h3>
        </div>
        <div className="w-10 h-10 bg-accent/5 rounded-xl flex items-center justify-center text-accent shadow-sm">
          <ShieldCheck size={20} strokeWidth={3} />
        </div>
      </div>

      {/* Job Info Section - Always Show */}
      <div className="mb-10 p-5 bg-surface border border-line rounded-2xl shadow-sm">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-6 h-6 rounded-lg bg-accent/10 flex items-center justify-center text-accent">
            <Briefcase size={12} />
          </div>
          <span className="text-[10px] font-black tracking-widest text-muted uppercase">Target Position</span>
        </div>
        <div className="space-y-1">
          <p className="text-xs font-bold text-ink tracking-tight">{role || 'No role specified'}</p>
          <p className="text-[10px] font-black text-accent tracking-widest uppercase">Ref: {jobId || 'N/A'}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar pr-4">
        {activities.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-8">
            <div className="w-32 h-32 rounded-[40px] border-2 border-dashed border-line flex items-center justify-center text-muted/20 bg-surface/30">
              <History size={48} strokeWidth={1} />
            </div>
            <div className="space-y-3">
              <h4 className="text-[10px] font-black text-ink tracking-[0.4em]">No History Recorded</h4>
            </div>
          </div>
        ) : (
          <div className="space-y-10 relative before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-px before:bg-line">
            {activities.map((activity) => (
              <div key={activity.id} className="relative pl-12 group">
                <div className={`absolute left-0 top-1 w-8 h-8 rounded-xl ${activity.color || 'bg-muted'} flex items-center justify-center text-white shadow-xl shadow-ink/10 z-10 group-hover:scale-110 transition-transform`}>
                  <Zap size={14} fill="currentColor" strokeWidth={3} />
                </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-ink tracking-[0.1em]">{activity.user}</span>
                      <span className="text-[8px] font-black text-muted tracking-[0.2em] bg-surface px-2 py-1 rounded-md border border-line">
                        {new Date(activity.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    <p className="text-xs text-muted font-black tracking-widest leading-relaxed">
                      <span className="text-accent font-black mr-1">{activity.action}</span>
                      {activity.role || role || activity.target} {activity.to && <span className="text-muted/40 italic">to {activity.to}</span>}
                    </p>
                    <div className="text-[8px] font-black text-muted/30 tracking-[0.3em]">
                      {new Date(activity.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-auto pt-10 border-t border-line">
        <div className="flex items-center gap-5 p-5 bg-surface border border-line rounded-[32px] shadow-sm group hover:border-accent/30 transition-all">
          <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center text-accent font-black shadow-xl shadow-accent/5 group-hover:scale-110 transition-transform">
            G
          </div>
          <div>
            <div className="font-black text-xs tracking-widest text-ink">Guest User</div>
            <div className="text-[8px] font-black text-accent tracking-[0.4em] mt-1 opacity-80 uppercase">Recruiter Account</div>
          </div>
        </div>
      </div>
    </div>
  );
}
