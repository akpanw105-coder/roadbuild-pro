export type UserRole = 'admin' | 'manager' | 'foreman' | 'worker';

export interface User {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  assignedSiteId?: string;
  isDemo?: boolean;
  phoneNumber?: string;
  status?: 'active' | 'inactive';
}

export interface Material {
  id: string;
  name: string;
  type: 'granite' | 'limestone' | 'laterite' | 'sand' | 'cement' | 'other';
  quantity: number; // Total central stock
  unit: 'tons' | 'cubic meters';
  location: string;
  supplier: string;
  deliveryDate: string;
  lowStockThreshold: number;
}

export interface SiteMaterial {
  materialId: string;
  siteId: string;
  allocatedQuantity: number;
  usedQuantity: number;
}

export interface Worker {
  id: string;
  name: string;
  role: string; // Changed from enum to string for dynamic management
  assignedSiteId: string;
  contact: string;
  status: 'Available' | 'Busy' | 'Off-Duty';
  availability: 'available' | 'busy' | 'on-leave';
}

export interface Site {
  id: string;
  name: string;
  location: string;
  status: string; // Changed from enum to string
  progress: number; // Percentage 0-100
  startDate: string;
  expectedEndDate: string;
  foremanId: string; // User ID
  managerId: string; // User ID
  assignedWorkerIds: string[];
  assignedEquipmentIds: string[];
}

export interface Equipment {
  id: string;
  name: string;
  condition: 'good' | 'under maintenance' | 'faulty';
  status: 'available' | 'in-use' | 'reserved';
  assignedSiteId: string; // Empty if in central yard
  lastMaintenanceDate: string;
  nextMaintenanceDate: string;
  maintenanceFrequencyDays?: number;
}

export interface SystemSettings {
  id: 'global';
  workerRoles: string[];
  siteStatuses: string[];
  equipmentConditions: string[];
  equipmentStatuses: string[];
  materialTypes: string[];
  units: string[];
}

export interface MaintenanceLog {
  id: string;
  equipmentId: string;
  date: string;
  description: string;
  performedBy: string;
  cost?: number;
}

export interface UsageLog {
  id: string;
  materialId: string;
  siteId: string;
  quantityUsed: number;
  date: string;
  workerId: string; // User or Worker ID
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  targetRoles: UserRole[];
  expiryDate: string;
  createdAt: string;
  authorId: string;
}

export interface DailyReport {
  id: string;
  siteId: string;
  foremanId: string;
  date: string;
  tasksCompleted: string;
  issues: string;
  notes: string;
  status: 'pending' | 'approved' | 'rejected';
  managerComment?: string;
  createdAt: string;
}

export interface Task {
  id: string;
  siteId: string;
  title: string;
  description?: string;
  status: 'pending' | 'in-progress' | 'completed';
  assignedTo?: string;
  dueDate?: string;
}

export interface Attendance {
  id: string;
  userId: string;
  siteId: string;
  date: string; // YYYY-MM-DD
  checkIn: string; // ISO string
  checkOut?: string; // ISO string
  status: 'present' | 'absent' | 'late';
  reason?: string;
  notes?: string;
}
