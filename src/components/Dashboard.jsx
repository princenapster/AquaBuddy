import React, { useState, useEffect } from 'react';
import { 
  Truck, 
  DollarSign, 
  Users, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  ArrowUpRight,
  TrendingDown,
  ShoppingBag
} from 'lucide-react';
import { customerService, deliveryService, paymentService, inventoryService } from '../firebase';

export default function Dashboard({ setActiveTab }) {
  const [customers, setCustomers] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [payments, setPayments] = useState([]);
  const [inventory, setInventory] = useState({ fullGallons: 0, emptyGallons: 0, lowStockThreshold: 10 });

  useEffect(() => {
    const unsubCustomers = customerService.subscribe(setCustomers);
    const unsubDeliveries = deliveryService.subscribe(setDeliveries);
    const unsubPayments = paymentService.subscribe(setPayments);
    const unsubInventory = inventoryService.subscribe(setInventory);

    return () => {
      unsubCustomers();
      unsubDeliveries();
      unsubPayments();
      unsubInventory();
    };
  }, []);

  // Calculate Metrics
  const activeCustomers = customers.length;
  
  // Total Deliveries Today and overall
  const todayStr = new Date().toISOString().split('T')[0];
  const todayDeliveries = deliveries.filter(d => d.date === todayStr);
  const completedDeliveries = deliveries.filter(d => d.status === 'Delivered');

  // Suki credit outstanding (Utang)
  const totalUtang = customers.reduce((sum, c) => sum + (c.balance || 0), 0);

  // Total Revenue (Total Payments collected)
  const totalRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const todayPayments = payments.filter(p => p.date === todayStr);
  const todayRevenue = todayPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

  // Delivery status breakdown
  const pendingCount = deliveries.filter(d => d.status === 'Pending').length;
  const inProgressCount = deliveries.filter(d => d.status === 'In Progress').length;
  
  // Generate 7-day sales and collections data for custom SVG chart
  const getLast7DaysData = () => {
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayDeliveries = deliveries.filter(d => d.date === dateStr && d.status === 'Delivered');
      const daySalesVal = dayDeliveries.reduce((sum, d) => sum + d.totalAmount, 0);

      const dayPayments = payments.filter(p => p.date === dateStr);
      const dayCollectionsVal = dayPayments.reduce((sum, p) => sum + p.amount, 0);

      const label = date.toLocaleDateString('en-US', { weekday: 'short' });
      data.push({ dateStr, label, sales: daySalesVal, collections: dayCollectionsVal });
    }
    return data;
  };

  const chartData = getLast7DaysData();
  const maxVal = Math.max(...chartData.map(d => Math.max(d.sales, d.collections, 100)));

  // Insight Generation
  const lowStockAlert = inventory.fullGallons <= inventory.lowStockThreshold;
  
  // Top suki customer
  const topCustomer = [...customers]
    .sort((a, b) => (b.gallonCount?.full + b.gallonCount?.empty || 0) - (a.gallonCount?.full + a.gallonCount?.empty || 0))[0];

  // Highest outstanding balance customer (overdue candidate)
  const highestUtangCustomer = [...customers]
    .filter(c => c.balance > 0)
    .sort((a, b) => b.balance - a.balance)[0];

  return (
    <div className="space-y-6">
      
      {/* Welcome Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            Real-time status overview of AquaBuddy operations.
          </p>
        </div>
        <div className="flex gap-2.5">
          <button 
            onClick={() => setActiveTab('deliveries')}
            className="px-4 py-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:opacity-95 text-white text-sm font-semibold rounded-xl shadow-md shadow-sky-500/10 active:scale-95 transition-all flex items-center gap-1.5"
          >
            <Truck className="w-4 h-4" />
            Dispatch Water
          </button>
          <button 
            onClick={() => setActiveTab('customers')}
            className="px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white dark:hover:bg-slate-700 text-sm font-semibold rounded-xl active:scale-95 transition-all flex items-center gap-1.5"
          >
            <Users className="w-4 h-4" />
            New Customer
          </button>
        </div>
      </div>

      {/* Low Inventory Alert Banner */}
      {lowStockAlert && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-sm flex items-center justify-between gap-4 animate-pulse">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-500" />
            <div>
              <span className="font-semibold">Low Water Stock Alert!</span> Only{' '}
              <span className="font-bold underline">{inventory.fullGallons}</span> full gallons remaining (Threshold: {inventory.lowStockThreshold}).
            </div>
          </div>
          <button 
            onClick={() => setActiveTab('inventory')}
            className="px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-900 dark:text-amber-200 text-xs font-semibold rounded-lg transition-colors shrink-0"
          >
            Manage Stock
          </button>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Deliveries Card */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute right-0 top-0 w-24 h-24 bg-sky-500/5 rounded-bl-full group-hover:bg-sky-500/10 transition-colors"></div>
          <div className="flex items-center gap-4">
            <div className="p-3 bg-sky-50 dark:bg-sky-950 text-sky-500 dark:text-sky-400 rounded-2xl">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Today's Dispatch</p>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-white mt-1">
                {todayDeliveries.length} <span className="text-xs text-slate-400 font-normal">orders</span>
              </h3>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs border-t border-slate-50 dark:border-slate-800 pt-3">
            <span className="text-slate-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-sky-400" /> {pendingCount} Pending | {inProgressCount} Active
            </span>
            <button onClick={() => setActiveTab('deliveries')} className="text-sky-500 hover:underline flex items-center gap-0.5">
              View <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Sales/Revenue Card */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute right-0 top-0 w-24 h-24 bg-emerald-500/5 rounded-bl-full group-hover:bg-emerald-500/10 transition-colors"></div>
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950 text-emerald-500 dark:text-emerald-400 rounded-2xl">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Revenue</p>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-white mt-1">
                ₱{totalRevenue.toLocaleString()}
              </h3>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs border-t border-slate-50 dark:border-slate-800 pt-3">
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-0.5">
              <TrendingUp className="w-3.5 h-3.5" /> ₱{todayRevenue} collected today
            </span>
            <button onClick={() => setActiveTab('collections')} className="text-emerald-500 hover:underline flex items-center gap-0.5">
              Sales <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Suki Credit/Utang Card */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute right-0 top-0 w-24 h-24 bg-rose-500/5 rounded-bl-full group-hover:bg-rose-500/10 transition-colors"></div>
          <div className="flex items-center gap-4">
            <div className="p-3 bg-rose-50 dark:bg-rose-950 text-rose-500 dark:text-rose-400 rounded-2xl">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Unpaid Collections</p>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-white mt-1">
                ₱{totalUtang.toLocaleString()}
              </h3>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs border-t border-slate-50 dark:border-slate-800 pt-3">
            <span className="text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-0.5">
              <TrendingDown className="w-3.5 h-3.5" /> Accounts receivable
            </span>
            <button onClick={() => setActiveTab('customers')} className="text-rose-500 hover:underline flex items-center gap-0.5">
              Collect <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Active Customers Card */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute right-0 top-0 w-24 h-24 bg-purple-500/5 rounded-bl-full group-hover:bg-purple-500/10 transition-colors"></div>
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-50 dark:bg-purple-950 text-purple-500 dark:text-purple-400 rounded-2xl">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Accounts</p>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-white mt-1">
                {activeCustomers}
              </h3>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs border-t border-slate-50 dark:border-slate-800 pt-3">
            <span className="text-slate-500">
              VIP Customers: {customers.filter(c => c.isVIP).length}
            </span>
            <button onClick={() => setActiveTab('customers')} className="text-purple-500 hover:underline flex items-center gap-0.5">
              View All <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Charts & Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Sales & Collections Trend Chart */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">Sales & Collections Trend</h3>
              <p className="text-xs text-slate-500">Daily breakdown of Delivered Sales vs Collections (Last 7 Days)</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-sky-500"></span>
                <span className="text-slate-600 dark:text-slate-400">Sales</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                <span className="text-slate-600 dark:text-slate-400">Collections</span>
              </div>
            </div>
          </div>

          {/* Custom Responsive SVG Graph */}
          <div className="h-64 w-full relative pt-2">
            <svg className="w-full h-full" viewBox="0 0 600 240" preserveAspectRatio="none">
              {/* Y Axis Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((r, idx) => (
                <line 
                  key={idx} 
                  x1="40" 
                  y1={200 - r * 160} 
                  x2="580" 
                  y2={200 - r * 160} 
                  className="stroke-slate-100 dark:stroke-slate-800/60" 
                  strokeDasharray="4 4"
                />
              ))}

              {/* Chart Lines (Sales) */}
              <polyline
                fill="none"
                className="stroke-sky-500"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={chartData.map((d, i) => {
                  const x = 50 + i * 85;
                  const y = 200 - (d.sales / maxVal) * 160;
                  return `${x},${y}`;
                }).join(' ')}
              />

              {/* Chart Dots (Sales) */}
              {chartData.map((d, i) => {
                const x = 50 + i * 85;
                const y = 200 - (d.sales / maxVal) * 160;
                return (
                  <circle
                    key={`s-${i}`}
                    cx={x}
                    cy={y}
                    r="4.5"
                    className="fill-white stroke-sky-500"
                    strokeWidth="2.5"
                  />
                );
              })}

              {/* Chart Lines (Collections) */}
              <polyline
                fill="none"
                className="stroke-emerald-500"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={chartData.map((d, i) => {
                  const x = 50 + i * 85;
                  const y = 200 - (d.collections / maxVal) * 160;
                  return `${x},${y}`;
                }).join(' ')}
              />

              {/* Chart Dots (Collections) */}
              {chartData.map((d, i) => {
                const x = 50 + i * 85;
                const y = 200 - (d.collections / maxVal) * 160;
                return (
                  <circle
                    key={`c-${i}`}
                    cx={x}
                    cy={y}
                    r="4.5"
                    className="fill-white stroke-emerald-500"
                    strokeWidth="2.5"
                  />
                );
              })}
            </svg>

            {/* Labels on X-axis */}
            <div className="flex justify-between pl-12 pr-4 pt-2 text-[10px] sm:text-xs font-semibold text-slate-400">
              {chartData.map((d, idx) => (
                <div key={idx} className="text-center w-16">
                  <div>{d.label}</div>
                  <div className="text-[9px] text-slate-500 font-normal">₱{d.sales}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Smart Summary Insights (AI Insights) */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">Smart Insights</h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-sky-500/10 text-sky-500 uppercase tracking-wider animate-pulse">
                Live Analysis
              </span>
            </div>

            <div className="space-y-4">
              
              {/* Alert: Inventory */}
              {lowStockAlert ? (
                <div className="p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/10 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 dark:text-amber-200">Reorder Required</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Full gallon stock ({inventory.fullGallons}) is below threshold. Schedule refill immediately.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 dark:text-emerald-200">Optimal Stock</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Full gallons are healthy at {inventory.fullGallons}. Sufficient for projected demand.
                    </p>
                  </div>
                </div>
              )}

              {/* Alert: Outstanding Suki credits */}
              {highestUtangCustomer ? (
                <div className="p-3.5 rounded-2xl bg-rose-500/5 border border-rose-500/10 flex items-start gap-3">
                  <TrendingDown className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 dark:text-rose-200">Outstanding Balance Alert</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      <span className="font-semibold text-rose-600 dark:text-rose-300">{highestUtangCustomer.name}</span> owes ₱{highestUtangCustomer.balance}. Generate collections slip.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">Clean Credit Ledger</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Outstanding suki credit is fully collected. Good job!
                    </p>
                  </div>
                </div>
              )}

              {/* Insight: Top Suki */}
              {topCustomer && (
                <div className="p-3.5 rounded-2xl bg-sky-500/5 border border-sky-500/10 flex items-start gap-3">
                  <Users className="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 dark:text-sky-200">Top Customer Account</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      <span className="font-semibold text-sky-600 dark:text-sky-300">{topCustomer.name}</span> has {topCustomer.gallonCount?.full + topCustomer.gallonCount?.empty} total gallons in circulation.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/60 text-center">
            <span className="text-[10px] text-slate-400 font-medium italic block">
              💡 Tip: Mark deliveries as 'Delivered' to automatically calculate daily revenues.
            </span>
          </div>
        </div>
      </div>

    </div>
  );
}
