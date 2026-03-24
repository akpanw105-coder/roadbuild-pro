import React from 'react';
import { 
  User, 
  MapPin, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Users,
  Truck,
  Package,
  ClipboardList,
  ArrowRight
} from 'lucide-react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  serverTimestamp,
  doc,
  limit,
  updateDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { User as UserType, Site, Attendance, Worker, Equipment, Material, SiteMaterial, Task } from '../../types';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

interface WorkerDashboardProps {
  user: UserType;
}

export default function WorkerDashboard({ user }: WorkerDashboardProps) {
  const [site, setSite] = React.useState<Site | null>(null);
  const [worker, setWorker] = React.useState<Worker | null>(null);
  const [attendance, setAttendance] = React.useState<Attendance | null>(null);
  const [siteWorkers, setSiteWorkers] = React.useState<Worker[]>([]);
  const [siteEquipment, setSiteEquipment] = React.useState<Equipment[]>([]);
  const [siteMaterials, setSiteMaterials] = React.useState<SiteMaterial[]>([]);
  const [materials, setMaterials] = React.useState<Material[]>([]);
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!user.uid) return;

    // 1. Fetch Worker Record (to get assignedSiteId)
    const unsubWorker = onSnapshot(doc(db, 'workers', user.uid), (snapshot) => {
      if (snapshot.exists()) {
        const workerData = { id: snapshot.id, ...snapshot.data() } as Worker;
        setWorker(workerData);
        
        // 2. Fetch Site Details
        if (workerData.assignedSiteId) {
          const unsubSite = onSnapshot(doc(db, 'sites', workerData.assignedSiteId), (siteSnap) => {
            if (siteSnap.exists()) {
              setSite({ id: siteSnap.id, ...siteSnap.data() } as Site);
            }
          }, (error) => handleFirestoreError(error, OperationType.GET, `sites/${workerData.assignedSiteId}`));

          // 3. Fetch Site Resources (Workers, Equipment, Materials, Tasks)
          const unsubSiteWorkers = onSnapshot(query(collection(db, 'workers'), where('assignedSiteId', '==', workerData.assignedSiteId)), (snap) => {
            setSiteWorkers(snap.docs.map(d => ({ id: d.id, ...d.data() } as Worker)));
          });

          const unsubSiteEquipment = onSnapshot(query(collection(db, 'equipment'), where('assignedSiteId', '==', workerData.assignedSiteId)), (snap) => {
            setSiteEquipment(snap.docs.map(d => ({ id: d.id, ...d.data() } as Equipment)));
          });

          const unsubSiteMaterials = onSnapshot(query(collection(db, 'siteMaterials'), where('siteId', '==', workerData.assignedSiteId)), (snap) => {
            setSiteMaterials(snap.docs.map(d => ({ id: d.id, ...d.data() } as unknown as SiteMaterial)));
          });

          const unsubTasks = onSnapshot(query(collection(db, 'tasks'), where('siteId', '==', workerData.assignedSiteId)), (snap) => {
            setTasks(snap.docs.map(d => ({ id: d.id, ...d.data() } as Task)));
          });

          return () => {
            unsubSite();
            unsubSiteWorkers();
            unsubSiteEquipment();
            unsubSiteMaterials();
            unsubTasks();
          };
        }
      }
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.GET, `workers/${user.uid}`));

    // 4. Fetch Today's Attendance
    const today = format(new Date(), 'yyyy-MM-dd');
    const unsubAttendance = onSnapshot(
      query(
        collection(db, 'attendance'),
        where('userId', '==', user.uid),
        where('date', '==', today),
        limit(1)
      ),
      (snapshot) => {
        if (!snapshot.empty) {
          setAttendance({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Attendance);
        } else {
          setAttendance(null);
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'attendance')
    );

    // 5. Fetch All Materials (for names)
    const unsubMaterials = onSnapshot(collection(db, 'materials'), (snapshot) => {
      setMaterials(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Material)));
    });

    return () => {
      unsubWorker();
      unsubAttendance();
      unsubMaterials();
    };
  }, [user.uid]);

  const handleCheckIn = async () => {
    if (!site) return;
    try {
      await addDoc(collection(db, 'attendance'), {
        userId: user.uid,
        siteId: site.id,
        date: format(new Date(), 'yyyy-MM-dd'),
        checkIn: new Date().toISOString(),
        status: 'present',
        createdAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'attendance');
    }
  };

  const handleUpdateTask = async (taskId: string, newStatus: 'pending' | 'in-progress' | 'completed') => {
    try {
      await updateDoc(doc(db, 'tasks', taskId), { status: newStatus });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mb-2">
            Hello, <span className="text-indigo-600">{user.name}</span>
          </h1>
          <p className="text-slate-400 font-medium flex items-center gap-2 text-sm md:text-base">
            <Calendar className="w-4 h-4" />
            {format(new Date(), 'EEEE, MMM do yyyy')}
          </p>
        </div>

        <div className="flex items-center gap-4">
          {attendance ? (
            <div className="flex-1 sm:flex-none flex items-center justify-center gap-3 px-6 py-3 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
              <div className="text-left">
                <p className="text-[10px] font-black uppercase tracking-widest">Checked In</p>
                <p className="text-sm font-bold">{format(new Date(attendance.checkIn), 'hh:mm a')}</p>
              </div>
            </div>
          ) : (
            <button
              onClick={handleCheckIn}
              disabled={!site}
              className="w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 transition-all active:scale-95"
            >
              <Clock className="w-5 h-5" />
              Check In
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Site Overview Card */}
        <div className="lg:col-span-2 space-y-8">
          {site ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50"
            >
              <div className="flex items-start justify-between mb-8">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-3 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-widest rounded-lg">
                      Assigned Site
                    </span>
                    <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-widest rounded-lg">
                      {site.status}
                    </span>
                  </div>
                  <h2 className="text-3xl font-black text-slate-900 tracking-tight">{site.name}</h2>
                  <p className="text-slate-400 font-medium flex items-center gap-2 mt-1">
                    <MapPin className="w-4 h-4" />
                    {site.location}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Progress</p>
                  <p className="text-3xl font-black text-indigo-600">{site.progress}%</p>
                </div>
              </div>

              {/* Site Resources Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-white rounded-xl text-indigo-500 shadow-sm">
                      <Users className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-bold text-slate-900">Team</p>
                  </div>
                  <p className="text-2xl font-black text-slate-900">{siteWorkers.length}</p>
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Workers on site</p>
                </div>

                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-white rounded-xl text-emerald-500 shadow-sm">
                      <Truck className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-bold text-slate-900">Equipment</p>
                  </div>
                  <p className="text-2xl font-black text-slate-900">{siteEquipment.length}</p>
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Active machines</p>
                </div>

                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-white rounded-xl text-amber-500 shadow-sm">
                      <Package className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-bold text-slate-900">Materials</p>
                  </div>
                  <p className="text-2xl font-black text-slate-900">{siteMaterials.length}</p>
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Allocated types</p>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="bg-slate-50 p-12 rounded-[2.5rem] border border-dashed border-slate-200 text-center">
              <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-slate-900 mb-2">No Site Assigned</h3>
              <p className="text-slate-400">Please contact your foreman or admin for site assignment.</p>
            </div>
          )}

          {/* Tasks Section */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                <ClipboardList className="w-6 h-6 text-indigo-500" />
                Daily Tasks
              </h3>
              <span className="px-3 py-1 bg-slate-100 text-slate-600 text-[10px] font-black uppercase tracking-widest rounded-lg">
                {tasks.filter(t => t.status !== 'completed').length} Pending
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AnimatePresence mode="popLayout">
                {tasks.length === 0 ? (
                  <div className="md:col-span-2 py-12 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                    <p className="text-slate-400 font-bold">No tasks assigned for today.</p>
                  </div>
                ) : (
                  tasks.map((task) => (
                    <motion.div
                      key={task.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className={`p-6 rounded-3xl border transition-all ${
                        task.status === 'completed' 
                          ? 'bg-emerald-50 border-emerald-100 opacity-60' 
                          : 'bg-white border-slate-100 shadow-sm hover:shadow-md'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h4 className={`font-bold ${task.status === 'completed' ? 'text-emerald-900 line-through' : 'text-slate-900'}`}>
                            {task.title}
                          </h4>
                          <p className="text-xs text-slate-400 mt-1">{task.description}</p>
                        </div>
                        <div className={`p-2 rounded-xl ${
                          task.status === 'completed' ? 'bg-emerald-100 text-emerald-600' : 
                          task.status === 'in-progress' ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-400'
                        }`}>
                          {task.status === 'completed' ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-6">
                        <div className="flex gap-2">
                          {task.status === 'pending' && (
                            <button
                              onClick={() => handleUpdateTask(task.id, 'in-progress')}
                              className="px-3 py-1.5 bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-indigo-100 transition-colors"
                            >
                              Start Task
                            </button>
                          )}
                          {task.status === 'in-progress' && (
                            <button
                              onClick={() => handleUpdateTask(task.id, 'completed')}
                              className="px-3 py-1.5 bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-emerald-100 transition-colors"
                            >
                              Complete
                            </button>
                          )}
                        </div>
                        {task.dueDate && (
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                            Due: {format(new Date(task.dueDate), 'MMM d')}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-8">
          {/* Profile Card */}
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50">
            <div className="text-center mb-6">
              <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-white shadow-lg">
                <User className="w-12 h-12 text-indigo-600" />
              </div>
              <h3 className="text-xl font-black text-slate-900">{user.name}</h3>
              <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">{worker?.role || 'Field Worker'}</p>
            </div>
            
            <div className="space-y-4 pt-6 border-t border-slate-50">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</span>
                <span className="px-2 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-widest rounded-lg">Active</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Employee ID</span>
                <span className="text-sm font-bold text-slate-900">#{user.uid.slice(-6).toUpperCase()}</span>
              </div>
            </div>
          </div>

          {/* Site Resources List */}
          <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white shadow-xl shadow-slate-900/20">
            <h3 className="text-xl font-black mb-6 flex items-center gap-2">
              <Truck className="w-5 h-5 text-indigo-400" />
              Site Resources
            </h3>
            
            <div className="space-y-6">
              <div>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">Active Equipment</p>
                <div className="space-y-2">
                  {siteEquipment.slice(0, 3).map(equip => (
                    <div key={equip.id} className="flex items-center justify-between p-3 bg-white/5 rounded-2xl border border-white/10">
                      <span className="text-sm font-bold truncate pr-2">{equip.name}</span>
                      <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">{equip.status}</span>
                    </div>
                  ))}
                  {siteEquipment.length > 3 && (
                    <p className="text-center text-[10px] font-black text-slate-500 uppercase tracking-widest mt-2">
                      + {siteEquipment.length - 3} more
                    </p>
                  )}
                </div>
              </div>

              <div>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">Material Stock</p>
                <div className="space-y-2">
                  {siteMaterials.slice(0, 3).map(sm => {
                    const mat = materials.find(m => m.id === sm.materialId);
                    return (
                      <div key={sm.id} className="flex items-center justify-between p-3 bg-white/5 rounded-2xl border border-white/10">
                        <span className="text-sm font-bold truncate pr-2">{mat?.name || 'Loading...'}</span>
                        <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest">
                          {sm.allocatedQuantity - sm.usedQuantity} left
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
