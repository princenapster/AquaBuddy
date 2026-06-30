import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  Search, 
  Calendar, 
  CreditCard, 
  Download, 
  Printer, 
  TrendingUp,
  FileText
} from 'lucide-react';
import { paymentService, customerService } from '../firebase';

export default function Collections() {
  const [payments, setPayments] = useState([]);
  const [customers, setCustomers] = useState([]);

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('all'); // all, Cash, GCash, Other
  const [dateFilter, setDateFilter] = useState('all'); // all, today, yesterday, 7days

  useEffect(() => {
    const unsubPayments = paymentService.subscribe(setPayments);
    const unsubCustomers = customerService.subscribe(setCustomers);

    return () => {
      unsubPayments();
      unsubCustomers();
    };
  }, []);

  // Filter Logic
  const filteredPayments = payments.filter((p) => {
    const matchesSearch = p.customerName?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesMethod = methodFilter === 'all' || p.method === methodFilter;

    // Date calculations
    const todayStr = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    const sevenDaysAgo = new Date(Date.now() - 7 * 86400000);

    let matchesDate = true;
    if (dateFilter === 'today') {
      matchesDate = p.date === todayStr;
    } else if (dateFilter === 'yesterday') {
      matchesDate = p.date === yesterdayStr;
    } else if (dateFilter === '7days') {
      const paymentDate = new Date(p.date);
      matchesDate = paymentDate >= sevenDaysAgo;
    }

    return matchesSearch && matchesMethod && matchesDate;
  });

  // Calculate Metrics
  const totalCollected = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
  const cashCollected = filteredPayments.filter(p => p.method === 'Cash').reduce((sum, p) => sum + p.amount, 0);
  const gcashCollected = filteredPayments.filter(p => p.method === 'GCash').reduce((sum, p) => sum + p.amount, 0);
  const otherCollected = filteredPayments.filter(p => p.method === 'Other').reduce((sum, p) => sum + p.amount, 0);

  // Generate downloadable CSV File
  const exportToCSV = () => {
    if (filteredPayments.length === 0) {
      return alert('No payment records to export.');
    }

    const headers = ['Payment ID', 'Customer Name', 'Collection Date', 'Payment Method', 'Amount Collected (PHP)', 'Notes'];
    const rows = filteredPayments.map((p) => [
      p.id,
      p.customerName,
      p.date,
      p.method,
      p.amount,
      p.notes || ''
    ]);

    const csvContent = 
      'data:text/csv;charset=utf-8,' + 
      [headers.join(','), ...rows.map(e => e.map(val => `"${val}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `AquaBuddy_Collections_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Browser Print trigger
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 print:space-y-4 print:p-6 print:bg-white print:text-black">
      
      {/* Header (Hidden on print) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Collections & Payments
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            Log of customer payments, receipts, and accounting summaries.
          </p>
        </div>
        <div className="flex gap-2.5">
          <button
            onClick={handlePrint}
            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-350 hover:opacity-90 text-sm font-semibold rounded-xl active:scale-95 transition-all flex items-center justify-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            Print Ledger
          </button>
          <button
            onClick={exportToCSV}
            className="px-4 py-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:opacity-95 text-white text-sm font-semibold rounded-xl shadow-md shadow-sky-500/10 active:scale-95 transition-all flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            Export CSV Report
          </button>
        </div>
      </div>

      {/* Printable Heading (Only visible when printing) */}
      <div className="hidden print:block text-center border-b pb-4 mb-4">
        <h1 className="text-2xl font-bold text-slate-900">AquaBuddy Ledger Summary</h1>
        <p className="text-sm text-slate-500">Date Generated: {new Date().toLocaleDateString()}</p>
      </div>

      {/* Summary KPI grid */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-5 print:grid-cols-4">
        
        {/* Total Collections */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm print:border-slate-200">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Collections</span>
          <h3 className="text-xl font-bold text-sky-600 dark:text-sky-400 mt-1">₱{totalCollected.toLocaleString()}</h3>
        </div>

        {/* Cash collected */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm print:border-slate-200">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Cash Payments</span>
          <h3 className="text-xl font-bold text-slate-800 dark:text-white mt-1">₱{cashCollected.toLocaleString()}</h3>
        </div>

        {/* GCash collected */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm print:border-slate-200">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">GCash Received</span>
          <h3 className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">₱{gcashCollected.toLocaleString()}</h3>
        </div>

        {/* Other Collected */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm print:border-slate-200">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Bank / Other Payments</span>
          <h3 className="text-xl font-bold text-indigo-500 mt-1">₱{otherCollected.toLocaleString()}</h3>
        </div>
      </div>

      {/* Filter Options (Hidden on print) */}
      <div className="flex flex-col md:flex-row gap-4 print:hidden">
        
        {/* Search */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search customer payments..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-800 dark:text-white transition-all text-xs"
          />
        </div>

        {/* Method filter */}
        <div className="flex gap-2">
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-xs text-slate-700 dark:text-slate-350"
          >
            <option value="all">All Methods</option>
            <option value="Cash">Cash</option>
            <option value="GCash">GCash</option>
            <option value="Other">Other / Bank</option>
          </select>

          {/* Date range selection */}
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-xs text-slate-700 dark:text-slate-350"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="7days">Last 7 Days</option>
          </select>
        </div>
      </div>

      {/* Collections Ledger list */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm print:border-slate-200 print:shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-850/50 border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px] print:bg-slate-100 print:text-black">
                <th className="px-6 py-4">Receipt ID</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Payment Date</th>
                <th className="px-6 py-4">Method</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Reference Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-10 text-center text-slate-400 dark:text-slate-500">
                    No payment collections recorded.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/20 transition-colors">
                    <td className="px-6 py-3.5 font-mono text-[10px] font-semibold text-slate-400">
                      #{payment.id.substring(0, 7)}
                    </td>
                    <td className="px-6 py-3.5 font-bold text-slate-800 dark:text-slate-200">{payment.customerName}</td>
                    <td className="px-6 py-3.5 text-slate-500">{payment.date}</td>
                    <td className="px-6 py-3.5">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                        payment.method === 'Cash' && 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-350'
                      } ${
                        payment.method === 'GCash' && 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      } ${
                        payment.method === 'Other' && 'bg-indigo-500/10 text-indigo-500'
                      }`}>
                        {payment.method}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 font-extrabold text-slate-800 dark:text-white">
                      ₱{payment.amount}
                    </td>
                    <td className="px-6 py-3.5 text-slate-400 dark:text-slate-500 italic max-w-[200px] truncate">
                      {payment.notes}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
