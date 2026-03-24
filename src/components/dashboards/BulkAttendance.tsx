import React from 'react';
import { 
  Users, 
  CheckCircle2, 
  XCircle,
  Clock,
  Save,
  AlertCircle
} from 'lucide-react';
import { collection, onSnapshot, query, where, doc, setDoc, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Worker, Attendance, Site } from '../../types';
import { format } from 'date-fns';
import { motion } from 'framer-motion';

interface BulkAttendanceProps {
  siteId: string;
}

export default function BulkAttendance({ siteId }: BulkAttendanceProps) {
  const [workers, setWorkers] = React.useState<Worker[]>([]);
  const [attendance, setAttendance] = React.useState<Attendance[]>([]);
  const [isSaving, setIsSaving] = React.useState(false);
  const [saveStatus, setSaveStatus] = React.useState<'idle' | 'success' | 'error'>('idle');

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  React.useEffect(() => {
    if (!siteId) return;

    const unsubWorkers = onSnapshot(query(collection(db, 'workers'), where('assignedSiteId', '==', siteId)), (snapshot) => {
      setWorkers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Worker)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'workers'));

    const unsubAttendance = onSnapshot(query(collection(db, 'attendance'), where('siteId', '==', siteId), where('date', '==', todayStr)), (snapshot) => {
      setAttendance(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attendance)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'attendance'));

    return () => {
      unsubWorkers();
      unsubAttendance();
    };
  }, [siteId, todayStr]);

  const handleMarkAttendance = async (workerId: string, status: 'present' | 'absent' | 'late') => {
    const attendanceId = `att-${workerId}-${todayStr}`;
    const existing = attendance.find(a => a.userId === workerId);
    
    try {
      await setDoc(doc(db, 'attendance', attendanceId), {
        id: attendanceId,
        userId: workerId,
        siteId,
        date: todayStr,
        checkIn: existing?.checkIn || new Date().toISOString(),
        status,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (error) {
      console.error('Error marking attendance:', error);
    }
  };

  const handleMarkAllPresent = async () => {
    setIsSaving(true);
    try {
      for (const worker of workers) {
        const attendanceId = `att-${worker.id}-${todayStr}`;
        const existing = attendance.find(a => a.userId === worker.id);
        if (!existing) {
          await setDoc(doc(db, 'attendance', attendanceId), {
            id: attendanceId,
            userId: worker.id,
            siteId,
            date: todayStr,
            checkIn: new Date().toISOString(),
            status: 'present',
            updatedAt: new Date().toISOString()
          });
        }
      }
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (error) {
      setSaveStatus('error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50">
      <div className="flex flex-col sm:flex-row items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Site Attendance</h2>
          <p className="text-slate-400 font-medium text-sm">Mark attendance for all workers at this site.</p>
        </div>
        <button
          onClick={handleMarkAllPresent}
          disabled={isSaving || workers.length === 0}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all disabled:opacity-50 shadow-lg shadow-indigo-100"
        >
          {isSaving ? <Clock className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
          Mark All Present
        </button>
      </div>

      <div className="space-y-4">
        {workers.length === 0 ? (
          <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-400 font-bold">No workers assigned to this site.</p>
          </div>
        ) : (
          workers.map(worker => {
            const att = attendance.find(a => a.userId === worker.id);
            return (
              <div key={worker.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center font-black text-indigo-600 border border-slate-100">
                    {worker.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{worker.name}</p>
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{worker.role}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleMarkAttendance(worker.id, 'present')}
                    className={`p-2 rounded-xl transition-all ${att?.status === 'present' ? 'bg-emerald-500 text-white' : 'bg-white text-slate-400 hover:bg-emerald-50 hover:text-emerald-500'}`}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleMarkAttendance(worker.id, 'absent')}
                    className={`p-2 rounded-xl transition-all ${att?.status === 'absent' ? 'bg-rose-500 text-white' : 'bg-white text-slate-400 hover:bg-rose-50 hover:text-rose-500'}`}
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleMarkAttendance(worker.id, 'late')}
                    className={`p-2 rounded-xl transition-all ${att?.status === 'late' ? 'bg-amber-500 text-white' : 'bg-white text-slate-400 hover:bg-amber-50 hover:text-amber-500'}`}
                  >
                    <Clock className="w-5 h-5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {saveStatus === 'success' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 p-3 bg-emerald-50 text-emerald-600 rounded-xl text-xs font-bold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4" />
          Attendance saved successfully.
        </motion.div>
      )}
    </div>
  );
}
