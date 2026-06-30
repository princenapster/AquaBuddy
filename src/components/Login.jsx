import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Droplet, Lock, Mail, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { isMockMode } from '../firebase';

export default function Login() {
  const { login, error: authError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      return setError('Please fill in all fields');
    }
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to sign in. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async () => {
    setEmail('admin@aquabuddy.com');
    setPassword('admin123');
    setError('');
    setLoading(true);
    try {
      await login('admin@aquabuddy.com', 'admin123');
    } catch (err) {
      setError(err.message || 'Failed to quick log in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-tr from-sky-950 via-slate-900 to-cyan-900 p-4 relative overflow-hidden">
      
      {/* Decorative floating bubbles */}
      <div className="absolute top-10 left-10 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl animate-pulse"></div>
      <div className="absolute bottom-10 right-10 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl animate-pulse delay-700"></div>
      <div className="absolute top-1/2 left-1/3 w-20 h-20 bg-sky-400/5 rounded-full blur-xl animate-bounce duration-10000"></div>

      <div className="w-full max-w-md z-10">
        {/* App Logo & Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-gradient-to-tr from-sky-400 to-blue-600 text-white shadow-xl shadow-cyan-500/25 mb-4 animate-pulse">
            <Droplet className="w-8 h-8 fill-current" />
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight bg-gradient-to-r from-cyan-200 via-sky-100 to-blue-200 bg-clip-text text-transparent">
            AquaBuddy
          </h1>
          <p className="text-cyan-300/80 font-medium text-sm mt-1">
            Run Your Water Business Smarter
          </p>
        </div>

        {/* Login Card */}
        <div className="glassmorphism rounded-3xl p-8 shadow-2xl relative overflow-hidden border border-white/10">
          <h2 className="text-xl font-semibold text-white mb-6">Admin Sign In</h2>

          {/* Alert messages */}
          {(error || authError) && (
            <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
              <span>{error || authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-cyan-200/75 mb-2">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-5 h-5" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@aquabuddy.com"
                  className="w-full pl-11 pr-4 py-3 bg-slate-900/50 hover:bg-slate-900/85 focus:bg-slate-900/90 text-white border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all placeholder:text-slate-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-cyan-200/75 mb-2">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-5 h-5" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-11 py-3 bg-slate-900/50 hover:bg-slate-900/85 focus:bg-slate-900/90 text-white border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all placeholder:text-slate-500"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-sky-400 to-blue-500 hover:from-sky-350 hover:to-blue-450 focus:from-sky-500 focus:to-blue-600 text-white font-semibold rounded-2xl shadow-lg shadow-cyan-500/20 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center"
            >
              {loading ? (
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                "Log In"
              )}
            </button>
          </form>

          {/* Quick Mock Login helper */}
          {isMockMode && (
            <div className="mt-8 pt-6 border-t border-white/5 text-center">
              <p className="text-xs text-slate-400 mb-3">
                Running in Local Mock Mode
              </p>
              <button
                type="button"
                onClick={handleQuickLogin}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-400/10 hover:bg-cyan-400/20 text-cyan-300 text-xs font-semibold transition-all border border-cyan-400/20 active:scale-95"
              >
                <Droplet className="w-3.5 h-3.5 animate-bounce" />
                One-Click Quick Login
              </button>
              <p className="text-[10px] text-slate-500 mt-2">
                Credentials: admin@aquabuddy.com / admin123
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-cyan-300/40 mt-8">
          &copy; {new Date().getFullYear()} AquaBuddy. All rights reserved.
        </p>
      </div>
    </div>
  );
}
