import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Users, Briefcase, Users2, Moon, Sun, Zap, Building2, Palette, Shield, LogOut } from 'lucide-react';
import { motion } from 'motion/react';
import { SettingsModal } from './modals/SettingsModal';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: any;
  onLogout?: () => void;
}

export default function Layout({ 
  children, 
  activeTab, 
  setActiveTab, 
  user,
  onLogout
}: LayoutProps) {
  const [time, setTime] = useState(new Date());
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark') || 
             localStorage.getItem('theme') === 'dark';
    }
    return false;
  });

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [currentColor, setCurrentColor] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('accentColor') || '#2C7BE5';
    }
    return '#2C7BE5';
  });

  const [rainbowColor, setRainbowColor] = useState('#2C7BE5');

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    if (currentColor === 'rainbow') {
      const colors = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899'];
      const updateColor = () => {
        const minute = new Date().getMinutes();
        setRainbowColor(colors[minute % colors.length]);
      };
      updateColor();
      const interval = setInterval(updateColor, 60000);
      return () => clearInterval(interval);
    }
  }, [currentColor]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const colorToApply = currentColor === 'rainbow' ? rainbowColor : currentColor;
      document.documentElement.style.setProperty('--color-accent', colorToApply);
      localStorage.setItem('accentColor', currentColor);
    }
  }, [currentColor, rainbowColor]);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const formattedDate = time.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });

  const navItems = [
    { id: 'insights', label: 'Insights', icon: LayoutDashboard },
    { id: 'pipeline', label: 'Pipeline', icon: Users },
    { id: 'jobs', label: 'Jobs', icon: Briefcase },
    { id: 'clients', label: 'Clients', icon: Building2 },
    { id: 'team', label: 'Team', icon: Users2 },
  ];

  const getRoleLabel = (role: string) => {
    return 'Administrator';
  };

  return (
    <div className="min-h-screen bg-surface text-ink font-sans selection:bg-accent/30">
      {/* Header */}
      <header className="h-20 bg-paper/80 dark:bg-paper/60 backdrop-blur-xl border-b border-line sticky top-0 z-40 px-8">
        <div className="w-full h-full flex items-center justify-between">
          <div className="flex items-center gap-16">
            <div className="flex items-center gap-3 group cursor-pointer" onClick={() => setActiveTab('insights')}>
              <div className="w-10 h-10 bg-accent rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 shadow-lg shadow-accent/10">
                <Zap size={20} className="text-white fill-white" />
              </div>
              <span className="font-black text-xl tracking-tighter text-ink">Talent Track workflow</span>
            </div>

            <nav className="flex items-center gap-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all duration-300 relative group ${
                    activeTab === item.id
                      ? 'text-ink bg-surface border border-line shadow-sm'
                      : 'text-muted hover:text-ink hover:bg-surface'
                  }`}
                >
                  <item.icon size={18} className={`${activeTab === item.id ? 'text-accent' : 'text-muted'}`} />
                  <span className="text-sm font-bold tracking-tight">{item.label}</span>
                  {activeTab === item.id && (
                    <motion.div 
                      layoutId="activeTab"
                      className="absolute -bottom-[21px] left-0 right-0 h-0.5 bg-accent"
                    />
                  )}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-8">
            <div className="flex items-center gap-6">
              <div className="text-right hidden lg:block">
                <div className="text-sm font-black text-accent tracking-widest uppercase font-sans">{formattedTime}</div>
                <div className="text-[10px] font-bold text-muted tracking-tight uppercase opacity-70">{formattedDate}</div>
              </div>
              <div className="flex items-center gap-4 pl-8 border-l border-line">
                <div className="text-right hidden md:block">
                  <div className="text-xs font-black text-ink tracking-tight">{user?.displayName || 'Guest User'}</div>
                  <div className="text-[10px] font-bold text-accent tracking-widest mt-0.5 font-sans flex items-center justify-end gap-1">
                    <Shield size={10} />
                    <span>{getRoleLabel(user?.role || '')}</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-surface border border-line flex items-center justify-center overflow-hidden shadow-sm">
                  <img 
                    src={user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=guest`} 
                    alt="Avatar"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <button 
                  onClick={() => setIsDark(!isDark)}
                  className="p-2.5 text-muted hover:text-accent hover:bg-accent/5 rounded-xl transition-all border border-transparent hover:border-accent/10"
                  title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                >
                  {isDark ? <Sun size={20} /> : <Moon size={20} />}
                </button>
                <button 
                  onClick={() => setIsSettingsOpen(true)}
                  className="p-2.5 text-muted hover:text-accent hover:bg-accent/5 rounded-xl transition-all border border-transparent hover:border-accent/10"
                  title="Appearance Settings"
                >
                  <Palette size={20} />
                </button>
                <button 
                  onClick={onLogout}
                  className="p-2.5 text-muted hover:text-red-500 hover:bg-red-500/5 rounded-xl transition-all border border-transparent hover:border-red-500/10"
                  title="Logout"
                >
                  <LogOut size={20} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>


      {/* Main Content */}
      <main className="p-8 bg-surface min-h-[calc(100vh-80px)]">
        <div className="w-full">
          {children}
        </div>
      </main>

      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentColor={currentColor}
        onColorChange={setCurrentColor}
      />
    </div>
  );
}
