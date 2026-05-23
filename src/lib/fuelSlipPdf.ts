import { jsPDF } from "jspdf";
import { PDF_QUARTER_A4 } from "./pdfQuarterA4";
import type { FuelRequest } from "../types";

/** Shown on slip PDF from system branding. */
const SLIP_HEADER_TITLE = "ESAA — Fuel Request & Approval Slip";
const SLIP_FOOTER_NOTE =
  "ESAA VMS — fuel approval voucher. Retain for audit and verification.";

export interface FuelSlipPdfInput {
  request: FuelRequest;
  generatedAtIso: string;
}

function fmt(iso: string | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
}

/** Driver fuel authorization slip — quarter A4 (A6). */
export function downloadFuelRequestSlipPdf(input: FuelSlipPdfInput): void {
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
  doc.text(SLIP_HEADER_TITLE, m, 10);
  doc.setTextColor(30, 41, 59);

  y = 18;
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(80, 80, 80);
  doc.text(`Ref FUEL-${input.request.id}`, m, y);
  doc.text(`Issued ${fmt(input.generatedAtIso)}`, W - m, y, { align: "right" });
  y += 7;
  doc.setTextColor(20, 20, 20);

  const row = (label: string, val: string) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.text(label.toUpperCase(), m, y);
    y += 4;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    const lines = doc.splitTextToSize(val || "—", cw);
    const cap = Array.isArray(lines) ? lines.slice(0, 4) : [String(lines)];
    doc.text(cap, m, y);
    y += cap.length * 3.6 + 2;
  };

  row("Status", input.request.status || "—");
  row("Driver", input.request.driverName || "—");
  row("Driver licence", input.request.driverLicenseNumber || "—");
  row("Vehicle plate", input.request.vehiclePlate || "—");
  row("Vehicle model", input.request.vehicleModel || "—");
  row("Amount", `${input.request.amountLitres} L`);
  row("Purpose", input.request.purpose || "—");
  row("Approved by", input.request.approvedByName || "—");
  row(
    "Approval time",
    input.request.approvedAt ? fmt(input.request.approvedAt) : "—",
  );

  y = Math.min(y + 4, H - 28);
  doc.setDrawColor(60, 60, 60);
  doc.line(m, y, m + cw / 2 - 2, y + 8);
  doc.line(m + cw / 2 + 2, y, W - m, y + 8);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6);
  doc.text("Requester (driver) signature", m, y + 12);
  doc.text("Approver signature", m + cw / 2 + 2, y + 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text(input.request.driverName || "—", m, y + 17);
  doc.text(input.request.approvedByName || "—", m + cw / 2 + 2, y + 17);

  doc.setFontSize(5);
  doc.setTextColor(120, 120, 120);
  doc.text(SLIP_FOOTER_NOTE, m, H - 4);

  doc.save(`ESAA-Fuel-slip-${input.request.id}.pdf`);
}
