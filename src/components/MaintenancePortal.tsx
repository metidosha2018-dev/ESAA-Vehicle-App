import React from "react";
import {
  Wrench,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  History,
  ArrowRight,
  ShieldCheck,
  Clock,
  Car,
} from "lucide-react";
import { Vehicle, User } from "../types";
import { cn, formatSafeDate } from "../lib/utils";
import { downloadGarageMaintenanceApprovalSlipPdf } from "../lib/garageMaintenancePdf";
import { isAfter, subDays, isValid } from "date-fns";

interface MaintenancePortalProps {
  user: User;
  vehicles: Vehicle[];
  setVehicles: React.Dispatch<React.SetStateAction<Vehicle[]>>;
}

export default function MaintenancePortal({
  user,
  vehicles,
  setVehicles,
}: MaintenancePortalProps) {
  const canManageGarage =
    user.role === "CENTRAL_AUTHORITY" || user.role === "VEHICLE_MANAGER";
  const urgentVehicles = vehicles.filter((v) => {
    if (v.status === "MAINTENANCE_DUE") return true;
    const d = new Date(v.nextMaintenanceDate);
    return isValid(d) && isAfter(new Date(), subDays(d, 7));
  });

  const underMaintenance = vehicles.filter(
    (v) => v.status === "UNDER_MAINTENANCE",
  );

  const handleStartService = (vehicleId: string) => {
    setVehicles((prev) =>
      prev.map((v) =>
        v.id === vehicleId ? { ...v, status: "UNDER_MAINTENANCE" as const } : v,
      ),
    );
  };

  const handleCompleteService = (vehicleId: string) => {
    setVehicles((prev) =>
      prev.map((v) => {
        if (v.id === vehicleId) {
          const nextDate = new Date();
          nextDate.setMonth(nextDate.getMonth() + 6); // Add 6 months for next service
          return {
            ...v,
            status: "IDLE" as const,
            garageDate: new Date().toISOString(),
            nextMaintenanceDate: nextDate.toISOString(),
          };
        }
        return v;
      }),
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight">
            Maintenance Portal
          </h3>
          <p className="text-sm text-slate-500">
            Monitor garage scheduling and maintenance alarms.
          </p>
        </div>
        <div className="flex gap-4">
          <div className="bg-rose-50 border border-rose-100 px-4 py-2 rounded-xl flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-500" />
            <div>
              <p className="text-xs font-bold text-rose-400 uppercase">
                Urgent
              </p>
              <p className="text-lg font-bold text-rose-600">
                {urgentVehicles.length}
              </p>
            </div>
          </div>
          <div className="bg-blue-50 border border-blue-100 px-4 py-2 rounded-xl flex items-center gap-3">
            <Clock className="w-5 h-5 text-blue-500" />
            <div>
              <p className="text-xs font-bold text-blue-400 uppercase">
                In Garage
              </p>
              <p className="text-lg font-bold text-blue-600">
                {underMaintenance.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Urgent Maintenance List */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <h4 className="font-bold text-slate-900 uppercase text-xs tracking-widest flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500" /> Maintenance
              Alarms
            </h4>
            <span className="text-[10px] bg-rose-100 text-rose-600 px-2 py-1 rounded-full font-black uppercase">
              Critical
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {urgentVehicles.map((vehicle) => (
              <div
                key={vehicle.id}
                className="p-6 flex items-center justify-between group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-500 border border-rose-100 relative">
                    <Wrench className="w-6 h-6" />
                    {vehicle.status === "MAINTENANCE_DUE" && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-600 rounded-full border-2 border-white animate-pulse"></span>
                    )}
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-900">
                      {vehicle.plateNumber}
                    </h5>
                    <p className="text-xs text-slate-500">{vehicle.model}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xs font-bold text-rose-600">
                      Service Due
                    </p>
                    <p className="text-[10px] text-slate-400 font-medium">
                      {formatSafeDate(
                        vehicle.nextMaintenanceDate,
                        "MMM d, yyyy",
                      )}
                    </p>
                  </div>
                  {canManageGarage && (
                    <button
                      onClick={() => handleStartService(vehicle.id)}
                      className="bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-slate-800 transition-all opacity-0 group-hover:opacity-100"
                    >
                      Start Service
                    </button>
                  )}
                </div>
              </div>
            ))}
            {urgentVehicles.length === 0 && (
              <div className="p-12 text-center">
                <ShieldCheck className="w-12 h-12 text-emerald-100 mx-auto mb-4" />
                <p className="text-slate-400 text-sm">
                  All vehicles are safe and compliant.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Under Maintenance / Active Garage */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <h4 className="font-bold text-slate-900 uppercase text-xs tracking-widest flex items-center gap-2">
              <History className="w-4 h-4 text-blue-500" /> Current Garage
              Status
            </h4>
            <span className="text-[10px] bg-blue-100 text-blue-600 px-2 py-1 rounded-full font-black uppercase">
              In Progress
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {underMaintenance.map((vehicle) => (
              <div
                key={vehicle.id}
                className="p-6 flex items-center justify-between group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-500 border border-blue-100">
                    <Wrench className="w-6 h-6 animate-spin-slow" />
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-900">
                      {vehicle.plateNumber}
                    </h5>
                    <p className="text-[10px] font-bold text-blue-600 uppercase">
                      Mechanical Inspection
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xs font-bold text-slate-900">Started</p>
                    <p className="text-[10px] text-slate-400 font-medium">
                      2 hours ago
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    {canManageGarage && (
                      <button
                        onClick={() => handleCompleteService(vehicle.id)}
                        className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-emerald-700 transition-all opacity-0 group-hover:opacity-100"
                      >
                        Complete
                      </button>
                    )}
                    {canManageGarage && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadGarageMaintenanceApprovalSlipPdf({
                            vehicle,
                            generatedAtIso: new Date().toISOString(),
                            requestedBy: user.name || user.username || "System",
                            supervisorName: user.name || "—",
                            serviceType: "Garage maintenance",
                            maintenanceStatus: "Under maintenance",
                            startDate: vehicle.garageDate,
                            completionDate: undefined,
                            remarks:
                              "Retain this slip during service and hand over to garage supervisor.",
                          })
                        }
                        className="bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-slate-800 transition-all opacity-0 group-hover:opacity-100"
                      >
                        Download approval slip
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {underMaintenance.length === 0 && (
              <div className="p-12 text-center">
                <p className="text-slate-400 text-sm">
                  No vehicles currently in the garage.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Space for future logs or activity */}
      <div className="flex items-center justify-center py-12 border-2 border-dashed border-slate-100 rounded-3xl">
        <p className="text-sm font-medium text-slate-300 uppercase tracking-widest italic">
          System Compliance Monitored
        </p>
      </div>
    </div>
  );
}
