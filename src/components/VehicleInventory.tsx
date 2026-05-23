import React, { useState } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  MapPin, 
  Calendar,
  Tractor,
  Tag,
  Hash,
  Car,
  Wrench
} from 'lucide-react';
import { Vehicle, User, VehicleStatus } from '../types';
import { cn } from '../lib/utils';
import { format, addMonths } from 'date-fns';
import { api } from '../services/api';
import { motion } from 'motion/react';

interface VehicleInventoryProps {
  user: User;
  vehicles: Vehicle[];
  setVehicles: React.Dispatch<React.SetStateAction<Vehicle[]>>;
}

export default function VehicleInventory({ user, vehicles, setVehicles }: VehicleInventoryProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [filter, setFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [newVehicle, setNewVehicle] = useState({
    plateNumber: '',
    model: '',
    type: 'Hilux' as any,
    currentKilometers: 0,
    assignedDriverId: '',
    driverPhone: '',
    region: '',
    usageType: 'DYNAMIC' as any
  });

  const statusColors: Record<VehicleStatus, string> = {
    IDLE: 'bg-emerald-100 text-emerald-700 ring-emerald-500/20',
    ASSIGNED: 'bg-blue-100 text-blue-700 ring-blue-500/20',
    MAINTENANCE_DUE: 'bg-amber-100 text-amber-700 ring-amber-500/20',
    UNDER_MAINTENANCE: 'bg-rose-100 text-rose-700 ring-rose-500/20',
    PENDING_RENEWAL: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  };

  const filteredVehicles = vehicles.filter(v => {
    const matchesFilter = filter === 'ALL' || v.status === filter;
    const matchesSearch =
      (v.plateNumber || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (v.model || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleCreateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Partial<Vehicle> = {
        ...newVehicle,
        status: 'IDLE',
        garageDate: new Date().toISOString(),
        nextMaintenanceDate: addMonths(new Date(), 6).toISOString(),
      };
      const created = await api.createVehicle(payload);
      if (!created) {
        alert("Failed to register vehicle");
        return;
      }
      setVehicles([...vehicles, created]);
      setIsAdding(false);
      setNewVehicle({ plateNumber: '', model: '', type: 'Hilux', currentKilometers: 0 });
    } catch (err) {
      alert("Failed to register vehicle");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight">Vehicle Fleet</h3>
          <p className="text-sm text-slate-500">Manage all registered organization vehicles.</p>
        </div>
        {user.role === 'CENTRAL_AUTHORITY' && (
          <button 
            onClick={() => setIsAdding(true)}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-sm shadow-blue-200 transition-all active:scale-95"
          >
            <Plus className="w-5 h-5" />
            <span>Register Vehicle</span>
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search by ID, plate or model..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none shadow-sm transition-all"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {['ALL', 'IDLE', 'ASSIGNED', 'MAINTENANCE_DUE', 'UNDER_MAINTENANCE'].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={cn(
                "px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all",
                filter === s 
                  ? "bg-slate-900 text-white shadow-md shadow-slate-200" 
                  : "bg-white text-slate-500 border border-slate-200 hover:bg-slate-50"
              )}
            >
              {s.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Vehicle Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-widest bg-slate-50/50">
                <th className="px-6 py-4">Vehicle</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Driver / Region</th>
                <th className="px-6 py-4">Dashboard (KM)</th>
                <th className="px-6 py-4">Maint. Due</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredVehicles.map((vehicle) => (
                <tr key={vehicle.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-500 group-hover:text-blue-500 transition-colors">
                        <Car className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{vehicle.plateNumber}</p>
                        <p className="text-[10px] text-slate-400 font-medium">{vehicle.model} ({vehicle.usageType || 'DYNAMIC'})</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ring-1 ring-inset",
                      statusColors[vehicle.status]
                    )}>
                      {vehicle.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm font-bold text-slate-900">{vehicle.assignedDriverId || 'Unassigned'}</p>
                    <p className="text-[10px] text-slate-400 font-medium">{vehicle.region || 'Unknown'}</p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-slate-700">
                      <Hash className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-sm font-bold tracking-tight">{vehicle.currentKilometers || 0}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "text-sm font-bold",
                      vehicle.status === 'MAINTENANCE_DUE' ? "text-rose-600" : "text-slate-900"
                    )}>
                      {format(new Date(vehicle.nextMaintenanceDate), 'MMM d, yyyy')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                       <button className="text-[10px] font-bold text-slate-400 hover:text-slate-900 uppercase tracking-widest">Details</button>
                       {user.role === 'CENTRAL_AUTHORITY' && (
                        <button className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-all">
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      
      {filteredVehicles.length === 0 && (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-20 text-center">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <Car className="w-10 h-10 text-slate-300" />
            </div>
            <h4 className="text-xl font-bold text-slate-900 mb-2">No vehicles found</h4>
            <p className="text-slate-500 mb-8">Try adjusting your filters or register a new vehicle.</p>
        </div>
      )}

      {/* Modal for Adding Vehicle */}
      {isAdding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl"
          >
            <div className="p-8 border-b border-slate-100 bg-slate-50/50">
              <h4 className="text-2xl font-bold text-slate-900">Register New Vehicle</h4>
              <p className="text-sm text-slate-500 tracking-tight">Add official fleet assets to the tracking system.</p>
            </div>
            
            <form onSubmit={handleCreateVehicle} className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Plate Number</label>
                  <input 
                    type="text" required 
                    placeholder="e.g. ABC-1234"
                    className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    value={newVehicle.plateNumber}
                    onChange={e => setNewVehicle({...newVehicle, plateNumber: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Make & Model</label>
                  <input 
                    type="text" required 
                    placeholder="e.g. Toyota Hilux"
                    className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    value={newVehicle.model}
                    onChange={e => setNewVehicle({...newVehicle, model: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Current Kilometers</label>
                  <input 
                    type="number" required min="0"
                    placeholder="0"
                    className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    value={newVehicle.currentKilometers}
                    onChange={e => setNewVehicle({...newVehicle, currentKilometers: parseInt(e.target.value) || 0})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Assigned Driver (ID)</label>
                  <input 
                    type="text" 
                    placeholder="Driver Username"
                    className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    value={newVehicle.assignedDriverId}
                    onChange={e => setNewVehicle({...newVehicle, assignedDriverId: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Driver Phone</label>
                  <input 
                    type="text" 
                    placeholder="2519..."
                    className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    value={newVehicle.driverPhone}
                    onChange={e => setNewVehicle({...newVehicle, driverPhone: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Region</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Addis Ababa"
                    className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    value={newVehicle.region}
                    onChange={e => setNewVehicle({...newVehicle, region: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Usage Type</label>
                  <select 
                    className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    value={newVehicle.usageType}
                    onChange={e => setNewVehicle({...newVehicle, usageType: e.target.value as any})}
                  >
                    <option value="DYNAMIC">Dynamic</option>
                    <option value="STATIC">Static</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="flex-1 px-6 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-[2] bg-slate-900 text-white py-3 rounded-xl font-bold hover:bg-slate-800 shadow-lg shadow-slate-200 transition-all active:scale-95"
                >
                  Confirm Registration
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
