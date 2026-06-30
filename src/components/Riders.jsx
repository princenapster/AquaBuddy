import React, { useState, useEffect } from 'react';
import { 
  UserCheck, 
  Plus, 
  Trash2, 
  Edit3, 
  Phone, 
  MapPin, 
  AlertCircle,
  Truck,
  Compass,
  Navigation
} from 'lucide-react';
import { riderService, deliveryService } from '../firebase';

export default function Riders() {
  const [riders, setRiders] = useState([]);
  const [deliveries, setDeliveries] = useState([]);

  // Form States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // create, edit
  const [selectedRider, setSelectedRider] = useState(null);

  // Rider Form Fields
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [status, setStatus] = useState('Active');
  const [route, setRoute] = useState('Barangay Central');

  const [formError, setFormError] = useState('');

  useEffect(() => {
    const unsubRiders = riderService.subscribe(setRiders);
    const unsubDeliveries = deliveryService.subscribe(setDeliveries);

    return () => {
      unsubRiders();
      unsubDeliveries();
    };
  }, []);

  const openCreateModal = () => {
    setModalMode('create');
    setSelectedRider(null);
    setName('');
    setContact('');
    setStatus('Active');
    setRoute('Barangay Central');
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (rider) => {
    setModalMode('edit');
    setSelectedRider(rider);
    setName(rider.name || '');
    setContact(rider.contact || '');
    setStatus(rider.status || 'Active');
    setRoute(rider.route || 'Barangay Central');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this rider? This will unassign any active orders.')) {
      try {
        await riderService.delete(id);
      } catch (err) {
        alert('Failed to delete rider: ' + err.message);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !contact) {
      return setFormError('Name and Contact are required');
    }

    const payload = {
      name,
      contact,
      status,
      route
    };

    try {
      if (modalMode === 'create') {
        await riderService.add(payload);
      } else {
        await riderService.update(selectedRider.id, payload);
      }
      setIsModalOpen(false);
    } catch (err) {
      setFormError('Database error: ' + err.message);
    }
  };

  // Mock Barangay Zone Coordinates for visual map representation
  const zoneCoordinates = {
    'Barangay Central': { x: 150, y: 100, color: 'sky' },
    'Barangay San Jose': { x: 450, y: 80, color: 'emerald' },
    'Barangay East': { x: 300, y: 180, color: 'indigo' },
    'Unassigned': { x: 200, y: 150, color: 'slate' }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Rider Dispatches
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            Manage dispatchers, assign route areas, and view visual map operations.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-4 py-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:opacity-95 text-white text-sm font-semibold rounded-xl shadow-md shadow-sky-500/10 active:scale-95 transition-all flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Add Rider
        </button>
      </div>

      {riders.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-12 text-center shadow-sm">
          <p className="text-slate-400 dark:text-slate-500 text-sm">No riders registered yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {riders.map((rider) => {
            const activeJobs = deliveries.filter(d => d.riderId === rider.id && d.status !== 'Delivered').length;
            return (
              <div 
                key={rider.id}
                className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all duration-150 relative overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-800 dark:text-white text-base truncate flex items-center gap-2">
                        {rider.name}
                        <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[8px] font-bold ${
                          rider.status === 'Active' && 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        } ${
                          rider.status === 'On Delivery' && 'bg-sky-500/10 text-sky-600 dark:text-sky-400 animate-pulse'
                        } ${
                          rider.status === 'Inactive' && 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
                        }`}>
                          {rider.status}
                        </span>
                      </h3>
                      <p className="text-xs text-slate-450 dark:text-slate-400 font-medium">Zone Route: {rider.route}</p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openEditModal(rider)}
                        className="p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-sky-500 transition-colors"
                        title="Edit Rider"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(rider.id)}
                        className="p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-rose-500 transition-colors"
                        title="Delete Rider"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs text-slate-550 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>{rider.contact}</span>
                    </div>
                  </div>
                </div>

                {activeJobs > 0 && (
                  <div className="mt-5 pt-3.5 border-t border-slate-50 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-bold text-sky-500">
                      <Truck className="w-4 h-4" />
                      {activeJobs} Active Dispatches
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Add/Edit Rider Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                {modalMode === 'create' ? 'Register New Rider' : 'Edit Rider Details'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-white"
              >
                &times;
              </button>
            </div>

            {/* Error alerts */}
            {formError && (
              <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="p-6 space-y-4">
                
                {/* Rider Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Rider Full Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="E.g. Jomar Rider"
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-850 dark:text-white transition-all text-sm"
                    required
                  />
                </div>

                {/* Contact Number */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Mobile Number *
                  </label>
                  <input
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="E.g. 09171234567"
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-850 dark:text-white transition-all text-sm"
                    required
                  />
                </div>

                {/* Route/Barangay Assigned */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Assigned Primary Zone
                  </label>
                  <select
                    value={route}
                    onChange={(e) => setRoute(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm"
                  >
                    <option value="Barangay Central">Barangay Central</option>
                    <option value="Barangay San Jose">Barangay San Jose</option>
                    <option value="Barangay East">Barangay East</option>
                  </select>
                </div>

                {/* Rider Work Status */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm"
                  >
                    <option value="Active">Active / On Duty</option>
                    <option value="On Delivery">On Active Delivery</option>
                    <option value="Inactive">Inactive / Off Duty</option>
                  </select>
                </div>

              </div>

              <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:opacity-95 text-white text-xs font-semibold rounded-xl shadow-md shadow-sky-500/10 active:scale-95 transition-all"
                >
                  {modalMode === 'create' ? 'Register Rider' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
