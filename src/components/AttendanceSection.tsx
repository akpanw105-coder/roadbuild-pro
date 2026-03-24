import React from 'react';
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  User as UserIcon,
  Calendar,
  Save,
  History
} from 'lucide-react';
import { collection, onSnapshot, query, where, addDoc, updateDoc, doc, getDocs, serverTimestamp } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { Worker, Site, Attendance, User } from '../types';
import { format } from 'date-fns';

interface AttendanceSectionProps {
  site: Site;
  workers: Worker[];
  currentUser: User | null;
}

export default function AttendanceSection({ site, workers, currentUser }: AttendanceSectionProps) {
  const [attendance, setAttendance] = React.useState<Attendance[]>([]);
  const [selectedDate, setSelectedDate] = React.useState(format(new Date(), 'yyyy-MM-dd'));
  const [isSaving, setIsSaving] = React.useState(false);
  const [viewMode, setViewMode] = React.useState<'mark' | 'history'>('mark');

  React.useEffect(() => {
    const q = query(collection(db, 'attendance'), where('siteId', '==', site.id));
    const unsub = onSnapshot(q, (snapshot) => {
      setAttendance(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attendance)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'attendance'));
    return () => unsub();
  }, [site.id]);

  const siteWorkers = workers.filter(w => w.assignedSiteId === site.id);
  const todayAttendance = attendance.filter(a => a.date === selectedDate);

  const handleMarkAttendance = async (workerId: string, status: Attendance['status']) => {
    const existing = todayAttendance.find(a => a.userId === workerId);
    
    try {
      if (existing) {
        await updateDoc(doc(db, 'attendance', existing.id), { status, checkIn: new Date().toISOString() });
      } else {
        await addDoc(collection(db, 'attendance'), {
          userId: workerId,
          siteId: site.id,
          date: selectedDate,
          status,
          checkIn: new Date().toISOString(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, existing ? OperationType.UPDATE : OperationType.CREATE, 'attendance');
    }
  };

  const getWorkerStatus = (workerId: string) => {
    return todayAttendance.find(a => a.userId === workerId)?.status;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 bg-slate-100 p-1 rounded-xl w-full sm:w-auto">
          <button 
            onClick={() => setViewMode('mark')}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all ${viewMode === 'mark' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Mark
          </button>
          <button 
            onClick={() => setViewMode('history')}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all ${viewMode === 'history' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            History
          </button>
        </div>
        <div className="flex items-center justify-center gap-2 bg-white p-2 rounded-xl border border-slate-100 shadow-sm sm:shadow-none sm:border-none sm:bg-transparent">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input 
            type="date" 
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-transparent border-none text-sm font-bold text-slate-600 focus:ring-0 p-0"
          />
        </div>
      </div>

      {viewMode === 'mark' ? (
        <div className="space-y-3">
          {siteWorkers.map(worker => {
            const status = getWorkerStatus(worker.id);
            return (
              <div key={worker.id} className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400">
                    <UserIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{worker.name}</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{worker.role}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => handleMarkAttendance(worker.id, 'present')}
                    className={`p-2 rounded-xl transition-all ${status === 'present' ? 'bg-emerald-100 text-emerald-600 shadow-inner' : 'bg-slate-50 text-slate-400 hover:bg-emerald-50 hover:text-emerald-500'}`}
                    title="Present"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => handleMarkAttendance(worker.id, 'late')}
                    className={`p-2 rounded-xl transition-all ${status === 'late' ? 'bg-amber-100 text-amber-600 shadow-inner' : 'bg-slate-50 text-slate-400 hover:bg-amber-50 hover:text-amber-500'}`}
                    title="Late"
                  >
                    <Clock className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => handleMarkAttendance(worker.id, 'absent')}
                    className={`p-2 rounded-xl transition-all ${status === 'absent' ? 'bg-rose-100 text-rose-600 shadow-inner' : 'bg-slate-50 text-slate-400 hover:bg-rose-50 hover:text-rose-500'}`}
                    title="Absent"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>
              </div>
            );
          })}
          {siteWorkers.length === 0 && (
            <div className="text-center py-12 bg-slate-50 rounded-3xl border border-dashed border-slate-200">
              <p className="text-sm text-slate-400 italic">No workers assigned to this site.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Group attendance by date */}
          {Array.from(new Set(attendance.map(a => a.date))).sort((a, b) => (b as string).localeCompare(a as string)).map(date => (
            <div key={date as string} className="space-y-2">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">{format(new Date(date as string), 'MMMM dd, yyyy')}</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {attendance.filter(a => a.date === date).map(record => {
                  const worker = workers.find(w => w.id === record.userId);
                  return (
                    <div key={record.id} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl shadow-sm">
                      <div className="flex items-center gap-2 overflow-hidden">
                        <div className={`w-2 h-2 rounded-full shrink-0 ${
                          record.status === 'present' ? 'bg-emerald-500' :
                          record.status === 'late' ? 'bg-amber-500' : 'bg-rose-500'
                        }`} />
                        <span className="text-xs font-bold text-slate-700 truncate">{worker?.name || 'Unknown'}</span>
                      </div>
                      <span className="text-[10px] font-black uppercase text-slate-400">{record.status}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          {attendance.length === 0 && (
            <div className="text-center py-12 bg-slate-50 rounded-3xl border border-dashed border-slate-200">
              <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400 italic">No attendance history found.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
