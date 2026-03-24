import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, collection } from 'firebase/firestore';
import { auth, db, testConnection } from './firebase';
import firebaseConfig from '../firebase-applet-config.json';
import { User, UserRole } from './types';
import { isDatabaseEmpty, resetDemoData } from './utils/demoData';

// Components
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import Workers from './components/Workers';
import Sites from './components/Sites';
import Equipment from './components/Equipment';
import Auth from './components/Auth';
import Admin from './components/Admin';

export default function App() {
  const [user, setUser] = React.useState<User | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    console.log("RoadBuild Pro Initializing...");
    
    // Delay connection test slightly to allow SDK to initialize
    const timer = setTimeout(() => {
      testConnection();
    }, 3000);
    
    // Check for demo user first
      const demoUserStr = sessionStorage.getItem('demoUser');
      if (demoUserStr) {
        const demoUser = JSON.parse(demoUserStr) as User;
        setUser(demoUser);
        setLoading(false);
        
        // Still populate demo data if needed
        isDatabaseEmpty().then(empty => {
          if (empty) resetDemoData();
        });
        return;
      }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          let currentUser: User;

          if (userDoc.exists()) {
            currentUser = userDoc.data() as User;
          } else {
            // New user
            const isDefaultAdmin = firebaseUser.email === 'akpanw105@gmail.com';
            
            currentUser = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              name: firebaseUser.displayName || 'New User',
              role: isDefaultAdmin ? 'admin' : 'foreman',
              isDemo: false
            };
            await setDoc(doc(db, 'users', firebaseUser.uid), currentUser);
          }
          setUser(currentUser);

          // Check if database is empty and populate with demo data if so (only for admins)
          if (currentUser.role === 'admin') {
            try {
              const empty = await isDatabaseEmpty();
              if (empty) {
                console.log("Database empty, populating demo data...");
                await resetDemoData();
                console.log("Demo data populated.");
              }
            } catch (error) {
              console.error("Error checking/populating demo data:", error);
            }
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin" />
          <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Loading RoadBuild Pro</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <Router>
      <Layout user={user}>
        <Routes>
          <Route path="/" element={<Dashboard user={user} />} />
          <Route path="/materials" element={<Inventory user={user} />} />
          <Route path="/workers" element={<Workers user={user} />} />
          <Route path="/sites" element={<Sites user={user} />} />
          <Route path="/equipment" element={<Equipment user={user} />} />
          {user.role === 'admin' && <Route path="/admin" element={<Admin />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
}
