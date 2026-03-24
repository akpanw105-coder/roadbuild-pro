import React from 'react';
import { 
  Plus, 
  Search, 
  MapPin, 
  Calendar, 
  User as UserIcon, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  ChevronRight,
  Clock,
  CheckCircle2,
  PauseCircle,
  Users,
  Truck,
  Mountain
} from 'lucide-react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { Site, User, Worker, Equipment, Material, SystemSettings, SiteMaterial } from '../types';
import { format } from 'date-fns';
import { useSettings } from '../hooks/useSettings';
import AttendanceSection from './AttendanceSection';

interface SitesProps {
  user: User | null;
}

export default function Sites({ user }: SitesProps) {
  const [sites, setSites] = React.useState<Site[]>([]);
  const [users, setUsers] = React.useState<User[]>([]);
  const [workers, setWorkers] = React.useState<Worker[]>([]);
  const [equipment, setEquipment] = React.useState<Equipment[]>([]);
  const [materials, setMaterials] = React.useState<Material[]>([]);
  const [siteMaterials, setSiteMaterials] = React.useState<SiteMaterial[]>([]);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [editingSite, setEditingSite] = React.useState<Site | null>(null);
  const [selectedSiteForDetails, setSelectedSiteForDetails] = React.useState<Site | null>(null);
  const { settings } = useSettings();

  React.useEffect(() => {
    const unsubSites = onSnapshot(collection(db, 'sites'), (snapshot) => {
      setSites(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Site)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'sites'));
    const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as User)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'users'));
    const unsubWorkers = onSnapshot(collection(db, 'workers'), (snapshot) => {
      setWorkers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Worker)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'workers'));
    const unsubEquipment = onSnapshot(collection(db, 'equipment'), (snapshot) => {
      setEquipment(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Equipment)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'equipment'));
    const unsubMaterials = onSnapshot(collection(db, 'materials'), (snapshot) => {
      setMaterials(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Material)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'materials'));
    const unsubSiteMats = onSnapshot(collection(db, 'siteMaterials'), (snapshot) => {
      setSiteMaterials(snapshot.docs.map(doc => ({ ...doc.data() } as SiteMaterial)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'siteMaterials'));

    return () => {
      unsubSites();
      unsubUsers();
      unsubWorkers();
      unsubEquipment();
      unsubMaterials();
      unsubSiteMats();
    };
  }, []);

  const canEditSite = (site: Site) => {
    if (!user) return false;
    return user.role === 'admin' || user.role === 'manager' || user.role === 'foreman';
  };

  const canUpdateStatus = (site: Site) => {
    if (!user) return false;
    return user.role === 'admin' || user.role === 'manager' || user.role === 'foreman';
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get('name') as string,
      location: formData.get('location') as string,
      status: formData.get('status') as string,
      startDate: formData.get('startDate') as string,
      expectedEndDate: formData.get('expectedEndDate') as string,
      foremanId: formData.get('foremanId') as string,
      managerId: formData.get('managerId') as string,
      assignedWorkerIds: editingSite?.assignedWorkerIds || [],
      assignedEquipmentIds: editingSite?.assignedEquipmentIds || [],
    };

    try {
      if (editingSite) {
        await updateDoc(doc(db, 'sites', editingSite.id), data);
      } else {
        await addDoc(collection(db, 'sites'), data);
      }
      setIsModalOpen(false);
      setEditingSite(null);
    } catch (error) {
      handleFirestoreError(error, editingSite ? OperationType.UPDATE : OperationType.CREATE, 'sites');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this site?')) {
      try {
        await deleteDoc(doc(db, 'sites', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `sites/${id}`);
      }
    }
  };

  const getForemanName = (id: string) => users.find(u => u.uid === id)?.name || 'Unassigned';
  const getManagerName = (id: string) => users.find(u => u.uid === id)?.name || 'Unassigned';

  const getStatusIcon = (status: Site['status']) => {
    switch (status) {
      case 'ongoing': return <Clock className="w-4 h-4 text-indigo-600" />;
      case 'completed': return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'paused': return <PauseCircle className="w-4 h-4 text-amber-600" />;
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">Construction Sites</h1>
          <p className="text-slate-500 mt-1 text-sm md:text-base">Manage multiple projects and resource allocation.</p>
        </div>
        {(user?.role === 'admin' || user?.role === 'manager') && (
          <button 
            onClick={() => { setEditingSite(null); setIsModalOpen(true); }}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
          >
            <Plus className="w-4 h-4" />
            New Project
          </button>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {sites.map((site) => (
          <div key={site.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all group overflow-hidden flex flex-col">
            <div className="p-8 flex-1">
              <div className="flex items-start justify-between mb-6">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                      site.status === 'ongoing' ? 'bg-indigo-50 text-indigo-600' :
                      site.status === 'completed' ? 'bg-emerald-50 text-emerald-600' :
                      'bg-amber-50 text-amber-600'
                    }`}>
                      {site.status}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-xs font-medium text-slate-400">ID: {site.id.slice(0, 8)}</span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900">{site.name}</h3>
                  <div className="flex items-center gap-1.5 text-sm text-slate-500">
                    <MapPin className="w-4 h-4" />
                    {site.location}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {canEditSite(site) && (
                    <>
                      <button 
                        onClick={() => { setEditingSite(site); setIsModalOpen(true); }}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      {user?.role === 'admin' && (
                        <button 
                          onClick={() => handleDelete(site.id)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                <div className="bg-slate-50 p-4 rounded-2xl">
                  <div className="flex items-center gap-2 text-slate-400 mb-1">
                    <Users className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Workers</span>
                  </div>
                  <p className="text-xl font-bold text-slate-900">{workers.filter(w => w.assignedSiteId === site.id).length}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl">
                  <div className="flex items-center gap-2 text-slate-400 mb-1">
                    <Truck className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Equipment</span>
                  </div>
                  <p className="text-xl font-bold text-slate-900">{equipment.filter(e => e.assignedSiteId === site.id).length}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl">
                  <div className="flex items-center gap-2 text-slate-400 mb-1">
                    <Mountain className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Materials</span>
                  </div>
                  <p className="text-xl font-bold text-slate-900">{materials.filter(m => m.location.includes(site.name)).length}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-xl border border-slate-100 flex items-center justify-center shadow-sm">
                      <UserIcon className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Foreman</p>
                      <p className="text-sm font-bold text-slate-900">{getForemanName(site.foremanId)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-xl border border-slate-100 flex items-center justify-center shadow-sm">
                      <UserIcon className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Manager</p>
                      <p className="text-sm font-bold text-slate-900">{getManagerName(site.managerId)}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-6 text-xs font-medium text-slate-500 px-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    Started: {format(new Date(site.startDate), 'MMM dd, yyyy')}
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-400" />
                    Due: {format(new Date(site.expectedEndDate), 'MMM dd, yyyy')}
                  </div>
                </div>
              </div>
            </div>
            <button 
              onClick={() => setSelectedSiteForDetails(site)}
              className="w-full py-4 bg-slate-50 border-t border-slate-100 text-sm font-bold text-slate-600 hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center gap-2"
            >
              View Site Details
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">{editingSite ? 'Edit Project' : 'New Construction Project'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-xl transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Project Name</label>
                  <input required name="name" defaultValue={editingSite?.name} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. Highway 101 Expansion" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Location</label>
                  <input required name="location" defaultValue={editingSite?.location} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. North Sector, Block 4" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Status</label>
                  <select name="status" defaultValue={editingSite?.status || 'ongoing'} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                    {settings.siteStatuses.map(status => (
                      <option key={status} value={status}>{status.charAt(0).toUpperCase() + status.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Start Date</label>
                  <input required type="date" name="startDate" defaultValue={editingSite?.startDate ? format(new Date(editingSite.startDate), 'yyyy-MM-dd') : ''} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Expected End Date</label>
                  <input required type="date" name="expectedEndDate" defaultValue={editingSite?.expectedEndDate ? format(new Date(editingSite.expectedEndDate), 'yyyy-MM-dd') : ''} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div className="col-span-2 grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Assigned Foreman</label>
                    <select name="foremanId" defaultValue={editingSite?.foremanId || ''} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                      <option value="">Select Foreman</option>
                      {users.filter(u => u.role === 'foreman').map(u => (
                        <option key={u.uid} value={u.uid}>{u.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Assigned Manager</label>
                    <select name="managerId" defaultValue={editingSite?.managerId || ''} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                      <option value="">Select Manager</option>
                      {users.filter(u => u.role === 'manager' || u.role === 'admin').map(u => (
                        <option key={u.uid} value={u.uid}>{u.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-sm font-semibold hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200">
                  {editingSite ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Site Details Modal */}
      {selectedSiteForDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-2xl font-black text-slate-900">{selectedSiteForDetails.name}</h2>
                <p className="text-sm text-slate-500">{selectedSiteForDetails.location}</p>
              </div>
              <button onClick={() => setSelectedSiteForDetails(null)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-xl transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Site Stats & Info */}
                <div className="space-y-6">
                  <div className="bg-slate-900 rounded-3xl p-8 text-white">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                      <Clock className="w-5 h-5 text-indigo-400" />
                      Project Timeline
                    </h3>
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-slate-400">Start Date: {format(new Date(selectedSiteForDetails.startDate), 'MMMM dd, yyyy')}</span>
                      <span className="text-slate-400">Expected End: {format(new Date(selectedSiteForDetails.expectedEndDate), 'MMMM dd, yyyy')}</span>
                    </div>
                    <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 w-[65%]" />
                    </div>
                    <p className="text-right text-[10px] font-bold text-indigo-400 mt-2 uppercase tracking-widest">65% Estimated Progress</p>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      Daily Attendance
                    </h3>
                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                      <AttendanceSection site={selectedSiteForDetails} workers={workers} currentUser={user} />
                    </div>
                  </div>
                </div>

                <div className="space-y-8">
                  {/* Assigned Workers */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Users className="w-5 h-5 text-indigo-600" />
                        Assigned Workers
                      </h3>
                      <span className="px-2 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-black rounded-lg">
                        {workers.filter(w => w.assignedSiteId === selectedSiteForDetails.id).length} Active
                      </span>
                    </div>
                    <div className="space-y-2">
                      {workers.filter(w => w.assignedSiteId === selectedSiteForDetails.id).map(worker => (
                        <div key={worker.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-slate-400">
                              <UserIcon className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-900">{worker.name}</p>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{worker.role}</p>
                            </div>
                          </div>
                          <div className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            worker.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-200 text-slate-500'
                          }`}>
                            {worker.status}
                          </div>
                        </div>
                      ))}
                      {workers.filter(w => w.assignedSiteId === selectedSiteForDetails.id).length === 0 && (
                        <p className="text-sm text-slate-400 italic py-4 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">No workers assigned to this site.</p>
                      )}
                    </div>
                  </div>

                  {/* Assigned Equipment */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Truck className="w-5 h-5 text-emerald-600" />
                        Assigned Equipment
                      </h3>
                      <span className="px-2 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-black rounded-lg">
                        {equipment.filter(e => e.assignedSiteId === selectedSiteForDetails.id).length} Units
                      </span>
                    </div>
                    <div className="space-y-2">
                      {equipment.filter(e => e.assignedSiteId === selectedSiteForDetails.id).map(item => (
                        <div key={item.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-slate-400">
                              <Truck className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-900">{item.name}</p>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{item.condition}</p>
                            </div>
                          </div>
                          <div className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            item.condition === 'good' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                          }`}>
                            {item.condition}
                          </div>
                        </div>
                      ))}
                      {equipment.filter(e => e.assignedSiteId === selectedSiteForDetails.id).length === 0 && (
                        <p className="text-sm text-slate-400 italic py-4 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">No equipment assigned to this site.</p>
                      )}
                    </div>
                  </div>

                  {/* Site Materials */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Mountain className="w-5 h-5 text-amber-600" />
                        Site Materials
                      </h3>
                      <span className="px-2 py-1 bg-amber-50 text-amber-600 text-[10px] font-black rounded-lg">
                        {siteMaterials.filter(sm => sm.siteId === selectedSiteForDetails.id).length} Types
                      </span>
                    </div>
                    <div className="space-y-3">
                      {siteMaterials.filter(sm => sm.siteId === selectedSiteForDetails.id).map((sm, idx) => {
                        const material = materials.find(m => m.id === sm.materialId);
                        const percentUsed = (sm.usedQuantity / sm.allocatedQuantity) * 100;
                        return (
                          <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <p className="text-sm font-bold text-slate-900">{material?.name || 'Unknown'}</p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{material?.unit}</p>
                              </div>
                              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                                percentUsed > 80 ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'
                              }`}>
                                {Math.round(percentUsed)}% Used
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mb-2">
                              <div 
                                className={`h-full rounded-full ${percentUsed > 80 ? 'bg-rose-500' : 'bg-amber-500'}`} 
                                style={{ width: `${percentUsed}%` }} 
                              />
                            </div>
                            <div className="flex justify-between text-[10px] font-medium text-slate-500">
                              <span>{sm.usedQuantity} used</span>
                              <span>{sm.allocatedQuantity} total</span>
                            </div>
                          </div>
                        );
                      })}
                      {siteMaterials.filter(sm => sm.siteId === selectedSiteForDetails.id).length === 0 && (
                        <p className="text-sm text-slate-400 italic py-4 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">No materials allocated to this site.</p>
                      )}
                    </div>
                  </div>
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
