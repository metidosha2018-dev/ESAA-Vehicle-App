import React from 'react';
import { 
  Car, 
  ClipboardCheck, 
  AlertTriangle, 
  Clock, 
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { User, Vehicle, VehicleRequest } from '../types';
import { cn, formatSafeDate } from '../lib/utils';
import { isAfter, subDays, isValid } from 'date-fns';

interface DashboardProps {
  user: User;
  vehicles: Vehicle[];
  requests: VehicleRequest[];
  onSetSection: (section: string) => void;
}

export default function Dashboard({ user, vehicles, requests, onSetSection }: DashboardProps) {
  const activeRequests = requests.filter(r => String(r.status ?? '').includes('APPROVED'));
  const pendingRequests = requests.filter(r => r.status === 'PENDING');
  const maintenanceDue = vehicles.filter(v => v.status === 'MAINTENANCE_DUE' || v.status === 'UNDER_MAINTENANCE');
  
  const stats = [
    { 
      label: 'Total Fleet', 
      value: vehicles.length, 
      icon: Car, 
      color: 'blue', 
      trend: '+2 from last month',
      trendType: 'up'
    },
    { 
      label: 'Active Usage', 
      value: activeRequests.length, 
      icon: ClipboardCheck, 
      color: 'emerald', 
      trend: '84% utilization',
      trendType: 'up'
    },
    { 
      label: 'Pending Requests', 
      value: pendingRequests.length, 
      icon: Clock, 
      color: 'amber', 
      trend: '3 new today',
      trendType: 'neutral'
    },
    { 
      label: 'Maintenance Alerts', 
      value: maintenanceDue.length, 
      icon: AlertTriangle, 
      color: 'rose', 
      trend: 'Requires attention',
      trendType: 'down'
    },
  ];

  const statusData = [
    { name: 'Idle', value: vehicles.filter(v => v.status === 'IDLE').length },
    { name: 'Assigned', value: vehicles.filter(v => v.status === 'ASSIGNED').length },
    { name: 'Maintenance', value: vehicles.filter(v => String(v.status ?? '').includes('MAINTENANCE')).length },
  ];

  const COLORS = ['#3b82f6', '#10b981', '#f43f5e'];

  const isUrgentMaintenance = (v: Vehicle) => {
    const d = new Date(v.nextMaintenanceDate);
    return isValid(d) && isAfter(new Date(), subDays(d, 7));
  };

  const usageData = [
    { name: 'Mon', usage: 12 },
    { name: 'Tue', usage: 19 },
    { name: 'Wed', usage: 15 },
    { name: 'Thu', usage: 22 },
    { name: 'Fri', usage: 30 },
    { name: 'Sat', usage: 10 },
    { name: 'Sun', usage: 8 },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div>
        <h3 className="text-2xl font-bold text-slate-900">Welcome back, {user.name}</h3>
        <p className="text-slate-500">Here's what's happening with the fleet today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 group hover:border-blue-500 transition-all duration-300">
            <div className="flex justify-between items-start mb-4">
              <div className={cn(
                "p-3 rounded-xl",
                stat.color === 'blue' && "bg-blue-50 text-blue-600",
                stat.color === 'emerald' && "bg-emerald-50 text-emerald-600",
                stat.color === 'amber' && "bg-amber-50 text-amber-600",
                stat.color === 'rose' && "bg-rose-50 text-rose-600",
              )}>
                <stat.icon className="w-6 h-6" />
              </div>
              {stat.trendType === 'up' && (
                <span className="flex items-center text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full uppercase tracking-wider">
                  <ArrowUpRight className="w-3 h-3 mr-0.5" /> {stat.trend}
                </span>
              )}
              {stat.trendType === 'down' && (
                <span className="flex items-center text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded-full uppercase tracking-wider">
                  <ArrowDownRight className="w-3 h-3 mr-0.5" /> {stat.trend}
                </span>
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 mb-1">{stat.label}</p>
              <h4 className="text-3xl font-bold text-slate-900">{stat.value}</h4>
            </div>
          </div>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Usage Chart */}
        <div className="lg:col-span-2 bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h4 className="text-lg font-bold text-slate-900">Weekly Usage Activity</h4>
              <p className="text-sm text-slate-500">Number of vehicle dispatches per day</p>
            </div>
            <select className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none">
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
            </select>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={usageData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748b', fontSize: 12 }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748b', fontSize: 12 }} 
                />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="usage" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fleet Distribution */}
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
          <h4 className="text-lg font-bold text-slate-900 mb-1">Fleet Distribution</h4>
          <p className="text-sm text-slate-500 mb-8">Current status of all assets</p>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-3 mt-4">
            {statusData.map((status, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index] }}></div>
                  <span className="text-sm text-slate-600 font-medium">{status.name}</span>
                </div>
                <span className="text-sm font-bold text-slate-900">{status.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity & Maintenance Alarms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Requests */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h4 className="font-bold text-slate-900 uppercase text-xs tracking-widest text-slate-400">Recent Requests</h4>
            <button 
              onClick={() => onSetSection('requests')}
              className="text-blue-600 text-xs font-bold hover:underline"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-50">
            {requests.slice(0, 4).map((req) => (
              <div key={req.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                    <ClipboardCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{req.purpose ?? '—'}</p>
                    <p className="text-xs text-slate-500 capitalize">{String(req.status ?? '').toLowerCase().replace(/_/g, ' ')}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-slate-900">{formatSafeDate(req.createdAt, 'MMM d')}</p>
                  <p className="text-[10px] text-slate-400">#REQ-{req.id}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Maintenance Warnings */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h4 className="font-bold text-slate-900 uppercase text-xs tracking-widest text-slate-400">Urgent Maintenance</h4>
            <button 
                onClick={() => onSetSection('maintenance')}
                className="text-blue-600 text-xs font-bold hover:underline"
            >
              Manage
            </button>
          </div>
          <div className="divide-y divide-slate-50">
            {vehicles.filter(isUrgentMaintenance).slice(0, 4).map((vehicle) => (
              <div key={vehicle.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-500 border border-rose-100">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{vehicle.plateNumber}</p>
                    <p className="text-xs text-rose-500 font-medium">Service due in {(() => {
                      const d = new Date(vehicle.nextMaintenanceDate);
                      if (!isValid(d)) return '—';
                      return Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                    })()} days</p>
                  </div>
                </div>
                <div className="text-right px-3 py-1 bg-rose-50 rounded-lg border border-rose-100">
                  <span className="text-[10px] font-bold text-rose-600 uppercase">Alert</span>
                </div>
              </div>
            ))}
            {vehicles.filter(isUrgentMaintenance).length === 0 && (
                <div className="p-12 text-center">
                    <p className="text-slate-400 text-sm">No urgent maintenance required</p>
                </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
