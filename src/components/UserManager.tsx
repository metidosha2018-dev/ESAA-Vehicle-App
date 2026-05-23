import React, { useState, useEffect } from "react";
import {
  UserPlus,
  Search,
  User as UserIcon,
  MapPin,
  Building2,
  Shield,
  Mail,
  Trash2,
  Edit,
  Plus,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { api } from "../services/api";
import { User, UserRole, WorkRole } from "../types";
import { cn } from "../lib/utils";

export default function UserManager() {
  const [users, setUsers] = useState<User[]>([]);
  const [workRoles, setWorkRoles] = useState<WorkRole[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isWorkRoleModalOpen, setIsWorkRoleModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newWorkRole, setNewWorkRole] = useState({ name: "", description: "" });
  const [workRoleError, setWorkRoleError] = useState<string | null>(null);
  const [isSubmittingWorkRole, setIsSubmittingWorkRole] = useState(false);

  const initialUserState = {
    name: "",
    username: "",
    email: "",
    phone: "",
    password: "",
    role: "NORMAL_WORKER" as UserRole,
    workRole: "",
    department: "Operation",
    region: "CENTERAL OFFICE",
  };

  const [formUser, setFormUser] = useState(initialUserState);

  const roles: { value: UserRole; label: string }[] = [
    { value: "NORMAL_WORKER", label: "Normal Worker" },
    { value: "TEAM_LEADER", label: "Team Leader" },
    { value: "DIRECTORATE", label: "Directorate" },
    { value: "DEPUTY_G_DIRECTOR", label: "Deputy G/Director" },
    { value: "G_DIRECTOR", label: "G/Director" },
    { value: "DRIVER", label: "Driver" },
    { value: "CENTRAL_AUTHORITY", label: "Central Authority" },
  ];

  const departments = [
    "Operation",
    "Licencing",
    "Contrat admin",
    "Office manager",
    "Finance",
    "Comprehensive service",
    "supportive",
    "Communication",
    "Supervisor",
    "hUMAN rESOURCE",
  ];

  const regions = [
    "SOUTH REGION",
    "NORTH REGION",
    "ESAT REGION",
    "WEST REGION",
    "CENTERAL OFFICE",
  ];

  useEffect(() => {
    fetchUsers();
    fetchWorkRoles();
  }, []);

  const fetchUsers = async () => {
    try {
      const data = await api.getUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchWorkRoles = async () => {
    try {
      const data = await api.getWorkRoles();
      setWorkRoles(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch work roles:", err);
    }
  };

  const handleAddWorkRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setWorkRoleError(null);

    if (!newWorkRole.name.trim()) {
      setWorkRoleError("Work role name is required");
      return;
    }

    setIsSubmittingWorkRole(true);
    try {
      await api.createWorkRole(newWorkRole);
      setNewWorkRole({ name: "", description: "" });
      setIsWorkRoleModalOpen(false);
      await fetchWorkRoles();
    } catch (err: any) {
      setWorkRoleError(err?.message || "Failed to create work role");
    } finally {
      setIsSubmittingWorkRole(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    // Validate required fields
    if (!formUser.name.trim()) {
      setSubmitError("Full name is required");
      return;
    }
    if (!formUser.username.trim()) {
      setSubmitError("Username is required");
      return;
    }
    if (!formUser.email.trim()) {
      setSubmitError("Recovery email is required");
      return;
    }
    if (!editingUserId && !formUser.password) {
      setSubmitError("Password is required for new users");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingUserId) {
        await api.updateUser(editingUserId, formUser);
      } else {
        await api.createUser(formUser);
      }
      setIsModalOpen(false);
      setEditingUserId(null);
      setSubmitError(null);
      await fetchUsers();
      setFormUser(initialUserState);
    } catch (err: any) {
      setSubmitError(err?.message || "Failed to save user");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}?`)) return;
    try {
      await api.deleteUser(id);
      fetchUsers();
    } catch (err) {
      alert("Failed to delete user");
    }
  };

  const openEditModal = (user: User) => {
    setEditingUserId(user.id);
    setFormUser({
      name: user.name,
      username: user.username,
      email: user.email,
      phone: user.phone || "",
      password: "", // Don't show existing password
      role: user.role,
      workRole: user.workRole || "",
      department: user.department || "Operation",
      region: user.region || "CENTERAL OFFICE",
    });
    setSubmitError(null);
    setIsModalOpen(true);
  };

  const openAddModal = () => {
    setEditingUserId(null);
    setFormUser(initialUserState);
    setSubmitError(null);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold text-slate-900">User Management</h3>
          <p className="text-sm text-slate-500">
            Configure access, regions, and departments for organization staff.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="bg-slate-900 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg hover:bg-slate-800 transition-all flex items-center gap-2"
        >
          <UserPlus className="w-5 h-5" />
          <span>Add New Staff</span>
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Filter by name, email or region..."
              className="w-full bg-slate-50 border-none rounded-xl py-2 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 text-[10px] uppercase font-black text-slate-400 tracking-widest border-b border-slate-100">
                <th className="px-6 py-4">Full Name</th>
                <th className="px-6 py-4">Contact</th>
                <th className="px-6 py-4">Role / Access</th>
                <th className="px-6 py-4">Department</th>
                <th className="px-6 py-4">Region</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {users.map((user) => (
                <tr
                  key={user.id}
                  className="hover:bg-slate-50/50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 font-bold text-xs">
                        {(user.name || " ")
                          .trim()
                          .split(/\s+/)
                          .filter(Boolean)
                          .map((n) => n[0])
                          .join("") || "?"}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {user.name}
                        </p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">
                          ID: {user.username}
                        </p>
                        <p className="text-[10px] text-slate-400 italic">
                          Recovery: {user.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-slate-700">
                      {user.phone || "No Phone"}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-tight ring-1 ring-inset",
                        user.role === "CENTRAL_AUTHORITY"
                          ? "bg-purple-100 text-purple-700 ring-purple-600/20"
                          : user.role === "DIRECTORATE"
                            ? "bg-blue-100 text-blue-700 ring-blue-600/20"
                            : "bg-slate-100 text-slate-700 ring-slate-600/20",
                      )}
                    >
                      {String(user.role ?? "").replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-600">
                    {user.department || "N/A"}
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-600">
                    {user.region || "N/A"}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEditModal(user)}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(user.id, user.name)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl"
          >
            <div className="p-8 border-b border-slate-100">
              <h4 className="text-2xl font-bold text-slate-900">
                {editingUserId ? "Edit Staff Member" : "Add New Staff Member"}
              </h4>
              <p className="text-sm text-slate-500">
                Provide all necessary information for identification.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              {submitError && (
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-700">
                  {submitError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-6">
                <div className="col-span-2 space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      className="w-full bg-slate-50 border-none rounded-xl py-3 pl-11 pr-4 text-sm"
                      value={formUser.name}
                      onChange={(e) =>
                        setFormUser({ ...formUser, name: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="col-span-2 md:col-span-1 space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                    Username
                  </label>
                  <div className="relative">
                    <UserIcon className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      className="w-full bg-slate-50 border-none rounded-xl py-3 pl-11 pr-4 text-sm font-bold"
                      placeholder="e.g. jdoe"
                      value={formUser.username}
                      onChange={(e) =>
                        setFormUser({ ...formUser, username: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="col-span-2 md:col-span-1 space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                    Recovery Email
                  </label>
                  <div className="relative">
                    <Mail className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      className="w-full bg-slate-50 border-none rounded-xl py-3 pl-11 pr-4 text-sm"
                      placeholder="email@recovery.com"
                      value={formUser.email}
                      onChange={(e) =>
                        setFormUser({ ...formUser, email: e.target.value })
                      }
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 px-1">
                    Used for password recovery & notifications.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                    Phone Number
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder="e.g. 2519..."
                      className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm"
                      value={formUser.phone}
                      onChange={(e) =>
                        setFormUser({ ...formUser, phone: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                    {editingUserId
                      ? "New Password (Optional)"
                      : "Initial Password"}
                  </label>
                  <div className="relative">
                    <Shield className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      required={!editingUserId}
                      className="w-full bg-slate-50 border-none rounded-xl py-3 pl-11 pr-4 text-sm"
                      value={formUser.password}
                      onChange={(e) =>
                        setFormUser({ ...formUser, password: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                    Department
                  </label>
                  <div className="relative">
                    <Building2 className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <select
                      required
                      className="w-full bg-slate-50 border-none rounded-xl py-3 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
                      value={formUser.department}
                      onChange={(e) =>
                        setFormUser({ ...formUser, department: e.target.value })
                      }
                    >
                      {departments.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                    Region / Location
                  </label>
                  <div className="relative">
                    <MapPin className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <select
                      required
                      className="w-full bg-slate-50 border-none rounded-xl py-3 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
                      value={formUser.region}
                      onChange={(e) =>
                        setFormUser({ ...formUser, region: e.target.value })
                      }
                    >
                      {regions.map((reg) => (
                        <option key={reg} value={reg}>
                          {reg}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="col-span-2 space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                    System Role
                  </label>
                  <select
                    className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    value={formUser.role}
                    onChange={(e) =>
                      setFormUser({
                        ...formUser,
                        role: e.target.value as UserRole,
                      })
                    }
                  >
                    {roles.map((role) => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2 space-y-2">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Work Role
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsWorkRoleModalOpen(true)}
                      className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      Add Role
                    </button>
                  </div>
                  <select
                    className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
                    value={formUser.workRole || ""}
                    onChange={(e) =>
                      setFormUser({ ...formUser, workRole: e.target.value })
                    }
                  >
                    <option value="">Select a work role (Optional)</option>
                    {workRoles.map((wr) => (
                      <option key={wr.id} value={wr.id}>
                        {wr.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setSubmitError(null);
                  }}
                  className="flex-1 bg-slate-100 text-slate-600 py-3 rounded-xl font-bold hover:bg-slate-200 disabled:opacity-50"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-slate-900 text-white py-3 rounded-xl font-bold hover:bg-slate-800 shadow-lg shadow-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting
                    ? "Saving..."
                    : editingUserId
                      ? "Save Changes"
                      : "Create Account"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {isWorkRoleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
          >
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h4 className="text-2xl font-bold text-slate-900">
                  Add New Work Role
                </h4>
                <p className="text-sm text-slate-500">
                  Create a new job role for staff assignment.
                </p>
              </div>
              <button
                onClick={() => {
                  setIsWorkRoleModalOpen(false);
                  setWorkRoleError(null);
                  setNewWorkRole({ name: "", description: "" });
                }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-all"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleAddWorkRole} className="p-8 space-y-6">
              {workRoleError && (
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-700">
                  {workRoleError}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                  Role Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Senior Mechanic"
                  className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm"
                  value={newWorkRole.name}
                  onChange={(e) =>
                    setNewWorkRole({ ...newWorkRole, name: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                  Description
                </label>
                <textarea
                  placeholder="e.g., Responsible for vehicle maintenance and repairs"
                  rows={3}
                  className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm resize-none"
                  value={newWorkRole.description}
                  onChange={(e) =>
                    setNewWorkRole({
                      ...newWorkRole,
                      description: e.target.value,
                    })
                  }
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsWorkRoleModalOpen(false);
                    setWorkRoleError(null);
                    setNewWorkRole({ name: "", description: "" });
                  }}
                  className="flex-1 bg-slate-100 text-slate-600 py-3 rounded-xl font-bold hover:bg-slate-200 disabled:opacity-50"
                  disabled={isSubmittingWorkRole}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingWorkRole}
                  className="flex-1 bg-slate-900 text-white py-3 rounded-xl font-bold hover:bg-slate-800 shadow-lg shadow-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmittingWorkRole ? "Creating..." : "Create Role"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
