import { Site, Worker, Equipment, Material, Attendance, MaintenanceLog, User } from '../types';
import { collection, doc, writeBatch, getDocs, query, limit } from 'firebase/firestore';
import { db } from '../firebase';

export const DEMO_SITES: Site[] = [
  {
    id: 'site-1',
    name: 'Lagos-Ibadan Expressway Expansion',
    location: 'Section II, Sagamu Interchange',
    status: 'Ongoing',
    progress: 65,
    startDate: '2024-01-15',
    expectedEndDate: '2026-12-30',
    foremanId: 'demo-foreman',
    managerId: 'demo-manager',
    assignedWorkerIds: ['demo-worker', 'worker-2', 'worker-3', 'worker-4', 'worker-5', 'worker-11', 'worker-12', 'worker-13'],
    assignedEquipmentIds: ['equip-1', 'equip-2', 'equip-3', 'equip-8', 'equip-9']
  },
  {
    id: 'site-2',
    name: 'Third Mainland Bridge Rehabilitation',
    location: 'Lagos Lagoon, Lagos',
    status: 'Ongoing',
    progress: 42,
    startDate: '2024-06-01',
    expectedEndDate: '2025-03-15',
    foremanId: 'user-foreman-2',
    managerId: 'demo-manager',
    assignedWorkerIds: ['worker-6', 'worker-7', 'worker-8', 'worker-14', 'worker-15', 'worker-16'],
    assignedEquipmentIds: ['equip-4', 'equip-5', 'equip-10', 'equip-11']
  },
  {
    id: 'site-3',
    name: 'Abuja-Kano Dual Carriageway',
    location: 'Kaduna Sector',
    status: 'Paused',
    progress: 15,
    startDate: '2023-03-10',
    expectedEndDate: '2027-06-20',
    foremanId: 'user-foreman-3',
    managerId: 'user-manager-2',
    assignedWorkerIds: ['worker-9', 'worker-10', 'worker-17', 'worker-18'],
    assignedEquipmentIds: ['equip-6', 'equip-12']
  },
  {
    id: 'site-4',
    name: 'Port Harcourt Ring Road',
    location: 'Rivers State',
    status: 'Completed',
    progress: 100,
    startDate: '2022-05-20',
    expectedEndDate: '2024-02-10',
    foremanId: 'demo-foreman',
    managerId: 'user-manager-2',
    assignedWorkerIds: [],
    assignedEquipmentIds: []
  },
  {
    id: 'site-5',
    name: 'Enugu-Onitsha Expressway',
    location: 'Umunya Axis',
    status: 'Ongoing',
    progress: 28,
    startDate: '2024-08-10',
    expectedEndDate: '2026-04-15',
    foremanId: 'user-foreman-2',
    managerId: 'demo-manager',
    assignedWorkerIds: ['worker-19', 'worker-20', 'worker-21', 'worker-22'],
    assignedEquipmentIds: ['equip-13', 'equip-14', 'equip-15']
  }
];

export const DEMO_WORKERS: Worker[] = [
  { id: 'demo-worker', name: 'John Doe', role: 'Machine Operator', assignedSiteId: 'site-1', contact: '08012345678', status: 'Busy', availability: 'busy' },
  { id: 'worker-2', name: 'Jane Smith', role: 'Engineer', assignedSiteId: 'site-1', contact: '08023456789', status: 'Busy', availability: 'busy' },
  { id: 'worker-3', name: 'Ahmed Musa', role: 'Laborer', assignedSiteId: 'site-1', contact: '08034567890', status: 'Busy', availability: 'busy' },
  { id: 'worker-4', name: 'Blessing Okoro', role: 'Laborer', assignedSiteId: 'site-1', contact: '08045678901', status: 'Busy', availability: 'busy' },
  { id: 'worker-5', name: 'Chidi Azikiwe', role: 'Machine Operator', assignedSiteId: 'site-1', contact: '08056789012', status: 'Busy', availability: 'busy' },
  { id: 'worker-6', name: 'David Mark', role: 'Engineer', assignedSiteId: 'site-2', contact: '08067890123', status: 'Busy', availability: 'busy' },
  { id: 'worker-7', name: 'Esther Williams', role: 'Laborer', assignedSiteId: 'site-2', contact: '08078901234', status: 'Busy', availability: 'busy' },
  { id: 'worker-8', name: 'Frank Udoh', role: 'Machine Operator', assignedSiteId: 'site-2', contact: '08089012345', status: 'Busy', availability: 'busy' },
  { id: 'worker-9', name: 'Grace Ojo', role: 'Laborer', assignedSiteId: 'site-3', contact: '08090123456', status: 'Off-Duty', availability: 'available' },
  { id: 'worker-10', name: 'Henry Ford', role: 'Machine Operator', assignedSiteId: 'site-3', contact: '08001234567', status: 'Off-Duty', availability: 'available' },
  { id: 'worker-11', name: 'Isaac Newton', role: 'Laborer', assignedSiteId: 'site-1', contact: '08011122233', status: 'Busy', availability: 'busy' },
  { id: 'worker-12', name: 'Jack Sparrow', role: 'Machine Operator', assignedSiteId: 'site-1', contact: '08022233344', status: 'Busy', availability: 'busy' },
  { id: 'worker-13', name: 'Kelly Clarkson', role: 'Engineer', assignedSiteId: 'site-1', contact: '08033344455', status: 'Busy', availability: 'busy' },
  { id: 'worker-14', name: 'Liam Neeson', role: 'Laborer', assignedSiteId: 'site-2', contact: '08044455566', status: 'Busy', availability: 'busy' },
  { id: 'worker-15', name: 'Mary J. Blige', role: 'Machine Operator', assignedSiteId: 'site-2', contact: '08055566677', status: 'Busy', availability: 'busy' },
  { id: 'worker-16', name: 'Noah Centineo', role: 'Laborer', assignedSiteId: 'site-2', contact: '08066677788', status: 'Busy', availability: 'busy' },
  { id: 'worker-17', name: 'Olivia Rodrigo', role: 'Engineer', assignedSiteId: 'site-3', contact: '08077788899', status: 'Off-Duty', availability: 'available' },
  { id: 'worker-18', name: 'Peter Parker', role: 'Laborer', assignedSiteId: 'site-3', contact: '08088899900', status: 'Off-Duty', availability: 'available' },
  { id: 'worker-19', name: 'Quentin Tarantino', role: 'Machine Operator', assignedSiteId: 'site-5', contact: '08099900011', status: 'Busy', availability: 'busy' },
  { id: 'worker-20', name: 'Rihanna Fenty', role: 'Laborer', assignedSiteId: 'site-5', contact: '08000011122', status: 'Busy', availability: 'busy' },
  { id: 'worker-21', name: 'Samuel L. Jackson', role: 'Engineer', assignedSiteId: 'site-5', contact: '08011122233', status: 'Busy', availability: 'busy' },
  { id: 'worker-22', name: 'Taylor Swift', role: 'Laborer', assignedSiteId: 'site-5', contact: '08022233344', status: 'Busy', availability: 'busy' },
  { id: 'worker-23', name: 'Usain Bolt', role: 'Laborer', assignedSiteId: 'site-1', contact: '08033344455', status: 'Busy', availability: 'busy' },
  { id: 'worker-24', name: 'Vin Diesel', role: 'Machine Operator', assignedSiteId: 'site-2', contact: '08044455566', status: 'Busy', availability: 'busy' },
  { id: 'worker-25', name: 'Will Smith', role: 'Laborer', assignedSiteId: 'site-5', contact: '08055566677', status: 'Busy', availability: 'busy' },
  { id: 'worker-26', name: 'Zendaya Coleman', role: 'Engineer', assignedSiteId: 'site-1', contact: '08066677788', status: 'Busy', availability: 'busy' },
  { id: 'worker-27', name: 'Tom Holland', role: 'Laborer', assignedSiteId: 'site-2', contact: '08077788899', status: 'Busy', availability: 'busy' },
  { id: 'worker-28', name: 'Scarlett Johansson', role: 'Machine Operator', assignedSiteId: 'site-5', contact: '08088899900', status: 'Busy', availability: 'busy' },
  { id: 'worker-29', name: 'Chris Evans', role: 'Laborer', assignedSiteId: 'site-1', contact: '08099900011', status: 'Busy', availability: 'busy' },
  { id: 'worker-30', name: 'Robert Downey Jr.', role: 'Engineer', assignedSiteId: 'site-2', contact: '08000011122', status: 'Busy', availability: 'busy' },
];

export const DEMO_EQUIPMENT: Equipment[] = [
  { id: 'equip-1', name: 'CAT 320 Excavator', condition: 'good', status: 'in-use', assignedSiteId: 'site-1', lastMaintenanceDate: '2024-02-10', nextMaintenanceDate: '2024-05-10', maintenanceFrequencyDays: 90 },
  { id: 'equip-2', name: 'Komatsu D85 Bulldozer', condition: 'good', status: 'in-use', assignedSiteId: 'site-1', lastMaintenanceDate: '2024-01-20', nextMaintenanceDate: '2024-04-20', maintenanceFrequencyDays: 90 },
  { id: 'equip-3', name: 'Dynapac CA302 Roller', condition: 'under maintenance', status: 'reserved', assignedSiteId: 'site-1', lastMaintenanceDate: '2024-03-15', nextMaintenanceDate: '2024-06-15', maintenanceFrequencyDays: 90 },
  { id: 'equip-4', name: 'Volvo EC210 Excavator', condition: 'good', status: 'in-use', assignedSiteId: 'site-2', lastMaintenanceDate: '2024-02-25', nextMaintenanceDate: '2024-05-25', maintenanceFrequencyDays: 90 },
  { id: 'equip-5', name: 'Bomag BW213 Roller', condition: 'good', status: 'in-use', assignedSiteId: 'site-2', lastMaintenanceDate: '2024-03-01', nextMaintenanceDate: '2024-06-01', maintenanceFrequencyDays: 90 },
  { id: 'equip-6', name: 'CAT 140K Motor Grader', condition: 'faulty', status: 'available', assignedSiteId: 'site-3', lastMaintenanceDate: '2023-12-10', nextMaintenanceDate: '2024-03-10', maintenanceFrequencyDays: 90 },
  { id: 'equip-7', name: 'Sany SY215 Excavator', condition: 'good', status: 'available', assignedSiteId: '', lastMaintenanceDate: '2024-03-10', nextMaintenanceDate: '2024-06-10', maintenanceFrequencyDays: 90 },
  { id: 'equip-8', name: 'CAT 950 Wheel Loader', condition: 'good', status: 'in-use', assignedSiteId: 'site-1', lastMaintenanceDate: '2024-02-15', nextMaintenanceDate: '2024-05-15', maintenanceFrequencyDays: 90 },
  { id: 'equip-9', name: 'Komatsu PC210 Excavator', condition: 'good', status: 'in-use', assignedSiteId: 'site-1', lastMaintenanceDate: '2024-01-10', nextMaintenanceDate: '2024-04-10', maintenanceFrequencyDays: 90 },
  { id: 'equip-10', name: 'JCB 3CX Backhoe', condition: 'good', status: 'in-use', assignedSiteId: 'site-2', lastMaintenanceDate: '2024-02-20', nextMaintenanceDate: '2024-05-20', maintenanceFrequencyDays: 90 },
  { id: 'equip-11', name: 'CAT D6 Bulldozer', condition: 'good', status: 'in-use', assignedSiteId: 'site-2', lastMaintenanceDate: '2024-03-05', nextMaintenanceDate: '2024-06-05', maintenanceFrequencyDays: 90 },
  { id: 'equip-12', name: 'Bomag BW219 Roller', condition: 'good', status: 'available', assignedSiteId: 'site-3', lastMaintenanceDate: '2024-01-05', nextMaintenanceDate: '2024-04-05', maintenanceFrequencyDays: 90 },
  { id: 'equip-13', name: 'Volvo G930 Grader', condition: 'good', status: 'in-use', assignedSiteId: 'site-5', lastMaintenanceDate: '2024-02-28', nextMaintenanceDate: '2024-05-28', maintenanceFrequencyDays: 90 },
  { id: 'equip-14', name: 'CAT 336 Excavator', condition: 'good', status: 'in-use', assignedSiteId: 'site-5', lastMaintenanceDate: '2024-03-12', nextMaintenanceDate: '2024-06-12', maintenanceFrequencyDays: 90 },
  { id: 'equip-15', name: 'Dynapac CA250 Roller', condition: 'good', status: 'in-use', assignedSiteId: 'site-5', lastMaintenanceDate: '2024-03-18', nextMaintenanceDate: '2024-06-18', maintenanceFrequencyDays: 90 },
  { id: 'equip-16', name: 'CAT 745 Articulated Truck', condition: 'good', status: 'in-use', assignedSiteId: 'site-1', lastMaintenanceDate: '2024-03-01', nextMaintenanceDate: '2024-06-01', maintenanceFrequencyDays: 90 },
  { id: 'equip-17', name: 'Komatsu WA470 Loader', condition: 'good', status: 'available', assignedSiteId: 'site-2', lastMaintenanceDate: '2024-02-10', nextMaintenanceDate: '2024-05-10', maintenanceFrequencyDays: 90 },
  { id: 'equip-18', name: 'CAT 14M Motor Grader', condition: 'good', status: 'in-use', assignedSiteId: 'site-5', lastMaintenanceDate: '2024-03-05', nextMaintenanceDate: '2024-06-05', maintenanceFrequencyDays: 90 },
  { id: 'equip-19', name: 'Scania G440 Tipper', condition: 'good', status: 'in-use', assignedSiteId: 'site-1', lastMaintenanceDate: '2024-03-10', nextMaintenanceDate: '2024-06-10', maintenanceFrequencyDays: 60 },
  { id: 'equip-20', name: 'Mercedes-Benz Actros Tipper', condition: 'good', status: 'in-use', assignedSiteId: 'site-2', lastMaintenanceDate: '2024-03-12', nextMaintenanceDate: '2024-06-12', maintenanceFrequencyDays: 60 },
];

export const DEMO_MATERIALS: Material[] = [
  { id: 'mat-1', name: 'Granite (20mm)', type: 'granite', quantity: 5000, unit: 'tons', location: 'Central Quarry', supplier: 'Quarry Masters Ltd', deliveryDate: '2024-03-10', lowStockThreshold: 1000 },
  { id: 'mat-2', name: 'Laterite Fill', type: 'laterite', quantity: 12000, unit: 'cubic meters', location: 'Borrow Pit A', supplier: 'Earth Movers Inc', deliveryDate: '2024-03-15', lowStockThreshold: 2000 },
  { id: 'mat-3', name: 'Sharp Sand', type: 'sand', quantity: 3000, unit: 'tons', location: 'River Side Depot', supplier: 'Sand Dredgers Co', deliveryDate: '2024-03-12', lowStockThreshold: 500 },
  { id: 'mat-4', name: 'Cement (Dangote)', type: 'cement', quantity: 2500, unit: 'tons', location: 'Warehouse 1', supplier: 'Dangote Cement', deliveryDate: '2024-03-18', lowStockThreshold: 500 },
  { id: 'mat-5', name: 'Bitumen (60/70)', type: 'other', quantity: 800, unit: 'tons', location: 'Asphalt Plant', supplier: 'TotalEnergies', deliveryDate: '2024-03-20', lowStockThreshold: 200 },
];

export const DEMO_USERS: Partial<User>[] = [
  { uid: 'demo-admin', name: 'Admin User', email: 'admin@demo.com', role: 'admin', status: 'active' },
  { uid: 'demo-manager', name: 'Michael Obi', email: 'manager1@roadbuild.pro', role: 'manager', status: 'active' },
  { uid: 'user-manager-2', name: 'Sarah Jenkins', email: 'manager2@roadbuild.pro', role: 'manager', status: 'active' },
  { uid: 'demo-foreman', name: 'Tunde Bakare', email: 'foreman1@roadbuild.pro', role: 'foreman', status: 'active' },
  { uid: 'user-foreman-2', name: 'Ibrahim Musa', email: 'foreman2@roadbuild.pro', role: 'foreman', status: 'active' },
  { uid: 'user-foreman-3', name: 'Chioma Okafor', email: 'foreman3@roadbuild.pro', role: 'foreman', status: 'active' },
  { uid: 'demo-worker', name: 'John Doe', email: 'worker@demo.com', role: 'worker', status: 'active' },
];

export async function resetDemoData() {
  const batch = writeBatch(db);

  // Helper to clear a collection
  const clearCollection = async (collectionName: string) => {
    const snapshot = await getDocs(collection(db, collectionName));
    snapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });
  };

  // Clear existing data (except users to avoid locking out current admin)
  const collectionsToClear = [
    'sites', 'workers', 'equipment', 'materials', 
    'attendance', 'maintenanceLogs', 'siteMaterials', 
    'usageLogs', 'announcements', 'dailyReports', 'tasks'
  ];
  for (const col of collectionsToClear) {
    await clearCollection(col);
  }

  // Add Sites
  DEMO_SITES.forEach(site => {
    batch.set(doc(db, 'sites', site.id), site);
  });

  // Add Workers
  DEMO_WORKERS.forEach(worker => {
    batch.set(doc(db, 'workers', worker.id), worker);
  });

  // Add Equipment
  DEMO_EQUIPMENT.forEach(equip => {
    batch.set(doc(db, 'equipment', equip.id), equip);
  });

  // Add Materials
  DEMO_MATERIALS.forEach(mat => {
    batch.set(doc(db, 'materials', mat.id), mat);
  });

  // Add Demo Users (Managers/Foremen)
  DEMO_USERS.forEach(user => {
    batch.set(doc(db, 'users', user.uid!), user);
  });

  // Add some sample attendance for the last 7 days
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    DEMO_WORKERS.forEach((worker) => {
      // Only add attendance for workers assigned to active sites
      const site = DEMO_SITES.find(s => s.id === worker.assignedSiteId);
      if (site && site.status === 'Ongoing') {
        const attendanceId = `att-${worker.id}-${dateStr}`;
        batch.set(doc(db, 'attendance', attendanceId), {
          id: attendanceId,
          userId: worker.id,
          siteId: worker.assignedSiteId,
          date: dateStr,
          checkIn: new Date(date.setHours(8, 0, 0)).toISOString(),
          status: Math.random() > 0.1 ? 'present' : 'absent'
        });
      }
    });
  }

  // Add some sample maintenance logs
  DEMO_EQUIPMENT.slice(0, 5).forEach((equip, index) => {
    const logId = `log-${equip.id}-${index}`;
    batch.set(doc(db, 'maintenanceLogs', logId), {
      id: logId,
      equipmentId: equip.id,
      date: equip.lastMaintenanceDate,
      description: index % 2 === 0 ? 'Routine oil change and filter replacement.' : 'Hydraulic system check and pressure adjustment.',
      performedBy: 'In-house Maintenance Team',
      cost: 15000 + (index * 2000)
    });
  });

  // Add some sample site material allocations
  DEMO_SITES.filter(s => s.status === 'Ongoing').forEach(site => {
    DEMO_MATERIALS.forEach(mat => {
      const smId = `${site.id}-${mat.id}`;
      batch.set(doc(db, 'siteMaterials', smId), {
        siteId: site.id,
        materialId: mat.id,
        allocatedQuantity: 500 + Math.floor(Math.random() * 1000),
        usedQuantity: 100 + Math.floor(Math.random() * 400)
      });
    });
  });

  // Add some sample usage logs for the last 5 days
  for (let i = 0; i < 5; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    DEMO_SITES.filter(s => s.status === 'Ongoing').forEach(site => {
      const mat = DEMO_MATERIALS[Math.floor(Math.random() * DEMO_MATERIALS.length)];
      const worker = DEMO_WORKERS.find(w => w.assignedSiteId === site.id);
      if (worker) {
        const usageId = `usage-${site.id}-${mat.id}-${dateStr}`;
        batch.set(doc(db, 'usageLogs', usageId), {
          id: usageId,
          materialId: mat.id,
          siteId: site.id,
          quantityUsed: 10 + Math.floor(Math.random() * 50),
          date: dateStr,
          workerId: worker.id
        });
      }
    });
  }

  // Add Sample Announcements
  const sampleAnnouncements = [
    {
      id: 'ann-1',
      title: "Safety First: New PPE Requirements",
      message: "Starting next week, all workers must wear high-visibility vests with the new company logo. Please collect yours from the main office.",
      targetRoles: ["worker", "foreman", "manager"],
      expiryDate: "2026-04-01",
      createdAt: new Date().toISOString(),
      authorId: "admin-1"
    },
    {
      id: 'ann-2',
      title: "Quarterly Performance Review",
      message: "Managers, please ensure all foreman reports for Q1 are submitted by Friday for review.",
      targetRoles: ["manager"],
      expiryDate: "2026-03-31",
      createdAt: new Date().toISOString(),
      authorId: "admin-1"
    },
    {
      id: 'ann-3',
      title: "Equipment Maintenance Schedule",
      message: "The primary excavator at Site Alpha is scheduled for maintenance this Wednesday. Please adjust site tasks accordingly.",
      targetRoles: ["foreman"],
      expiryDate: "2026-03-26",
      createdAt: new Date().toISOString(),
      authorId: "admin-1"
    }
  ];

  sampleAnnouncements.forEach(ann => {
    batch.set(doc(db, 'announcements', ann.id), ann);
  });

  // Add Sample Daily Reports
  const sampleReports = [
    {
      id: 'rep-1',
      siteId: "site-1",
      foremanId: "demo-foreman",
      date: new Date().toISOString().split('T')[0],
      tasksCompleted: "Completed 500m of sub-base preparation. Laid 200m of asphalt.",
      issues: "Minor delay due to heavy rain in the afternoon (approx 2 hours).",
      notes: "Workforce morale is high. Equipment performing well.",
      status: "pending",
      createdAt: new Date().toISOString()
    },
    {
      id: 'rep-2',
      siteId: "site-2",
      foremanId: "user-foreman-2",
      date: new Date().toISOString().split('T')[0],
      tasksCompleted: "Excavation for drainage system 80% complete.",
      issues: "One bulldozer showing signs of hydraulic leak. Maintenance notified.",
      notes: "Need extra gravel delivery by tomorrow morning.",
      status: "approved",
      managerComment: "Gravel delivery scheduled for 8 AM tomorrow. Good progress.",
      createdAt: new Date().toISOString()
    }
  ];

  sampleReports.forEach(rep => {
    batch.set(doc(db, 'dailyReports', rep.id), rep);
  });

  // Add Sample Tasks
  const sampleTasks = [
    {
      id: 'task-1',
      siteId: 'site-1',
      title: 'Excavate Section A',
      description: 'Clear and excavate the first 500m of Section A.',
      status: 'in-progress',
      assignedTo: 'demo-worker',
      dueDate: new Date().toISOString()
    },
    {
      id: 'task-2',
      siteId: 'site-1',
      title: 'Lay Sub-base',
      description: 'Begin laying the limestone sub-base for the expansion.',
      status: 'pending',
      assignedTo: 'worker-2',
      dueDate: new Date(Date.now() + 86400000).toISOString()
    },
    {
      id: 'task-3',
      siteId: 'site-2',
      title: 'Foundation Piling',
      description: 'Start piling for the bridge link foundation.',
      status: 'pending',
      assignedTo: 'worker-6',
      dueDate: new Date().toISOString()
    }
  ];

  sampleTasks.forEach(task => {
    batch.set(doc(db, 'tasks', task.id), task);
  });

  await batch.commit();
}

export async function isDatabaseEmpty() {
  const sitesQuery = query(collection(db, 'sites'), limit(1));
  const snapshot = await getDocs(sitesQuery);
  return snapshot.empty;
}
