import React from 'react';
import { Truck, LogIn, ShieldCheck, Construction, AlertTriangle, User, Shield, Briefcase, HardHat } from 'lucide-react';
import { signInWithGoogle } from '../firebase';
import { UserRole, User as AppUser } from '../types';

export default function Auth() {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleDemoLogin = (role: UserRole) => {
    sessionStorage.setItem('demoUser', JSON.stringify({
      uid: `demo-${role}`,
      email: `${role}@demo.com`,
      name: `Demo ${role.charAt(0).toUpperCase() + role.slice(1)}`,
      role: role,
      isDemo: true
    }));
    window.location.reload();
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      console.error('Login failed:', err);
      if (err.code === 'auth/popup-closed-by-user') {
        setError('The sign-in popup was closed before completion. Please try again.');
      } else {
        setError('An unexpected error occurred during sign-in.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetData = async () => {
    setLoading(true);
    try {
      const { resetDemoData } = await import('../utils/demoData');
      await resetDemoData();
      alert('System data has been reset to default demo state.');
    } catch (err) {
      console.error('Reset failed:', err);
      setError('Failed to reset system data.');
    } finally {
      setLoading(false);
    }
  };

  const demoRoles: { role: UserRole; icon: any; color: string }[] = [
    { role: 'admin', icon: Shield, color: 'rose' },
    { role: 'manager', icon: Briefcase, color: 'indigo' },
    { role: 'foreman', icon: HardHat, color: 'amber' },
    { role: 'worker', icon: User, color: 'emerald' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-indigo-100 border border-slate-100 overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2">
            {/* Left Side: Branding */}
            <div className="p-12 bg-slate-900 text-white flex flex-col justify-center items-center text-center">
              <div className="w-20 h-20 bg-indigo-600 rounded-3xl flex items-center justify-center mb-8 shadow-xl shadow-indigo-500/20 rotate-3 hover:rotate-0 transition-transform duration-300">
                <Truck className="text-white w-10 h-10" />
              </div>
              <h1 className="text-4xl font-black tracking-tight mb-3">RoadBuild Pro</h1>
              <p className="text-slate-400 font-medium mb-8">Inventory & Operations Management System</p>
              
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 mb-8">
                <div className="flex items-center gap-2 text-amber-500 mb-2 justify-center">
                  <AlertTriangle className="w-5 h-5" />
                  <span className="font-bold text-xs uppercase tracking-widest">Demo Mode</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  This is a prototype environment for testing purposes only. 
                  Security is disabled for ease of access.
                </p>
              </div>

              <div className="space-y-4 w-full">
                <button 
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-white text-slate-900 rounded-xl font-bold hover:bg-slate-100 transition-all active:scale-95 disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4" />
                  Sign in with Google
                </button>

                <button 
                  onClick={handleResetData}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-indigo-500 text-white rounded-xl font-bold hover:bg-indigo-400 transition-all active:scale-95 disabled:opacity-50"
                >
                  <Construction className="w-4 h-4" />
                  Reset System Data
                </button>
              </div>
            </div>

            {/* Right Side: Demo Access */}
            <div className="p-12 flex flex-col justify-center">
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Quick Access</h2>
                <p className="text-sm text-slate-500">Select a role to explore the system instantly.</p>
              </div>

              {error && (
                <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-600 text-sm font-medium mb-6 animate-in fade-in slide-in-from-top-2">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3">
                {demoRoles.map((item) => (
                  <button
                    key={item.role}
                    onClick={() => handleDemoLogin(item.role)}
                    className={`
                      flex items-center justify-between p-4 rounded-2xl border border-slate-100 bg-slate-50 hover:bg-white hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-50 transition-all group
                    `}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl bg-${item.color}-50 text-${item.color}-600 group-hover:scale-110 transition-transform`}>
                        <item.icon className="w-5 h-5" />
                      </div>
                      <div className="text-left">
                        <p className="font-bold text-slate-900 capitalize">Login as {item.role}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">No Password Required</p>
                      </div>
                    </div>
                    <LogIn className="w-5 h-5 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
                  </button>
                ))}
              </div>

              <div className="mt-8 pt-8 border-t border-slate-100">
                <div className="flex items-center gap-2 text-slate-400">
                  <ShieldCheck className="w-4 h-4" />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Demo Credentials</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-2">
                  All roles use password: <span className="text-slate-900 font-bold">1234</span>
                </p>
              </div>
            </div>
          </div>
        </div>
        
        <p className="text-center mt-8 text-xs text-slate-400 font-medium">
          Demo Mode – Not Secure – For Testing Purposes Only
        </p>
      </div>
    </div>
  );
}

