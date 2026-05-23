import fs from "fs";
// 1. Puppeteer-core fayyadamuu
import puppeteer from "puppeteer-core";
import { fileURLToPath } from "url";
import path from "path";

const sampleData = {
  vehicleRequest: {
    slipId: "VR-2026-001",
    timestamp: "2026-05-22 14:30",
    requestType: "Inter-office transport",
    department: "Transport Directorate",
    purpose: "City infrastructure inspection tour",
    vehiclePlate: "AAA-1234",
    vehicleModel: "Toyota Land Cruiser",
    driverName: "Alemu Bekele",
    startDate: "2026-05-23 08:00",
    endDate: "2026-05-23 18:30",
    duration: "10h 30m",
    authorizationStatus: "Approved by Directorate",
    notice:
      "This slip authorizes the specified vehicle journey and must remain attached to the vehicle until return.",
    approvalChain: [
      { name: "Alemu Bekele", role: "Requester / Driver" },
      { name: "Kebede Tadesse", role: "Team Leader" },
      { name: "Meron Assefa", role: "Directorate Approval" },
    ],
  },
  fuelRequest: {
    slipId: "FR-2026-009",
    timestamp: "2026-05-22 14:45",
    driverName: "Alemu Bekele",
    vehiclePlate: "AAA-1234",
    vehicleModel: "Toyota Land Cruiser",
    allocatedLiters: "60 L",
    fuelType: { diesel: true, petrol: false, lpg: false },
    purpose: "Routine patrol and service coverage",
    requestedAt: "2026-05-22 14:15",
    issuedAt: "2026-05-22 14:42",
    authorizedBy: "Hirut Solomon",
    notice:
      "Use fuel only for approved operations. Keep this voucher with the vehicle logbook for audit.",
    approvalChain: [
      { name: "Alemu Bekele", role: "Requester / Driver" },
      { name: "Hirut Solomon", role: "Fuel Desk Approver" },
      { name: "Selam Tesfaye", role: "Dispatch Controller" },
    ],
  },
  garageDispatch: {
    slipId: "GD-2026-005",
    timestamp: "2026-05-22 15:00",
    dispatchOrder: "Garage dispatch approved for preventive maintenance",
    garageName: "Bole Garage Workshop",
    serviceType: "Brake and suspension check",
    requestedBy: "Kebede Tadesse",
    vehiclePlate: "AAA-1234",
    dispatchAt: "2026-05-23 09:30",
    expectedReturn: "2026-05-24 16:00",
    managerNote:
      "Vehicle manager approved timed dispatch and maintenance at Bole Garage.",
    notice:
      "This approval slip should accompany the vehicle into the garage and be returned to fleet control after completion.",
    approvalChain: [
      { name: "Kebede Tadesse", role: "Dispatch Requester" },
      { name: "Samuel Alem", role: "Vehicle Manager" },
      { name: "Bole Garage", role: "Garage Supervisor" },
    ],
  },
  securityGatePass: {
    slipId: "GP-2026-022",
    timestamp: "2026-05-22 15:10",
    holderName: "Alemu Bekele",
    vehiclePlate: "AAA-1234",
    purpose: "Access to secure depot for scheduled inspection",
    entryTime: "2026-05-23 07:50",
    exitTime: "2026-05-23 18:35",
    securityOfficer: "Inspector Lemma",
    auditRemark: "Copy retained for gate audit and compliance tracking.",
    notice:
      "This gate pass is valid only for the carry-out mission and must be surrendered at exit.",
    approvalChain: [
      { name: "Alemu Bekele", role: "Pass Holder" },
      { name: "Inspector Lemma", role: "Security Officer" },
      { name: "Audit Desk", role: "Record Copy" },
    ],
  },
};

function buildHtml(data) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ESAA VMS Micro Slips</title>
  <style>
    @page { size: 210mm 297mm; margin: 0; }
    *, *::before, *::after { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: 210mm; height: 297mm; }
    body { font-family: Inter, 'Segoe UI', sans-serif; background: #f3f4f6; color: #111827; }
    .page { width: 210mm; height: 297mm; padding: 10mm; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 6mm; }
    .card { background: #ffffff; border: 1px solid #d1d5db; border-radius: 8px; display: flex; flex-direction: column; padding: 8mm; gap: 8px; overflow: hidden; }
    .header { margin: 0; font-size: 10pt; line-height: 1.2; font-weight: 700; border-bottom: 1.2px solid #111827; padding-bottom: 4px; }
    .subheader { margin: 0; font-size: 7.5pt; color: #4b5563; }
    .meta-row { display: flex; justify-content: space-between; gap: 8px; font-size: 7pt; color: #4b5563; margin-top: 6px; }
    .field { margin-top: 8px; }
    .field-label { display: block; margin-bottom: 3px; font-size: 6.9pt; text-transform: uppercase; letter-spacing: 0.06em; color: #6b7280; }
    .field-value { font-size: 8.3pt; line-height: 1.4; color: #111827; }
    .callout { margin-top: 8px; padding: 8px; border-left: 3px solid #9ca3af; background: #f8fafc; color: #374151; font-size: 7.5pt; font-style: italic; border-radius: 6px; }
    .approval-table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 7pt; }
    .approval-table th, .approval-table td { border: 1px solid #d1d5db; padding: 5px; text-align: left; vertical-align: top; }
    .approval-table th { background: #f8fafc; font-weight: 700; color: #111827; }
    .footer { margin-top: auto; padding-top: 6px; border-top: 1.2px solid #111827; display: flex; justify-content: space-between; gap: 8px; font-size: 6.9pt; color: #6b7280; }
    .checkbox-group { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
    .checkbox-item { display: inline-flex; align-items: center; gap: 4px; font-size: 7.2pt; }
    .checkbox-item input { width: 11px; height: 11px; accent-color: #111827; }
  </style>
</head>
<body>
  <div class="page">
    <section class="card">
      <h1 class="header">Vehicle Request & Approval Voucher</h1>
      <p class="subheader">Slip ID: ${data.vehicleRequest.slipId}</p>
      <div class="meta-row">
        <span>Timestamp: ${data.vehicleRequest.timestamp}</span>
        <span>Status: ${data.vehicleRequest.authorizationStatus}</span>
      </div>
      <div class="field"><span class="field-label">Request type</span><span class="field-value">${data.vehicleRequest.requestType}</span></div>
      <div class="field"><span class="field-label">Department</span><span class="field-value">${data.vehicleRequest.department}</span></div>
      <div class="field"><span class="field-label">Purpose</span><span class="field-value">${data.vehicleRequest.purpose}</span></div>
      <div class="field"><span class="field-label">Vehicle</span><span class="field-value">${data.vehicleRequest.vehiclePlate} · ${data.vehicleRequest.vehicleModel}</span></div>
      <div class="field"><span class="field-label">Driver</span><span class="field-value">${data.vehicleRequest.driverName}</span></div>
      <div class="field"><span class="field-label">Schedule</span><span class="field-value">${data.vehicleRequest.startDate} – ${data.vehicleRequest.endDate} · ${data.vehicleRequest.duration}</span></div>
      <div class="callout">${data.vehicleRequest.notice}</div>
      <table class="approval-table">
        <thead>
          <tr><th>Requester / Driver</th><th>Approver 1</th><th>Approver 2</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>${data.vehicleRequest.approvalChain[0].name}<br /><strong>${data.vehicleRequest.approvalChain[0].role}</strong></td>
            <td>${data.vehicleRequest.approvalChain[1].name}<br /><strong>${data.vehicleRequest.approvalChain[1].role}</strong></td>
            <td>${data.vehicleRequest.approvalChain[2].name}<br /><strong>${data.vehicleRequest.approvalChain[2].role}</strong></td>
          </tr>
        </tbody>
      </table>
      <div class="footer"><span>ESAA VMS</span><span>Request voucher copy</span></div>
    </section>

    <section class="card">
      <h1 class="header">Fuel Requisition & Issuance Voucher</h1>
      <p class="subheader">Slip ID: ${data.fuelRequest.slipId}</p>
      <div class="meta-row">
        <span>Timestamp: ${data.fuelRequest.timestamp}</span>
        <span>Issued at: ${data.fuelRequest.issuedAt}</span>
      </div>
      <div class="field"><span class="field-label">Driver</span><span class="field-value">${data.fuelRequest.driverName}</span></div>
      <div class="field"><span class="field-label">Vehicle</span><span class="field-value">${data.fuelRequest.vehiclePlate} · ${data.fuelRequest.vehicleModel}</span></div>
      <div class="field"><span class="field-label">Allotted liters</span><span class="field-value">${data.fuelRequest.allocatedLiters}</span></div>
      <div class="field"><span class="field-label">Fuel type</span>
        <div class="checkbox-group">
          <label class="checkbox-item"><input type="checkbox" ${data.fuelRequest.fuelType.diesel ? "checked" : ""} disabled /> Diesel</label>
          <label class="checkbox-item"><input type="checkbox" ${data.fuelRequest.fuelType.petrol ? "checked" : ""} disabled /> Petrol</label>
          <label class="checkbox-item"><input type="checkbox" ${data.fuelRequest.fuelType.lpg ? "checked" : ""} disabled /> LPG</label>
        </div>
      </div>
      <div class="field"><span class="field-label">Purpose</span><span class="field-value">${data.fuelRequest.purpose}</span></div>
      <div class="field"><span class="field-label">Authorized by</span><span class="field-value">${data.fuelRequest.authorizedBy}</span></div>
      <div class="callout">${data.fuelRequest.notice}</div>
      <table class="approval-table">
        <thead>
          <tr><th>Requester / Driver</th><th>Approver 1</th><th>Approver 2</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>${data.fuelRequest.approvalChain[0].name}<br /><strong>${data.fuelRequest.approvalChain[0].role}</strong></td>
            <td>${data.fuelRequest.approvalChain[1].name}<br /><strong>${data.fuelRequest.approvalChain[1].role}</strong></td>
            <td>${data.fuelRequest.approvalChain[2].name}<br /><strong>${data.fuelRequest.approvalChain[2].role}</strong></td>
          </tr>
        </tbody>
      </table>
      <div class="footer"><span>ESAA VMS</span><span>Fuel audit copy</span></div>
    </section>

    <section class="card">
      <h1 class="header">Garage Dispatch & Maintenance Approval</h1>
      <p class="subheader">Slip ID: ${data.garageDispatch.slipId}</p>
      <div class="meta-row">
        <span>Timestamp: ${data.garageDispatch.timestamp}</span>
        <span>Dispatch at: ${data.garageDispatch.dispatchAt}</span>
      </div>
      <div class="field"><span class="field-label">Dispatch order</span><span class="field-value">${data.garageDispatch.dispatchOrder}</span></div>
      <div class="field"><span class="field-label">Garage</span><span class="field-value">${data.garageDispatch.garageName}</span></div>
      <div class="field"><span class="field-label">Service type</span><span class="field-value">${data.garageDispatch.serviceType}</span></div>
      <div class="field"><span class="field-label">Vehicle</span><span class="field-value">${data.garageDispatch.vehiclePlate}</span></div>
      <div class="field"><span class="field-label">Expected return</span><span class="field-value">${data.garageDispatch.expectedReturn}</span></div>
      <div class="field"><span class="field-label">Manager note</span><span class="field-value">${data.garageDispatch.managerNote}</span></div>
      <div class="callout">${data.garageDispatch.notice}</div>
      <table class="approval-table">
        <thead>
          <tr><th>Requester / Driver</th><th>Approver 1</th><th>Approver 2</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>${data.garageDispatch.approvalChain[0].name}<br /><strong>${data.garageDispatch.approvalChain[0].role}</strong></td>
            <td>${data.garageDispatch.approvalChain[1].name}<br /><strong>${data.garageDispatch.approvalChain[1].role}</strong></td>
            <td>${data.garageDispatch.approvalChain[2].name}<br /><strong>${data.garageDispatch.approvalChain[2].role}</strong></td>
          </tr>
        </tbody>
      </table>
      <div class="footer"><span>ESAA VMS</span><span>Garage approval copy</span></div>
    </section>

    <section class="card">
      <h1 class="header">Security Gate Pass / Audit Record Copy</h1>
      <p class="subheader">Slip ID: ${data.securityGatePass.slipId}</p>
      <div class="meta-row">
        <span>Timestamp: ${data.securityGatePass.timestamp}</span>
        <span>Security officer: ${data.securityGatePass.securityOfficer}</span>
      </div>
      <div class="field"><span class="field-label">Holder</span><span class="field-value">${data.securityGatePass.holderName}</span></div>
      <div class="field"><span class="field-label">Vehicle</span><span class="field-value">${data.securityGatePass.vehiclePlate}</span></div>
      <div class="field"><span class="field-label">Purpose</span><span class="field-value">${data.securityGatePass.purpose}</span></div>
      <div class="field"><span class="field-label">Entry / Exit</span><span class="field-value">${data.securityGatePass.entryTime} → ${data.securityGatePass.exitTime}</span></div>
      <div class="field"><span class="field-label">Audit remark</span><span class="field-value">${data.securityGatePass.auditRemark}</span></div>
      <div class="callout">${data.securityGatePass.notice}</div>
      <table class="approval-table">
        <thead>
          <tr><th>Requester / Driver</th><th>Approver 1</th><th>Approver 2</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>${data.securityGatePass.approvalChain[0].name}<br /><strong>${data.securityGatePass.approvalChain[0].role}</strong></td>
            <td>${data.securityGatePass.approvalChain[1].name}<br /><strong>${data.securityGatePass.approvalChain[1].role}</strong></td>
            <td>${data.securityGatePass.approvalChain[2].name}<br /><strong>${data.securityGatePass.approvalChain[2].role}</strong></td>
          </tr>
        </tbody>
      </table>
      <div class="footer"><span>ESAA VMS</span><span>Gate pass audit copy</span></div>
    </section>
  </div>
</body>
</html>`;
}

async function generatePdf(outputPath, data) {
  // 2. ExecutablePath Chrome add gochuu (Windows optimization)
  const browser = await puppeteer.launch({
    executablePath:
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    headless: true,
  });

  const page = await browser.newPage();
  await page.setContent(buildHtml(data), { waitUntil: "networkidle0" });
  await page.pdf({
    path: outputPath,
    width: "210mm",
    height: "297mm",
    printBackground: true,
    margin: { top: "0mm", right: "0mm", bottom: "0mm", left: "0mm" },
  });
  await browser.close();
}

(async () => {
  // 3. Windows Path Resolution sirreessuu (URI malformed dhowwuuf)
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const outputFile = path.join(__dirname, "../output/esaa-vms-microslips.pdf");

  // Output directory yoo hin jirre ofumaan akka uumamu gochuuf
  const outputDir = path.dirname(outputFile);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  console.log(`Generating PDF: ${outputFile}`);
  await generatePdf(outputFile, sampleData);
  console.log("PDF generated successfully.");
})();
