import React from 'react';
import { 
  Plus, 
  Search, 
  Truck, 
  Wrench, 
  AlertTriangle, 
  CheckCircle2, 
  MapPin, 
  Calendar, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  ChevronRight,
  History,
  Settings
} from 'lucide-react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { Equipment, Site, User, MaintenanceLog, SystemSettings } from '../types';
import { format, addDays } from 'date-fns';
import { useSettings } from '../hooks/useSettings';

interface EquipmentProps {
  user: User | null;
}

export default function EquipmentManager({ user }: EquipmentProps) {
  const [equipment, setEquipment] = React.useState<Equipment[]>([]);
  const [sites, setSites] = React.useState<Site[]>([]);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [editingEquipment, setEditingEquipment] = React.useState<Equipment | null>(null);
  const [maintenanceLogs, setMaintenanceLogs] = React.useState<MaintenanceLog[]>([]);
  const [isLogModalOpen, setIsLogModalOpen] = React.useState(false);
  const [selectedEquipmentForLog, setSelectedEquipmentForLog] = React.useState<Equipment | null>(null);
  const { settings } = useSettings();

  React.useEffect(() => {
    const unsubEquipment = onSnapshot(collection(db, 'equipment'), (snapshot) => {
      setEquipment(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Equipment)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'equipment'));
    const unsubSites = onSnapshot(collection(db, 'sites'), (snapshot) => {
      setSites(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Site)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'sites'));
    const unsubLogs = onSnapshot(collection(db, 'maintenanceLogs'), (snapshot) => {
      setMaintenanceLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MaintenanceLog)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'maintenanceLogs'));
    return () => {
      unsubEquipment();
      unsubSites();
      unsubLogs();
    };
  }, []);

  const filteredSites = React.useMemo(() => {
    return sites;
  }, [sites]);

  const filteredEquipment = React.useMemo(() => {
    return equipment.filter(e => e.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [equipment, searchTerm]);

  const canManageEquipment = user?.role === 'admin' || user?.role === 'manager' || user?.role === 'foreman';

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const lastMaintenanceDate = formData.get('lastMaintenanceDate') as string;
    const maintenanceFrequencyDays = formData.get('maintenanceFrequencyDays') ? Number(formData.get('maintenanceFrequencyDays')) : undefined;
    let nextMaintenanceDate = formData.get('nextMaintenanceDate') as string;

    // Auto-calculate next maintenance date if not provided but frequency and last date are
    if (!nextMaintenanceDate && lastMaintenanceDate && maintenanceFrequencyDays) {
      const [year, month, day] = lastMaintenanceDate.split('-').map(Number);
      const lastDate = new Date(year, month - 1, day);
      const nextDate = addDays(lastDate, maintenanceFrequencyDays);
      nextMaintenanceDate = format(nextDate, 'yyyy-MM-dd');
    }

    const data = {
      name: formData.get('name') as string,
      condition: formData.get('condition') as string,
      status: formData.get('status') as string,
      assignedSiteId: formData.get('assignedSiteId') as string,
      lastMaintenanceDate,
      nextMaintenanceDate,
      maintenanceFrequencyDays,
    };

    try {
      if (editingEquipment) {
        await updateDoc(doc(db, 'equipment', editingEquipment.id), data);
      } else {
        await addDoc(collection(db, 'equipment'), data);
      }
      setIsModalOpen(false);
      setEditingEquipment(null);
    } catch (error) {
      handleFirestoreError(error, editingEquipment ? OperationType.UPDATE : OperationType.CREATE, 'equipment');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this equipment?')) {
      try {
        await deleteDoc(doc(db, 'equipment', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `equipment/${id}`);
      }
    }
  };

  const handleLogMaintenance = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedEquipmentForLog) return;

    const formData = new FormData(e.currentTarget);
    const date = formData.get('date') as string;
    const description = formData.get('description') as string;
    const performedBy = formData.get('performedBy') as string;
    const cost = formData.get('cost') ? Number(formData.get('cost')) : undefined;

    try {
      // 1. Add the log
      await addDoc(collection(db, 'maintenanceLogs'), {
        equipmentId: selectedEquipmentForLog.id,
        date,
        description,
        performedBy,
        cost
      });

      // 2. Update equipment maintenance dates
      const updates: Partial<Equipment> = {
        lastMaintenanceDate: date,
        condition: 'good' // Assume it's good after maintenance
      };

      if (selectedEquipmentForLog.maintenanceFrequencyDays) {
        // Parse the date parts to avoid timezone shifts and ensure consistency
        const [year, month, day] = date.split('-').map(Number);
        const logDate = new Date(year, month - 1, day);
        const nextDate = addDays(logDate, selectedEquipmentForLog.maintenanceFrequencyDays);
        updates.nextMaintenanceDate = format(nextDate, 'yyyy-MM-dd');
      }

      await updateDoc(doc(db, 'equipment', selectedEquipmentForLog.id), updates);
      
      setIsLogModalOpen(false);
      setSelectedEquipmentForLog(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'maintenanceLogs/equipment');
    }
  };

  const getSiteName = (siteId: string) => sites.find(s => s.id === siteId)?.name || 'Yard / Storage';

  const getConditionColor = (condition: string) => {
    const c = condition.toLowerCase();
    if (c.includes('good') || c.includes('excellent')) return 'text-emerald-600 bg-emerald-50';
    if (c.includes('maintenance') || c.includes('fair')) return 'text-amber-600 bg-amber-50';
    if (c.includes('faulty') || c.includes('poor') || c.includes('broken')) return 'text-rose-600 bg-rose-50';
    return 'text-slate-600 bg-slate-50';
  };

  const getStatusColor = (status: string) => {
    const s = status.toLowerCase();
    if (s.includes('available')) return 'text-emerald-600 bg-emerald-50';
    if (s.includes('use') || s.includes('busy')) return 'text-indigo-600 bg-indigo-50';
    if (s.includes('reserved')) return 'text-amber-600 bg-amber-50';
    return 'text-slate-600 bg-slate-50';
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">Equipment Fleet</h1>
          <p className="text-slate-500 mt-1 text-sm md:text-base">Track machinery status, location, and maintenance.</p>
        </div>
        {canManageEquipment && (
          <button 
            onClick={() => { setEditingEquipment(null); setIsModalOpen(true); }}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
          >
            <Plus className="w-4 h-4" />
            Add Equipment
          </button>
        )}
      </header>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search by equipment name..." 
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredEquipment.map((item) => (
          <div key={item.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all group overflow-hidden">
            <div className="p-6">
              <div className="flex items-start justify-between mb-6">
                <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm">
                  <Truck className="w-6 h-6" />
                </div>
                <div className="flex items-center gap-1">
                  {canManageEquipment && (
                    <>
                      <button 
                        onClick={() => { setEditingEquipment(item); setIsModalOpen(true); }}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(item.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{item.name}</h3>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${getConditionColor(item.condition)}`}>
                      {item.condition.toLowerCase().includes('good') ? <CheckCircle2 className="w-3 h-3" /> : 
                       item.condition.toLowerCase().includes('faulty') ? <AlertTriangle className="w-3 h-3" /> : 
                       <Wrench className="w-3 h-3" />}
                      {item.condition}
                    </div>
                    {item.status && (
                      <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${getStatusColor(item.status)}`}>
                        {item.status}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm text-slate-600 bg-slate-50 p-3 rounded-2xl">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  <span className="font-medium">{getSiteName(item.assignedSiteId)}</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Last Service</p>
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <History className="w-3.5 h-3.5 text-slate-400" />
                      {item.lastMaintenanceDate ? format(new Date(item.lastMaintenanceDate), 'MMM dd, yy') : 'N/A'}
                    </div>
                  </div>
                  <div className="space-y-1 text-right">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Next Service</p>
                    <div className={`flex items-center justify-end gap-2 text-xs font-semibold ${item.nextMaintenanceDate && item.nextMaintenanceDate < format(new Date(), 'yyyy-MM-dd') ? 'text-rose-600' : 'text-indigo-600'}`}>
                      <Calendar className={`w-3.5 h-3.5 ${item.nextMaintenanceDate && item.nextMaintenanceDate < format(new Date(), 'yyyy-MM-dd') ? 'text-rose-400' : 'text-indigo-400'}`} />
                      {item.nextMaintenanceDate ? format(new Date(item.nextMaintenanceDate), 'MMM dd, yy') : 'N/A'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <button 
              onClick={() => { setSelectedEquipmentForLog(item); setIsLogModalOpen(true); }}
              className="w-full py-4 bg-slate-50 border-t border-slate-100 text-sm font-bold text-slate-600 hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center gap-2"
            >
              <Settings className="w-4 h-4" />
              Maintenance Log
            </button>
          </div>
        ))}
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">{editingEquipment ? 'Edit Equipment' : 'Add New Equipment'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-xl transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Equipment Name</label>
                  <input required name="name" defaultValue={editingEquipment?.name} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. Caterpillar Excavator 320" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Condition</label>
                    <select name="condition" defaultValue={editingEquipment?.condition || settings.equipmentConditions[0]} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                      {settings.equipmentConditions.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Status</label>
                    <select name="status" defaultValue={editingEquipment?.status || settings.equipmentStatuses[0]} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                      {settings.equipmentStatuses.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Assigned Site</label>
                  <select name="assignedSiteId" defaultValue={editingEquipment?.assignedSiteId || ''} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                    <option value="">Yard / Storage</option>
                    {filteredSites.map(site => (
                      <option key={site.id} value={site.id}>{site.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Last Maintenance</label>
                    <input type="date" name="lastMaintenanceDate" defaultValue={editingEquipment?.lastMaintenanceDate ? format(new Date(editingEquipment.lastMaintenanceDate), 'yyyy-MM-dd') : ''} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Next Maintenance</label>
                    <input type="date" name="nextMaintenanceDate" defaultValue={editingEquipment?.nextMaintenanceDate ? format(new Date(editingEquipment.nextMaintenanceDate), 'yyyy-MM-dd') : ''} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Recurring Maintenance (Days)</label>
                  <input type="number" name="maintenanceFrequencyDays" defaultValue={editingEquipment?.maintenanceFrequencyDays} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. 30 for monthly maintenance" />
                  <p className="text-[10px] text-slate-400 mt-1 italic">If set, next maintenance date will be auto-calculated when logging service.</p>
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-sm font-semibold hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200">
                  {editingEquipment ? 'Save Changes' : 'Add Equipment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Maintenance Log Modal */}
      {isLogModalOpen && selectedEquipmentForLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Maintenance: {selectedEquipmentForLog.name}</h2>
                <p className="text-xs text-slate-500 mt-0.5">Log new activity or view history</p>
              </div>
              <button onClick={() => setIsLogModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-xl transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              {/* Log New Activity Form */}
              <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-indigo-600" />
                  Log New Maintenance Activity
                </h3>
                <form onSubmit={handleLogMaintenance} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Date</label>
                    <input required type="date" name="date" defaultValue={format(new Date(), 'yyyy-MM-dd')} className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Performed By</label>
                    <input required name="performedBy" className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Technician name" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Description</label>
                    <textarea required name="description" rows={2} className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none" placeholder="What was done? (e.g. Oil change, hydraulic check)"></textarea>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Cost (Optional)</label>
                    <input type="number" name="cost" className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="0.00" />
                  </div>
                  <div className="flex items-end">
                    <button type="submit" className="w-full px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200">
                      Save Log Entry
                    </button>
                  </div>
                </form>
              </div>

              {/* History List */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <History className="w-4 h-4 text-slate-400" />
                  Maintenance History
                </h3>
                <div className="space-y-3">
                  {maintenanceLogs
                    .filter(log => log.equipmentId === selectedEquipmentForLog.id)
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map((log) => (
                      <div key={log.id} className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-start gap-4">
                        <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 shrink-0">
                          <Wrench className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-sm font-bold text-slate-900">{format(new Date(log.date), 'MMMM dd, yyyy')}</p>
                            {log.cost && <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg">${log.cost.toLocaleString()}</span>}
                          </div>
                          <p className="text-sm text-slate-600 mb-2">{log.description}</p>
                          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            <span>By: {log.performedBy}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  {maintenanceLogs.filter(log => log.equipmentId === selectedEquipmentForLog.id).length === 0 && (
                    <div className="text-center py-8 bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                      <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm text-slate-400">No maintenance history found for this item.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function X({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
    </svg>
  );
}
