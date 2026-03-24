import React from 'react';
import { 
  Users, 
  Truck, 
  Plus, 
  X,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { collection, onSnapshot, doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Site, Worker, Equipment } from '../../types';
import { motion, AnimatePresence } from 'framer-motion';

export default function ResourceAssignment() {
  const [sites, setSites] = React.useState<Site[]>([]);
  const [workers, setWorkers] = React.useState<Worker[]>([]);
  const [equipment, setEquipment] = React.useState<Equipment[]>([]);
  const [selectedSiteId, setSelectedSiteId] = React.useState<string>('');
  const [isAssigning, setIsAssigning] = React.useState(false);

  React.useEffect(() => {
    const unsubSites = onSnapshot(collection(db, 'sites'), (snapshot) => {
      setSites(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Site)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'sites'));

    const unsubWorkers = onSnapshot(collection(db, 'workers'), (snapshot) => {
      setWorkers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Worker)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'workers'));

    const unsubEquipment = onSnapshot(collection(db, 'equipment'), (snapshot) => {
      setEquipment(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Equipment)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'equipment'));

    return () => {
      unsubSites();
      unsubWorkers();
      unsubEquipment();
    };
  }, []);

  const handleAssignWorker = async (workerId: string, siteId: string) => {
    try {
      const siteRef = doc(db, 'sites', siteId);
      const workerRef = doc(db, 'workers', workerId);
      
      await updateDoc(siteRef, {
        assignedWorkerIds: arrayUnion(workerId)
      });
      await updateDoc(workerRef, {
        assignedSiteId: siteId,
        status: 'Busy'
      });
    } catch (error) {
      console.error('Error assigning worker:', error);
    }
  };

  const handleUnassignWorker = async (workerId: string, siteId: string) => {
    try {
      const siteRef = doc(db, 'sites', siteId);
      const workerRef = doc(db, 'workers', workerId);
      
      await updateDoc(siteRef, {
        assignedWorkerIds: arrayRemove(workerId)
      });
      await updateDoc(workerRef, {
        assignedSiteId: '',
        status: 'Available'
      });
    } catch (error) {
      console.error('Error unassigning worker:', error);
    }
  };

  const handleAssignEquipment = async (equipId: string, siteId: string) => {
    try {
      const siteRef = doc(db, 'sites', siteId);
      const equipRef = doc(db, 'equipment', equipId);
      
      await updateDoc(siteRef, {
        assignedEquipmentIds: arrayUnion(equipId)
      });
      await updateDoc(equipRef, {
        assignedSiteId: siteId,
        status: 'in-use'
      });
    } catch (error) {
      console.error('Error assigning equipment:', error);
    }
  };

  const handleUnassignEquipment = async (equipId: string, siteId: string) => {
    try {
      const siteRef = doc(db, 'sites', siteId);
      const equipRef = doc(db, 'equipment', equipId);
      
      await updateDoc(siteRef, {
        assignedEquipmentIds: arrayRemove(equipId)
      });
      await updateDoc(equipRef, {
        assignedSiteId: '',
        status: 'available'
      });
    } catch (error) {
      console.error('Error unassigning equipment:', error);
    }
  };

  const selectedSite = sites.find(s => s.id === selectedSiteId);
  const unassignedWorkers = workers.filter(w => !w.assignedSiteId);
  const unassignedEquipment = equipment.filter(e => !e.assignedSiteId && e.condition === 'good');

  return (
    <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Resource Assignment</h2>
          <p className="text-slate-400 font-medium">Assign workers and equipment to active sites.</p>
        </div>
        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
          <Plus className="w-6 h-6" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="md:col-span-1">
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Select Site</label>
          <select
            value={selectedSiteId}
            onChange={(e) => setSelectedSiteId(e.target.value)}
            className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
          >
            <option value="">Choose a site...</option>
            {sites.filter(s => s.status === 'Ongoing').map(site => (
              <option key={site.id} value={site.id}>{site.name}</option>
            ))}
          </select>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {selectedSite ? (
          <motion.div
            key={selectedSite.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-8"
          >
            {/* Workers Column */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-500" />
                  Workers
                </h3>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-100 px-2 py-1 rounded-lg">
                  {selectedSite.assignedWorkerIds.length} Assigned
                </span>
              </div>

              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {/* Currently Assigned */}
                {selectedSite.assignedWorkerIds.map(id => {
                  const worker = workers.find(w => w.id === id);
                  if (!worker) return null;
                  return (
                    <div key={id} className="p-4 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-between group">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center font-black text-indigo-600 border border-indigo-100">
                          {worker.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{worker.name}</p>
                          <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{worker.role}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleUnassignWorker(id, selectedSite.id)}
                        className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  );
                })}

                {/* Available to Assign */}
                <div className="pt-4 border-t border-slate-100">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Available Workers</p>
                  {unassignedWorkers.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No available workers.</p>
                  ) : (
                    unassignedWorkers.map(worker => (
                      <div key={worker.id} className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center font-black text-slate-400 border border-slate-100">
                            {worker.name.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900">{worker.name}</p>
                            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{worker.role}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleAssignWorker(worker.id, selectedSite.id)}
                          className="p-2 text-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Equipment Column */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Truck className="w-5 h-5 text-emerald-500" />
                  Equipment
                </h3>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-100 px-2 py-1 rounded-lg">
                  {selectedSite.assignedEquipmentIds.length} Assigned
                </span>
              </div>

              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {/* Currently Assigned */}
                {selectedSite.assignedEquipmentIds.map(id => {
                  const equip = equipment.find(e => e.id === id);
                  if (!equip) return null;
                  return (
                    <div key={id} className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-between group">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-white rounded-xl text-emerald-600 border border-emerald-100">
                          <Truck className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{equip.name}</p>
                          <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest capitalize">{equip.status}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleUnassignEquipment(id, selectedSite.id)}
                        className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  );
                })}

                {/* Available to Assign */}
                <div className="pt-4 border-t border-slate-100">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Available Equipment</p>
                  {unassignedEquipment.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No available equipment.</p>
                  ) : (
                    unassignedEquipment.map(equip => (
                      <div key={equip.id} className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-white rounded-xl text-slate-400 border border-slate-100">
                            <Truck className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900">{equip.name}</p>
                            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest capitalize">{equip.status}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleAssignEquipment(equip.id, selectedSite.id)}
                          className="p-2 text-emerald-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="text-center py-20 bg-slate-50 rounded-[2rem] border border-dashed border-slate-200">
            <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-400 font-bold">Please select a site to manage its resources.</p>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
