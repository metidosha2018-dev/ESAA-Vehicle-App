import React, { useState, useEffect } from 'react';
import { Fuel, CheckCircle, XCircle, Clock, Send, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { api } from '../services/api';
import { FuelRequest, User, Vehicle, FuelRequestStatus } from '../types';
import { downloadFuelRequestSlipPdf } from '../lib/fuelSlipPdf';
import { cn, formatSafeDate } from '../lib/utils';

interface FuelManagerProps {
  user: User;
  vehicles: Vehicle[];
}

export default function FuelManager({ user, vehicles }: FuelManagerProps) {
  const [requests, setRequests] = useState<FuelRequest[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [rejectModalId, setRejectModalId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const [newRequest, setNewRequest] = useState({
    vehicleId: '',
    amountLitres: 0,
    purpose: ''
  });

  const fetchRequests = async () => {
    try {
      const data = await api.getFuelRequests();
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...newRequest,
        driverId: user.id,
      };
      await api.createFuelRequest(payload);
      setIsModalOpen(false);
      setNewRequest({ vehicleId: '', amountLitres: 0, purpose: '' });
      fetchRequests();
    } catch (err) {
      alert("Failed to send fuel request");
    }
  };

  const handleAction = async (id: string, status: FuelRequestStatus, reason?: string) => {
    try {
      await api.updateFuelRequest(id, {
        status,
        ...(reason ? { rejectionReason: reason } : {}),
      });
      setRejectModalId(null);
      setRejectionReason('');
      fetchRequests();
    } catch (err) {
      alert("Action failed");
    }
  };

  const statusConfig: Record<FuelRequestStatus, { label: string, color: string, icon: any }> = {
    PENDING: { label: 'Pending', color: 'bg-amber-100 text-amber-700', icon: Clock },
    APPROVED: { label: 'Approved', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle },
    REJECTED: { label: 'Rejected', color: 'bg-rose-100 text-rose-700', icon: XCircle },
  };

  const canApprove = user.role === 'CENTRAL_AUTHORITY' || user.role === 'VEHICLE_MANAGER';
  const isDriver = user.role === 'DRIVER';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight">Fuel Management</h3>
          <p className="text-sm text-slate-500">Track and authorize fuel allocations for the fleet.</p>
        </div>
        {isDriver && (
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-slate-900 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg hover:bg-slate-800 transition-all flex items-center gap-2"
          >
            <Fuel className="w-5 h-5" />
            <span>Request Fuel</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4">
        {requests.map((req) => {
          const vehicle = vehicles.find(v => v.id === req.vehicleId);
          const config = statusConfig[req.status] ?? statusConfig.PENDING;
          
          return (
            <motion.div 
              layout
              key={req.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 hover:shadow-md transition-all group"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 group-hover:text-amber-500 transition-colors">
                    <Fuel className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-black text-slate-900">{vehicle?.plateNumber || 'Unknown Vehicle'}</span>
                      <span className={cn(
                        "px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider",
                        config.color
                      )}>{config.label}</span>
                    </div>
                    <p className="text-sm text-slate-600 font-medium">{req.purpose}</p>
                    <div className="flex items-center gap-3 mt-2">
                       <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                         <Clock className="w-3.5 h-3.5" />
                         {formatSafeDate(req.createdAt, 'MMM d, HH:mm')}
                       </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6">
                  <div className="text-center lg:text-right">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Amount Litres</p>
                    <p className="text-xl font-black text-slate-900">{req.amountLitres} L</p>
                  </div>

                  {req.status === 'APPROVED' && isDriver && req.driverId === user.id && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadFuelRequestSlipPdf({
                          request: req,
                          generatedAtIso: new Date().toISOString(),
                        })
                      }
                      className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-800 shadow-sm transition-all"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download slip (PDF)</span>
                    </button>
                  )}

                  {req.status === 'PENDING' && canApprove && (
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => handleAction(req.id, 'APPROVED')}
                        className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-emerald-700 shadow-sm transition-all flex items-center gap-2"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>Approve</span>
                      </button>
                      <button 
                        onClick={() => setRejectModalId(req.id)}
                        className="bg-rose-50 text-rose-600 px-4 py-2 rounded-xl text-xs font-bold hover:bg-rose-100 transition-all flex items-center gap-2"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Reject</span>
                      </button>
                    </div>
                  )}

                  {req.status === 'REJECTED' && req.rejectionReason && (
                    <div className="bg-rose-50 border border-rose-100 p-3 rounded-xl max-w-xs">
                      <p className="text-[10px] font-bold text-rose-400 uppercase mb-1">Reason</p>
                      <p className="text-xs text-rose-700 font-medium">{req.rejectionReason}</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}

        {requests.length === 0 && !isLoading && (
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
            <Fuel className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h4 className="text-lg font-bold text-slate-900 mb-1">No Fuel Requests</h4>
            <p className="text-slate-500">Current fuel replenishment logs are empty.</p>
          </div>
        )}
      </div>

      {/* Driver Request Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
          >
            <div className="p-8 border-b border-slate-100 bg-slate-50/50">
              <h4 className="text-2xl font-bold text-slate-900">New Fuel Request</h4>
              <p className="text-sm text-slate-500">Submit a request for fuel replenishment.</p>
            </div>
            
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Select Vehicle</label>
                  <select 
                    required
                    className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold"
                    value={newRequest.vehicleId}
                    onChange={e => setNewRequest({...newRequest, vehicleId: e.target.value})}
                  >
                    <option value="">Choose a vehicle...</option>
                    {vehicles.map(v => (
                      <option key={v.id} value={v.id}>{v.plateNumber} ({v.model})</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Litres Needed</label>
                  <input 
                    type="number" required min="1"
                    className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold"
                    value={newRequest.amountLitres}
                    onChange={e => setNewRequest({...newRequest, amountLitres: parseInt(e.target.value) || 0})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Purpose / Justification</label>
                  <textarea 
                    required
                    className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold min-h-[100px]"
                    placeholder="Describe why fuel is needed (e.g. Field mission to Addis)"
                    value={newRequest.purpose}
                    onChange={e => setNewRequest({...newRequest, purpose: e.target.value})}
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 rounded-xl font-bold text-slate-400 hover:bg-slate-100"
                >Cancel</button>
                <button 
                   type="submit"
                   className="flex-[2] bg-slate-900 text-white py-3 rounded-xl font-bold hover:bg-slate-800 shadow-lg shadow-slate-200 flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Submit Request</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-sm p-8 shadow-2xl">
             <h4 className="text-xl font-bold text-slate-900 mb-2">Reject Fuel Request</h4>
             <p className="text-sm text-slate-500 mb-6">Explain why this request is being denied.</p>
             
             <textarea 
                required
                className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold min-h-[100px] mb-6"
                placeholder="Required rejection reason..."
                value={rejectionReason}
                onChange={e => setRejectionReason(e.target.value)}
             />
             
             <div className="flex gap-3">
                <button 
                  onClick={() => setRejectModalId(null)}
                  className="flex-1 py-3 font-bold text-slate-400 hover:bg-slate-100 rounded-xl"
                >Cancel</button>
                <button 
                  disabled={!rejectionReason.trim()}
                  onClick={() => handleAction(rejectModalId, 'REJECTED', rejectionReason)}
                  className="flex-1 bg-rose-600 text-white font-bold py-3 rounded-xl hover:bg-rose-700 disabled:opacity-50"
                >Confirm Reject</button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
}
