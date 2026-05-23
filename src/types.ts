/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole =
  | "NORMAL_WORKER"
  | "TEAM_LEADER"
  | "DIRECTORATE"
  | "DEPUTY_G_DIRECTOR"
  | "G_DIRECTOR"
  | "DRIVER"
  | "VEHICLE_MANAGER"
  | "CENTRAL_AUTHORITY";

export interface WorkRole {
  id: string;
  name: string;
  description?: string;
  createdAt?: string;
}

export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  phone?: string;
  role: UserRole;
  workRole?: string;
  directorateId?: string;
  department?: string;
  region?: string;
  /** Stored for drivers; shown on fuel slips and fleet records. */
  driverLicenseNumber?: string;
}

export type VehicleStatus =
  | "IDLE"
  | "ASSIGNED"
  | "MAINTENANCE_DUE"
  | "UNDER_MAINTENANCE"
  | "PENDING_RENEWAL";
export type UsageType = "STATIC" | "DYNAMIC";

export interface Vehicle {
  id: string;
  plateNumber: string;
  model: string;
  type: string;
  status: VehicleStatus;
  garageDate: string;
  nextMaintenanceDate: string;
  currentAssignmentId?: string;
  currentKilometers?: number;
  assignedDriverId?: string;
  driverPhone?: string;
  region?: string;
  usageType?: UsageType;
}

export type RequestStatus =
  | "PENDING"
  | "APPROVED_BY_DIRECTOR"
  | "APPROVED_BY_MANAGEMENT"
  | "APPROVED_BY_DIRECTORATE"
  | "REJECTED"
  | "EXPIRED"
  | "COMPLETED";

export type RequestWorkflowKind = "STANDARD" | "TL_DIRECTOR_VM";
export type FuelRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface FuelRequest {
  id: string;
  driverId: string;
  vehicleId: string;
  amountLitres: number;
  purpose: string;
  status: FuelRequestStatus;
  rejectionReason?: string;
  createdAt: string;
  approvedBy?: string;
  approvedByName?: string;
  approvedAt?: string;
  /** Enriched by API for slips. */
  driverName?: string;
  driverLicenseNumber?: string;
  vehiclePlate?: string;
  vehicleModel?: string;
}

export interface VehicleRequest {
  id: string;
  vehicleId?: string;
  directorateId: string;
  purpose: string;
  startDate: string;
  endDate: string;
  durationInDays: number;
  status: RequestStatus;
  requestedBy: string;
  /** STANDARD: management first. TL_DIRECTOR_VM: team leader → director → vehicle manager. */
  workflowKind?: RequestWorkflowKind;
  teamLeaderId?: string;
  teamLeaderDisplayName?: string;
  teamLeaderDepartment?: string;
  teamLeaderRegion?: string;
  requesterDisplayName?: string;
  assignedTo?: string;
  assignedDriverName?: string;
  location?: string;
  task?: string;
  createdAt: string;
  startKilometers?: number;
  endKilometers?: number;
  fuelLitresUsed?: number;
  directorApprovedAt?: string;
  directorApprovedByName?: string;
  managementApprovedAt?: string;
  managementApprovedByName?: string;
  vehicleManagerApprovedAt?: string;
  vehicleManagerName?: string;
  rejectedAt?: string;
  rejectedByName?: string;
}

export interface Directorate {
  id: string;
  name: string;
}

export interface Backup {
  id: string;
  timestamp: string;
  status: "SUCCESS" | "FAILED";
  size: string;
  fileName: string;
}
export interface User {
  id: string;
  fullName: string;
  username: string;
  email: string;
  phoneNumber?: string;
  initialPassword?: string;
  department?: string;
  region?: string;
  systemRole:
    | "Team Leader"
    | "Vehicle Manager"
    | "Director"
    | "Management"
    | "Staff"; // Add/modify according to app roles
  createdAt: string;
  updatedAt?: string;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED"; // Add statuses as per your requirements
  systemRole:
    | "Team Leader"
    | "Vehicle Manager"
    | "Director"
    | "Management"
    | "Staff"
    | "New Vehicle Manager"; // Add/modify according to app roles
  createdAt: string;
  updatedAt?: string;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED"; // Add statuses as per your requirements
}
/*
MySQL CREATE TABLE script for the 'staff' table:

CREATE TABLE staff (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  username VARCHAR(64) NOT NULL UNIQUE,
  recovery_email VARCHAR(120) NOT NULL,
  phone_number VARCHAR(25),
  initial_password VARCHAR(128) NOT NULL,
  department VARCHAR(80),
  region VARCHAR(80),
  system_role VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
*/

/*
Node.js (Express) POST route to add new staff member.
Assumes you have installed 'mysql' and 'express' and have a MySQL connection object.
*/

const express = require("express");
const mysql = require("mysql");
const app = express();

// Add middleware to parse JSON and URL-encoded bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Setup MySQL connection
const connection = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "", // replace with your DB password
  database: "esaacar",
});

// Connect to MySQL
connection.connect((err) => {
  if (err) {
    console.error("Database connection error:", err.stack);
    return;
  }
  console.log("Connected to MySQL as id " + connection.threadId);
});

// POST route to add a new staff member
app.post("/api/add-staff", (req, res) => {
  const {
    fullName,
    username,
    recoveryEmail,
    phoneNumber,
    initialPassword,
    department,
    region,
    systemRole,
  } = req.body;

  // Basic field presence check
  if (
    !fullName ||
    !username ||
    !recoveryEmail ||
    !initialPassword ||
    !systemRole
  ) {
    return res.status(400).json({ error: "Missing required fields." });
  }

  const sql = `
    INSERT INTO staff
      (full_name, username, recovery_email, phone_number, initial_password, department, region, system_role)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const values = [
    fullName,
    username,
    recoveryEmail,
    phoneNumber || null,
    initialPassword,
    department || null,
    region || null,
    systemRole,
  ];

  connection.query(sql, values, (err, result) => {
    if (err) {
      console.error("Error inserting staff member:", err);
      return res.status(500).json({ error: "Internal server error." });
    }
    res
      .status(201)
      .json({
        message: "Staff member added successfully!",
        staffId: result.insertId,
      });
  });
});
