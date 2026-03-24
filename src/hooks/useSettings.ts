import React from 'react';
import { doc, onSnapshot, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { SystemSettings } from '../types';

const DEFAULT_SETTINGS: SystemSettings = {
  id: 'global',
  workerRoles: ['laborer', 'operator', 'engineer', 'foreman', 'other'],
  siteStatuses: ['ongoing', 'completed', 'paused'],
  equipmentConditions: ['good', 'under maintenance', 'faulty'],
  equipmentStatuses: ['available', 'in-use', 'reserved'],
  materialTypes: ['granite', 'limestone', 'laterite', 'sand', 'cement', 'other'],
  units: ['tons', 'cubic meters']
};

export function useSettings() {
  const [settings, setSettings] = React.useState<SystemSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const unsub = onSnapshot(doc(db, 'settings', 'global'), (snapshot) => {
      if (snapshot.exists()) {
        setSettings({ id: 'global', ...snapshot.data() } as SystemSettings);
      } else {
        // Initialize with defaults if not exists
        setDoc(doc(db, 'settings', 'global'), DEFAULT_SETTINGS);
      }
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const updateSettings = async (newSettings: Partial<SystemSettings>) => {
    try {
      await setDoc(doc(db, 'settings', 'global'), { ...settings, ...newSettings }, { merge: true });
    } catch (error) {
      console.error('Error updating settings:', error);
    }
  };

  return { settings, loading, updateSettings };
}
