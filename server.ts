import express, { type NextFunction, type RequestHandler } from "express";
import http from "http";
import path from "path";
import { createServer as createViteServer } from "vite";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import * as mysql from "mysql";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const DEFAULT_PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || "vms-secret-key-123";

const app = express();
app.use(express.json({ limit: "2mb" }));

const DB_HOST = process.env.DB_HOST || "localhost";
const DB_USER = process.env.DB_USER || "root";
const DB_PASSWORD = process.env.DB_PASSWORD || "";
const DB_NAME = process.env.DB_NAME || "fleet_esaa";

const db = mysql.createConnection({
  host: DB_HOST,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
});

db.connect((err) => {
  if (err) {
    console.error("MySQL connection failed:", err.message);
    return;
  }
  console.log(`MySQL connected to ${DB_NAME}`);
});

function query<T = any>(sql: string, values: any[] = []): Promise<T> {
  return new Promise((resolve, reject) => {
    db.query(sql, values, (err, results) => {
      if (err) return reject(err);
      resolve(results as T);
    });
  });
}

function sanitizeUser(user: any) {
  const { password, ...rest } = user || {};
  return {
    ...rest,
    id: rest?.id != null ? String(rest.id) : rest?.id,
  };
}

function normalizeVehicle(row: any) {
  const createdAt = row.created_at || new Date().toISOString();
  const garageDate = row.garage_date || createdAt;
  const nextMaintenanceDate =
    row.next_maintenance_date ||
    new Date(
      new Date(garageDate).getTime() + 180 * 24 * 60 * 60 * 1000,
    ).toISOString();

  return {
    id: row.vehicle_id != null ? String(row.vehicle_id) : row.vehicle_id,
    plateNumber: row.license_plate,
    model: row.model,
    type: row.manufacturer,
    status: row.status || "IDLE",
    garageDate,
    nextMaintenanceDate,
    currentKilometers: row.current_kilometers ?? 0,
    assignedDriverId:
      row.assigned_staff_id != null ? String(row.assigned_staff_id) : undefined,
    driverPhone: row.driver_phone || undefined,
    region: row.region || undefined,
    usageType: row.usage_type || "DYNAMIC",
    createdAt,
  };
}

async function refreshUsersFromDb() {
  try {
    const rows = await query<any[]>("SELECT * FROM users ORDER BY id");
    users = rows.map(sanitizeUser);
  } catch (err) {
    console.error("Failed to refresh users from DB:", err);
  }
}

async function refreshVehiclesFromDb() {
  try {
    const rows = await query<any[]>(
      "SELECT * FROM vehicles ORDER BY vehicle_id",
    );
    vehicles = rows.map(normalizeVehicle);
  } catch (err) {
    console.error("Failed to refresh vehicles from DB:", err);
  }
}

async function refreshWorkRolesFromDb() {
  try {
    const rows = await query<any[]>("SELECT * FROM work_roles ORDER BY id");
    workRoles = rows || [];
  } catch (err: any) {
    // Silently ignore if table doesn't exist - use in-memory defaults
    if (err?.code !== "ER_NO_SUCH_TABLE") {
      console.error("Failed to refresh work roles from DB:", err);
    }
  }
}

async function seedAdminIfNotExists() {
  try {
    const rows = await query<any[]>(
      "SELECT * FROM users WHERE username = 'admin'",
    );
    if (rows.length === 0) {
      const hashedPassword = await bcrypt.hash("admin123", 8);
      await query(
        "INSERT INTO users (name, username, email, password, role, phone, department, region) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [
          "System Admin",
          "admin",
          "admin@recovery.com",
          hashedPassword,
          "CENTRAL_AUTHORITY",
          "251912345678",
          "Office manager",
          "CENTERAL OFFICE",
        ],
      );
      console.log("Admin user seeded successfully");
    }
  } catch (err) {
    console.error("Failed to seed admin user:", err);
  }
}

/** Ensures rejected Promises in async route handlers reach Express error middleware instead of crashing the process. */
function runAsync(
  fn: (req: any, res: any, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    void Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// --- APPLICATION STATE (fallback and DB-synced data) ---
let users: any[] = [
  {
    id: "admin-1",
    name: "System Admin",
    username: "admin",
    email: "admin@recovery.com",
    password: bcrypt.hashSync("admin123", 8),
    role: "CENTRAL_AUTHORITY",
    phone: "251912345678",
    department: "Office manager",
    region: "CENTERAL OFFICE",
  },
  {
    id: "user-1",
    name: "John Doe",
    username: "worker",
    email: "worker@recovery.com",
    password: bcrypt.hashSync("user123", 8),
    role: "NORMAL_WORKER",
    phone: "251987654321",
    department: "Operation",
    region: "sOUTH REGION",
  },
  {
    id: "tl-1",
    name: "Maria Teamlead",
    username: "teamlead",
    email: "teamlead@recovery.com",
    password: bcrypt.hashSync("lead123", 8),
    role: "TEAM_LEADER",
    phone: "251900111222",
    department: "Operation",
    region: "sOUTH REGION",
    directorateId: "d1",
  },
  {
    id: "dir-1",
    name: "Daniel Directorate",
    username: "director1",
    email: "director@recovery.com",
    password: bcrypt.hashSync("dir123", 8),
    role: "DIRECTORATE",
    phone: "251900333444",
    department: "Operation",
    region: "sOUTH REGION",
    directorateId: "d1",
  },
  {
    id: "driver-1",
    name: "Samuel Driver",
    username: "driver1",
    email: "driver@recovery.com",
    password: bcrypt.hashSync("driver123", 8),
    role: "DRIVER",
    phone: "251911223344",
    department: "Operation",
    region: "sOUTH REGION",
    driverLicenseNumber: "ETH-DL-778899",
  },
  {
    id: "vm-1",
    name: "Alex Vehicle Manager",
    username: "vmanager",
    email: "vmanager@recovery.com",
    password: bcrypt.hashSync("vm123", 8),
    role: "VEHICLE_MANAGER",
    phone: "251900555666",
    department: "Operation",
    region: "CENTERAL OFFICE",
  },
];

// --- MOCK SMS SERVICE ---
const sendSMS = (to: string, message: string) => {
  console.log(`\n-----------------------------------------`);
  console.log(`[EXTERNAL SMS SERVICE]`);
  console.log(`TO: ${to}`);
  console.log(`MESSAGE: ${message}`);
  console.log(`-----------------------------------------\n`);
};

const sendEmail = (to: string, subject: string, body: string) => {
  console.log(`\n-----------------------------------------`);
  console.log(`[EMAIL SERVICE]`);
  console.log(`TO: ${to}`);
  console.log(`SUBJECT: ${subject}`);
  console.log(`BODY:\n${body}`);
  console.log(`-----------------------------------------\n`);
};

function sameDeptRegion(
  a: { department?: string; region?: string },
  b: { department?: string; region?: string },
) {
  return (
    (a.department || "") === (b.department || "") &&
    (a.region || "") === (b.region || "")
  );
}

function isFleetManagerRole(role: string | undefined) {
  return role === "CENTRAL_AUTHORITY" || role === "VEHICLE_MANAGER";
}

function sendSmsUniquePhones(messages: { phone?: string; text: string }[]) {
  const seen = new Set<string>();
  for (const { phone, text } of messages) {
    if (!phone || seen.has(phone)) continue;
    seen.add(phone);
    sendSMS(phone, text);
  }
}

let fuelRequests: any[] = [];
let vehicles: any[] = [
  {
    id: "v1",
    plateNumber: "ABC-1234",
    model: "Toyota Hilux 2023",
    type: "Pickup",
    status: "IDLE" as const,
    garageDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    nextMaintenanceDate: new Date(
      Date.now() + 15 * 24 * 60 * 60 * 1000,
    ).toISOString(),
    assignedDriverId: "driver-1",
  },
  {
    id: "v2",
    plateNumber: "XYZ-5678",
    model: "Ford Ranger 2022",
    type: "Pickup",
    status: "ASSIGNED" as const,
    garageDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    nextMaintenanceDate: new Date(
      Date.now() + 50 * 24 * 60 * 60 * 1000,
    ).toISOString(),
    assignedDriverId: "driver-1",
  },
];

let requests: any[] = [];
let workRoles: any[] = [
  { id: "1", name: "Manager", description: "Management position" },
  { id: "2", name: "Supervisor", description: "Supervisory role" },
  { id: "3", name: "Officer", description: "Administrative officer" },
  { id: "4", name: "Mechanic", description: "Vehicle mechanic" },
  { id: "5", name: "Clerk", description: "Administrative clerk" },
];
let backups: any[] = [
  {
    id: "b1",
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    status: "SUCCESS",
    size: "2.4MB",
    fileName: "db_mysql_backup_20260511.sql",
  },
  {
    id: "b2",
    timestamp: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    status: "SUCCESS",
    size: "2.3MB",
    fileName: "db_mysql_backup_20260510.sql",
  },
];

// Simulation of a cron job
setInterval(
  () => {
    const newBackup = {
      id: "b" + (backups.length + 1),
      timestamp: new Date().toISOString(),
      status: "SUCCESS",
      size: (2.3 + Math.random() * 0.2).toFixed(1) + "MB",
      fileName: `db_mysql_backup_${new Date().toISOString().split("T")[0].replace(/-/g, "")}.sql`,
    };
    backups.unshift(newBackup);
    if (backups.length > 10) backups.pop();
  },
  24 * 60 * 60 * 1000,
); // Once a day

// --- MIDDLEWARE ---
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// --- AUTH ROUTES ---
app.post(
  "/api/auth/login",
  runAsync(async (req, res) => {
    const body = req.body ?? {};
    const identifier =
      typeof body.username === "string"
        ? body.username
        : typeof body.email === "string"
          ? body.email
          : "";
    const password = typeof body.password === "string" ? body.password : "";

    let user: any;
    try {
      const rows = await query<any[]>(
        "SELECT * FROM users WHERE username = ? OR email = ?",
        [identifier, identifier],
      );
      user = rows[0];
    } catch (err: any) {
      console.error(
        "Login DB query failed, using fallback users:",
        err.message,
      );
      user = users.find(
        (fallback) =>
          fallback.username === identifier || fallback.email === identifier,
      );
    }

    if (!user) {
      user = users.find(
        (fallback) =>
          fallback.username === identifier || fallback.email === identifier,
      );
    }

    if (user && (await bcrypt.compare(password, user.password))) {
      const token = jwt.sign(
        {
          id: String(user.id),
          username: user.username,
          role: user.role,
          name: user.name,
          department: user.department,
          region: user.region,
        },
        JWT_SECRET,
        { expiresIn: "8h" },
      );
      res.json({ token, user: sanitizeUser(user) });
    } else {
      res.status(401).json({ message: "Invalid credentials" });
    }
  }),
);

app.post(
  "/api/users/me/password",
  authenticateToken,
  runAsync(async (req: any, res) => {
    const body = req.body ?? {};
    const currentPassword =
      typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword : "";

    if (!currentPassword.trim() || !newPassword.trim()) {
      return res
        .status(400)
        .json({ message: "Current and new password are required." });
    }

    let user: any;
    try {
      const rows = await query<any[]>("SELECT * FROM users WHERE id = ?", [
        req.user.id,
      ]);
      user = rows[0];
    } catch (err: any) {
      console.error(
        "Password change DB lookup failed, using fallback:",
        err.message,
      );
      user = users.find(
        (fallback) => String(fallback.id) === String(req.user.id),
      );
    }

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    if (!(await bcrypt.compare(currentPassword, user.password))) {
      return res
        .status(400)
        .json({ message: "Current password is incorrect." });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 8);
    const fallbackUser = users.find(
      (fallback) => String(fallback.id) === String(req.user.id),
    );
    if (fallbackUser) {
      fallbackUser.password = hashedPassword;
    }
    try {
      await query("UPDATE users SET password = ? WHERE id = ?", [
        hashedPassword,
        req.user.id,
      ]);
    } catch (err: any) {
      if (err?.code !== "ER_NO_SUCH_TABLE") {
        console.error("Password change update failed:", err);
      }
    }

    res.json({ message: "Password changed successfully." });
  }),
);

app.post(
  "/api/auth/forgot-password",
  runAsync(async (req, res) => {
    const body = req.body ?? {};
    const identifier =
      typeof body.identifier === "string" ? body.identifier.trim() : "";

    if (!identifier) {
      return res
        .status(400)
        .json({ message: "Enter a username or recovery email." });
    }

    let user: any;
    try {
      const rows = await query<any[]>(
        "SELECT * FROM users WHERE username = ? OR email = ?",
        [identifier, identifier],
      );
      user = rows[0];
    } catch (err: any) {
      console.error(
        "Forgot password DB lookup failed, using fallback:",
        err.message,
      );
      user = users.find(
        (fallback) =>
          fallback.username === identifier || fallback.email === identifier,
      );
    }

    if (!user) {
      return res.json({
        message:
          "If the account exists, a recovery email has been sent to the registered address.",
      });
    }

    const newPassword =
      Math.random().toString(36).slice(-8) +
      Math.random().toString(36).slice(2, 6);
    const hashedPassword = await bcrypt.hash(newPassword, 8);

    const fallbackUser = users.find(
      (fallback) =>
        fallback.username === identifier || fallback.email === identifier,
    );
    if (fallbackUser) {
      fallbackUser.password = hashedPassword;
    }

    try {
      await query("UPDATE users SET password = ? WHERE id = ?", [
        hashedPassword,
        user.id,
      ]);
    } catch (err: any) {
      if (err?.code !== "ER_NO_SUCH_TABLE") {
        console.error("Forgot password update failed:", err);
      }
    }

    if (user.email) {
      sendEmail(
        user.email,
        "ESAA VMS Password Recovery",
        `Hello ${user.name || user.username},\n\nYour password has been reset. Use the following temporary password to sign in:\n\n${newPassword}\n\nPlease change it after you log in.`,
      );
    }

    res.json({
      message:
        "If the account exists, a recovery email has been sent to the registered address.",
    });
  }),
);

// --- USER MANAGEMENT (Admin Only) ---
app.get(
  "/api/users",
  authenticateToken,
  runAsync(async (req: any, res) => {
    if (req.user.role !== "CENTRAL_AUTHORITY") return res.sendStatus(403);
    res.json(users.map((u) => sanitizeUser(u)));
  }),
);

app.post(
  "/api/users",
  authenticateToken,
  runAsync(async (req: any, res) => {
    if (req.user.role !== "CENTRAL_AUTHORITY") return res.sendStatus(403);
    const body = typeof req.body === "object" && req.body ? req.body : {};

    // Validate required fields
    if (!body.name || !body.username || !body.email) {
      return res.status(400).json({
        message: "Name, username, and email are required.",
      });
    }

    // Check if username already exists
    const usernameExists = await query<any[]>(
      "SELECT id FROM users WHERE username = ?",
      [body.username],
    );
    if (usernameExists.length > 0) {
      return res.status(400).json({
        message: `Username "${body.username}" is already taken. Please choose a different one.`,
      });
    }

    // Check if email already exists
    const emailExists = await query<any[]>(
      "SELECT id FROM users WHERE email = ?",
      [body.email],
    );
    if (emailExists.length > 0) {
      return res.status(400).json({
        message: `Email "${body.email}" is already in use. Please choose a different one.`,
      });
    }

    const hashedPassword = await bcrypt.hash(body.password || "user123", 8);
    const params = [
      body.name,
      body.username,
      body.email,
      hashedPassword,
      body.role,
      body.phone || null,
      body.department || null,
      body.region || null,
      body.directorateId || null,
      body.driverLicenseNumber || null,
      body.workRole || null,
    ];

    try {
      let result: any;
      try {
        result = await query(
          "INSERT INTO users (name, username, email, password, role, phone, department, region, directorateId, driverLicenseNumber, workRole) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
          params,
        );
      } catch (dbErr: any) {
        // Fallback if workRole column doesn't exist
        if (
          dbErr?.code === "ER_BAD_FIELD_ERROR" &&
          dbErr.message.includes("workRole")
        ) {
          result = await query(
            "INSERT INTO users (name, username, email, password, role, phone, department, region, directorateId, driverLicenseNumber) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            params.slice(0, -1),
          );
        } else {
          throw dbErr;
        }
      }

      const newUser = {
        id: String(result.insertId),
        name: body.name,
        username: body.username,
        email: body.email,
        role: body.role,
        workRole: body.workRole || null,
        phone: body.phone || null,
        department: body.department || null,
        region: body.region || null,
        directorateId: body.directorateId || null,
        driverLicenseNumber: body.driverLicenseNumber || null,
      };
      users.push(newUser);
      res.status(201).json(sanitizeUser(newUser));
    } catch (err: any) {
      if (err?.code === "ER_DUP_ENTRY") {
        return res.status(400).json({
          message:
            "Username or email already exists. Please choose a different value.",
        });
      }
      console.error("Create user error:", err);
      res.status(500).json({
        message: "Failed to save user. Please check the server logs.",
      });
    }
  }),
);

app.put(
  "/api/users/:id",
  authenticateToken,
  runAsync(async (req: any, res) => {
    if (req.user.role !== "CENTRAL_AUTHORITY") return res.sendStatus(403);
    const { id } = req.params;
    const body = typeof req.body === "object" && req.body ? req.body : {};
    const fields: string[] = [];
    const values: any[] = [];

    for (const key of [
      "name",
      "username",
      "email",
      "role",
      "phone",
      "department",
      "region",
      "directorateId",
      "driverLicenseNumber",
      "workRole",
    ]) {
      if (body[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(body[key]);
      }
    }
    if (body.password) {
      fields.push(`password = ?`);
      values.push(await bcrypt.hash(body.password, 8));
    }

    if (!fields.length) {
      return res
        .status(400)
        .json({ message: "No valid user fields to update" });
    }

    values.push(id);
    try {
      const result: any = await query(
        `UPDATE users SET ${fields.join(", ")} WHERE id = ?`,
        values,
      );
      if (result.affectedRows === 0)
        return res.status(404).json({ message: "User not found" });

      const updatedRow = await query<any[]>(
        "SELECT * FROM users WHERE id = ?",
        [id],
      );
      const updatedUser = updatedRow[0];
      const index = users.findIndex((u) => u.id === id);
      if (index !== -1) users[index] = sanitizeUser(updatedUser);
      res.json(sanitizeUser(updatedUser));
    } catch (err: any) {
      // Fallback if workRole field doesn't exist
      if (
        err?.code === "ER_BAD_FIELD_ERROR" &&
        err.message.includes("workRole")
      ) {
        const filteredFields = fields.filter((f) => !f.includes("workRole"));
        const filteredValues = values.slice(
          0,
          fields.length - (fields.length - filteredFields.length),
        );
        filteredValues.push(id);

        if (filteredFields.length === 0) {
          return res.status(400).json({
            message: "No valid user fields to update",
          });
        }

        const result: any = await query(
          `UPDATE users SET ${filteredFields.join(", ")} WHERE id = ?`,
          filteredValues,
        );
        if (result.affectedRows === 0)
          return res.status(404).json({ message: "User not found" });

        const updatedRow = await query<any[]>(
          "SELECT * FROM users WHERE id = ?",
          [id],
        );
        const updatedUser = updatedRow[0];
        const index = users.findIndex((u) => u.id === id);
        if (index !== -1) users[index] = sanitizeUser(updatedUser);
        res.json(sanitizeUser(updatedUser));
      } else {
        throw err;
      }
    }
  }),
);

app.delete(
  "/api/users/:id",
  authenticateToken,
  runAsync(async (req: any, res) => {
    if (req.user.role !== "CENTRAL_AUTHORITY") return res.sendStatus(403);
    const { id } = req.params;
    if (id === req.user.id)
      return res.status(400).json({ message: "Cannot delete self" });

    const result: any = await query("DELETE FROM users WHERE id = ?", [id]);
    if (result.affectedRows === 0)
      return res.status(404).json({ message: "User not found" });
    users = users.filter((u) => u.id !== id);
    res.sendStatus(204);
  }),
);

// --- WORK ROLE ROUTES ---
app.get(
  "/api/work-roles",
  authenticateToken,
  runAsync(async (req: any, res) => {
    res.json(workRoles);
  }),
);

app.post(
  "/api/work-roles",
  authenticateToken,
  runAsync(async (req: any, res) => {
    if (req.user.role !== "CENTRAL_AUTHORITY") return res.sendStatus(403);
    const body = typeof req.body === "object" && req.body ? req.body : {};

    if (!body.name || !body.name.trim()) {
      return res.status(400).json({ message: "Work role name is required" });
    }

    try {
      const result: any = await query(
        "INSERT INTO work_roles (name, description) VALUES (?, ?)",
        [body.name, body.description || null],
      );

      const newRole = {
        id: String(result.insertId),
        name: body.name,
        description: body.description || null,
      };

      workRoles.push(newRole);
      res.status(201).json(newRole);
    } catch (err: any) {
      // If table doesn't exist, use in-memory storage
      if (err?.code === "ER_NO_SUCH_TABLE") {
        const newRole = {
          id: String(Math.random().toString(36).substr(2, 9)),
          name: body.name,
          description: body.description || null,
        };
        workRoles.push(newRole);
        res.status(201).json(newRole);
      } else {
        console.error("Create work role error:", err);
        res.status(500).json({
          message: "Failed to create work role. Please check the server logs.",
        });
      }
    }
  }),
);

app.put(
  "/api/work-roles/:id",
  authenticateToken,
  runAsync(async (req: any, res) => {
    if (req.user.role !== "CENTRAL_AUTHORITY") return res.sendStatus(403);
    const { id } = req.params;
    const body = typeof req.body === "object" && req.body ? req.body : {};

    const fields: string[] = [];
    const values: any[] = [];

    if (body.name !== undefined) {
      fields.push("name = ?");
      values.push(body.name);
    }
    if (body.description !== undefined) {
      fields.push("description = ?");
      values.push(body.description);
    }

    if (!fields.length) {
      return res.status(400).json({ message: "No fields to update" });
    }

    values.push(id);

    try {
      const result: any = await query(
        `UPDATE work_roles SET ${fields.join(", ")} WHERE id = ?`,
        values,
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Work role not found" });
      }

      const updatedRows = await query<any[]>(
        "SELECT * FROM work_roles WHERE id = ?",
        [id],
      );

      if (updatedRows && updatedRows[0]) {
        const updatedRole = updatedRows[0];
        const index = workRoles.findIndex((wr) => wr.id === id);
        if (index !== -1) workRoles[index] = updatedRole;
        res.json(updatedRole);
      } else {
        res.json({ id, ...body });
      }
    } catch (err: any) {
      // If table doesn't exist, use in-memory storage
      if (err?.code === "ER_NO_SUCH_TABLE") {
        const index = workRoles.findIndex((wr) => wr.id === id);
        if (index === -1) {
          return res.status(404).json({ message: "Work role not found" });
        }
        const updatedRole = { ...workRoles[index], ...body };
        workRoles[index] = updatedRole;
        res.json(updatedRole);
      } else {
        throw err;
      }
    }
  }),
);

app.delete(
  "/api/work-roles/:id",
  authenticateToken,
  runAsync(async (req: any, res) => {
    if (req.user.role !== "CENTRAL_AUTHORITY") return res.sendStatus(403);
    const { id } = req.params;

    try {
      const result: any = await query("DELETE FROM work_roles WHERE id = ?", [
        id,
      ]);

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Work role not found" });
      }

      workRoles = workRoles.filter((wr) => wr.id !== id);
      res.sendStatus(204);
    } catch (err: any) {
      // If table doesn't exist, use in-memory storage
      if (err?.code === "ER_NO_SUCH_TABLE") {
        const index = workRoles.findIndex((wr) => wr.id === id);
        if (index === -1) {
          return res.status(404).json({ message: "Work role not found" });
        }
        workRoles = workRoles.filter((wr) => wr.id !== id);
        res.sendStatus(204);
      } else {
        throw err;
      }
    }
  }),
);

// --- VEHICLE ROUTES ---
app.get(
  "/api/vehicles",
  authenticateToken,
  runAsync(async (req, res) => {
    res.json(vehicles);
  }),
);

app.post(
  "/api/vehicles",
  authenticateToken,
  runAsync(async (req: any, res) => {
    if (req.user.role !== "CENTRAL_AUTHORITY") return res.sendStatus(403);
    const body = typeof req.body === "object" && req.body ? req.body : {};
    const params = [
      body.plateNumber,
      body.model || null,
      body.type || null,
      body.year || null,
      body.assignedDriverId ? Number(body.assignedDriverId) : null,
      body.status || "IDLE",
    ];
    const result: any = await query(
      "INSERT INTO vehicles (license_plate, model, manufacturer, year, assigned_staff_id, status) VALUES (?, ?, ?, ?, ?, ?)",
      params,
    );
    const newVehicle = {
      id: String(result.insertId),
      plateNumber: body.plateNumber,
      model: body.model,
      type: body.type,
      status: body.status || "IDLE",
      garageDate: body.garageDate || new Date().toISOString(),
      nextMaintenanceDate:
        body.nextMaintenanceDate ||
        new Date(
          new Date().getTime() + 180 * 24 * 60 * 60 * 1000,
        ).toISOString(),
      currentKilometers: body.currentKilometers ?? 0,
      assignedDriverId: body.assignedDriverId
        ? String(body.assignedDriverId)
        : undefined,
      driverPhone: body.driverPhone || undefined,
      region: body.region || undefined,
      usageType: body.usageType || "DYNAMIC",
    };
    vehicles.push(newVehicle);
    res.status(201).json(newVehicle);
  }),
);

// --- REQUESTS ROUTES ---
app.get("/api/requests", authenticateToken, (req, res) => {
  res.json(requests);
});

app.post("/api/requests", authenticateToken, (req: any, res) => {
  const body = typeof req.body === "object" && req.body ? req.body : {};
  const actor = users.find((u) => u.id === req.user.id);
  const requestedBy = (body.requestedBy as string) || req.user.id;
  const requesterUser = users.find((u) => u.id === requestedBy);
  const isTeamLeader = actor?.role === "TEAM_LEADER";
  const workflowKind = isTeamLeader ? "TL_DIRECTOR_VM" : "STANDARD";

  const newRequest: any = {
    ...body,
    id: "r" + (requests.length + 1),
    createdAt: new Date().toISOString(),
    requestedBy,
    requesterDisplayName: requesterUser?.name || requestedBy,
    workflowKind,
    teamLeaderId: isTeamLeader ? req.user.id : undefined,
    teamLeaderDisplayName: isTeamLeader ? actor?.name : undefined,
    teamLeaderDepartment: isTeamLeader ? actor?.department : undefined,
    teamLeaderRegion: isTeamLeader ? actor?.region : undefined,
  };
  requests.push(newRequest);
  res.status(201).json(newRequest);
});

app.put("/api/requests/:id", authenticateToken, (req: any, res) => {
  const { id } = req.params;
  const index = requests.findIndex((r) => r.id === id);
  if (index === -1)
    return res.status(404).json({ message: "Request not found" });

  const prev: any = requests[index];
  const body = typeof req.body === "object" && req.body ? req.body : {};
  const next: any = { ...prev, ...body };
  const actor = users.find((u) => u.id === req.user.id);
  if (!actor) return res.status(403).json({ message: "Unknown user" });

  const wf: string = prev.workflowKind || "STANDARD";
  const tlUser = users.find(
    (u) => u.id === (prev.teamLeaderId || prev.requestedBy),
  );

  if (next.status !== prev.status) {
    // --- TL chain: director approve PENDING -> APPROVED_BY_DIRECTOR
    if (prev.status === "PENDING" && next.status === "APPROVED_BY_DIRECTOR") {
      if (wf !== "TL_DIRECTOR_VM") {
        return res.status(403).json({
          message:
            "Director approval applies only to team-leader workflow requests",
        });
      }
      if (actor.role !== "DIRECTORATE") {
        return res.status(403).json({
          message: "Only a directorate user can approve at this step",
        });
      }
      if (!tlUser || !sameDeptRegion(actor, tlUser)) {
        return res.status(403).json({
          message:
            "Director must share department and region with the team leader",
        });
      }
      next.directorApprovedAt = new Date().toISOString();
      next.directorApprovedByName = actor.name;
    }
    // --- TL chain: director reject
    else if (prev.status === "PENDING" && next.status === "REJECTED") {
      if (wf === "TL_DIRECTOR_VM") {
        if (
          actor.role !== "DIRECTORATE" ||
          !tlUser ||
          !sameDeptRegion(actor, tlUser)
        ) {
          return res.status(403).json({
            message: "Only the matching director can reject this request",
          });
        }
      } else if (!isFleetManagerRole(actor.role)) {
        return res
          .status(403)
          .json({ message: "Only vehicle management can reject at this step" });
      }
    }
    // --- STANDARD: CENTRAL PENDING -> APPROVED_BY_MANAGEMENT
    else if (
      prev.status === "PENDING" &&
      next.status === "APPROVED_BY_MANAGEMENT"
    ) {
      if (wf === "TL_DIRECTOR_VM") {
        return res
          .status(400)
          .json({ message: "This request awaits director approval first" });
      }
      if (!isFleetManagerRole(actor.role)) {
        return res.status(403).json({
          message: "Only vehicle management can approve at this step",
        });
      }
      next.managementApprovedAt = new Date().toISOString();
      next.managementApprovedByName = actor.name;
    }
    // --- TL chain: vehicle manager final approve + vehicle
    else if (
      prev.status === "APPROVED_BY_DIRECTOR" &&
      next.status === "APPROVED_BY_DIRECTORATE"
    ) {
      if (wf !== "TL_DIRECTOR_VM") {
        return res.status(403).json({ message: "Invalid workflow transition" });
      }
      if (!isFleetManagerRole(actor.role)) {
        return res
          .status(403)
          .json({ message: "Only vehicle manager can assign the vehicle" });
      }
      if (!next.vehicleId) {
        return res
          .status(400)
          .json({ message: "Select a vehicle before final approval" });
      }
      const vehicle = vehicles.find((v: any) => v.id === next.vehicleId);
      const driverId = vehicle?.assignedDriverId || next.assignedTo;
      if (driverId) {
        next.assignedTo = driverId;
        next.assignedDriverName =
          users.find((u) => u.id === driverId)?.name || driverId;
      }
      next.vehicleManagerApprovedAt = new Date().toISOString();
      next.vehicleManagerName = actor.name;

      if (vehicle && vehicle.status === "IDLE") {
        const vi = vehicles.findIndex((v: any) => v.id === vehicle.id);
        if (vi !== -1) vehicles[vi] = { ...vehicles[vi], status: "ASSIGNED" };
      }

      const requester = users.find((u) => u.id === next.requestedBy);
      const teamLeader = users.find(
        (u) => u.id === (next.teamLeaderId || next.requestedBy),
      );
      const driver = users.find((u) => u.id === next.assignedTo);
      const plate = vehicle?.plateNumber || "TBD";
      const base = `ESAA VMS: APPROVED — ${next.purpose}. Vehicle ${plate}. ${next.startDate} to ${next.endDate}.`;
      sendSmsUniquePhones([
        { phone: requester?.phone, text: `${base} (You are the requester.)` },
        { phone: teamLeader?.phone, text: `${base} (Team leader.)` },
        { phone: driver?.phone, text: `${base} (You are assigned as driver.)` },
      ]);
    }
    // --- TL chain: vehicle manager reject after director approved
    else if (
      prev.status === "APPROVED_BY_DIRECTOR" &&
      next.status === "REJECTED"
    ) {
      if (!isFleetManagerRole(actor.role)) {
        return res
          .status(403)
          .json({ message: "Only vehicle manager can reject at this step" });
      }
    }
    // --- STANDARD: assign vehicle after management approval
    else if (
      prev.status === "APPROVED_BY_MANAGEMENT" &&
      next.status === "APPROVED_BY_DIRECTORATE"
    ) {
      if (wf === "TL_DIRECTOR_VM") {
        return res
          .status(403)
          .json({ message: "Invalid transition for this workflow" });
      }
      if (
        ![
          "DIRECTORATE",
          "TEAM_LEADER",
          "CENTRAL_AUTHORITY",
          "VEHICLE_MANAGER",
        ].includes(actor.role)
      ) {
        return res.status(403).json({ message: "Not allowed to assign" });
      }
      if (!next.vehicleId) {
        return res.status(400).json({ message: "Vehicle required" });
      }
      const vehicle = vehicles.find((v: any) => v.id === next.vehicleId);
      const driverId = vehicle?.assignedDriverId || next.assignedTo;
      if (driverId) {
        next.assignedTo = driverId;
        next.assignedDriverName =
          users.find((u) => u.id === driverId)?.name || driverId;
      }
      if (vehicle && vehicle.status === "IDLE") {
        const vi = vehicles.findIndex((v: any) => v.id === vehicle.id);
        if (vi !== -1) vehicles[vi] = { ...vehicles[vi], status: "ASSIGNED" };
      }
      const requester = users.find((u) => u.id === next.requestedBy);
      const driver = users.find((u) => u.id === next.assignedTo);
      const plate = vehicle?.plateNumber || "TBD";
      if (requester?.phone) {
        sendSMS(
          requester.phone,
          `ESAA VMS: Your vehicle request '${next.purpose}' has been APPROVED. Plate: ${plate}.`,
        );
      }
      if (driver?.phone) {
        sendSMS(
          driver.phone,
          `ESAA VMS: Driving assignment — ${next.purpose}. Plate: ${plate}. Start: ${next.startDate}.`,
        );
      }
    } else if (next.status !== prev.status) {
      return res.status(400).json({ message: "Unsupported status change" });
    }
  }

  if (next.status === "REJECTED" && prev.status !== "REJECTED") {
    next.rejectedAt = new Date().toISOString();
    next.rejectedByName = actor.name;
  }

  requests[index] = next;
  res.json(next);
});

// --- FUEL REQUEST ROUTES ---
app.get("/api/fuel-requests", authenticateToken, (_req, res) => {
  const enriched = fuelRequests.map((fr: any) => {
    const driver = users.find((u) => u.id === fr.driverId);
    const vehicle = vehicles.find((v: any) => v.id === fr.vehicleId);
    const approver = fr.approvedBy
      ? users.find((u) => u.id === fr.approvedBy)
      : undefined;
    return {
      ...fr,
      driverName: fr.driverName ?? driver?.name,
      driverLicenseNumber:
        fr.driverLicenseNumber ?? driver?.driverLicenseNumber,
      vehiclePlate: fr.vehiclePlate ?? vehicle?.plateNumber,
      vehicleModel: fr.vehicleModel ?? vehicle?.model,
      approvedByName: fr.approvedByName ?? approver?.name,
    };
  });
  res.json(enriched);
});

app.post("/api/fuel-requests", authenticateToken, (req: any, res) => {
  const body = typeof req.body === "object" && req.body ? req.body : {};
  const newRequest = {
    ...body,
    id: Math.random().toString(36).substr(2, 9),
    status: "PENDING",
    createdAt: new Date().toISOString(),
  };
  fuelRequests.push(newRequest);
  res.status(201).json(newRequest);
});

app.put("/api/fuel-requests/:id", authenticateToken, (req: any, res) => {
  const actor = users.find((u) => u.id === req.user.id);
  if (!actor) return res.status(403).json({ message: "Unknown user" });

  const { id } = req.params;
  const index = fuelRequests.findIndex((r) => r.id === id);
  if (index === -1)
    return res.status(404).json({ message: "Request not found" });

  const prev = fuelRequests[index];
  const body = typeof req.body === "object" && req.body ? req.body : {};
  const next: any = { ...prev, ...body };

  if (next.status !== prev.status) {
    if (next.status !== "APPROVED" && next.status !== "REJECTED") {
      return res
        .status(400)
        .json({ message: "Unsupported fuel status change" });
    }
    if (!isFleetManagerRole(actor.role)) {
      return res.status(403).json({
        message: "Only vehicle manager can approve or reject fuel requests",
      });
    }
    if (next.status === "APPROVED") {
      next.approvedBy = actor.id;
      next.approvedByName = actor.name;
      next.approvedAt = new Date().toISOString();
    }
  } else if (!isFleetManagerRole(actor.role)) {
    return res
      .status(403)
      .json({ message: "Only vehicle manager can update fuel requests" });
  }

  fuelRequests[index] = next;
  res.json(next);
});

app.get("/api/backups", authenticateToken, (req: any, res) => {
  if (req.user.role !== "CENTRAL_AUTHORITY") return res.sendStatus(403);
  res.json(backups);
});

// --- VITE MIDDLEWARE ---
async function startServer() {
  await seedAdminIfNotExists();
  await refreshUsersFromDb();
  await refreshVehiclesFromDb();
  await refreshWorkRolesFromDb();
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== "production") {
    const hmrEnabled = process.env.DISABLE_HMR !== "true";
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(hmrEnabled ? { hmr: { server: httpServer } } : { hmr: false }),
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res, next) => {
      res.sendFile(path.join(distPath, "index.html"), (err) => {
        if (err) next(err);
      });
    });
  }

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: NextFunction,
    ) => {
      if (res.headersSent) return next(err);
      if (err instanceof SyntaxError && "body" in err) {
        return res.status(400).json({ message: "Invalid JSON" });
      }
      console.error(err);
      res.status(500).json({ message: "Internal server error" });
    },
  );

  const startPort = Number(process.env.PORT) || DEFAULT_PORT;
  const maxPort = startPort + 30;

  const listen = (port: number) => {
    if (port > maxPort) {
      console.error(`No free port found between ${startPort} and ${maxPort}.`);
      process.exit(1);
    }
    function onListening() {
      httpServer.removeListener("error", onError);
      const addr = httpServer.address();
      const p = typeof addr === "object" && addr ? addr.port : port;
      console.log(`Server running on http://localhost:${p}`);
    }
    function onError(err: NodeJS.ErrnoException) {
      httpServer.removeListener("error", onError);
      httpServer.removeListener("listening", onListening);
      if (err.code === "EADDRINUSE") {
        console.warn(`Port ${port} is in use, trying ${port + 1}...`);
        listen(port + 1);
      } else {
        console.error(err);
        process.exit(1);
      }
    }
    httpServer.once("listening", onListening);
    httpServer.on("error", onError);
    httpServer.listen(port, "0.0.0.0");
  };

  listen(startPort);
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
