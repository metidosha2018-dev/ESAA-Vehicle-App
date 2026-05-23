import React, { useState } from 'react';
import { 
  PieChart as PieChartIcon, 
  ArrowDownToLine, 
  Filter,
  Users,
  Car,
  Clock,
  CheckCircle,
  Fuel,
  MapPin
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { Vehicle, VehicleRequest } from '../types';
import { format, subDays, subMonths, isAfter, parseISO, isValid } from 'date-fns';
import { cn, formatSafeDate } from '../lib/utils';

interface ReportsViewProps {
  vehicles: Vehicle[];
  requests: VehicleRequest[];
}

type TimeFrame = '7D' | '30D' | '12M' | 'ALL';

export default function ReportsView({ vehicles, requests }: ReportsViewProps) {
  const [timeFrame, setTimeFrame] = useState<TimeFrame>('ALL');

  const filteredRequests = requests.filter(req => {
    if (!req.createdAt) return timeFrame === 'ALL';
    const createdAt = parseISO(req.createdAt);
    if (!isValid(createdAt)) return timeFrame === 'ALL';
    if (timeFrame === '7D') return isAfter(createdAt, subDays(new Date(), 7));
    if (timeFrame === '30D') return isAfter(createdAt, subDays(new Date(), 30));
    if (timeFrame === '12M') return isAfter(createdAt, subMonths(new Date(), 12));
    return true;
  });

  // Dynamically group by directorateId
  const directorateGroups = filteredRequests.reduce((acc: any, req) => {
    const id = req.directorateId || 'Unknown';
    acc[id] = (acc[id] || 0) + 1;
    return acc;
  }, {});

  const directorateData = Object.entries(directorateGroups).map(([name, count]) => ({
    name: name.startsWith('d') ? `Directorate ${name.slice(1)}` : name,
    requests: count
  }));

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6'];

  const totalKilometers = filteredRequests.reduce((sum, r) => sum + ((r.endKilometers || r.startKilometers || 0) - (r.startKilometers || 0)), 0);
  const totalFuel = filteredRequests.reduce((sum, r) => sum + (r.fuelLitresUsed || 0), 0);

  const stats = [
    { label: 'Fleet Deployments', value: filteredRequests.length, icon: Users, color: 'blue' },
    { label: 'Total Distance', value: `${totalKilometers} km`, icon: MapPin, color: 'emerald' },
    { label: 'Fuel Consumed', value: `${totalFuel} Litres`, icon: Fuel, color: 'amber' },
    { label: 'Operating Capacity', value: '88%', icon: CheckCircle, color: 'indigo' },
  ];

  const handleDownload = () => {
    const headers = ['Date', 'Vehicle', 'Purpose', 'Distance (km)', 'Fuel (L)', 'Efficiency'];
    const rows = filteredRequests.map(req => {
      const vehicle = vehicles.find(v => v.id === req.vehicleId);
      const distance = (req.endKilometers || req.startKilometers || 0) - (req.startKilometers || 0);
      const efficiency = req.fuelLitresUsed && distance > 0 ? (distance / req.fuelLitresUsed).toFixed(2) : 'N/A';
      return [
        req.startDate,
        vehicle?.plateNumber || 'N/A',
        String(req.purpose ?? '').replace(/,/g, ' '),
        distance,
        req.fuelLitresUsed || 0,
        efficiency
      ];
    });

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `ESAA_VMS_Report_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight">System Intelligence</h3>
          <p className="text-sm text-slate-500">Comprehensive analytics for organizational transit.</p>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-xl">
          {(['7D', '30D', '12M', 'ALL'] as TimeFrame[]).map(tf => (
            <button
              key={tf}
              onClick={() => setTimeFrame(tf)}
              className={cn(
                "px-4 py-2 rounded-lg text-xs font-bold transition-all",
                timeFrame === tf ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
              )}
            >
              {tf === '7D' ? '7 Days' : tf === '30D' ? '30 Days' : tf === '12M' ? '12 Months' : 'All Time'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((s, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
            <div className="p-2 rounded-lg w-fit mb-4 bg-slate-50 text-slate-600">
              <s.icon className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">{s.label}</p>
            <h4 className="text-2xl font-bold text-slate-900">{s.value}</h4>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
          <h4 className="text-lg font-bold text-slate-900 mb-6">Distribution by Unit</h4>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={directorateData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="requests"
                >
                  {directorateData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
          <h4 className="text-lg font-bold text-slate-900 mb-6">Resource Allocation Load</h4>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={[
                { name: 'Week 1', active: 65, idle: 35 },
                { name: 'Week 2', active: 72, idle: 28 },
                { name: 'Week 3', active: 85, idle: 15 },
                { name: 'Week 4', active: 55, idle: 45 },
              ]}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Area type="monotone" dataKey="active" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.1} />
                <Area type="monotone" dataKey="idle" stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.05} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h4 className="font-bold text-slate-900 text-sm uppercase tracking-widest">Usage Details & Fuel Logs</h4>
            <button 
              onClick={handleDownload}
              className="flex items-center gap-2 text-blue-600 font-bold text-xs hover:underline decoration-2"
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              Download Report
            </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
              <thead>
                  <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-widest">
                      <th className="px-6 py-4 font-black">Period / Vehicle</th>
                      <th className="px-6 py-4 font-black">Requestor</th>
                      <th className="px-6 py-4 font-black">Kilometers</th>
                      <th className="px-6 py-4 font-black">Fuel Used</th>
                      <th className="px-6 py-4 text-right font-black">Efficiency</th>
                  </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                  {filteredRequests.map((req) => {
                      const vehicle = vehicles.find(v => v.id === req.vehicleId);
                      const distance = (req.endKilometers || req.startKilometers || 0) - (req.startKilometers || 0);
                      const efficiency = req.fuelLitresUsed && distance > 0 ? (distance / req.fuelLitresUsed).toFixed(1) : 'N/A';
                      const purposePreview = String(req.purpose ?? '');

                      return (
                          <tr key={req.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500">
                                          <Car className="w-5 h-5" />
                                      </div>
                                      <div>
                                          <p className="text-sm font-bold text-slate-900">{vehicle?.plateNumber || 'Pending'}</p>
                                          <p className="text-[10px] text-slate-400">{formatSafeDate(req.startDate, 'MMM dd')} - {formatSafeDate(req.endDate, 'MMM dd')}</p>
                                      </div>
                                  </div>
                              </td>
                              <td className="px-6 py-4">
                                  <p className="text-sm font-medium text-slate-700">{(purposePreview.length > 30 ? `${purposePreview.slice(0, 30)}…` : purposePreview) || '—'}</p>
                              </td>
                              <td className="px-6 py-4">
                                  <p className="text-sm font-black text-slate-900">{distance} km</p>
                                  <p className="text-[10px] text-slate-400">Range: {req.startKilometers} - {req.endKilometers || '?'}</p>
                              </td>
                              <td className="px-6 py-4">
                                  <div className="flex items-center gap-1 text-slate-900">
                                      <Fuel className="w-3.5 h-3.5 text-amber-500" />
                                      <span className="text-sm font-bold">{req.fuelLitresUsed || 0} L</span>
                                  </div>
                              </td>
                              <td className="px-6 py-4 text-right">
                                  <span className={cn(
                                      "text-[10px] font-bold px-2 py-1 rounded uppercase",
                                      efficiency !== 'N/A' ? "bg-emerald-50 text-emerald-600" : "bg-slate-50 text-slate-400"
                                  )}>
                                      {efficiency !== 'N/A' ? `${efficiency} km/l` : 'Pending'}
                                  </span>
                              </td>
                          </tr>
                      );
                  })}
                  {filteredRequests.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-400 font-medium">No records found for the selected timeframe.</td>
                    </tr>
                  )}
              </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
