import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Plus, 
  Clock, 
  Trash2, 
  RefreshCw, 
  CheckCircle, 
  AlertCircle,
  Truck,
  ArrowRight,
  Settings
} from 'lucide-react';
import { deliveryService, customerService, riderService } from '../firebase';

export default function Schedule() {
  const [deliveries, setDeliveries] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [riders, setRiders] = useState([]);
  
  // Form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedRiderId, setSelectedRiderId] = useState('');
  const [itemType, setItemType] = useState('5-Gallon Slim');
  const [quantity, setQuantity] = useState(1);
  const [scheduledDate, setScheduledDate] = useState('');
  
  // Recurring Options
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceInterval, setRecurrenceInterval] = useState('Weekly'); // Weekly, Bi-weekly, Monthly
  const [paymentStatus, setPaymentStatus] = useState('Paid');

  const [formError, setFormError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  // Active Recurring schedules list (mocked based on custom fields or database)
  const [recurringSchedules, setRecurringSchedules] = useState([
    { id: 'rec-1', customerName: 'Aling Nena Store', items: '5x 5-Gallon Round', interval: 'Weekly', weekday: 'Monday', nextRun: new Date(Date.now() + 6 * 86400000).toISOString().split('T')[0] },
    { id: 'rec-2', customerName: 'Maria Santos', items: '2x 5-Gallon Slim', interval: 'Bi-weekly', weekday: 'Wednesday', nextRun: new Date(Date.now() + 8 * 86400000).toISOString().split('T')[0] }
  ]);

  useEffect(() => {
    const unsubDeliveries = deliveryService.subscribe(setDeliveries);
    const unsubCustomers = customerService.subscribe(setCustomers);
    const unsubRiders = riderService.subscribe(setRiders);

    return () => {
      unsubDeliveries();
      unsubCustomers();
      unsubRiders();
    };
  }, []);

  const handleBookSchedule = async (e) => {
    e.preventDefault();
    if (!selectedCustomerId || !scheduledDate) {
      return setFormError('Please choose a customer and date');
    }

    const customer = customers.find(c => c.id === selectedCustomerId);
    const rider = riders.find(r => r.id === selectedRiderId) || null;
    const qty = parseInt(quantity) || 1;
    const price = itemType === '5-Gallon Slim' ? 30 : 35;
    const totalAmount = qty * price;

    const payload = {
      customerId: selectedCustomerId,
      customerName: customer.name,
      riderId: selectedRiderId || null,
      riderName: rider ? rider.name : null,
      status: 'Pending',
      date: scheduledDate,
      scheduledDate: scheduledDate,
      items: [{ itemType, quantity: qty, price }],
      totalAmount,
      paymentStatus,
      paymentMethod: paymentStatus === 'Paid' ? 'Cash' : 'Credit',
      isRecurringOrder: isRecurring,
      recurrence: isRecurring ? recurrenceInterval : null
    };

    try {
      // Create Delivery
      await deliveryService.add(payload);

      // Handle custom recurring lists
      if (isRecurring) {
        const nextSched = {
          id: `rec_${Date.now()}`,
          customerName: customer.name,
          items: `${qty}x ${itemType}`,
          interval: recurrenceInterval,
          weekday: new Date(scheduledDate).toLocaleDateString('en-US', { weekday: 'long' }),
          nextRun: scheduledDate
        };
        setRecurringSchedules([...recurringSchedules, nextSched]);
      }

      setSaveSuccess('Delivery booked successfully!');
      setIsModalOpen(false);
      setTimeout(() => setSaveSuccess(''), 3000);
    } catch (err) {
      setFormError('Failed to schedule order: ' + err.message);
    }
  };

  const handleCancelSchedule = async (id) => {
    if (window.confirm('Are you sure you want to cancel this scheduled delivery?')) {
      try {
        await deliveryService.delete(id);
      } catch (err) {
        alert('Failed to delete order: ' + err.message);
      }
    }
  };

  const handleDispatchRecurring = async (sched) => {
    const customer = customers.find(c => c.name === sched.customerName);
    if (!customer) return alert('Customer profile not found.');

    const qtyStr = sched.items.split('x')[0].trim();
    const qty = parseInt(qtyStr) || 1;
    const type = sched.items.includes('Round') ? '5-Gallon Round' : '5-Gallon Slim';
    const price = type === '5-Gallon Slim' ? 30 : 35;

    const payload = {
      customerId: customer.id,
      customerName: customer.name,
      riderId: null,
      riderName: null,
      status: 'Pending',
      date: new Date().toISOString().split('T')[0],
      scheduledDate: new Date().toISOString().split('T')[0],
      items: [{ itemType: type, quantity: qty, price }],
      totalAmount: qty * price,
      paymentStatus: 'Unpaid',
      paymentMethod: null
    };

    try {
      await deliveryService.add(payload);
      
      // Update next run date in schedules list
      const updatedSchedules = recurringSchedules.map((s) => {
        if (s.id === sched.id) {
          const currentNext = new Date(s.nextRun);
          const daysToAdd = s.interval === 'Weekly' ? 7 : s.interval === 'Bi-weekly' ? 14 : 30;
          const newNext = new Date(currentNext.getTime() + daysToAdd * 86400000).toISOString().split('T')[0];
          return { ...s, nextRun: newNext };
        }
        return s;
      });
      setRecurringSchedules(updatedSchedules);
      
      alert(`Successfully generated dispatch order for ${sched.customerName}! The order has been added to Pending Deliveries.`);
    } catch (err) {
      alert('Error dispatching recurring order: ' + err.message);
    }
  };

  // Filter future scheduled deliveries
  const todayStr = new Date().toISOString().split('T')[0];
  const upcomingDeliveries = deliveries.filter((d) => {
    const isFuture = d.date > todayStr;
    const isPending = d.status === 'Pending' || d.status === 'In Progress';
    return isFuture && isPending;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Delivery Scheduling
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            Book future water requests and configure weekly/monthly recurring deliveries for key accounts.
          </p>
        </div>
        <button
          onClick={() => {
            setSelectedCustomerId('');
            setSelectedRiderId('');
            setItemType('5-Gallon Slim');
            setQuantity(1);
            setScheduledDate('');
            setIsRecurring(false);
            setPaymentStatus('Paid');
            setFormError('');
            setIsModalOpen(true);
          }}
          className="px-4 py-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:opacity-95 text-white text-sm font-semibold rounded-xl shadow-md shadow-sky-500/10 active:scale-95 transition-all flex items-center justify-center gap-1.5"
        >
          <Calendar className="w-4 h-4" />
          Book Future Delivery
        </button>
      </div>

      {/* Success banner */}
      {saveSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-500" />
          <span>{saveSuccess}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Upcoming Deliveries Bookings */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-800 dark:text-white mb-4">Scheduled Future Bookings</h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-850/50 border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="px-6 py-4">Scheduled Date</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Quantity / Items</th>
                  <th className="px-6 py-4">Assigned Rider</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {upcomingDeliveries.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-10 text-center text-slate-400 dark:text-slate-500">
                      No future deliveries booked.
                    </td>
                  </tr>
                ) : (
                  upcomingDeliveries.map((delivery) => (
                    <tr key={delivery.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/20 transition-colors">
                      <td className="px-6 py-4 font-bold text-sky-500">{delivery.date}</td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-slate-800 dark:text-slate-200 block">{delivery.customerName}</span>
                        {delivery.isRecurringOrder && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[8px] font-bold bg-purple-500/10 text-purple-500 mt-1">
                            Recurring: {delivery.recurrence}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-700 dark:text-slate-350">
                        {delivery.items[0]?.quantity}x {delivery.items[0]?.itemType} (₱{delivery.totalAmount})
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-500 dark:text-slate-400">
                        {delivery.riderName || 'Unassigned'}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleCancelSchedule(delivery.id)}
                          className="p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-rose-500 transition-colors"
                          title="Cancel Booking"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recurring Schedules Manager */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-white">Active Recurring Schedules</h3>
              <p className="text-xs text-slate-400 mt-0.5">Suki accounts set up on auto-deliver cycles.</p>
            </div>

            <div className="space-y-3.5 max-h-[50vh] overflow-y-auto pr-1">
              {recurringSchedules.map((sched) => (
                <div 
                  key={sched.id}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850/60 border border-slate-100 dark:border-slate-800 space-y-3"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-xs block">{sched.customerName}</span>
                      <span className="text-[10px] text-slate-400 font-medium block mt-0.5">{sched.items}</span>
                    </div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400">
                      {sched.interval}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] border-t border-slate-200/50 dark:border-slate-850/50 pt-2.5">
                    <span className="text-slate-500">Next trigger: <strong className="text-slate-600 dark:text-slate-300">{sched.nextRun}</strong></span>
                    <button
                      onClick={() => handleDispatchRecurring(sched)}
                      className="px-2.5 py-1 bg-purple-500/10 hover:bg-purple-500/20 active:scale-95 text-purple-600 dark:text-purple-400 font-bold rounded-lg border border-purple-500/10 flex items-center gap-1 transition-all"
                    >
                      <Truck className="w-3 h-3" />
                      Dispatch Next
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800 p-3.5 rounded-2xl text-[10px] text-slate-500 leading-normal mt-4">
            💡 Setup recurring parameters on booking creation to pre-schedule deliveries automatically.
          </div>
        </div>

      </div>

      {/* Modal: Book Future Delivery Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                Book Scheduled Delivery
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

            <form onSubmit={handleBookSchedule}>
              <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                
                {/* Customer */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Select Suki Customer *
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

                {/* Rider */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Assign Rider (Optional)
                  </label>
                  <select
                    value={selectedRiderId}
                    onChange={(e) => setSelectedRiderId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm"
                  >
                    <option value="">Unassigned (Riders tab to assign later)</option>
                    {riders.map(r => (
                      <option key={r.id} value={r.id}>{r.name} ({r.route || 'No Route'})</option>
                    ))}
                  </select>
                </div>

                {/* Items */}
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
                      <option value="5-Gallon Slim">5-Gallon Slim (Refill ₱30)</option>
                      <option value="5-Gallon Round">5-Gallon Round (Refill ₱35)</option>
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
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm font-semibold"
                    />
                  </div>
                </div>

                {/* Target Future Date */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Scheduled Delivery Date *
                  </label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    min={new Date(Date.now() + 86400000).toISOString().split('T')[0]} // Future dates only
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm font-semibold"
                    required
                  />
                </div>

                {/* Payment Selection */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Payment Status
                  </label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm"
                  >
                    <option value="Paid">Paid Immediately (On delivery)</option>
                    <option value="Unpaid">Unpaid / Suki Credit (Add to Utang balance)</option>
                  </select>
                </div>

                {/* Recurring Options toggle */}
                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isRecurring}
                      onChange={(e) => setIsRecurring(e.target.checked)}
                      className="w-4.5 h-4.5 rounded border-slate-350 text-purple-600 focus:ring-purple-500/20 focus:ring-2"
                    />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Configure as Recurring Delivery Schedule
                    </span>
                  </label>

                  {isRecurring && (
                    <div className="mt-3 p-3 bg-purple-500/5 border border-purple-500/10 rounded-2xl flex items-center gap-3">
                      <span className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 whitespace-nowrap">Repeat Interval:</span>
                      <select
                        value={recurrenceInterval}
                        onChange={(e) => setRecurrenceInterval(e.target.value)}
                        className="px-2.5 py-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg outline-none text-xs text-slate-700 dark:text-slate-300 font-semibold"
                      >
                        <option value="Weekly">Every Week</option>
                        <option value="Bi-weekly">Every 2 Weeks</option>
                        <option value="Monthly">Every Month</option>
                      </select>
                    </div>
                  )}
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
                  Schedule Delivery
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
