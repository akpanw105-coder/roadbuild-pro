import React from 'react';
import { 
  Users, 
  Truck, 
  Mountain, 
  MapPin, 
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { format } from 'date-fns';
import { collection, onSnapshot, query, where, doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Material, Worker, Site, Equipment, User, Attendance, SiteMaterial } from '../../types';
import { motion } from 'framer-motion';
import Announcements from './Announcements';
import DailyReports from './DailyReports';
import BulkAttendance from './BulkAttendance';
import TaskManagement from './TaskManagement';

interface ForemanDashboardProps {
  user: User | null;
}

export default function ForemanDashboard({ user }: ForemanDashboardProps) {
  const [sites, setSites] = React.useState<Site[]>([]);
  const [workers, setWorkers] = React.useState<Worker[]>([]);
  const [equipment, setEquipment] = React.useState<Equipment[]>([]);
  const [siteMaterials, setSiteMaterials] = React.useState<SiteMaterial[]>([]);
  const [materials, setMaterials] = React.useState<Material[]>([]);
  const [attendance, setAttendance] = React.useState<Attendance[]>([]);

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

    const unsubSiteMaterials = onSnapshot(collection(db, 'siteMaterials'), (snapshot) => {
      setSiteMaterials(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as unknown as SiteMaterial)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'siteMaterials'));

    const unsubMaterials = onSnapshot(collection(db, 'materials'), (snapshot) => {
      setMaterials(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Material)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'materials'));

    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const unsubAttendance = onSnapshot(query(collection(db, 'attendance'), where('date', '==', todayStr)), (snapshot) => {
      setAttendance(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attendance)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'attendance'));

    return () => {
      unsubSites();
      unsubWorkers();
      unsubEquipment();
      unsubSiteMaterials();
      unsubMaterials();
      unsubAttendance();
    };
  }, [user, sites.length]);

  const stats = [
    { label: 'Assigned Workers', value: workers.length, icon: Users, color: 'indigo' },
    { label: 'Equipment on Site', value: equipment.length, icon: Truck, color: 'emerald' },
    { label: 'Attendance Today', value: `${attendance.filter(a => workers.some(w => w.id === a.userId) && a.status === 'present').length}/${workers.length}`, icon: CheckCircle2, color: 'amber' },
    { label: 'Active Sites', value: sites.filter(s => s.status === 'Ongoing').length, icon: MapPin, color: 'rose' },
  ];

  const handleUpdateProgress = async (siteId: string, newProgress: number) => {
    try {
      await updateDoc(doc(db, 'sites', siteId), {
        progress: newProgress,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error updating progress:', error);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">Foreman Dashboard</h1>
          <p className="text-slate-500 font-medium text-sm md:text-base">Site operations and daily reporting.</p>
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
            <div className={`p-4 rounded-2xl bg-${stat.color}-50 text-${stat.color}-600 w-fit mb-4 group-hover:scale-110 transition-transform`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <p className="text-3xl font-black text-slate-900 mb-1">{stat.value}</p>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Site Progress Update */}
          {sites.map(site => (
            <div key={site.id} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-black text-slate-900 tracking-tight">{site.name} Progress</h2>
                  <p className="text-slate-400 font-medium">Update current completion percentage.</p>
                </div>
                <span className="text-2xl font-black text-indigo-600">{site.progress}%</span>
              </div>
              <div className="space-y-4">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={site.progress}
                  onChange={(e) => handleUpdateProgress(site.id, parseInt(e.target.value))}
                  className="w-full h-3 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <div className="flex justify-between text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <span>0%</span>
                  <span>25%</span>
                  <span>50%</span>
                  <span>75%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>
          ))}

          {/* Bulk Attendance */}
          {sites.length > 0 && <BulkAttendance siteId={sites[0].id} />}

          {/* Task Management */}
          {sites.length > 0 && <TaskManagement siteId={sites[0].id} />}

          <DailyReports user={user} />
          
          {/* Site Material Status */}
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xl font-black text-slate-900 tracking-tight">Material Availability</h2>
              <Mountain className="text-slate-300 w-6 h-6" />
            </div>
            <div className="space-y-6">
              {siteMaterials.length === 0 ? (
                <p className="text-center py-8 text-slate-400 font-bold">No material allocations found.</p>
              ) : (
                siteMaterials.map(sm => {
                  const mat = materials.find(m => m.id === sm.materialId);
                  const percentage = Math.round((sm.usedQuantity / sm.allocatedQuantity) * 100);
                  return (
                    <div key={sm.id} className="space-y-2">
                      <div className="flex justify-between items-end">
                        <div>
                          <p className="text-sm font-black text-slate-900">{mat?.name || 'Unknown Material'}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                            {sm.usedQuantity} / {sm.allocatedQuantity} {mat?.unit} Used
                          </p>
                        </div>
                        <span className={`text-xs font-black ${percentage > 80 ? 'text-rose-500' : 'text-indigo-600'}`}>
                          {percentage}%
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${percentage}%` }}
                          className={`h-full rounded-full ${percentage > 80 ? 'bg-rose-500' : 'bg-indigo-600'}`}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <Announcements user={user} />
          
          {/* Assigned Equipment */}
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50">
            <h2 className="text-xl font-black text-slate-900 tracking-tight mb-6">Equipment Status</h2>
            <div className="space-y-4">
              {equipment.map(e => (
                <div key={e.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl ${e.status === 'in-use' ? 'bg-indigo-100 text-indigo-600' : 'bg-emerald-100 text-emerald-600'}`}>
                      <Truck className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{e.name}</p>
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest capitalize">{e.status}</p>
                    </div>
                  </div>
                  {e.condition === 'faulty' && <AlertCircle className="w-4 h-4 text-rose-500" />}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
