import React, { useState } from 'react';
import { Activity, Lock, User, ShieldCheck, ChevronRight, AlertCircle } from 'lucide-react';

interface LoginScreenProps {
  onLogin: (username: string) => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Simulation of secure handshake
    setTimeout(() => {
      if (username.length > 0 && password.length > 0) {
        onLogin(username);
      } else {
        setError('Invalid credentials. Please provide ID and Password.');
        setIsLoading(false);
      }
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-medical-dark flex items-center justify-center relative overflow-hidden font-sans">
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-medical-dark to-medical-dark z-0"></div>
      <div className="absolute top-0 w-full h-1 bg-gradient-to-r from-transparent via-medical-500 to-transparent opacity-50"></div>

      <div className="relative z-10 w-full max-w-md p-6">
        {/* Header Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="bg-medical-500/10 p-4 rounded-full border border-medical-500/30 mb-4 shadow-[0_0_30px_-5px_rgba(14,165,233,0.3)]">
            <Activity className="text-medical-500" size={48} />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">SepsisGuard AI</h1>
          <p className="text-blue-300/60 text-sm mt-2 font-mono">CLINICAL DECISION SUPPORT SYSTEM v1.0</p>
        </div>

        {/* Login Card */}
        <div className="bg-medical-panel/80 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center gap-2 mb-6 text-sm text-emerald-400 bg-emerald-900/20 p-3 rounded-lg border border-emerald-900/50">
            <ShieldCheck size={16} />
            <span className="font-semibold">Secure Environment • HIPAA Compliant</span>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Clinician ID</label>
              <div className="relative group">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-medical-500 transition-colors" size={18} />
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-black/40 border border-gray-700 rounded-lg py-3 pl-10 pr-4 text-gray-200 placeholder-gray-600 focus:outline-none focus:border-medical-500 focus:ring-1 focus:ring-medical-500 transition-all"
                  placeholder="Ex: DR.VANCE.88"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Password</label>
              <div className="relative group">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-medical-500 transition-colors" size={18} />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black/40 border border-gray-700 rounded-lg py-3 pl-10 pr-4 text-gray-200 placeholder-gray-600 focus:outline-none focus:border-medical-500 focus:ring-1 focus:ring-medical-500 transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-400 text-sm bg-red-900/20 p-3 rounded border border-red-900/50 animate-pulse">
                <AlertCircle size={16} />
                {error}
              </div>
            )}

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-medical-500 hover:bg-medical-500/90 text-white font-bold py-3.5 rounded-lg shadow-lg shadow-medical-500/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-4"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Authenticating...
                </>
              ) : (
                <>
                  Access Monitor <ChevronRight size={18} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-700 text-center">
            <p className="text-xs text-gray-500 leading-relaxed">
              Authorized use only. All access is logged and audited. 
              <br />
              System Status: <span className="text-emerald-500 font-mono">OPERATIONAL</span>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center opacity-40">
           <p className="text-[10px] text-gray-400 font-mono uppercase">
             © 2024 SepsisGuard Systems • v2.4.1-RC
           </p>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;