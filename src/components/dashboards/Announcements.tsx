import React from 'react';
import { Megaphone, Calendar, Trash2, Send } from 'lucide-react';
import { collection, onSnapshot, addDoc, deleteDoc, doc, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Announcement, User, UserRole } from '../../types';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

interface AnnouncementsProps {
  user: User | null;
}

export default function Announcements({ user }: AnnouncementsProps) {
  const [announcements, setAnnouncements] = React.useState<Announcement[]>([]);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [newAnnouncement, setNewAnnouncement] = React.useState({
    title: '',
    message: '',
    targetRoles: [] as UserRole[],
    expiryDate: format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd')
  });

  React.useEffect(() => {
    if (!user) return;

    const q = user.role === 'admin' 
      ? collection(db, 'announcements')
      : query(collection(db, 'announcements'), where('targetRoles', 'array-contains', user.role));

    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Announcement));
      // Filter out expired on client side for simplicity in demo
      const today = new Date().toISOString().split('T')[0];
      setAnnouncements(data.filter(a => a.expiryDate >= today).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'announcements'));

    return () => unsub();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      await addDoc(collection(db, 'announcements'), {
        ...newAnnouncement,
        createdAt: new Date().toISOString(),
        authorId: user.uid
      });
      setIsFormOpen(false);
      setNewAnnouncement({
        title: '',
        message: '',
        targetRoles: [],
        expiryDate: format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd')
      });
    } catch (error) {
      console.error('Error creating announcement:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this announcement?')) {
      try {
        await deleteDoc(doc(db, 'announcements', id));
      } catch (error) {
        console.error('Error deleting announcement:', error);
      }
    }
  };

  const toggleRole = (role: UserRole) => {
    setNewAnnouncement(prev => ({
      ...prev,
      targetRoles: prev.targetRoles.includes(role)
        ? prev.targetRoles.filter(r => r !== role)
        : [...prev.targetRoles, role]
    }));
  };

  return (
    <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
      <div className="p-6 border-b border-slate-50 flex flex-col sm:flex-row items-center justify-between bg-slate-50/50 gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
            <Megaphone className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-black text-slate-900 tracking-tight">Announcements</h2>
        </div>
        {user?.role === 'admin' && (
          <button
            onClick={() => setIsFormOpen(!isFormOpen)}
            className="w-full sm:w-auto px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
          >
            {isFormOpen ? 'Cancel' : 'New Announcement'}
          </button>
        )}
      </div>

      <div className="p-6">
        <AnimatePresence mode="wait">
          {isFormOpen && user?.role === 'admin' ? (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleSubmit}
              className="space-y-4 mb-8 p-6 bg-slate-50 rounded-2xl border border-slate-100"
            >
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Title</label>
                <input
                  required
                  type="text"
                  value={newAnnouncement.title}
                  onChange={e => setNewAnnouncement(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  placeholder="e.g., Safety Briefing"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Message</label>
                <textarea
                  required
                  value={newAnnouncement.message}
                  onChange={e => setNewAnnouncement(prev => ({ ...prev, message: e.target.value }))}
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all h-24 resize-none"
                  placeholder="Enter announcement details..."
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Target Roles</label>
                  <div className="flex flex-wrap gap-2">
                    {(['worker', 'foreman', 'manager'] as UserRole[]).map(role => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => toggleRole(role)}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                          newAnnouncement.targetRoles.includes(role)
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white text-slate-400 border border-slate-200 hover:border-indigo-200'
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Expiry Date</label>
                  <input
                    required
                    type="date"
                    value={newAnnouncement.expiryDate}
                    onChange={e => setNewAnnouncement(prev => ({ ...prev, expiryDate: e.target.value }))}
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-4 bg-indigo-600 text-white rounded-xl font-black text-sm hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-200"
              >
                <Send className="w-4 h-4" />
                Post Announcement
              </button>
            </motion.form>
          ) : null}
        </AnimatePresence>

        <div className="space-y-4">
          {announcements.length === 0 ? (
            <div className="text-center py-12">
              <Megaphone className="w-12 h-12 text-slate-200 mx-auto mb-4" />
              <p className="text-slate-400 font-bold">No active announcements.</p>
            </div>
          ) : (
            announcements.map((ann, i) => (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                key={ann.id}
                className="p-5 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-200 transition-all"
              >
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-black text-slate-900 tracking-tight">{ann.title}</h3>
                  {user?.role === 'admin' && (
                    <button
                      onClick={() => handleDelete(ann.id)}
                      className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <p className="text-sm text-slate-600 font-medium mb-4 leading-relaxed">{ann.message}</p>
                <div className="flex items-center justify-between">
                  <div className="flex gap-2">
                    {ann.targetRoles.map(role => (
                      <span key={role} className="px-2 py-1 bg-white border border-slate-200 text-[8px] font-black text-slate-400 uppercase tracking-widest rounded-md">
                        {role}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400">
                    <Calendar className="w-3 h-3" />
                    Expires {format(new Date(ann.expiryDate), 'MMM dd')}
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
