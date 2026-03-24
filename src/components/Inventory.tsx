import React from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  Mountain, 
  ChevronRight,
  Download,
  Package,
  MapPin,
  Calendar,
  AlertCircle,
  History,
  ArrowUpRight,
  ArrowDownRight,
  X as XIcon
} from 'lucide-react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, where, orderBy } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { Material, User, Site, UsageLog, SiteMaterial, Worker } from '../types';
import { format } from 'date-fns';

interface InventoryProps {
  user: User | null;
}

export default function Inventory({ user }: InventoryProps) {
  const [materials, setMaterials] = React.useState<Material[]>([]);
  const [sites, setSites] = React.useState<Site[]>([]);
  const [usageLogs, setUsageLogs] = React.useState<UsageLog[]>([]);
  const [siteMaterials, setSiteMaterials] = React.useState<SiteMaterial[]>([]);
  const [workers, setWorkers] = React.useState<Worker[]>([]);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = React.useState(false);
  const [selectedMaterial, setSelectedMaterial] = React.useState<Material | null>(null);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [editingMaterial, setEditingMaterial] = React.useState<Material | null>(null);

  React.useEffect(() => {
    const unsubMaterials = onSnapshot(collection(db, 'materials'), (snapshot) => {
      setMaterials(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Material)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'materials'));

    const unsubSites = onSnapshot(collection(db, 'sites'), (snapshot) => {
      setSites(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Site)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'sites'));

    const unsubUsage = onSnapshot(collection(db, 'usageLogs'), (snapshot) => {
      setUsageLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UsageLog)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'usageLogs'));

    const unsubSiteMats = onSnapshot(collection(db, 'siteMaterials'), (snapshot) => {
      setSiteMaterials(snapshot.docs.map(doc => ({ ...doc.data() } as SiteMaterial)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'siteMaterials'));

    const unsubWorkers = onSnapshot(collection(db, 'workers'), (snapshot) => {
      setWorkers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Worker)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'workers'));

    return () => {
      unsubMaterials();
      unsubSites();
      unsubUsage();
      unsubSiteMats();
      unsubWorkers();
    };
  }, []);

  const filteredSites = React.useMemo(() => {
    return sites;
  }, [sites]);

  const filteredMaterials = React.useMemo(() => {
    return materials.filter(m => 
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.location.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [materials, searchTerm]);

  const canManageMaterials = user?.role === 'admin' || user?.role === 'manager' || user?.role === 'foreman';

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get('name') as string,
      type: formData.get('type') as Material['type'],
      quantity: Number(formData.get('quantity')),
      unit: formData.get('unit') as Material['unit'],
      location: formData.get('location') as string,
      supplier: formData.get('supplier') as string,
      lowStockThreshold: Number(formData.get('lowStockThreshold')),
      deliveryDate: editingMaterial?.deliveryDate || new Date().toISOString(),
    };

    try {
      if (editingMaterial) {
        await updateDoc(doc(db, 'materials', editingMaterial.id), data);
      } else {
        await addDoc(collection(db, 'materials'), data);
      }
      setIsModalOpen(false);
      setEditingMaterial(null);
    } catch (error) {
      handleFirestoreError(error, editingMaterial ? OperationType.UPDATE : OperationType.CREATE, 'materials');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this material?')) {
      try {
        await deleteDoc(doc(db, 'materials', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `materials/${id}`);
      }
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">Materials Inventory</h1>
          <p className="text-slate-500 mt-1 text-sm md:text-base">Manage rock types and construction materials.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
            <Download className="w-4 h-4" />
            <span className="hidden xs:inline">Export CSV</span>
            <span className="xs:hidden">Export</span>
          </button>
          {canManageMaterials && (
            <button 
              onClick={() => { setEditingMaterial(null); setIsModalOpen(true); }}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
            >
              <Plus className="w-4 h-4" />
              Add Material
            </button>
          )}
        </div>
      </header>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search by name or location..." 
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors">
            <Filter className="w-4 h-4" />
            Filters
          </button>
        </div>
      </div>

      {/* Materials Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredMaterials.map((material) => (
          <div key={material.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group overflow-hidden">
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-xl ${material.quantity <= material.lowStockThreshold ? 'bg-rose-50 text-rose-600' : 'bg-indigo-50 text-indigo-600'}`}>
                  <Mountain className="w-6 h-6" />
                </div>
                <div className="flex items-center gap-1">
                  {canManageMaterials && (
                    <>
                      <button 
                        onClick={() => { setEditingMaterial(material); setIsModalOpen(true); }}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(material.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">{material.name}</h3>
                  <p className="text-sm text-slate-500 capitalize">{material.type}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-3 rounded-xl">
                    <p className="text-xs text-slate-500 uppercase font-semibold">Quantity</p>
                    <p className={`text-lg font-bold ${material.quantity <= material.lowStockThreshold ? 'text-rose-600' : 'text-slate-900'}`}>
                      {material.quantity} <span className="text-sm font-medium text-slate-400">{material.unit}</span>
                    </p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl">
                    <p className="text-xs text-slate-500 uppercase font-semibold">Threshold</p>
                    <p className="text-lg font-bold text-slate-900">{material.lowStockThreshold}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    {material.location}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Package className="w-4 h-4 text-slate-400" />
                    {material.supplier}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    Delivered: {format(new Date(material.deliveryDate), 'MMM dd, yyyy')}
                  </div>
                </div>

                {material.quantity <= material.lowStockThreshold && (
                  <div className="flex items-center gap-2 p-2 bg-rose-50 text-rose-600 rounded-lg text-xs font-bold">
                    <AlertCircle className="w-4 h-4" />
                    LOW STOCK ALERT
                  </div>
                )}
              </div>
            </div>
            <button 
              onClick={() => { setSelectedMaterial(material); setIsHistoryOpen(true); }}
              className="w-full bg-slate-50 px-6 py-3 border-t border-slate-100 flex items-center justify-between group-hover:bg-indigo-50 transition-colors"
            >
              <span className="text-xs font-medium text-slate-500">View Usage History</span>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600" />
            </button>
          </div>
        ))}
      </div>

      {/* Usage History Modal */}
      {isHistoryOpen && selectedMaterial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{selectedMaterial.name}</h2>
                <p className="text-sm text-slate-500">Usage history and site allocations</p>
              </div>
              <button onClick={() => setIsHistoryOpen(false)} className="p-2 text-slate-400 hover:bg-white rounded-xl transition-colors shadow-sm">
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[70vh] space-y-6">
              {/* Site Allocations */}
              <div>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-3">Site Allocations</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {siteMaterials.filter(sm => sm.materialId === selectedMaterial.id).map((sm, idx) => {
                    const site = sites.find(s => s.id === sm.siteId);
                    const percentUsed = (sm.usedQuantity / sm.allocatedQuantity) * 100;
                    return (
                      <div key={idx} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50">
                        <div className="flex justify-between items-start mb-2">
                          <p className="font-bold text-slate-800 text-sm truncate">{site?.name || 'Unknown Site'}</p>
                          <span className="text-[10px] font-black px-2 py-0.5 bg-indigo-100 text-indigo-600 rounded-full uppercase">
                            {Math.round(percentUsed)}% Used
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mb-2">
                          <div 
                            className={`h-full rounded-full ${percentUsed > 80 ? 'bg-rose-500' : 'bg-indigo-500'}`} 
                            style={{ width: `${percentUsed}%` }} 
                          />
                        </div>
                        <div className="flex justify-between text-[11px] font-medium text-slate-500">
                          <span>{sm.usedQuantity} {selectedMaterial.unit} used</span>
                          <span>{sm.allocatedQuantity} {selectedMaterial.unit} total</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent Usage Logs */}
              <div>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-3">Recent Usage Logs</h3>
                <div className="space-y-2">
                  {usageLogs
                    .filter(log => log.materialId === selectedMaterial.id)
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .slice(0, 10)
                    .map((log) => {
                      const site = sites.find(s => s.id === log.siteId);
                      const worker = workers.find(w => w.id === log.workerId);
                      return (
                        <div key={log.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
                              <ArrowUpRight className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-800">-{log.quantityUsed} {selectedMaterial.unit}</p>
                              <p className="text-xs text-slate-500">{site?.name} • {worker?.name || 'Unknown'}</p>
                            </div>
                          </div>
                          <p className="text-xs font-medium text-slate-400">{format(new Date(log.date), 'MMM dd')}</p>
                        </div>
                      );
                    })}
                  {usageLogs.filter(log => log.materialId === selectedMaterial.id).length === 0 && (
                    <div className="text-center py-8 text-slate-400">
                      <History className="w-8 h-8 mx-auto mb-2 opacity-20" />
                      <p className="text-sm">No usage logs found for this material.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">{editingMaterial ? 'Edit Material' : 'Add New Material'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-xl transition-colors">
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Material Name</label>
                  <input required name="name" defaultValue={editingMaterial?.name} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. Granite G1" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Type</label>
                  <select name="type" defaultValue={editingMaterial?.type || 'granite'} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                    <option value="granite">Granite</option>
                    <option value="limestone">Limestone</option>
                    <option value="laterite">Laterite</option>
                    <option value="sand">Sand</option>
                    <option value="cement">Cement</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Unit</label>
                  <select name="unit" defaultValue={editingMaterial?.unit || 'tons'} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                    <option value="tons">Tons</option>
                    <option value="cubic meters">Cubic Meters</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Quantity</label>
                  <input required type="number" name="quantity" defaultValue={editingMaterial?.quantity} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Low Stock Threshold</label>
                  <input required type="number" name="lowStockThreshold" defaultValue={editingMaterial?.lowStockThreshold} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Location / Site</label>
                  <select required name="location" defaultValue={editingMaterial?.location} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                    <option value="">Select a site...</option>
                    {sites.map(site => (
                      <option key={site.id} value={site.name}>{site.name}</option>
                    ))}
                    <option value="Central Warehouse">Central Warehouse</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Supplier</label>
                  <input required name="supplier" defaultValue={editingMaterial?.supplier} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. Rock Quarry Ltd" />
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-sm font-semibold hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200">
                  {editingMaterial ? 'Save Changes' : 'Add Material'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
