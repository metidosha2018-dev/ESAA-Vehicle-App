import React, { useState } from 'react';
import { 
  Plus, 
  Search, 
  ClipboardList, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Calendar,
  AlertCircle,
  Timer,
  UserPlus,
  Car,
  Printer,
  ShieldCheck,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { VehicleRequest, User, Vehicle, RequestStatus } from '../types';
import { cn, formatSafeDate } from '../lib/utils';
import { 
  format, 
  differenceInDays, 
  addMonths, 
  parseISO, 
  isValid
} from 'date-fns';
import { api } from '../services/api';
import { downloadVehicleRequestAuthorizationPdf } from '../lib/vehicleRequestPdf';

interface RequestsListProps {
  user: User;
  requests: VehicleRequest[];
  setRequests: React.Dispatch<React.SetStateAction<VehicleRequest[]>>;
  vehicles: Vehicle[];
  setVehicles: React.Dispatch<React.SetStateAction<Vehicle[]>>;
}

export default function RequestsList({ user, requests, setRequests, vehicles, setVehicles }: RequestsListProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('ALL');
  const [selectedRequestForPrint, setSelectedRequestForPrint] = useState<VehicleRequest | null>(null);
  const [vmVehiclePick, setVmVehiclePick] = useState<Record<string, string>>({});
  
  const [newRequest, setNewRequest] = useState({
    purpose: '',
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(addMonths(new Date(), 1), 'yyyy-MM-dd'),
    location: '',
    task: '',
    startKilometers: 0
  });

  const start = parseISO(newRequest.startDate);
  const end = parseISO(newRequest.endDate);
  const duration = isValid(start) && isValid(end) ? differenceInDays(end, start) : NaN;
  const isDurationValid = duration > 0 && duration <= 31;

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDurationValid) return;

    try {
      const reqData = {
        directorateId: user.directorateId || 'd1',
        purpose: newRequest.purpose,
        startDate: newRequest.startDate,
        endDate: newRequest.endDate,
        durationInDays: duration,
        status: 'PENDING' as const,
        requestedBy: user.id,
        location: newRequest.location,
        task: newRequest.task,
        startKilometers: newRequest.startKilometers
      };
      const savedReq = await api.createRequest(reqData);
      if (!savedReq) {
        alert("Failed to submit request");
        return;
      }
      setRequests([savedReq, ...requests]);
      setIsModalOpen(false);
      setNewRequest({
        purpose: '',
        startDate: format(new Date(), 'yyyy-MM-dd'),
        endDate: format(addMonths(new Date(), 1), 'yyyy-MM-dd'),
        location: '',
        task: ''
      });
    } catch (err) {
      alert("Failed to submit request");
    }
  };

  const filteredRequests = requests.filter(r => {
    if (
      user.role === 'CENTRAL_AUTHORITY' ||
      user.role === 'VEHICLE_MANAGER' ||
      user.role === 'DIRECTORATE' ||
      user.role === 'DEPUTY_G_DIRECTOR' ||
      user.role === 'G_DIRECTOR'
    )
      return true;
    if (user.role === 'TEAM_LEADER') return r.requestedBy === user.id || r.teamLeaderId === user.id;
    return r.assignedTo === user.id || r.requestedBy === user.id;
  }).filter(r => activeTab === 'ALL' || r.status === activeTab);

  const directorMatchesRequest = (r: VehicleRequest) =>
    r.workflowKind === 'TL_DIRECTOR_VM' &&
    !!user.department &&
    !!user.region &&
    user.department === r.teamLeaderDepartment &&
    user.region === r.teamLeaderRegion;

  const statusMap: Record<RequestStatus, { label: string, color: string, icon: any }> = {
    PENDING: { label: 'Awaiting approval', color: 'bg-amber-100 text-amber-700', icon: Clock },
    APPROVED_BY_DIRECTOR: { label: 'Awaiting vehicle manager', color: 'bg-violet-100 text-violet-800', icon: UserPlus },
    APPROVED_BY_MANAGEMENT: { label: 'Awaiting vehicle assignment', color: 'bg-blue-100 text-blue-700', icon: UserPlus },
    APPROVED_BY_DIRECTORATE: { label: 'Active assignment', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 },
    REJECTED: { label: 'Rejected', color: 'bg-rose-100 text-rose-700', icon: XCircle },
    EXPIRED: { label: 'Expired', color: 'bg-slate-100 text-slate-500', icon: Timer },
    COMPLETED: { label: 'Completed', color: 'bg-indigo-100 text-indigo-700', icon: CheckCircle2 },
  };

  const handlePrint = (req: VehicleRequest) => {
    setSelectedRequestForPrint(req);
    // Use a small timeout to ensure the print-only component is rendered before printing
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const handleStatusUpdate = async (req: VehicleRequest, newStatus: RequestStatus, extraData: Partial<VehicleRequest> = {}) => {
    try {
      const updated = await api.updateRequest(req.id!, { ...req, status: newStatus, ...extraData });
      if (!updated) {
        alert("Failed to update status");
        return;
      }
      setRequests(requests.map(r => r.id === req.id ? updated : r));
    } catch (err) {
      alert("Action not allowed or server error. Check department/region for director approval.");
    }
  };

  const canDownloadVehicleDoc = (req: VehicleRequest) => {
    const mgrRoles: User['role'][] = ['CENTRAL_AUTHORITY', 'VEHICLE_MANAGER'];
    const privileged: User['role'][] = [
      ...mgrRoles,
      'DIRECTORATE',
      'TEAM_LEADER',
      'DEPUTY_G_DIRECTOR',
      'G_DIRECTOR',
    ];
    if (req.status === 'APPROVED_BY_DIRECTORATE' || req.status === 'COMPLETED') {
      return (
        privileged.includes(user.role) ||
        req.requestedBy === user.id ||
        req.teamLeaderId === user.id ||
        req.assignedTo === user.id
      );
    }
    if (req.status === 'REJECTED') {
      const isTL =
        user.role === 'TEAM_LEADER' &&
        (req.teamLeaderId === user.id || req.requestedBy === user.id);
      const isDir = user.role === 'DIRECTORATE' && directorMatchesRequest(req);
      const isVM = mgrRoles.includes(user.role);
      return isTL || isDir || isVM;
    }
    return false;
  };

  const handleDownloadPdf = (req: VehicleRequest) => {
    const vehicle = vehicles.find(v => v.id === req.vehicleId);
    const variant = req.status === 'REJECTED' ? 'rejected' : 'approved';
    downloadVehicleRequestAuthorizationPdf({
      request: req,
      vehicle,
      requesterName: req.requesterDisplayName || '—',
      teamLeaderName: req.teamLeaderDisplayName || req.requesterDisplayName || '—',
      driverName: req.assignedDriverName || '—',
      directorName: req.directorApprovedByName,
      vehicleManagerName: req.vehicleManagerName,
      generatedAtIso: new Date().toISOString(),
      variant,
    });
  };

  return (
    <div className="space-y-6">
      <div className="print-only fixed inset-0 z-[9999] bg-white p-12 overflow-y-auto">
        {selectedRequestForPrint && (
          <div className="print-container border-2 border-slate-900 p-8 space-y-8 rounded-none">
            {/* Header */}
            <div className="flex justify-between items-start border-b-2 border-slate-900 pb-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-slate-900 flex items-center justify-center">
                  <Car className="w-10 h-10 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-black uppercase text-slate-900">ESAA VMS DOCUMENT</h1>
                  <p className="text-sm font-bold text-slate-500">Official Vehicle Authorization & Assignment</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold text-slate-400 uppercase">Document ID</p>
                <p className="text-lg font-black text-slate-900">#{selectedRequestForPrint.id?.toUpperCase()}</p>
                <p className="text-[10px] font-bold text-slate-400 mt-1 italic">Generated on {format(new Date(), 'yyyy-MM-dd HH:mm:ss')}</p>
              </div>
            </div>

            {/* Content */}
            <div className="grid grid-cols-2 gap-8">
              <div className="space-y-4">
                <section>
                  <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Request Purpose</h5>
                  <p className="text-sm font-bold text-slate-900 border-l-4 border-slate-900 pl-4 py-2 bg-slate-50">
                    {selectedRequestForPrint.purpose}
                  </p>
                </section>
                
                <div className="grid grid-cols-2 gap-4">
                  <section>
                    <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Directorate</h5>
                    <p className="text-sm font-bold text-slate-900">Directorate {selectedRequestForPrint.directorateId}</p>
                  </section>
                  <section>
                    <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Duration</h5>
                    <p className="text-sm font-bold text-slate-900">{selectedRequestForPrint.durationInDays} Calendar Days</p>
                  </section>
                </div>

                <section>
                  <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Period of Usage</h5>
                  <p className="text-sm font-bold text-slate-900">
                    {formatSafeDate(selectedRequestForPrint.startDate, 'MMMM dd, yyyy')} — {formatSafeDate(selectedRequestForPrint.endDate, 'MMMM dd, yyyy')}
                  </p>
                </section>
              </div>

              <div className="space-y-4">
                <section className="bg-slate-900 text-white p-4">
                  <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Assigned Vehicle</h5>
                  {selectedRequestForPrint.vehicleId ? (
                    <div className="space-y-1">
                      <p className="text-xl font-black">{vehicles.find(v => v.id === selectedRequestForPrint.vehicleId)?.plateNumber}</p>
                      <p className="text-xs text-blue-400 font-bold">{vehicles.find(v => v.id === selectedRequestForPrint.vehicleId)?.model}</p>
                    </div>
                  ) : (
                    <p className="text-sm font-bold italic opacity-50">PENDING ASSIGNMENT</p>
                  )}
                </section>

                <section>
                  <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Auth Space</h5>
                  <div className="border border-dashed border-slate-300 rounded-lg p-6 flex items-center justify-center flex-col gap-2">
                    <ShieldCheck className="w-8 h-8 text-slate-300" />
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Seal / QR Area</p>
                  </div>
                </section>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200 text-xs">
              <div>
                <p className="text-[10px] font-black uppercase text-slate-400">Director approval</p>
                <p className="font-bold">{selectedRequestForPrint.directorApprovedByName || '—'}</p>
                <p className="text-slate-500">{selectedRequestForPrint.directorApprovedAt ? formatSafeDate(selectedRequestForPrint.directorApprovedAt, 'MMM d, yyyy HH:mm') : ''}</p>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase text-slate-400">Vehicle manager</p>
                <p className="font-bold">{selectedRequestForPrint.vehicleManagerName || '—'}</p>
                <p className="text-slate-500">{selectedRequestForPrint.vehicleManagerApprovedAt ? formatSafeDate(selectedRequestForPrint.vehicleManagerApprovedAt, 'MMM d, yyyy HH:mm') : ''}</p>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-8 border-t-2 border-slate-900 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                 <div className="border-b border-slate-900 pb-1">
                    <p className="text-[10px] font-black uppercase text-slate-400">Requester</p>
                 </div>
                 <p className="text-xs font-bold">{selectedRequestForPrint.requesterDisplayName || '—'}</p>
              </div>
              <div className="space-y-2">
                 <div className="border-b border-slate-900 pb-1">
                    <p className="text-[10px] font-black uppercase text-slate-400">Team leader</p>
                 </div>
                 <p className="text-xs font-bold">{selectedRequestForPrint.teamLeaderDisplayName || selectedRequestForPrint.requesterDisplayName || '—'}</p>
              </div>
              <div className="space-y-2">
                 <div className="border-b border-slate-900 pb-1">
                    <p className="text-[10px] font-black uppercase text-slate-400">Driver</p>
                 </div>
                 <p className="text-xs font-bold">{selectedRequestForPrint.assignedDriverName || '—'}</p>
              </div>
            </div>

            <div className="text-[8px] font-bold text-center text-slate-400 pt-4 uppercase tracking-[0.2em]">
              ESAA VMS — retain for audit. Signatures may be wet ink or approved digital equivalents.
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight">Vehicle Requests</h3>
          <p className="text-sm text-slate-500">Track and manage vehicle allocations across directorates.</p>
        </div>
        {(user.role === 'DIRECTORATE' || user.role === 'TEAM_LEADER' || user.role === 'CENTRAL_AUTHORITY' || user.role === 'VEHICLE_MANAGER') && (
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-sm shadow-blue-200 transition-all active:scale-95"
          >
            <Plus className="w-5 h-5" />
            <span>New Request</span>
          </button>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 border-b border-slate-200">
        {['ALL', 'PENDING', 'APPROVED_BY_DIRECTOR', 'APPROVED_BY_MANAGEMENT', 'APPROVED_BY_DIRECTORATE', 'REJECTED'].map((t) => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className={cn(
              "px-4 py-2 text-sm font-bold transition-all border-b-2",
              activeTab === t 
                ? "border-blue-600 text-blue-600" 
                : "border-transparent text-slate-500 hover:text-slate-700 font-sans"
            )}
          >
            {t.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filteredRequests.map((req) => {
          const status = statusMap[req.status] ?? statusMap.PENDING;
          const StatusIcon = status.icon;
          const vehicle = vehicles.find(v => v.id === req.vehicleId);

          return (
            <div key={req.id} className="bg-white rounded-2xl border border-slate-200 p-6 hover:border-blue-300 transition-all group shadow-sm">
              <div className="flex flex-col lg:flex-row gap-6">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={cn("flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest", status.color)}>
                      <StatusIcon className="w-3 h-3" />
                      {status.label}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">#REQ-{req.id}</span>
                  </div>
                  <h4 className="text-lg font-bold text-slate-900 mb-1">{req.purpose}</h4>
                  <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-500">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{formatSafeDate(req.startDate, 'MMM d')} - {formatSafeDate(req.endDate, 'MMM d, yyyy')}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5" />
                      <span>{req.durationInDays} days</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4 border-t lg:border-t-0 lg:border-l border-slate-100 lg:pl-6 pt-4 lg:pt-0 no-print">
                  {req.vehicleId && (
                    <div className="bg-slate-50 px-4 py-2 rounded-xl flex items-center gap-3 min-w-[200px]">
                      <Car className="w-5 h-5 text-slate-400" />
                      <div>
                        <p className="text-[10px] uppercase font-bold text-slate-400">Vehicle</p>
                        <p className="text-sm font-bold text-slate-900">{vehicle?.plateNumber || 'TBD'}</p>
                      </div>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Team-leader chain: director approve / reject (same dept + region as TL on request) */}
                    {user.role === 'DIRECTORATE' &&
                      req.workflowKind === 'TL_DIRECTOR_VM' &&
                      req.status === 'PENDING' &&
                      directorMatchesRequest(req) && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(req, 'APPROVED_BY_DIRECTOR')}
                            className="bg-violet-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-violet-700 shadow-sm transition-all"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(req, 'REJECTED')}
                            className="bg-rose-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-rose-700 shadow-sm transition-all"
                          >
                            Reject
                          </button>
                        </>
                      )}

                    {/* Standard: vehicle manager first approves */}
                    {(user.role === 'CENTRAL_AUTHORITY' || user.role === 'VEHICLE_MANAGER') &&
                      req.status === 'PENDING' &&
                      req.workflowKind !== 'TL_DIRECTOR_VM' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(req, 'APPROVED_BY_MANAGEMENT')}
                            className="bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-700 shadow-sm transition-all"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(req, 'REJECTED')}
                            className="bg-slate-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-700 shadow-sm transition-all"
                          >
                            Reject
                          </button>
                        </>
                      )}

                    {/* Vehicle manager after director (TL chain): pick vehicle + approve or reject */}
                    {(user.role === 'CENTRAL_AUTHORITY' || user.role === 'VEHICLE_MANAGER') &&
                      req.workflowKind === 'TL_DIRECTOR_VM' &&
                      req.status === 'APPROVED_BY_DIRECTOR' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-[10px] font-bold outline-none min-w-[140px]"
                            value={vmVehiclePick[req.id] || ''}
                            onChange={(e) =>
                              setVmVehiclePick((p) => ({ ...p, [req.id]: e.target.value }))
                            }
                          >
                            <option value="">Select vehicle</option>
                            {vehicles.filter((v) => v.status === 'IDLE').map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.plateNumber}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={!vmVehiclePick[req.id]}
                            onClick={() => {
                              const vId = vmVehiclePick[req.id];
                              if (!vId) return;
                              const v = vehicles.find((x) => x.id === vId);
                              handleStatusUpdate(req, 'APPROVED_BY_DIRECTORATE', {
                                vehicleId: vId,
                                assignedTo: v?.assignedDriverId,
                              });
                            }}
                            className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-emerald-700 shadow-sm transition-all disabled:opacity-40"
                          >
                            Approve & assign
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(req, 'REJECTED')}
                            className="bg-rose-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-rose-700 shadow-sm transition-all"
                          >
                            Reject
                          </button>
                        </div>
                      )}

                    {/* Standard flow: assign IDLE vehicle after management approval */}
                    {(user.role === 'DIRECTORATE' || user.role === 'TEAM_LEADER' || user.role === 'CENTRAL_AUTHORITY' || user.role === 'VEHICLE_MANAGER') &&
                      req.workflowKind !== 'TL_DIRECTOR_VM' &&
                      req.status === 'APPROVED_BY_MANAGEMENT' &&
                      !req.vehicleId && (
                        <div className="flex items-center gap-2">
                          <select
                            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-[10px] font-bold outline-none"
                            defaultValue=""
                            onChange={(e) => {
                              const vId = e.target.value;
                              if (!vId) return;
                              const v = vehicles.find((x) => x.id === vId);
                              handleStatusUpdate(req, 'APPROVED_BY_DIRECTORATE', {
                                vehicleId: vId,
                                assignedTo: v?.assignedDriverId,
                              });
                            }}
                          >
                            <option value="">Assign vehicle</option>
                            {vehicles.filter((v) => v.status === 'IDLE').map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.plateNumber}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                    {((req.status === 'APPROVED_BY_DIRECTORATE' || req.status === 'COMPLETED') ||
                      (req.status === 'REJECTED' && canDownloadVehicleDoc(req))) && (
                      <div className="flex items-center gap-1 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handlePrint(req)}
                          className="p-3 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all border-none bg-transparent"
                          title="Print slip"
                        >
                          <Printer className="w-5 h-5" />
                        </button>
                        {canDownloadVehicleDoc(req) && (
                          <button
                            type="button"
                            onClick={() => handleDownloadPdf(req)}
                            className="flex items-center gap-2 text-blue-600 font-bold text-xs px-3 py-2 hover:bg-blue-50 rounded-lg transition-all border-none bg-transparent"
                            title="Download PDF"
                          >
                            <Download className="w-4 h-4" />
                            <span>PDF</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden"
          >
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h4 className="text-2xl font-bold text-slate-900">New Request</h4>
                <p className="text-slate-500 text-sm">Policy limit: 1 month max.</p>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400"
              >
                <XCircle className="w-6 h-6 border-none bg-transparent" />
              </button>
            </div>

            <form onSubmit={handleSubmitRequest} className="p-8 space-y-6 font-sans">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2 col-span-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Purpose</label>
                  <textarea 
                    required
                    value={newRequest.purpose}
                    onChange={e => setNewRequest({...newRequest, purpose: e.target.value})}
                    className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none h-24"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Start</label>
                  <input type="date" required value={newRequest.startDate} onChange={e => setNewRequest({...newRequest, startDate: e.target.value})} className="w-full bg-slate-50 border-none rounded-xl p-3 text-sm" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">End</label>
                  <input type="date" required value={newRequest.endDate} onChange={e => setNewRequest({...newRequest, endDate: e.target.value})} className="w-full bg-slate-50 border-none rounded-xl p-3 text-sm" />
                </div>
                <div className="space-y-2 col-span-2 md:col-span-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Dashboard Kilometers</label>
                  <input 
                    type="number" 
                    required 
                    min="0"
                    placeholder="Enter current KM"
                    value={newRequest.startKilometers} 
                    onChange={e => setNewRequest({...newRequest, startKilometers: parseInt(e.target.value) || 0})} 
                    className="w-full bg-slate-50 border-none rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-blue-500" 
                  />
                </div>
              </div>

              <div className={cn(
                "p-4 rounded-2xl flex items-center justify-between",
                isDurationValid ? "bg-blue-50 border border-blue-100" : "bg-rose-50 border border-rose-100"
              )}>
                <p className={cn("text-sm font-bold", isDurationValid ? "text-blue-900" : "text-rose-900")}>
                  Duration: {duration} days {isDurationValid ? "(Valid)" : "(Exceeds 1 month)"}
                </p>
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button type="submit" disabled={!isDurationValid} className="px-8 py-2.5 rounded-xl bg-blue-600 text-white font-bold disabled:opacity-50">
                  Submit
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
