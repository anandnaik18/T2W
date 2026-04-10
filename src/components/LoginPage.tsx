import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Lock, Search, Users, Briefcase, CheckCircle2, Globe, Zap } from 'lucide-react';
import { signInWithPopup, GoogleAuthProvider, signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';

interface LoginPageProps {
  onLogin: (user: any) => void;
}

const FloatingParticle = ({ delay = 0, x = 0, y = 0, size = 10 }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0 }}
    animate={{ 
      opacity: [0, 0.5, 0],
      scale: [0, 1, 0],
      x: [x, x + (Math.random() - 0.5) * 100],
      y: [y, y + (Math.random() - 0.5) * 100]
    }}
    transition={{ 
      duration: 3 + Math.random() * 2,
      delay,
      repeat: Infinity,
      ease: "easeInOut"
    }}
    className="absolute rounded-full bg-[#00C18E]/20"
    style={{ width: size, height: size }}
  />
);

const TalentNode = ({ delay = 0, x = 0, y = 0 }) => (
  <motion.div
    initial={{ scale: 0, opacity: 0 }}
    animate={{ scale: 1, opacity: 1 }}
    transition={{ delay, duration: 0.5 }}
    className="absolute"
    style={{ left: `${x}%`, top: `${y}%` }}
  >
    <motion.div
      animate={{ y: [0, -10, 0] }}
      transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay }}
      className="w-12 h-12 bg-white rounded-2xl shadow-lg flex items-center justify-center text-[#00C18E] border border-[#00C18E]/10"
    >
      <Users size={20} />
    </motion.div>
  </motion.div>
);

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isHovered, setIsHovered] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      onLogin(result.user);
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message || 'Failed to sign in with Google');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Please enter both username (email) and password');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const result = await signInWithEmailAndPassword(auth, username, password);
      onLogin(result.user);
    } catch (err: any) {
      console.error('Email login error:', err);
      setError(err.message || 'Failed to sign in with email and password');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleEmailLogin(e);
  };

  return (
    <div className="min-h-screen w-full flex overflow-hidden bg-white font-sans">
      {/* Left Side - Dynamic Recruitment Illustration */}
      <motion.div 
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="hidden lg:flex lg:w-1/2 relative bg-[#00C18E] overflow-hidden items-center justify-center"
      >
        {/* Animated Background Gradients */}
        <motion.div 
          animate={{ 
            scale: [1, 1.2, 1],
            rotate: [0, 90, 0]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.2),transparent_70%)]"
        />
        
        {/* Talent Nodes Network */}
        <TalentNode x={20} y={20} delay={0.2} />
        <TalentNode x={80} y={30} delay={0.4} />
        <TalentNode x={15} y={70} delay={0.6} />
        <TalentNode x={75} y={80} delay={0.8} />

        {/* Connecting Lines (SVG) */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20">
          <motion.path
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2, delay: 1 }}
            d="M 20% 20% L 80% 30% L 75% 80% L 15% 70% Z"
            stroke="white"
            strokeWidth="1"
            fill="none"
          />
        </svg>

        {/* Illustration Container */}
        <div className="relative z-10 flex flex-col items-center">
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="relative"
          >
            {/* Phone Illustration Mockup */}
            <div className="w-64 h-[500px] bg-[#1A1A2E] rounded-[3rem] border-8 border-[#2D2D44] relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-[#2D2D44] rounded-b-2xl z-20" />
              
              {/* Dynamic Content Inside Phone */}
              <div className="absolute inset-0 p-6 flex flex-col gap-4 pt-12">
                {[1, 2, 3, 4].map((i) => (
                  <motion.div
                    key={i}
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.8 + (i * 0.1) }}
                    className="h-12 bg-white/10 rounded-xl flex items-center px-3 gap-3"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#00C18E]/40" />
                    <div className="flex-1 space-y-2">
                      <div className="h-2 w-20 bg-white/20 rounded" />
                      <div className="h-1.5 w-12 bg-white/10 rounded" />
                    </div>
                  </motion.div>
                ))}
                
                {/* Scanning Animation */}
                <motion.div 
                  animate={{ y: [0, 400, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                  className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#00C18E] to-transparent shadow-[0_0_15px_#00C18E]"
                />
              </div>

              {/* Person Sitting on Phone (Improved SVG) */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                >
                  <svg width="180" height="260" viewBox="0 0 200 300" fill="none">
                    <path d="M100 60 C 120 60, 130 80, 100 100 C 70 80, 80 60, 100 60" fill="#FFD1D1" />
                    <rect x="70" y="110" width="60" height="80" rx="12" fill="white" />
                    <rect x="85" y="110" width="10" height="45" fill="#A0522D" />
                    <motion.rect 
                      animate={{ rotate: [0, 10, 0] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      x="55" y="115" width="15" height="60" rx="7" fill="#FFD1D1" 
                    />
                    <motion.rect 
                      animate={{ rotate: [0, -10, 0] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      x="130" y="115" width="15" height="60" rx="7" fill="#FFD1D1" 
                    />
                    <rect x="65" y="190" width="25" height="70" rx="8" fill="#333" />
                    <rect x="110" y="190" width="25" height="70" rx="8" fill="#333" />
                  </svg>
                </motion.div>
              </div>
            </div>
            
            {/* Floating Recruitment Icons */}
            <motion.div 
              animate={{ y: [0, -20, 0], rotate: [0, 10, 0] }}
              transition={{ duration: 5, repeat: Infinity }}
              className="absolute -top-12 -right-8 w-16 h-16 bg-white rounded-2xl shadow-xl flex items-center justify-center text-[#00C18E]"
            >
              <Briefcase size={28} />
            </motion.div>
            <motion.div 
              animate={{ y: [0, 20, 0], rotate: [0, -10, 0] }}
              transition={{ duration: 6, repeat: Infinity }}
              className="absolute top-1/2 -left-12 w-14 h-14 bg-white rounded-2xl shadow-xl flex items-center justify-center text-[#00C18E]"
            >
              <Search size={24} />
            </motion.div>
          </motion.div>
        </div>
      </motion.div>

      {/* Right Side - Login Form with Live Background */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 relative overflow-hidden">
        {/* Background Motion Graphics */}
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(20)].map((_, i) => (
            <FloatingParticle 
              key={i} 
              delay={i * 0.2} 
              x={Math.random() * 800} 
              y={Math.random() * 800} 
              size={Math.random() * 15 + 5}
            />
          ))}
          
          {/* Subtle Grid Pattern */}
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#00C18E 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="w-full max-w-md space-y-12 relative z-10"
        >
          {/* Dynamic Recruitment Header */}
          <div className="flex flex-col items-center space-y-8">
            <motion.div 
              onHoverStart={() => setIsHovered(true)}
              onHoverEnd={() => setIsHovered(false)}
              className="relative"
            >
              {/* Animated Rings */}
              <motion.div 
                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.2, 0.5] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="absolute inset-0 -m-4 rounded-full border-2 border-[#00C18E]/20"
              />
              <motion.div 
                animate={{ scale: [1, 1.4, 1], opacity: [0.3, 0.1, 0.3] }}
                transition={{ duration: 4, repeat: Infinity }}
                className="absolute inset-0 -m-8 rounded-full border border-[#00C18E]/10"
              />

              <motion.div 
                animate={isHovered ? { rotate: 360 } : { rotate: 0 }}
                transition={{ duration: 1, ease: "easeInOut" }}
                className="w-32 h-32 rounded-3xl bg-gradient-to-br from-[#00C18E] to-[#00A87B] flex items-center justify-center shadow-2xl shadow-[#00C18E]/30 relative overflow-hidden"
              >
                {/* Animated Icon Content */}
                <AnimatePresence mode="wait">
                  {isHovered ? (
                    <motion.div
                      key="search"
                      initial={{ scale: 0, rotate: -90 }}
                      animate={{ scale: 1, rotate: 0 }}
                      exit={{ scale: 0, rotate: 90 }}
                    >
                      <Search size={48} className="text-white" />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="users"
                      initial={{ scale: 0, rotate: -90 }}
                      animate={{ scale: 1, rotate: 0 }}
                      exit={{ scale: 0, rotate: 90 }}
                    >
                      <Users size={48} className="text-white" />
                    </motion.div>
                  )}
                </AnimatePresence>
                
                {/* Glossy Overlay */}
                <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent" />
              </motion.div>

              {/* Floating Badges */}
              <motion.div 
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute -top-2 -right-2 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center text-[#00C18E] border border-[#00C18E]/10"
              >
                <CheckCircle2 size={20} />
              </motion.div>
            </motion.div>

            <div className="text-center space-y-2">
              <h1 className="text-5xl font-black text-[#333] tracking-tight">WELCOME</h1>
              <p className="text-sm font-bold text-[#00C18E] tracking-[0.2em] uppercase opacity-80">Recruitment Intelligence</p>
            </div>
          </div>

          {/* Form */}
          <div className="space-y-8">
            {error && (
              <div className="p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-sm font-bold">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <motion.button
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleGoogleLogin}
                disabled={isLoading}
                className="w-full bg-white border-2 border-gray-100 text-gray-700 py-5 rounded-2xl text-lg font-black tracking-tight shadow-xl hover:shadow-2xl hover:border-[#00C18E]/30 transition-all flex items-center justify-center gap-4 group disabled:opacity-50"
              >
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-6 h-6" />
                <span>Continue with Google</span>
              </motion.button>

              <div className="relative py-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-100"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-4 text-gray-400 font-bold tracking-widest">Or use credentials</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleEmailLogin} className="space-y-8">
            <div className="space-y-6">
              {/* Username Field */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Email Address</label>
                <div className="relative group">
                  <User className="absolute left-0 top-1/2 -translate-y-1/2 text-[#00C18E] w-6 h-6 transition-transform group-focus-within:scale-110" />
                  <input
                    type="email"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-transparent border-b-2 border-gray-100 py-4 pl-10 pr-4 text-xl font-bold text-gray-700 focus:outline-none focus:border-[#00C18E] transition-all placeholder:text-gray-200"
                    placeholder="Enter your email"
                    required
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Password</label>
                <div className="relative group">
                  <Lock className="absolute left-0 top-1/2 -translate-y-1/2 text-gray-300 w-6 h-6 transition-transform group-focus-within:scale-110 group-focus-within:text-[#00C18E]" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent border-b-2 border-gray-100 py-4 pl-10 pr-4 text-xl font-bold text-gray-700 focus:outline-none focus:border-[#00C18E] transition-all placeholder:text-gray-200"
                    placeholder="••••••••"
                  />
                </div>
              </div>
            </div>

            {/* Forgot Password */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded border border-gray-200 flex items-center justify-center">
                  <div className="w-2 h-2 bg-[#00C18E] rounded-sm" />
                </div>
                <span className="text-xs font-bold text-gray-400">Remember me</span>
              </div>
              <button type="button" className="text-xs font-bold text-gray-400 hover:text-[#00C18E] transition-colors">
                Forgot Password?
              </button>
            </div>

            {/* Login Button */}
            <motion.button
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              className="w-full bg-gradient-to-r from-[#00C18E] to-[#00A87B] text-white py-5 rounded-2xl text-xl font-black tracking-widest shadow-2xl shadow-[#00C18E]/30 hover:shadow-[#00C18E]/40 transition-all flex items-center justify-center gap-3 group"
            >
              <span>LOGIN</span>
              <motion.div
                animate={{ x: [0, 5, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <Zap size={20} className="fill-current" />
              </motion.div>
            </motion.button>
          </form>
        </div>

        {/* Footer Info */}
          <div className="pt-8 flex items-center justify-center gap-8 border-t border-gray-50">
            <div className="flex items-center gap-2 text-gray-400">
              <Globe size={14} />
              <span className="text-[10px] font-bold uppercase tracking-wider">Global Access</span>
            </div>
            <div className="flex items-center gap-2 text-gray-400">
              <Users size={14} />
              <span className="text-[10px] font-bold uppercase tracking-wider">Secure Portal</span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
