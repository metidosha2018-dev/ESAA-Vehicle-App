import { jsPDF } from "jspdf";
import { PDF_QUARTER_A4 } from "./pdfQuarterA4";
import type { Vehicle } from "../types";

export interface GarageMaintenanceSlipInput {
  vehicle: Vehicle;
  generatedAtIso: string;
  requestedBy: string;
  supervisorName?: string;
  serviceType?: string;
  maintenanceStatus?: string;
  startDate?: string;
  completionDate?: string;
  remarks?: string;
}

function fmt(value: string | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function downloadGarageMaintenanceApprovalSlipPdf(
  input: GarageMaintenanceSlipInput,
): void {
  const doc = new jsPDF(PDF_QUARTER_A4);
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const m = 6;
  const cw = W - m * 2;
  let y = m;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, W, 14, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("ESAA — Garage Maintenance Approval Slip", m, 10);
  doc.setTextColor(30, 41, 59);

  y = 18;
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(80, 80, 80);
  doc.text(`Ref GARAGE-${input.vehicle.plateNumber}`, m, y);
  doc.text(`Issued ${fmt(input.generatedAtIso)}`, W - m, y, { align: "right" });
  y += 7;
  doc.setTextColor(20, 20, 20);

  const row = (label: string, value: string) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.text(label.toUpperCase(), m, y);
    y += 4;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    const lines = doc.splitTextToSize(value || "—", cw);
    const cap = Array.isArray(lines) ? lines.slice(0, 4) : [String(lines)];
    doc.text(cap, m, y);
    y += cap.length * 3.6 + 2;
  };

  row("Vehicle", `${input.vehicle.plateNumber} — ${input.vehicle.model}`);
  row("Service type", input.serviceType || "Garage maintenance");
  row("Requested by", input.requestedBy || "—");
  row("Status", input.maintenanceStatus || "Under maintenance");
  row("Service start", fmt(input.startDate));
  row("Estimated complete", fmt(input.completionDate));
  row("Garage supervisor", input.supervisorName || "—");
  row("Remarks", input.remarks || "—");

  y = Math.min(y + 4, H - 34);
  doc.setDrawColor(60, 60, 60);
  doc.line(m, y, m + cw / 2 - 2, y + 8);
  doc.line(m + cw / 2 + 2, y, W - m, y + 8);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6);
  doc.text("Garage engineer signature", m, y + 12);
  doc.text("Supervisor signature", m + cw / 2 + 2, y + 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text(input.requestedBy || "—", m, y + 17);
  doc.text(input.supervisorName || "—", m + cw / 2 + 2, y + 17);

  doc.setFontSize(5);
  doc.setTextColor(120, 120, 120);
  doc.text("ESAA VMS — garage maintenance record.", m, H - 4);

  doc.save(`ESAA-Garage-Maintenance-${input.vehicle.plateNumber}.pdf`);
}
