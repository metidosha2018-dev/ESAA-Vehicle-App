import { jsPDF } from "jspdf";
import { PDF_QUARTER_A4 } from "./pdfQuarterA4";
import type { Vehicle, VehicleRequest } from "../types";

export interface AuthorizationPdfInput {
  request: VehicleRequest;
  vehicle?: Vehicle;
  requesterName: string;
  teamLeaderName: string;
  driverName: string;
  directorName?: string;
  vehicleManagerName?: string;
  generatedAtIso: string;
  /** Approved assignment vs rejected decision record. */
  variant: "approved" | "rejected";
}

function fmt(iso: string | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
}

export function downloadVehicleRequestAuthorizationPdf(
  input: AuthorizationPdfInput,
): void {
  const doc = new jsPDF(PDF_QUARTER_A4);
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const m = 5;
  const cw = W - m * 2;
  let y = m;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, W, 12, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("ESAA — Vehicle Request & Approval Slip", m, 8);
  doc.setTextColor(30, 41, 59);

  y = 15;
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(80, 80, 80);
  doc.text(`REQ-${input.request.id}`, m, y);
  doc.text(`Issued ${fmt(input.generatedAtIso)}`, W - m, y, { align: "right" });
  y += 6;
  doc.setTextColor(25, 25, 25);

  const line = (label: string, val: string, size = 7.5) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6);
    doc.text(label.toUpperCase(), m, y);
    y += 3.2;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(size);
    const raw = doc.splitTextToSize(val || "—", cw);
    const lines = Array.isArray(raw) ? raw.slice(0, 5) : [String(raw)];
    doc.text(lines, m, y);
    y += lines.length * (size * 0.42) + 2;
  };

  if (input.variant === "rejected") {
    line("Status", "REJECTED", 8);
    line("Recorded by", input.request.rejectedByName || "—");
    line("Record time", fmt(input.request.rejectedAt));
  }

  line("Purpose", input.request.purpose || "—");
  line(
    "Period",
    `${fmt(input.request.startDate)} → ${fmt(input.request.endDate)} (${input.request.durationInDays}d)`,
  );
  line(
    "Vehicle",
    input.vehicle
      ? `${input.vehicle.plateNumber} — ${input.vehicle.model}`
      : "—",
  );
  line("Driver", input.driverName || "—");
  line("Requested by", input.requesterName || "—");
  line("Team leader", input.teamLeaderName || "—");
  line("Director", input.directorName || "—");
  line("Vehicle mgr.", input.vehicleManagerName || "—");

  y += 1;
  doc.setDrawColor(180, 180, 180);
  doc.line(m, y, W - m, y);
  y += 4;

  const sigPair = (
    left: string,
    lName: string,
    right: string,
    rName: string,
  ) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.5);
    doc.text(left, m, y);
    doc.text(right, m + cw / 2 + 1, y);
    y += 3;
    doc.setDrawColor(50, 50, 50);
    doc.line(m, y + 6, m + cw / 2 - 2, y + 6);
    doc.line(m + cw / 2 + 2, y + 6, W - m, y + 6);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.text(lName || "—", m, y + 10);
    doc.text(rName || "—", m + cw / 2 + 2, y + 10);
    y += 14;
  };

  sigPair(
    "Requester",
    input.requesterName,
    "Team leader",
    input.teamLeaderName,
  );
  sigPair(
    "Director",
    input.directorName || "—",
    "Vehicle mgr.",
    input.vehicleManagerName || "—",
  );
  if (input.variant === "rejected") {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6);
    doc.text(`Decision by: ${input.request.rejectedByName || "—"}`, m, y);
    y += 4;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6);
    doc.text(`Time: ${fmt(input.request.rejectedAt)}`, m, y);
    y += 6;
  } else {
    sigPair(
      "Driver",
      input.driverName,
      "Vehicle",
      input.vehicle ? `${input.vehicle.plateNumber}` : "—",
    );
  }

  doc.setFontSize(5);
  doc.setTextColor(110, 110, 110);
  doc.text("ESAA VMS — approval slip.", m, H - 3);
  doc.save(`ESAA-VMS-REQ-${input.request.id}-${input.variant}.pdf`);
}
