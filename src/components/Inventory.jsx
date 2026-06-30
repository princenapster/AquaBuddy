import React, { useState, useEffect } from 'react';
import { 
  Package, 
  RefreshCw, 
  AlertTriangle, 
  Plus, 
  Minus, 
  Settings, 
  CheckCircle,
  Users,
  Search
} from 'lucide-react';
import { inventoryService, customerService } from '../firebase';

export default function Inventory() {
  const [inventory, setInventory] = useState({ fullGallons: 0, emptyGallons: 0, lowStockThreshold: 10 });
  const [customers, setCustomers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Settings / Editing states
  const [fullInput, setFullInput] = useState('');
  const [emptyInput, setEmptyInput] = useState('');
  const [thresholdInput, setThresholdInput] = useState('');
  const [isEditingSettings, setIsEditingSettings] = useState(false);
  const [updateMessage, setUpdateMessage] = useState('');

  useEffect(() => {
    const unsubInventory = inventoryService.subscribe((data) => {
      setInventory(data);
      setFullInput(data.fullGallons.toString());
      setEmptyInput(data.emptyGallons.toString());
      setThresholdInput(data.lowStockThreshold.toString());
    });

    const unsubCustomers = customerService.subscribe(setCustomers);

    return () => {
      unsubInventory();
      unsubCustomers();
    };
  }, []);

  const handleQuickAdjust = async (type, amount) => {
    const updatedValue = Math.max(0, inventory[type] + amount);
    const updatedInventory = {
      ...inventory,
      [type]: updatedValue
    };
    try {
      await inventoryService.update(updatedInventory);
    } catch (err) {
      alert('Error updating stock: ' + err.message);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const updated = {
      fullGallons: parseInt(fullInput) || 0,
      emptyGallons: parseInt(emptyInput) || 0,
      lowStockThreshold: parseInt(thresholdInput) || 0
    };

    try {
      await inventoryService.update(updated);
      setIsEditingSettings(false);
      setUpdateMessage('Inventory metrics saved successfully!');
      setTimeout(() => setUpdateMessage(''), 3000);
    } catch (err) {
      alert('Failed to update inventory details: ' + err.message);
    }
  };

  const isLowStock = inventory.fullGallons <= inventory.lowStockThreshold;

  // Filter customers with circulated bottles
  const filteredCirculation = customers.filter(c => {
    const hasGallons = (c.gallonCount?.full || 0) > 0 || (c.gallonCount?.empty || 0) > 0;
    const matchesSearch = c.name?.toLowerCase().includes(searchQuery.toLowerCase());
    return hasGallons && matchesSearch;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Inventory Management
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            Monitor on-site stock levels and track outstanding gallon assets in circulation.
          </p>
        </div>
        <button
          onClick={() => setIsEditingSettings(!isEditingSettings)}
          className="px-4 py-2 bg-slate-950 hover:opacity-90 dark:bg-slate-800 text-white text-sm font-semibold rounded-xl active:scale-95 transition-all flex items-center justify-center gap-1.5"
        >
          <Settings className="w-4 h-4" />
          {isEditingSettings ? 'Close Settings' : 'Adjust Inventory Values'}
        </button>
      </div>

      {/* Save Notification */}
      {updateMessage && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-500" />
          <span>{updateMessage}</span>
        </div>
      )}

      {/* Main Stock Monitor Layout */}
      {isEditingSettings ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-800 dark:text-white mb-4">Edit Global Stock Levels</h3>
          <form onSubmit={handleSaveSettings} className="space-y-4 max-w-md">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Full Gallons in Stock
                </label>
                <input
                  type="number"
                  value={fullInput}
                  onChange={(e) => setFullInput(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm font-semibold"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Empty Gallons in Stock
                </label>
                <input
                  type="number"
                  value={emptyInput}
                  onChange={(e) => setEmptyInput(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm font-semibold"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Low Stock Alarm Threshold
              </label>
              <input
                type="number"
                value={thresholdInput}
                onChange={(e) => setThresholdInput(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm font-semibold"
                required
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                className="px-4 py-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:opacity-95 text-white text-xs font-semibold rounded-xl shadow-md active:scale-95 transition-all"
              >
                Save Stock Data
              </button>
              <button
                type="button"
                onClick={() => setIsEditingSettings(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Full Gallon Stock Widget */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Full Gallon Stock</span>
                <h2 className="text-4xl font-extrabold text-slate-800 dark:text-white mt-2">
                  {inventory.fullGallons}
                </h2>
                <p className="text-xs text-slate-400 mt-1">Ready for immediate delivery dispatch</p>
              </div>
              <div className={`p-3.5 rounded-2xl ${
                isLowStock 
                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-500 dark:text-rose-400 animate-pulse' 
                  : 'bg-sky-50 dark:bg-sky-950/40 text-sky-500'
              }`}>
                {isLowStock ? <AlertTriangle className="w-6 h-6" /> : <Package className="w-6 h-6" />}
              </div>
            </div>

            {isLowStock && (
              <div className="mt-4 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-[10px] font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4.5 h-4.5" /> Low Inventory Alarm Triggered!
              </div>
            )}

            {/* Quick adjust controls */}
            <div className="flex items-center gap-2 mt-6 pt-4 border-t border-slate-50 dark:border-slate-800/80">
              <button 
                onClick={() => handleQuickAdjust('fullGallons', -5)}
                className="flex-1 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-350 rounded-xl text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-900 flex items-center justify-center gap-1 transition-all active:scale-95"
              >
                <Minus className="w-3.5 h-3.5" /> -5 Stock
              </button>
              <button 
                onClick={() => handleQuickAdjust('fullGallons', 5)}
                className="flex-1 py-2 bg-sky-500 text-white rounded-xl text-xs font-bold hover:opacity-90 flex items-center justify-center gap-1 transition-all active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" /> +5 Stock
              </button>
            </div>
          </div>

          {/* Empty Gallon Stock Widget */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Empty Gallons at Base</span>
                <h2 className="text-4xl font-extrabold text-slate-800 dark:text-white mt-2">
                  {inventory.emptyGallons}
                </h2>
                <p className="text-xs text-slate-400 mt-1">Returned containers ready for refilling</p>
              </div>
              <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 rounded-2xl">
                <RefreshCw className="w-6 h-6" />
              </div>
            </div>

            <div className="mt-4 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-semibold flex items-center gap-1.5">
              <CheckCircle className="w-4.5 h-4.5" /> Awaiting refill processing
            </div>

            {/* Quick adjust controls */}
            <div className="flex items-center gap-2 mt-6 pt-4 border-t border-slate-50 dark:border-slate-800/80">
              <button 
                onClick={() => handleQuickAdjust('emptyGallons', -5)}
                className="flex-1 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-350 rounded-xl text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-900 flex items-center justify-center gap-1 transition-all active:scale-95"
              >
                <Minus className="w-3.5 h-3.5" /> -5 Empty
              </button>
              <button 
                onClick={() => handleQuickAdjust('emptyGallons', 5)}
                className="flex-1 py-2 bg-emerald-500 text-white rounded-xl text-xs font-bold hover:opacity-90 flex items-center justify-center gap-1 transition-all active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" /> +5 Empty
              </button>
            </div>
          </div>

          {/* Asset Info Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Asset Circulation Health</span>
              <div className="space-y-3.5 mt-4">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Water Station Stock:</span>
                  <span className="font-bold text-slate-800 dark:text-white">{inventory.fullGallons + inventory.emptyGallons} units</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Out with Customers:</span>
                  <span className="font-bold text-slate-800 dark:text-white">
                    {customers.reduce((sum, c) => sum + (c.gallonCount?.full || 0) + (c.gallonCount?.empty || 0), 0)} units
                  </span>
                </div>
                <div className="flex justify-between text-xs border-t border-slate-50 dark:border-slate-800 pt-3">
                  <span className="text-slate-500">Total Asset Pool:</span>
                  <span className="font-bold text-sky-600 dark:text-sky-400">
                    {inventory.fullGallons + inventory.emptyGallons + 
                     customers.reduce((sum, c) => sum + (c.gallonCount?.full || 0) + (c.gallonCount?.empty || 0), 0)} gallons
                  </span>
                </div>
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-2xl border border-slate-100/50 dark:border-slate-800 text-[10px] text-slate-500 leading-normal mt-4">
              💡 Circulation details list customer-held gallons. Empty bottles should be retrieved on new deliveries.
            </div>
          </div>

        </div>
      )}

      {/* Gallon Circulation Tracker list */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-sky-500" />
              Customer Gallon Circulation Ledger
            </h3>
            <p className="text-xs text-slate-400">Real-time overview of container inventory currently at customer residences.</p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search customer name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-850 dark:text-white transition-all text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-850/50 border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <th className="px-6 py-4.5">Customer Name</th>
                <th className="px-6 py-4.5">Circulating Full Bottles</th>
                <th className="px-6 py-4.5">Circulating Empty Bottles</th>
                <th className="px-6 py-4.5">Total Circulating Bottles</th>
                <th className="px-6 py-4.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredCirculation.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-10 text-center text-slate-400 dark:text-slate-500">
                    No customer container profiles found with circulating bottles.
                  </td>
                </tr>
              ) : (
                filteredCirculation.map((c) => {
                  const totalHeld = (c.gallonCount?.full || 0) + (c.gallonCount?.empty || 0);
                  const isHighRisk = (c.gallonCount?.empty || 0) >= 4; // holding many empties
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/20 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-800 dark:text-slate-200">{c.name}</td>
                      <td className="px-6 py-4 text-slate-700 dark:text-slate-300 font-semibold">{c.gallonCount?.full || 0} full</td>
                      <td className="px-6 py-4 text-slate-750 dark:text-slate-300 font-semibold">{c.gallonCount?.empty || 0} empty</td>
                      <td className="px-6 py-4 font-extrabold text-sky-500">{totalHeld} bottles</td>
                      <td className="px-6 py-4">
                        {isHighRisk ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400">
                            <AlertTriangle className="w-3 h-3" /> Retrieve Empties (High Count)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle className="w-3 h-3" /> In Good Standing
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
