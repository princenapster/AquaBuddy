import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Star, 
  Trash2, 
  Edit3, 
  Phone, 
  MapPin, 
  DollarSign, 
  UserPlus, 
  AlertCircle,
  HelpCircle,
  FileSpreadsheet
} from 'lucide-react';
import { customerService, paymentService } from '../firebase';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterVIP, setFilterVIP] = useState('all'); // all, vip, standard

  // Form States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // create, edit, pay
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  
  // Customer Form Fields
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [contact, setContact] = useState('');
  const [balance, setBalance] = useState(0);
  const [fullGallons, setFullGallons] = useState(0);
  const [emptyGallons, setEmptyGallons] = useState(0);
  const [isVIP, setIsVIP] = useState(false);

  // Payment Form Fields
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentNotes, setPaymentNotes] = useState('');

  const [formError, setFormError] = useState('');

  useEffect(() => {
    const unsubscribe = customerService.subscribe(setCustomers);
    return () => unsubscribe();
  }, []);

  const openCreateModal = () => {
    setModalMode('create');
    setSelectedCustomer(null);
    setName('');
    setAddress('');
    setContact('');
    setBalance(0);
    setFullGallons(0);
    setEmptyGallons(0);
    setIsVIP(false);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (customer) => {
    setModalMode('edit');
    setSelectedCustomer(customer);
    setName(customer.name || '');
    setAddress(customer.address || '');
    setContact(customer.contact || '');
    setBalance(customer.balance || 0);
    setFullGallons(customer.gallonCount?.full || 0);
    setEmptyGallons(customer.gallonCount?.empty || 0);
    setIsVIP(customer.isVIP || false);
    setFormError('');
    setIsModalOpen(true);
  };

  const openPaymentModal = (customer) => {
    setModalMode('pay');
    setSelectedCustomer(customer);
    setPaymentAmount(customer.balance || 0);
    setPaymentMethod('Cash');
    setPaymentNotes('');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this customer? All historical links will be lost.')) {
      try {
        await customerService.delete(id);
      } catch (err) {
        alert('Failed to delete customer: ' + err.message);
      }
    }
  };

  const handleCustomerSubmit = async (e) => {
    e.preventDefault();
    if (!name || !address || !contact) {
      return setFormError('All asterisk (*) fields are required');
    }

    const payload = {
      name,
      address,
      contact,
      balance: parseFloat(balance) || 0,
      gallonCount: {
        full: parseInt(fullGallons) || 0,
        empty: parseInt(emptyGallons) || 0
      },
      isVIP
    };

    try {
      if (modalMode === 'create') {
        await customerService.add(payload);
      } else {
        await customerService.update(selectedCustomer.id, payload);
      }
      setIsModalOpen(false);
    } catch (err) {
      setFormError('Database error: ' + err.message);
    }
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    const amountNum = parseFloat(paymentAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      return setFormError('Payment amount must be greater than zero');
    }

    try {
      // 1. Add Payment Record
      await paymentService.add({
        customerId: selectedCustomer.id,
        customerName: selectedCustomer.name,
        deliveryId: null,
        amount: amountNum,
        date: new Date().toISOString().split('T')[0],
        method: paymentMethod,
        notes: paymentNotes || 'Collection payment'
      });

      // 2. Reduce Customer Suki Credit Balance
      const newBalance = Math.max(0, (selectedCustomer.balance || 0) - amountNum);
      await customerService.update(selectedCustomer.id, {
        balance: newBalance
      });

      setIsModalOpen(false);
    } catch (err) {
      setFormError('Failed to record payment: ' + err.message);
    }
  };

  // Filtered List
  const filteredCustomers = customers.filter(c => {
    const matchesSearch = 
      c.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.contact?.includes(searchQuery);

    const matchesVIP = 
      filterVIP === 'all' ||
      (filterVIP === 'vip' && c.isVIP) ||
      (filterVIP === 'standard' && !c.isVIP);

    return matchesSearch && matchesVIP;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Customers
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            Manage your Suki details, balances, and gallon balances.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-4 py-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:opacity-95 text-white text-sm font-semibold rounded-xl shadow-md shadow-sky-500/10 active:scale-95 transition-all flex items-center justify-center gap-1.5"
        >
          <UserPlus className="w-4 h-4" />
          Add Customer
        </button>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col md:flex-row gap-4">
        
        {/* Search */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search name, address, or contact..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-sm shadow-sm"
          />
        </div>

        {/* Tab Filter */}
        <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200/50 dark:border-slate-800 self-start">
          <button
            onClick={() => setFilterVIP('all')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterVIP === 'all' 
                ? 'bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 shadow-sm' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilterVIP('vip')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 ${
              filterVIP === 'vip' 
                ? 'bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 shadow-sm' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            VIP Suki
          </button>
          <button
            onClick={() => setFilterVIP('standard')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterVIP === 'standard' 
                ? 'bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 shadow-sm' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            Regular
          </button>
        </div>
      </div>

      {/* Customer Grid */}
      {filteredCustomers.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-12 text-center">
          <p className="text-slate-400 dark:text-slate-500 text-sm">No customers found matching filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredCustomers.map((customer) => (
            <div 
              key={customer.id} 
              className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between"
            >
              <div>
                {/* Header Name & VIP status */}
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-800 dark:text-white text-base truncate flex items-center gap-1.5">
                      {customer.name}
                      {customer.isVIP && (
                        <span className="inline-flex items-center" title="VIP Suki">
                          <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" />
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">Joined {new Date(customer.createdAt).toLocaleDateString()}</p>
                  </div>
                  
                  {/* Action buttons */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button 
                      onClick={() => openEditModal(customer)}
                      className="p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-sky-500 transition-colors"
                      title="Edit Customer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleDelete(customer.id)}
                      className="p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-rose-500 transition-colors"
                      title="Delete Customer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Details layout */}
                <div className="space-y-2.5 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="leading-tight">{customer.address}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{customer.contact}</span>
                  </div>
                </div>

                {/* Balance & Gallon status summary */}
                <div className="grid grid-cols-2 gap-4 mt-6 pt-4 border-t border-slate-50 dark:border-slate-800/80">
                  
                  {/* Suki Credit Balance */}
                  <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-2xl border border-slate-100/50 dark:border-slate-800">
                    <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">Suki Balance</span>
                    <span className={`text-sm font-bold block mt-1 ${customer.balance > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                      {customer.balance > 0 ? `₱${customer.balance.toLocaleString()}` : '₱0 (No credit)'}
                    </span>
                  </div>

                  {/* Gallon held counts */}
                  <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-2xl border border-slate-100/50 dark:border-slate-800">
                    <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">Gallons Circulated</span>
                    <span className="text-slate-700 dark:text-slate-300 font-bold text-xs block mt-1">
                      Full: {customer.gallonCount?.full || 0} | Empty: {customer.gallonCount?.empty || 0}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action: Collect Payment button */}
              {customer.balance > 0 && (
                <div className="mt-5">
                  <button
                    onClick={() => openPaymentModal(customer)}
                    className="w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/20 active:scale-[0.99] text-emerald-600 dark:text-emerald-400 text-xs font-semibold rounded-xl transition-all border border-emerald-500/20 flex items-center justify-center gap-1"
                  >
                    <DollarSign className="w-3.5 h-3.5" />
                    Record Collection / Pay Credit
                  </button>
                </div>
              )}

            </div>
          ))}
        </div>
      )}

      {/* Modal: Create/Edit/Pay Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                {modalMode === 'create' && 'Add New Customer'}
                {modalMode === 'edit' && 'Edit Customer Profile'}
                {modalMode === 'pay' && `Record Collection - ${selectedCustomer?.name}`}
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

            {/* Forms layout */}
            {modalMode === 'pay' ? (
              <form onSubmit={handlePaymentSubmit}>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      Collection Amount (₱)
                    </label>
                    <input
                      type="number"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      placeholder="0.00"
                      step="0.01"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-850 dark:text-white transition-all text-sm font-semibold"
                      required
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Outstanding balance: ₱{selectedCustomer?.balance || 0}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      Payment Method
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-855 dark:text-white transition-all text-sm"
                    >
                      <option value="Cash">Cash</option>
                      <option value="GCash">GCash</option>
                      <option value="Other">Other / Bank</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      Collection Note / Memo
                    </label>
                    <textarea
                      value={paymentNotes}
                      onChange={(e) => setPaymentNotes(e.target.value)}
                      placeholder="Add any payment notes (e.g. paid partial balance)"
                      rows="3"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-850 dark:text-white transition-all text-sm"
                    />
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
                    className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:opacity-95 text-white text-xs font-semibold rounded-xl shadow-md active:scale-95 transition-all"
                  >
                    Record Payment
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleCustomerSubmit}>
                <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                        Customer Full Name *
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="E.g. Maria Santos"
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-850 dark:text-white transition-all text-sm"
                        required
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                        Address / Landmark *
                      </label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Street, Barangay, City details"
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-850 dark:text-white transition-all text-sm"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                        Contact Number *
                      </label>
                      <input
                        type="text"
                        value={contact}
                        onChange={(e) => setContact(e.target.value)}
                        placeholder="E.g. 09171234567"
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-855 dark:text-white transition-all text-sm"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                        Initial Credit / Suki Balance (₱)
                      </label>
                      <input
                        type="number"
                        value={balance}
                        onChange={(e) => setBalance(e.target.value)}
                        placeholder="0.00"
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-850 dark:text-white transition-all text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                        Circulated Full Gallons
                      </label>
                      <input
                        type="number"
                        value={fullGallons}
                        onChange={(e) => setFullGallons(e.target.value)}
                        placeholder="0"
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-850 dark:text-white transition-all text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                        Circulated Empty Gallons
                      </label>
                      <input
                        type="number"
                        value={emptyGallons}
                        onChange={(e) => setEmptyGallons(e.target.value)}
                        placeholder="0"
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-855 dark:text-white transition-all text-sm"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isVIP}
                        onChange={(e) => setIsVIP(e.target.checked)}
                        className="w-4.5 h-4.5 rounded border-slate-350 text-sky-500 focus:ring-sky-500/20 focus:ring-2"
                      />
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        Tag as VIP / Suki customer
                      </span>
                    </label>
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
                    {modalMode === 'create' ? 'Create Customer' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
