import React from 'react';
import { 
  Users, 
  UserPlus, 
  Search, 
  Filter, 
  MoreVertical, 
  Phone, 
  MapPin, 
  Shield,
  CheckCircle2,
  XCircle,
  HardHat,
  Edit2,
  Trash2,
  Download,
  X
} from 'lucide-react';
import { collection, onSnapshot, addDoc, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { Worker, Site, User, SystemSettings } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { useSettings } from '../hooks/useSettings';

interface WorkersProps {
  user: User | null;
}

export default function Workers({ user }: WorkersProps) {
  const [workers, setWorkers] = React.useState<Worker[]>([]);
  const [sites, setSites] = React.useState<Site[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [filterRole, setFilterRole] = React.useState<string>('all');
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [editingWorker, setEditingWorker] = React.useState<Worker | null>(null);
  const { settings } = useSettings();

  React.useEffect(() => {
    const unsubWorkers = onSnapshot(collection(db, 'workers'), (snapshot) => {
      setWorkers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Worker)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'workers'));
    const unsubSites = onSnapshot(collection(db, 'sites'), (snapshot) => {
      setSites(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Site)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'sites'));
    return () => {
      unsubWorkers();
      unsubSites();
    };
  }, []);

  const filteredSites = React.useMemo(() => {
    return sites;
  }, [sites]);

  const filteredWorkers = React.useMemo(() => {
    return workers.filter(worker => {
      const matchesSearch = worker.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           worker.contact.includes(searchTerm);
      const matchesRole = filterRole === 'all' || worker.role === filterRole;
      return matchesSearch && matchesRole;
    });
  }, [workers, searchTerm, filterRole]);

  const canManageWorkers = user?.role === 'admin' || user?.role === 'manager' || user?.role === 'foreman';

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get('name') as string,
      role: formData.get('role') as string,
      assignedSiteId: formData.get('assignedSiteId') as string,
      contact: formData.get('contact') as string,
      status: formData.get('status') as Worker['status'],
      availability: formData.get('availability') as Worker['availability'],
    };

    try {
      if (editingWorker) {
        await updateDoc(doc(db, 'workers', editingWorker.id), data);
      } else {
        await addDoc(collection(db, 'workers'), data);
      }
      setIsModalOpen(false);
      setEditingWorker(null);
    } catch (error) {
      handleFirestoreError(error, editingWorker ? OperationType.UPDATE : OperationType.CREATE, 'workers');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this worker?')) {
      try {
        await deleteDoc(doc(db, 'workers', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `workers/${id}`);
      }
    }
  };

  const handleAssignSite = async (workerId: string, siteId: string) => {
    try {
      await updateDoc(doc(db, 'workers', workerId), { assignedSiteId: siteId });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `workers/${workerId}`);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">Personnel Management</h1>
          <p className="text-slate-500 font-medium text-sm md:text-base">Manage field staff, roles, and site allocations.</p>
        </div>
        {canManageWorkers && (
          <div className="flex flex-wrap items-center gap-2 md:gap-3">
            <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
              <Download className="w-4 h-4" />
              Export
            </button>
            <button 
              onClick={() => { setEditingWorker(null); setIsModalOpen(true); }}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 md:px-6 md:py-3 bg-indigo-600 text-white rounded-xl md:rounded-2xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all text-sm md:text-base"
            >
              <UserPlus className="w-4 h-4 md:w-5 md:h-5" />
              Add Staff
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-[2rem] border border-slate-100 shadow-sm">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search by name or contact..."
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium text-slate-600"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <select
            className="px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 font-bold text-slate-600"
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
          >
            <option value="all">All Roles</option>
            {settings.workerRoles.map(role => (
              <option key={role} value={role}>{role.charAt(0).toUpperCase() + role.slice(1)}</option>
            ))}
          </select>
          <button className="p-3 bg-slate-50 text-slate-400 rounded-xl hover:text-indigo-600 transition-colors">
            <Filter className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Workers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredWorkers.map((worker, i) => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: i * 0.05 }}
              key={worker.id}
              className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden group"
            >
              <div className="p-8">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                      <HardHat className="w-8 h-8" />
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-slate-900 leading-tight">{worker.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <Shield className="w-3 h-3 text-indigo-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600">{worker.role}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {canManageWorkers && (
                      <>
                        <button 
                          onClick={() => { setEditingWorker(worker); setIsModalOpen(true); }}
                          className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDelete(worker.id)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-3 mb-8">
                  <div className="flex items-center gap-3 text-slate-500">
                    <Phone className="w-4 h-4" />
                    <span className="text-sm font-bold">{worker.contact}</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-500">
                    <MapPin className="w-4 h-4" />
                    <span className="text-sm font-bold">
                      {sites.find(s => s.id === worker.assignedSiteId)?.name || 'Unassigned'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-[10px] transition-colors ${
                    worker.status === 'active' 
                      ? 'bg-emerald-50 text-emerald-600' 
                      : 'bg-slate-50 text-slate-400'
                  }`}>
                    {worker.status === 'active' ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                    {worker.status === 'active' ? 'ON DUTY' : 'OFF DUTY'}
                  </div>
                  <div className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-[10px] transition-colors ${
                    worker.availability === 'available' ? 'bg-indigo-50 text-indigo-600' :
                    worker.availability === 'busy' ? 'bg-amber-50 text-amber-600' :
                    'bg-rose-50 text-rose-600'
                  }`}>
                    {worker.availability.toUpperCase()}
                  </div>
                </div>

                {canManageWorkers && (
                  <div className="mt-3">
                    <select
                      className="w-full py-3 bg-slate-50 border-none rounded-2xl font-bold text-xs text-slate-600 focus:ring-2 focus:ring-indigo-500"
                      value={worker.assignedSiteId}
                      onChange={(e) => handleAssignSite(worker.id, e.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {filteredSites.map(site => (
                        <option key={site.id} value={site.id}>{site.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filteredWorkers.length === 0 && (
        <div className="text-center py-24 bg-white rounded-[3rem] border border-dashed border-slate-200">
          <div className="w-20 h-20 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-6">
            <Users className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-black text-slate-900 mb-2">No personnel found</h3>
          <p className="text-slate-400 font-medium">Try adjusting your search or filters.</p>
        </div>
      )}

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">{editingWorker ? 'Edit Staff Member' : 'Add New Staff'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-xl transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Full Name</label>
                  <input required name="name" defaultValue={editingWorker?.name} className="w-full px-5 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. John Doe" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Role</label>
                    <select name="role" defaultValue={editingWorker?.role || ''} className="w-full px-5 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none">
                      {settings.workerRoles.map(role => (
                        <option key={role} value={role}>{role.charAt(0).toUpperCase() + role.slice(1)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Status</label>
                    <select name="status" defaultValue={editingWorker?.status || 'active'} className="w-full px-5 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none">
                      <option value="active">Active</option>
                      <option value="off-duty">Off-duty</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Availability</label>
                  <select name="availability" defaultValue={editingWorker?.availability || 'available'} className="w-full px-5 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none">
                    <option value="available">Available</option>
                    <option value="busy">Busy</option>
                    <option value="on-leave">On Leave</option>
                  </select>
                </div>
                 <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Assigned Site</label>
                  <select name="assignedSiteId" defaultValue={editingWorker?.assignedSiteId || ''} className="w-full px-5 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none">
                    <option value="">Unassigned</option>
                    {filteredSites.map(site => (
                      <option key={site.id} value={site.id}>{site.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Contact Details</label>
                  <input required name="contact" defaultValue={editingWorker?.contact} className="w-full px-5 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. +1 234 567 890" />
                </div>
              </div>
              <div className="pt-4 flex gap-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold text-sm hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit" className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200">
                  {editingWorker ? 'Save Changes' : 'Confirm Addition'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

