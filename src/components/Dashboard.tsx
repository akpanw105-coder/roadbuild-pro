import React from 'react';
import { User } from '../types';

import AdminDashboard from './dashboards/AdminDashboard';
import ForemanDashboard from './dashboards/ForemanDashboard';
import ManagerDashboard from './dashboards/ManagerDashboard';
import WorkerDashboard from './dashboards/WorkerDashboard';

interface DashboardProps {
  user: User | null;
}

export default function Dashboard({ user }: DashboardProps) {
  if (!user) return null;

  switch (user.role) {
    case 'admin':
      return <AdminDashboard user={user} />;
    case 'foreman':
      return <ForemanDashboard user={user} />;
    case 'manager':
      return <ManagerDashboard user={user} />;
    case 'worker':
      return <WorkerDashboard user={user} />;
    default:
      return <AdminDashboard user={user} />;
  }
}

