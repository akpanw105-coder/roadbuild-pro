import React from 'react';
import { 
  MapPin, 
  Users, 
  Truck, 
  Calendar,
  CheckCircle2,
  TrendingUp,
  ClipboardList,
  Mountain
} from 'lucide-react';
import { format } from 'date-fns';
import { collection, onSnapshot, query, where, orderBy, limit } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Site, Worker, Equipment, User, Attendance, DailyReport, Material, SiteMaterial } from '../../types';
import { motion } from 'framer-motion';
import Announcements from './Announcements';
import DailyReports from './DailyReports';

interface ManagerDashboardProps {
  user: User | null;
}

export default function ManagerDashboard({ user }: ManagerDashboardProps) {
  const [sites, setSites] = React.useState<Site[]>([]);
  const [workers, setWorkers] = React.useState<Worker[]>([]);
  const [equipment, setEquipment] = React.useState<Equipment[]>([]);
  const [attendance, setAttendance] = React.useState<Attendance[]>([]);
  const [pendingReports, setPendingReports] = React.useState<DailyReport[]>([]);
  const [materials, setMaterials] = React.useState<Material[]>([]);
  const [siteMaterials, setSiteMaterials] = React.useState<SiteMaterial[]>([]);

  React.useEffect(() => {
    if (!user) return;

    const unsubSites = onSnapshot(collection(db, 'sites'), (snapshot) => {
      setSites(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Site)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'sites'));

    const unsubWorkers = onSnapshot(collection(db, 'workers'), (snapshot) => {
      setWorkers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Worker)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'workers'));

    const unsubEquipment = onSnapshot(collection(db, 'equipment'), (snapshot) => {
      setEquipment(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Equipment)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'equipment'));

    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const unsubAttendance = onSnapshot(query(collection(db, 'attendance'), where('date', '==', todayStr)), (snapshot) => {
      setAttendance(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attendance)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'attendance'));

    const unsubReports = onSnapshot(query(collection(db, 'dailyReports'), where('status', '==', 'pending'), orderBy('createdAt', 'desc')), (snapshot) => {
      setPendingReports(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DailyReport)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'dailyReports'));

    const unsubMaterials = onSnapshot(collection(db, 'materials'), (snapshot) => {
      setMaterials(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Material)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'materials'));

    const unsubSiteMaterials = onSnapshot(collection(db, 'siteMaterials'), (snapshot) => {
      setSiteMaterials(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as unknown as SiteMaterial)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'siteMaterials'));

    return () => {
      unsubSites();
      unsubWorkers();
      unsubEquipment();
      unsubAttendance();
      unsubReports();
      unsubMaterials();
      unsubSiteMaterials();
    };
  }, [user, sites.length]);

  const stats = [
    { label: 'Managed Sites', value: sites.length, icon: MapPin, color: 'indigo', trend: `Avg Progress: ${Math.round(sites.reduce((acc, s) => acc + (s.progress || 0), 0) / (sites.length || 1))}%` },
    { label: 'Total Personnel', value: workers.length, icon: Users, color: 'emerald', trend: `${workers.filter(w => w.status === 'Busy').length} Busy / ${workers.filter(w => w.status === 'Available').length} Available` },
    { label: 'Equipment Fleet', value: equipment.length, icon: Truck, color: 'amber', trend: `${equipment.filter(e => e.status === 'available').length} Available` },
    { label: 'Pending Reviews', value: pendingReports.length, icon: ClipboardList, color: 'rose', trend: `${pendingReports.length} Reports` },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">Manager Dashboard</h1>
          <p className="text-slate-500 font-medium text-sm md:text-base">Project oversight and operational efficiency.</p>
        </div>
        <div className="flex items-center gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
            <Calendar className="w-5 h-5" />
          </div>
          <div className="pr-4">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Current Date</p>
            <p className="text-sm font-bold text-slate-700">{format(new Date(), 'MMM dd, yyyy')}</p>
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
        <div className="lg:col-span-2 space-y-8">
          <DailyReports user={user} />
          
          {/* Site Progress Summary */}
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xl font-black text-slate-900 tracking-tight">Project Progress</h2>
              <TrendingUp className="text-slate-300 w-6 h-6" />
            </div>
            <div className="space-y-6">
              {sites.map(site => (
                <div key={site.id} className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-black text-slate-900">{site.name}</h3>
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{site.location}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                      site.status === 'Ongoing' ? 'bg-indigo-100 text-indigo-600' : 'bg-emerald-100 text-emerald-600'
                    }`}>
                      {site.status}
                    </span>
                  </div>
                  
                  <div className="space-y-2 mb-6">
                    <div className="flex justify-between items-end">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Completion</p>
                      <span className="text-sm font-black text-indigo-600">{site.progress}%</span>
                    </div>
                    <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${site.progress}%` }}
                        className="h-full bg-indigo-600 rounded-full"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-white rounded-xl border border-slate-100">
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Resources</p>
                      <div className="flex items-center gap-3 text-xs font-bold text-slate-700">
                        <div className="flex items-center gap-1">
                          <Users className="w-3 h-3 text-indigo-500" />
                          {workers.filter(w => w.assignedSiteId === site.id).length}
                        </div>
                        <div className="flex items-center gap-1">
                          <Truck className="w-3 h-3 text-emerald-500" />
                          {equipment.filter(e => e.assignedSiteId === site.id).length}
                        </div>
                      </div>
                    </div>
                    <div className="p-3 bg-white rounded-xl border border-slate-100">
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Materials</p>
                      <div className="flex items-center gap-1 text-xs font-bold text-slate-700">
                        <Mountain className="w-3 h-3 text-amber-500" />
                        {siteMaterials.filter(sm => sm.siteId === site.id).length} Types
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <Announcements user={user} />
          
          {/* Recent Attendance */}
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50">
            <h2 className="text-xl font-black text-slate-900 tracking-tight mb-6">Attendance Today</h2>
            <div className="space-y-4">
              {attendance.slice(0, 5).map(a => {
                const worker = workers.find(w => w.id === a.userId);
                if (!worker) return null;
                return (
                  <div key={a.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center font-black text-xs text-indigo-600 border border-slate-100">
                        {worker.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">{worker.name}</p>
                        <p className="text-[8px] text-slate-400 font-black uppercase tracking-widest">{worker.role}</p>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${
                      a.status === 'present' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
                    }`}>
                      {a.status}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
