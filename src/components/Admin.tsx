import React from 'react';
import { 
  Users, 
  ShieldCheck, 
  UserPlus, 
  Search, 
  MoreVertical, 
  Edit2, 
  Trash2,
  Lock,
  Unlock,
  Mail,
  User as UserIcon,
  ShieldAlert,
  Settings,
  Plus,
  X,
  Database,
  RefreshCw
} from 'lucide-react';
import { collection, onSnapshot, updateDoc, doc, deleteDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { User, UserRole, SystemSettings } from '../types';
import { useSettings } from '../hooks/useSettings';
import { resetDemoData } from '../utils/demoData';

export default function Admin() {
  const [users, setUsers] = React.useState<User[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [activeTab, setActiveTab] = React.useState<'users' | 'settings'>('users');
  const [isResetting, setIsResetting] = React.useState(false);
  const { settings, updateSettings } = useSettings();

  React.useEffect(() => {
    const unsub = onSnapshot(collection(db, 'users'), (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as User)));
    });
    return () => unsub();
  }, []);

  const handleResetDemoData = async () => {
    if (window.confirm('This will delete all current sites, workers, equipment, and materials and restore the default demo dataset. Are you sure?')) {
      setIsResetting(true);
      try {
        await resetDemoData();
        alert('Demo data has been reset successfully.');
      } catch (error) {
        console.error('Error resetting demo data:', error);
        alert('Failed to reset demo data.');
      } finally {
        setIsResetting(false);
      }
    }
  };

  const handleRoleChange = async (uid: string, newRole: UserRole) => {
    try {
      await updateDoc(doc(db, 'users', uid), { role: newRole });
    } catch (error) {
      console.error('Error updating role:', error);
    }
  };

  const handleDeleteUser = async (uid: string) => {
    if (window.confirm('Are you sure you want to remove this user? They will lose all access.')) {
      await deleteDoc(doc(db, 'users', uid));
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">System Administration</h1>
          <p className="text-slate-500 mt-1">Manage user roles and system-wide access control.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleResetDemoData}
            disabled={isResetting}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all disabled:opacity-50"
          >
            {isResetting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Database className="w-4 h-4" />
            )}
            Reset Demo Data
          </button>
          <div className="bg-amber-50 text-amber-600 px-4 py-2 rounded-xl border border-amber-100 flex items-center gap-2 text-sm font-bold">
            <ShieldAlert className="w-4 h-4" />
            Admin Mode Active
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="flex items-center gap-4 border-b border-slate-200">
        <button 
          onClick={() => setActiveTab('users')}
          className={`px-6 py-3 text-sm font-bold transition-all border-b-2 ${activeTab === 'users' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
          User Management
        </button>
        <button 
          onClick={() => setActiveTab('settings')}
          className={`px-6 py-3 text-sm font-bold transition-all border-b-2 ${activeTab === 'settings' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
          System Parameters
        </button>
      </div>

      {activeTab === 'users' ? (
        /* User Management */
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                <Users className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">User Management</h2>
            </div>
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search users..." 
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">User Profile</th>
                  <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Current Role</th>
                  <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Access Level</th>
                  <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredUsers.map((user) => (
                  <tr key={user.uid} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-bold text-lg border border-slate-200">
                          {user.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{user.name}</p>
                          <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                            <Mail className="w-3 h-3" />
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <select 
                        value={user.role}
                        onChange={(e) => handleRoleChange(user.uid, e.target.value as UserRole)}
                        className={`
                          px-4 py-2 rounded-xl text-xs font-bold border-none focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer
                          ${user.role === 'admin' ? 'bg-rose-50 text-rose-600' : 
                            user.role === 'manager' ? 'bg-indigo-50 text-indigo-600' : 
                            'bg-emerald-50 text-emerald-600'}
                        `}
                      >
                        <option value="admin">ADMIN</option>
                        <option value="manager">MANAGER</option>
                        <option value="foreman">FOREMAN</option>
                      </select>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        {user.role === 'admin' ? (
                          <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600">
                            <ShieldCheck className="w-4 h-4" />
                            FULL SYSTEM CONTROL
                          </div>
                        ) : user.role === 'manager' ? (
                          <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-600">
                            <Unlock className="w-4 h-4" />
                            RESOURCE MANAGEMENT
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                            <Lock className="w-4 h-4" />
                            SITE-SPECIFIC ACCESS
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <button 
                        onClick={() => handleDeleteUser(user.uid)}
                        disabled={user.email === 'akpanw105@gmail.com'}
                        className="p-2 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all disabled:opacity-0"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* System Settings */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <ParameterSection 
            title="Worker Roles" 
            items={settings.workerRoles} 
            onUpdate={(items) => updateSettings({ workerRoles: items })}
          />
          <ParameterSection 
            title="Site Statuses" 
            items={settings.siteStatuses} 
            onUpdate={(items) => updateSettings({ siteStatuses: items })}
          />
          <ParameterSection 
            title="Equipment Conditions" 
            items={settings.equipmentConditions} 
            onUpdate={(items) => updateSettings({ equipmentConditions: items })}
          />
          <ParameterSection 
            title="Equipment Statuses" 
            items={settings.equipmentStatuses} 
            onUpdate={(items) => updateSettings({ equipmentStatuses: items })}
          />
          <ParameterSection 
            title="Material Types" 
            items={settings.materialTypes} 
            onUpdate={(items) => updateSettings({ materialTypes: items })}
          />
          <ParameterSection 
            title="Units of Measurement" 
            items={settings.units} 
            onUpdate={(items) => updateSettings({ units: items })}
          />
        </div>
      )}

      {/* Audit Log Placeholder */}
      <div className="bg-slate-900 rounded-[2.5rem] p-12 text-center border border-slate-800 shadow-2xl">
        <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <ShieldCheck className="w-8 h-8 text-indigo-400" />
        </div>
        <h3 className="text-xl font-bold text-white mb-2">System Audit Logs</h3>
        <p className="text-slate-400 max-w-md mx-auto text-sm leading-relaxed">
          Detailed activity tracking and security logs are automatically recorded for all administrative actions. 
          Contact system support for full export.
        </p>
      </div>
    </div>
  );
}

function ParameterSection({ title, items, onUpdate }: { title: string, items: string[], onUpdate: (items: string[]) => void }) {
  const [newItem, setNewItem] = React.useState('');

  const handleAdd = () => {
    if (newItem && !items.includes(newItem)) {
      onUpdate([...items, newItem]);
      setNewItem('');
    }
  };

  const handleRemove = (item: string) => {
    onUpdate(items.filter(i => i !== item));
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-slate-100 flex items-center justify-between">
        <h3 className="text-lg font-bold text-slate-900">{title}</h3>
        <div className="flex items-center gap-2">
          <input 
            type="text" 
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder="Add new..."
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
          />
          <button 
            onClick={handleAdd}
            className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="p-6">
        <div className="flex flex-wrap gap-2">
          {items.map((item) => (
            <div key={item} className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 group">
              {item}
              <button 
                onClick={() => handleRemove(item)}
                className="text-slate-300 hover:text-rose-600 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
          {items.length === 0 && (
            <p className="text-xs text-slate-400 italic">No parameters defined.</p>
          )}
        </div>
      </div>
    </div>
  );
}
