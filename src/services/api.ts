import {
  User,
  Vehicle,
  VehicleRequest,
  FuelRequest,
  Backup,
  WorkRole,
} from "../types";

const API_BASE = "/api";

async function request<T = unknown>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T | null> {
  const token = localStorage.getItem("vms_token");
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  } catch {
    throw new Error("Network error");
  }
  if (!response.ok) {
    const text = await response.text();
    let errorMessage = "API request failed";
    if (text) {
      try {
        const json = JSON.parse(text);
        if (json && typeof json.message === "string") {
          errorMessage = json.message;
        } else {
          errorMessage = text;
        }
      } catch {
        errorMessage = text;
      }
    }
    if (response.status === 401 || response.status === 403) {
      localStorage.removeItem("vms_token");
      localStorage.removeItem("vms_user");
      window.location.reload();
    }
    throw new Error(errorMessage);
  }
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error("Invalid response from server");
  }
}

export const api = {
  login: (credentials: { username: string; password: string }) =>
    request<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),
  forgotPassword: (identifier: string) =>
    request<{ message: string }>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ identifier }),
    }),

  getVehicles: () => request<Vehicle[]>("/vehicles"),
  createVehicle: (data: Partial<Vehicle>) =>
    request<Vehicle>("/vehicles", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getRequests: () => request<VehicleRequest[]>("/requests"),
  createRequest: (data: Partial<VehicleRequest>) =>
    request<VehicleRequest>("/requests", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateRequest: (id: string, data: Partial<VehicleRequest>) =>
    request<VehicleRequest>(`/requests/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  getFuelRequests: () => request<FuelRequest[]>("/fuel-requests"),
  createFuelRequest: (data: Partial<FuelRequest>) =>
    request<FuelRequest>("/fuel-requests", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateFuelRequest: (id: string, data: Partial<FuelRequest>) =>
    request<FuelRequest>(`/fuel-requests/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  getUsers: () => request<User[]>("/users"),
  createUser: (data: Partial<User> & { password?: string }) =>
    request<User>("/users", { method: "POST", body: JSON.stringify(data) }),
  updateUser: (id: string, data: Partial<User> & { password?: string }) =>
    request<User>(`/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteUser: (id: string) =>
    request<null>(`/users/${id}`, { method: "DELETE" }),

  getWorkRoles: () => request<WorkRole[]>("/work-roles"),
  createWorkRole: (data: Partial<WorkRole>) =>
    request<WorkRole>("/work-roles", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateWorkRole: (id: string, data: Partial<WorkRole>) =>
    request<WorkRole>(`/work-roles/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteWorkRole: (id: string) =>
    request<null>(`/work-roles/${id}`, { method: "DELETE" }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ message: string }>("/users/me/password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  getBackups: () => request<Backup[]>("/backups"),
};
