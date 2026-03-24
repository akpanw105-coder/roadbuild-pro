import React from 'react';
import { 
  Mountain, 
  HardHat, 
  MapPin, 
  Truck, 
  AlertCircle, 
  TrendingUp, 
  CheckCircle2, 
  Clock,
  ArrowRight,
  Calendar,
  Database,
  RefreshCw,
  Users,
  ClipboardList
} from 'lucide-react';
import { format } from 'date-fns';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie,
  LineChart,
  Line,
  AreaChart,
  Area
} from 'recharts';
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Material, Worker, Site, Equipment, User, Attendance, UsageLog, DailyReport } from '../../types';
import { motion } from 'framer-motion';
import { resetDemoData } from '../../utils/demoData';
import Announcements from './Announcements';
import DailyReports from './DailyReports';
import ResourceAssignment from './ResourceAssignment';

interface AdminDashboardProps {
  user: User | null;
}

export default function AdminDashboard({ user }: AdminDashboardProps) {
  const [materials, setMaterials] = React.useState<Material[]>([]);
  const [workers, setWorkers] = React.useState<Worker[]>([]);
  const [sites, setSites] = React.useState<Site[]>([]);
  const [equipment, setEquipment] = React.useState<Equipment[]>([]);
  const [attendance, setAttendance] = React.useState<Attendance[]>([]);
  const [usageLogs, setUsageLogs] = React.useState<UsageLog[]>([]);
  const [recentReports, setRecentReports] = React.useState<DailyReport[]>([]);
  const [isResetting, setIsResetting] = React.useState(false);

  React.useEffect(() => {
    const unsubMaterials = onSnapshot(collection(db, 'materials'), (snapshot) => {
      setMaterials(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Material)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'materials'));

    const unsubWorkers = onSnapshot(collection(db, 'workers'), (snapshot) => {
      setWorkers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Worker)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'workers'));

    const unsubSites = onSnapshot(collection(db, 'sites'), (snapshot) => {
      setSites(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Site)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'sites'));

    const unsubEquipment = onSnapshot(collection(db, 'equipment'), (snapshot) => {
      setEquipment(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Equipment)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'equipment'));

    const unsubAttendance = onSnapshot(collection(db, 'attendance'), (snapshot) => {
      setAttendance(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attendance)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'attendance'));

    const unsubUsage = onSnapshot(collection(db, 'usageLogs'), (snapshot) => {
      setUsageLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UsageLog)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'usageLogs'));

    const unsubReports = onSnapshot(
      query(collection(db, 'dailyReports'), orderBy('createdAt', 'desc'), limit(5)),
      (snapshot) => {
        setRecentReports(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DailyReport)));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'dailyReports')
    );

    return () => {
      unsubMaterials();
      unsubWorkers();
      unsubSites();
      unsubEquipment();
      unsubAttendance();
      unsubUsage();
      unsubReports();
    };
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

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const activeSites = sites.filter(s => s.status.toLowerCase().includes('ongoing') || s.status.toLowerCase().includes('active'));
  const maintenanceEquipment = equipment.filter(e => {
    const isOverdue = e.nextMaintenanceDate && e.nextMaintenanceDate < todayStr;
    return e.condition.toLowerCase().includes('maintenance') || e.condition.toLowerCase().includes('faulty') || isOverdue;
  });

  const materialData = materials.map(m => ({
    name: m.name.split(' ')[0],
    quantity: m.quantity,
    threshold: m.lowStockThreshold
  }));

  const attendanceTrends = React.useMemo(() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toISOString().split('T')[0];
    }).reverse();

    return last7Days.map(date => {
      const dayAttendance = attendance.filter(a => a.date === date);
      const present = dayAttendance.filter(a => a.status === 'present').length;
      return {
        date: format(new Date(date), 'MMM dd'),
        present
      };
    });
  }, [attendance]);

  const stats = [
    { label: 'Total Workforce', value: workers.length, icon: Users, color: 'indigo', trend: `${workers.filter(w => w.status === 'Busy').length} Busy / ${workers.filter(w => w.status === 'Available').length} Available` },
    { label: 'Active Sites', value: activeSites.length, icon: MapPin, color: 'emerald', trend: `Avg Progress: ${Math.round(activeSites.reduce((acc, s) => acc + (s.progress || 0), 0) / (activeSites.length || 1))}%` },
    { label: 'Equipment Fleet', value: equipment.length, icon: Truck, color: 'amber', trend: `${equipment.filter(e => e.status === 'available').length} Available` },
    { label: 'Materials Stock', value: materials.length, icon: Mountain, color: 'rose', trend: `${materials.filter(m => m.quantity <= m.lowStockThreshold).length} Low Stock` },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">Admin Command Center</h1>
          <p className="text-slate-500 font-medium text-sm md:text-base">Global oversight and resource management.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button 
            onClick={handleResetDemoData}
            disabled={isResetting}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all disabled:opacity-50 shadow-sm"
          >
            {isResetting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
            Reset Demo
          </button>
          <div className="flex-1 sm:flex-none flex items-center gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="pr-4">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Current Date</p>
              <p className="text-sm font-bold text-slate-700">{format(new Date(), 'MMM dd, yyyy')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={stat.label}
            className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 group hover:border-indigo-200 transition-all"
          >
            <div className="flex items-start justify-between mb-4">
              <div className={`p-4 rounded-2xl bg-${stat.color}-50 text-${stat.color}-600 group-hover:scale-110 transition-transform`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest bg-slate-50 px-2 py-1 rounded-lg">
                {stat.trend}
              </span>
            </div>
            <p className="text-3xl font-black text-slate-900 mb-1">{stat.value}</p>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-8">
          {/* Resource Assignment Module */}
          <ResourceAssignment />

          {/* Daily Reports Review */}
          <DailyReports user={user} />

          {/* Inventory Chart */}
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xl font-black text-slate-900 tracking-tight">Global Inventory</h2>
              <TrendingUp className="text-slate-300 w-6 h-6" />
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={materialData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 600 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 600 }} />
                  <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                  <Bar dataKey="quantity" radius={[6, 6, 0, 0]} barSize={40}>
                    {materialData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.quantity <= entry.threshold ? '#f43f5e' : '#6366f1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Sidebar Area */}
        <div className="space-y-8">
          <Announcements user={user} />
          
          {/* Site Progress Summary */}
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50">
            <h2 className="text-xl font-black text-slate-900 tracking-tight mb-6">Site Progress</h2>
            <div className="space-y-6">
              {activeSites.map(site => (
                <div key={site.id} className="space-y-2">
                  <div className="flex justify-between items-end">
                    <p className="text-sm font-bold text-slate-900">{site.name}</p>
                    <span className="text-xs font-black text-indigo-600">{site.progress}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${site.progress}%` }}
                      className="h-full bg-indigo-600 rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          {/* Critical Alerts */}
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50">
            <h2 className="text-xl font-black text-slate-900 tracking-tight mb-6">System Alerts</h2>
            <div className="space-y-4">
              {maintenanceEquipment.slice(0, 3).map(e => (
                <div key={e.id} className="p-4 bg-amber-50 border border-amber-100 rounded-2xl">
                  <p className="text-xs font-black text-amber-600 uppercase tracking-widest mb-1">Maintenance Overdue</p>
                  <p className="text-sm font-bold text-slate-900">{e.name}</p>
                </div>
              ))}
              {materials.filter(m => m.quantity <= m.lowStockThreshold).slice(0, 3).map(m => (
                <div key={m.id} className="p-4 bg-rose-50 border border-rose-100 rounded-2xl">
                  <p className="text-xs font-black text-rose-600 uppercase tracking-widest mb-1">Low Stock</p>
                  <p className="text-sm font-bold text-slate-900">{m.name}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
