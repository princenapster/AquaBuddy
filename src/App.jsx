import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Deliveries from './components/Deliveries';
import Customers from './components/Customers';
import Inventory from './components/Inventory';
import Riders from './components/Riders';
import Collections from './components/Collections';
import Schedule from './components/Schedule';
import Login from './components/Login';
import { Menu, Droplet } from 'lucide-react';

function AppContent() {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('aquabuddy_theme') === 'dark';
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Sync dark theme class on document element
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('aquabuddy_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('aquabuddy_theme', 'light');
    }
  }, [darkMode]);

  // If user is not authenticated, display login page
  if (!currentUser) {
    return <Login />;
  }

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard setActiveTab={setActiveTab} />;
      case 'deliveries':
        return <Deliveries />;
      case 'customers':
        return <Customers />;
      case 'inventory':
        return <Inventory />;
      case 'riders':
        return <Riders />;
      case 'collections':
        return <Collections />;
      case 'schedule':
        return <Schedule />;
      default:
        return <Dashboard setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 font-sans text-slate-800 dark:text-slate-100">
      
      {/* Sidebar Navigation */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        darkMode={darkMode} 
        setDarkMode={setDarkMode}
        isMobileOpen={isMobileSidebarOpen}
        setIsMobileOpen={setIsMobileSidebarOpen}
      />

      {/* Main Panel Viewport */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* Mobile Header (Hidden on Large screens and Print) */}
        <header className="lg:hidden flex items-center justify-between h-16 px-6 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 z-30 print:hidden">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-sky-400 to-blue-500 text-white flex items-center justify-center">
              <Droplet className="w-4 h-4 fill-current" />
            </div>
            <span className="font-extrabold text-slate-900 dark:text-white tracking-tight text-sm">
              AquaBuddy
            </span>
          </div>
          <button 
            onClick={() => setIsMobileSidebarOpen(true)}
            className="p-2 rounded-xl bg-slate-50 dark:bg-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>

        {/* Dynamic View Injection Port */}
        <main className="flex-1 overflow-y-auto px-6 py-8 md:px-8 print:p-0 print:overflow-visible">
          {renderActiveView()}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
