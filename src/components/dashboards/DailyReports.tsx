import React from 'react';
import { ClipboardList, Calendar, CheckCircle2, XCircle, Clock, Send, MessageSquare } from 'lucide-react';
import { collection, onSnapshot, addDoc, updateDoc, doc, query, where, orderBy } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { DailyReport, User, Site } from '../../types';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

interface DailyReportsProps {
  user: User | null;
}

export default function DailyReports({ user }: DailyReportsProps) {
  const [reports, setReports] = React.useState<DailyReport[]>([]);
  const [sites, setSites] = React.useState<Site[]>([]);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [newReport, setNewReport] = React.useState({
    siteId: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    tasksCompleted: '',
    issues: '',
    notes: ''
  });
  const [commentingReportId, setCommentingReportId] = React.useState<string | null>(null);
  const [managerComment, setManagerComment] = React.useState('');

  React.useEffect(() => {
    if (!user) return;

    const unsubSites = onSnapshot(collection(db, 'sites'), (snapshot) => {
      setSites(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Site)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'sites'));

    let q = query(collection(db, 'dailyReports'), orderBy('createdAt', 'desc'));
    if (user.role === 'foreman') {
      q = query(collection(db, 'dailyReports'), where('foremanId', '==', user.uid), orderBy('createdAt', 'desc'));
    } else if (user.role === 'manager') {
      // Managers see reports for sites they manage
      // This is a bit complex for a simple query, so we'll filter on client side for demo
    }

    const unsubReports = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DailyReport));
      if (user.role === 'manager') {
        const managedSiteIds = sites.filter(s => s.managerId === user.uid).map(s => s.id);
        setReports(data.filter(r => managedSiteIds.includes(r.siteId)));
      } else {
        setReports(data);
      }
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'dailyReports'));

    return () => {
      unsubSites();
      unsubReports();
    };
  }, [user, sites.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      await addDoc(collection(db, 'dailyReports'), {
        ...newReport,
        foremanId: user.uid,
        status: 'pending',
        createdAt: new Date().toISOString()
      });
      setIsFormOpen(false);
      setNewReport({
        siteId: '',
        date: format(new Date(), 'yyyy-MM-dd'),
        tasksCompleted: '',
        issues: '',
        notes: ''
      });
    } catch (error) {
      console.error('Error creating report:', error);
    }
  };

  const handleStatusUpdate = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'dailyReports', id), {
        status,
        managerComment: managerComment || undefined
      });
      setCommentingReportId(null);
      setManagerComment('');
    } catch (error) {
      console.error('Error updating report status:', error);
    }
  };

  const foremanSites = sites.filter(s => s.foremanId === user?.uid);

  return (
    <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
      <div className="p-6 border-b border-slate-50 flex flex-col sm:flex-row items-center justify-between bg-slate-50/50 gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
            <ClipboardList className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-black text-slate-900 tracking-tight">Daily Progress Reports</h2>
        </div>
        {user?.role === 'foreman' && (
          <button
            onClick={() => setIsFormOpen(!isFormOpen)}
            className="w-full sm:w-auto px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
          >
            {isFormOpen ? 'Cancel' : 'Submit Report'}
          </button>
        )}
      </div>

      <div className="p-6">
        <AnimatePresence mode="wait">
          {isFormOpen && user?.role === 'foreman' ? (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleSubmit}
              className="space-y-4 mb-8 p-6 bg-slate-50 rounded-2xl border border-slate-100"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Site</label>
                  <select
                    required
                    value={newReport.siteId}
                    onChange={e => setNewReport(prev => ({ ...prev, siteId: e.target.value }))}
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  >
                    <option value="">Select Site</option>
                    {foremanSites.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Date</label>
                  <input
                    required
                    type="date"
                    value={newReport.date}
                    onChange={e => setNewReport(prev => ({ ...prev, date: e.target.value }))}
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Tasks Completed</label>
                <textarea
                  required
                  value={newReport.tasksCompleted}
                  onChange={e => setNewReport(prev => ({ ...prev, tasksCompleted: e.target.value }))}
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all h-24 resize-none"
                  placeholder="What was achieved today?"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Issues Encountered</label>
                <textarea
                  value={newReport.issues}
                  onChange={e => setNewReport(prev => ({ ...prev, issues: e.target.value }))}
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all h-20 resize-none"
                  placeholder="Any blockers or delays?"
                />
              </div>
              <button
                type="submit"
                className="w-full py-4 bg-indigo-600 text-white rounded-xl font-black text-sm hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-200"
              >
                <Send className="w-4 h-4" />
                Submit Daily Report
              </button>
            </motion.form>
          ) : null}
        </AnimatePresence>

        <div className="space-y-6">
          {reports.length === 0 ? (
            <div className="text-center py-12">
              <ClipboardList className="w-12 h-12 text-slate-200 mx-auto mb-4" />
              <p className="text-slate-400 font-bold">No reports found.</p>
            </div>
          ) : (
            reports.map((report, i) => {
              const site = sites.find(s => s.id === report.siteId);
              return (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  key={report.id}
                  className="p-6 bg-slate-50 rounded-3xl border border-slate-100 group hover:border-indigo-200 transition-all"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-black text-slate-900 tracking-tight">{site?.name || 'Unknown Site'}</h3>
                        <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${
                          report.status === 'approved' ? 'bg-emerald-100 text-emerald-600' :
                          report.status === 'rejected' ? 'bg-rose-100 text-rose-600' :
                          'bg-amber-100 text-amber-600'
                        }`}>
                          {report.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400">
                        <Calendar className="w-3 h-3" />
                        {format(new Date(report.date), 'MMMM dd, yyyy')}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Tasks Completed</p>
                      <p className="text-sm text-slate-700 font-medium leading-relaxed">{report.tasksCompleted}</p>
                    </div>
                    {report.issues && (
                      <div>
                        <p className="text-[10px] font-black text-rose-400 uppercase tracking-widest mb-2">Issues</p>
                        <p className="text-sm text-slate-700 font-medium leading-relaxed">{report.issues}</p>
                      </div>
                    )}
                  </div>

                  {report.managerComment && (
                    <div className="p-4 bg-white border border-slate-200 rounded-2xl mb-6">
                      <div className="flex items-center gap-2 mb-2">
                        <MessageSquare className="w-3 h-3 text-indigo-500" />
                        <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Manager's Feedback</p>
                      </div>
                      <p className="text-xs text-slate-600 font-bold italic">"{report.managerComment}"</p>
                    </div>
                  )}

                  {user?.role === 'manager' && report.status === 'pending' && (
                    <div className="space-y-4">
                      {commentingReportId === report.id ? (
                        <div className="space-y-3">
                          <textarea
                            value={managerComment}
                            onChange={e => setManagerComment(e.target.value)}
                            className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all h-20 resize-none"
                            placeholder="Add a comment (optional)..."
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleStatusUpdate(report.id, 'approved')}
                              className="flex-1 py-3 bg-emerald-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-emerald-700 transition-all flex items-center justify-center gap-2"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              Approve
                            </button>
                            <button
                              onClick={() => handleStatusUpdate(report.id, 'rejected')}
                              className="flex-1 py-3 bg-rose-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-rose-700 transition-all flex items-center justify-center gap-2"
                            >
                              <XCircle className="w-4 h-4" />
                              Reject
                            </button>
                            <button
                              onClick={() => setCommentingReportId(null)}
                              className="px-4 py-3 bg-slate-200 text-slate-600 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-300 transition-all"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setCommentingReportId(report.id)}
                          className="w-full py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
                        >
                          <Clock className="w-4 h-4" />
                          Review Report
                        </button>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
