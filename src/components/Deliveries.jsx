import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  MapPin, 
  User, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Compass, 
  Calendar,
  Sparkles,
  ShoppingBag,
  DollarSign
} from 'lucide-react';
import { deliveryService, customerService, riderService, inventoryService, paymentService } from '../firebase';

export default function Deliveries() {
  const [deliveries, setDeliveries] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [riders, setRiders] = useState([]);
  const [inventory, setInventory] = useState({ fullGallons: 0, emptyGallons: 0 });

  const [statusFilter, setStatusFilter] = useState('all'); // all, Pending, In Progress, Delivered
  const [searchQuery, setSearchQuery] = useState('');

  // Dispatch Form States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedRiderId, setSelectedRiderId] = useState('');
  const [itemType, setItemType] = useState('5-Gallon Slim');
  const [quantity, setQuantity] = useState(1);
  const [price, setPrice] = useState(30);
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().split('T')[0]);

  const [formError, setFormError] = useState('');
  const [isOptimizing, setIsOptimizing] = useState(false);

  useEffect(() => {
    const unsubDeliveries = deliveryService.subscribe(setDeliveries);
    const unsubCustomers = customerService.subscribe(setCustomers);
    const unsubRiders = riderService.subscribe(setRiders);
    const unsubInventory = inventoryService.subscribe(setInventory);

    return () => {
      unsubDeliveries();
      unsubCustomers();
      unsubRiders();
      unsubInventory();
    };
  }, []);

  // Update item price default based on choice
  useEffect(() => {
    if (itemType === '5-Gallon Slim') setPrice(30);
    else if (itemType === '5-Gallon Round') setPrice(35);
  }, [itemType]);

  const handleCreateDelivery = async (e) => {
    e.preventDefault();
    if (!selectedCustomerId) {
      return setFormError('Please select a customer');
    }

    const customer = customers.find(c => c.id === selectedCustomerId);
    const rider = riders.find(r => r.id === selectedRiderId) || null;

    const qty = parseInt(quantity) || 1;
    const priceNum = parseFloat(price) || 0;
    const totalAmount = qty * priceNum;

    // Check inventory stock warning
    if (inventory.fullGallons < qty) {
      if (!window.confirm(`Warning: Dispatch quantity (${qty}) exceeds full gallons in stock (${inventory.fullGallons}). Proceed anyway?`)) {
        return;
      }
    }

    const payload = {
      customerId: selectedCustomerId,
      customerName: customer.name,
      riderId: selectedRiderId || null,
      riderName: rider ? rider.name : null,
      status: 'Pending',
      date: scheduledDate,
      scheduledDate: scheduledDate,
      items: [{ itemType, quantity: qty, price: priceNum }],
      totalAmount,
      paymentStatus,
      paymentMethod: paymentStatus === 'Paid' ? paymentMethod : 'Credit'
    };

    try {
      await deliveryService.add(payload);
      setIsModalOpen(false);
    } catch (err) {
      setFormError('Failed to create delivery: ' + err.message);
    }
  };

  const handleUpdateStatus = async (delivery, newStatus) => {
    try {
      const prevStatus = delivery.status;
      
      // Update status database
      await deliveryService.update(delivery.id, {
        status: newStatus,
        timestamp: new Date().toISOString()
      });

      // --- CUSTOM BUSINESS LOGIC FOR COMPLETIONS ---
      if (newStatus === 'Delivered' && prevStatus !== 'Delivered') {
        const qty = delivery.items[0]?.quantity || 0;

        // 1. Deduct full stock and increase empty stock count globally
        const newFullStock = Math.max(0, inventory.fullGallons - qty);
        const newEmptyStock = inventory.emptyGallons + qty;
        await inventoryService.update({
          fullGallons: newFullStock,
          emptyGallons: newEmptyStock
        });

        // 2. Assign gallons to customer profile (e.g. increase customer full gallon hold count)
        const customer = customers.find(c => c.id === delivery.customerId);
        if (customer) {
          const currentFullHeld = customer.gallonCount?.full || 0;
          const currentEmptyHeld = customer.gallonCount?.empty || 0;
          
          await customerService.update(customer.id, {
            gallonCount: {
              full: currentFullHeld + qty,
              // Assume client trades empties, so empties might reduce or remain, let's increase customer held fulls
              empty: Math.max(0, currentEmptyHeld - qty) // customer returns empties to station
            }
          });

          // 3. Handle payments and credits
          if (delivery.paymentStatus === 'Unpaid') {
            // Unpaid delivery gets added to customer Suki Credit (Utang balance)
            const currentBalance = customer.balance || 0;
            await customerService.update(customer.id, {
              balance: currentBalance + delivery.totalAmount
            });
          } else {
            // Paid immediately -> record to payments ledger
            await paymentService.add({
              customerId: delivery.customerId,
              customerName: delivery.customerName,
              deliveryId: delivery.id,
              amount: delivery.totalAmount,
              date: new Date().toISOString().split('T')[0],
              method: delivery.paymentMethod || 'Cash',
              notes: `Auto payment record for Delivery #${delivery.id.substring(0, 5)}`
            });
          }
        }
      }
    } catch (err) {
      alert('Failed to update status: ' + err.message);
    }
  };

  const handleAssignRider = async (deliveryId, riderId) => {
    const rider = riders.find(r => r.id === riderId);
    try {
      await deliveryService.update(deliveryId, {
        riderId: riderId || null,
        riderName: rider ? rider.name : null,
        status: riderId ? 'In Progress' : 'Pending'
      });
    } catch (err) {
      alert('Failed to assign rider: ' + err.message);
    }
  };

  // Optimize Delivery Routes (Basic cluster logic)
  const optimizeRoutes = () => {
    setIsOptimizing(true);
    setTimeout(() => {
      // Basic logic: Sort deliveries by location/address similarities
      // Grouping deliveries that share the same barangay
      const sorted = [...deliveries].sort((a, b) => {
        const custA = customers.find(c => c.id === a.customerId);
        const custB = customers.find(c => c.id === b.customerId);
        const addrA = custA ? custA.address.toLowerCase() : '';
        const addrB = custB ? custB.address.toLowerCase() : '';
        return addrA.localeCompare(addrB);
      });
      setDeliveries(sorted);
      setIsOptimizing(false);
      alert('Route optimization complete! Deliveries have been sorted by address clusters to minimize travel time.');
    }, 800);
  };

  // Filters
  const filteredDeliveries = deliveries.filter(d => {
    const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
    const matchesSearch = 
      d.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.riderName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.id?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Deliveries
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            Track daily water dispatches, assign riders, and update delivery completions.
          </p>
        </div>
        <div className="flex gap-2.5">
          <button
            onClick={optimizeRoutes}
            disabled={isOptimizing}
            className="px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm font-semibold rounded-xl border border-emerald-500/20 active:scale-95 transition-all flex items-center justify-center gap-1.5"
          >
            <Compass className={`w-4 h-4 ${isOptimizing ? 'animate-spin' : ''}`} />
            Optimize Routes
          </button>
          <button
            onClick={() => {
              setSelectedCustomerId('');
              setSelectedRiderId('');
              setItemType('5-Gallon Slim');
              setQuantity(1);
              setPaymentStatus('Paid');
              setPaymentMethod('Cash');
              setScheduledDate(new Date().toISOString().split('T')[0]);
              setFormError('');
              setIsModalOpen(true);
            }}
            className="px-4 py-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:opacity-95 text-white text-sm font-semibold rounded-xl shadow-md shadow-sky-500/10 active:scale-95 transition-all flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Dispatch Order
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        
        {/* Search */}
        <div className="relative w-full md:max-w-xs">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search customer, rider, order ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-xs shadow-sm"
          />
        </div>

        {/* Tab Filters */}
        <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200/50 dark:border-slate-800 overflow-x-auto max-w-full">
          {['all', 'Pending', 'In Progress', 'Delivered'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                statusFilter === status 
                  ? 'bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 shadow-sm' 
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
              }`}
            >
              {status === 'all' ? 'All Orders' : status}
            </button>
          ))}
        </div>
      </div>

      {/* Deliveries Table Layout */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-850/50 border-b border-slate-100 dark:border-slate-800 text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                <th className="px-6 py-4">Order ID</th>
                <th className="px-6 py-4">Customer / Address</th>
                <th className="px-6 py-4">Items / Total</th>
                <th className="px-6 py-4">Rider / Route</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredDeliveries.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-slate-400 dark:text-slate-500">
                    No delivery orders found.
                  </td>
                </tr>
              ) : (
                filteredDeliveries.map((delivery) => {
                  const customer = customers.find(c => c.id === delivery.customerId);
                  return (
                    <tr key={delivery.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/20 transition-colors">
                      
                      {/* ID / Date */}
                      <td className="px-6 py-4 font-mono text-[11px] font-semibold text-slate-400">
                        #{delivery.id.substring(0, 6)}
                        <span className="block text-[10px] text-slate-400 font-sans font-normal mt-0.5 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {delivery.date}
                        </span>
                      </td>

                      {/* Customer Info */}
                      <td className="px-6 py-4">
                        <span className="font-bold text-slate-800 dark:text-slate-200 block">
                          {delivery.customerName}
                        </span>
                        <span className="text-[10px] text-slate-400 flex items-center gap-0.5 mt-0.5">
                          <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                          {customer ? customer.address : 'Loading address...'}
                        </span>
                      </td>

                      {/* Items & Price */}
                      <td className="px-6 py-4">
                        <span className="font-bold text-slate-700 dark:text-slate-350 block">
                          {delivery.items[0]?.quantity}x {delivery.items[0]?.itemType}
                        </span>
                        <span className={`inline-flex items-center px-1.5 py-0.5 rounded-[5px] text-[9px] font-bold mt-1 ${
                          delivery.paymentStatus === 'Paid'
                            ? 'bg-emerald-500/10 text-emerald-500'
                            : 'bg-rose-500/10 text-rose-500'
                        }`}>
                          ₱{delivery.totalAmount} • {delivery.paymentStatus} ({delivery.paymentMethod})
                        </span>
                      </td>

                      {/* Rider & Route */}
                      <td className="px-6 py-4">
                        <select
                          value={delivery.riderId || ''}
                          disabled={delivery.status === 'Delivered'}
                          onChange={(e) => handleRiderAssign(delivery.id, e.target.value)}
                          className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:ring-1 focus:ring-sky-500 text-[11px] font-medium text-slate-700 dark:text-slate-300 disabled:opacity-60"
                        >
                          <option value="">Unassigned</option>
                          {riders.map(r => (
                            <option key={r.id} value={r.id}>{r.name} ({r.route || 'No Route'})</option>
                          ))}
                        </select>
                      </td>

                      {/* Status badge */}
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          delivery.status === 'Delivered' && 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        } ${
                          delivery.status === 'In Progress' && 'bg-sky-500/10 text-sky-600 dark:text-sky-400'
                        } ${
                          delivery.status === 'Pending' && 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}>
                          {delivery.status === 'Delivered' && <CheckCircle2 className="w-3.5 h-3.5" />}
                          {delivery.status === 'In Progress' && <Clock className="w-3.5 h-3.5" />}
                          {delivery.status}
                        </span>
                      </td>

                      {/* Action buttons */}
                      <td className="px-6 py-4">
                        {delivery.status !== 'Delivered' ? (
                          <button
                            onClick={() => handleUpdateStatus(delivery, 'Delivered')}
                            className="px-3 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-95 text-white text-[10px] font-bold rounded-lg shadow-sm active:scale-95 transition-all"
                          >
                            Mark Delivered
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">
                            Completed {delivery.timestamp ? new Date(delivery.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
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

      {/* Modal: New Dispatch Order Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                Dispatch Water Order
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

            <form onSubmit={handleCreateDelivery}>
              <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                
                {/* Customer selection */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Select Customer *
                  </label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm"
                    required
                  >
                    <option value="">-- Choose Customer --</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.address})</option>
                    ))}
                  </select>
                </div>

                {/* Rider assignment */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Assign Rider (Optional)
                  </label>
                  <select
                    value={selectedRiderId}
                    onChange={(e) => setSelectedRiderId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm"
                  >
                    <option value="">Leave Unassigned (Pending list)</option>
                    {riders.map(r => (
                      <option key={r.id} value={r.id}>{r.name} ({r.route || 'No Route'})</option>
                    ))}
                  </select>
                </div>

                {/* Item Details */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      Gallon Type
                    </label>
                    <select
                      value={itemType}
                      onChange={(e) => setItemType(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm"
                    >
                      <option value="5-Gallon Slim">5-Gallon Slim (₱30)</option>
                      <option value="5-Gallon Round">5-Gallon Round (₱35)</option>
                      <option value="Other">Other / Refill</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-805 dark:text-white transition-all text-sm font-semibold"
                    />
                  </div>
                </div>

                {/* Date Selection */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Delivery Date
                  </label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm font-semibold"
                  />
                </div>

                {/* Payment Selection */}
                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      Payment Status
                    </label>
                    <select
                      value={paymentStatus}
                      onChange={(e) => setPaymentStatus(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm"
                    >
                      <option value="Paid">Paid (Cash/GCash)</option>
                      <option value="Unpaid">Unpaid (Suki Credit/Utang)</option>
                    </select>
                  </div>

                  {paymentStatus === 'Paid' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                        Method
                      </label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm"
                      >
                        <option value="Cash">Cash</option>
                        <option value="GCash">GCash</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Total amount summary preview */}
                <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-955 border border-sky-100/50 dark:border-sky-900 flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-600 dark:text-sky-200">Total Order Amount:</span>
                  <span className="text-lg font-bold text-sky-600 dark:text-sky-400">₱{quantity * price}</span>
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
                  Confirm Dispatch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
