import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Car,
  ClipboardList,
  Wrench,
  BarChart3,
  LogOut,
  User as UserIcon,
  Bell,
  Search,
  Users as UsersIcon,
  Menu,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { User, UserRole, Vehicle, VehicleRequest } from "./types";
import { cn } from "./lib/utils";
import { api } from "./services/api";

// Components
import Dashboard from "./components/Dashboard";
import VehicleInventory from "./components/VehicleInventory";
import RequestsList from "./components/RequestsList";
import MaintenancePortal from "./components/MaintenancePortal";
import ReportsView from "./components/ReportsView";
import Login from "./components/Login";
import UserManager from "./components/UserManager";
import FuelManager from "./components/FuelManager";
import BackupHistory from "./components/BackupHistory";
import Settings from "./components/Settings";
import { Fuel, HardDrive, Settings2 } from "lucide-react";

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeSection, setActiveSection] = useState<string>("dashboard");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [requests, setRequests] = useState<VehicleRequest[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const savedUser = localStorage.getItem("vms_user");
    const token = localStorage.getItem("vms_token");
    const savedTheme = localStorage.getItem("vms_theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
    }
    if (savedUser && token) {
      try {
        const parsed = JSON.parse(savedUser) as Partial<User>;
        const roles: UserRole[] = [
          "NORMAL_WORKER",
          "TEAM_LEADER",
          "DIRECTORATE",
          "DEPUTY_G_DIRECTOR",
          "G_DIRECTOR",
          "DRIVER",
          "CENTRAL_AUTHORITY",
        ];
        if (
          typeof parsed.id === "string" &&
          typeof parsed.name === "string" &&
          typeof parsed.role === "string" &&
          roles.includes(parsed.role as UserRole)
        ) {
          setCurrentUser(parsed as User);
        } else {
          localStorage.removeItem("vms_user");
          localStorage.removeItem("vms_token");
        }
      } catch {
        localStorage.removeItem("vms_user");
        localStorage.removeItem("vms_token");
      }
    }
    setIsInitialLoad(false);
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchData();
    }
  }, [currentUser]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("vms_theme", theme);
  }, [theme]);

  const fetchData = async () => {
    try {
      const [vData, rData] = await Promise.all([
        api.getVehicles(),
        api.getRequests(),
      ]);
      setVehicles(Array.isArray(vData) ? vData : []);
      setRequests(Array.isArray(rData) ? rData : []);
    } catch (err) {
      console.error("Fetch error:", err);
    }
  };

  const handleLogin = (user: User, token: string) => {
    localStorage.setItem("vms_token", token);
    localStorage.setItem("vms_user", JSON.stringify(user));
    setCurrentUser(user);
    setActiveSection("dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("vms_token");
    localStorage.removeItem("vms_user");
    setCurrentUser(null);
  };

  if (isInitialLoad) return null;
  if (!currentUser) return <Login onLogin={handleLogin} />;

  const navItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      roles: [
        "CENTRAL_AUTHORITY",
        "DIRECTORATE",
        "DEPUTY_G_DIRECTOR",
        "G_DIRECTOR",
        "TEAM_LEADER",
        "NORMAL_WORKER",
        "DRIVER",
      ],
    },
    {
      id: "vehicles",
      label: "Fleet Inventory",
      icon: Car,
      roles: [
        "CENTRAL_AUTHORITY",
        "DIRECTORATE",
        "DEPUTY_G_DIRECTOR",
        "G_DIRECTOR",
      ],
    },
    {
      id: "requests",
      label: "Usage Requests",
      icon: ClipboardList,
      roles: [
        "CENTRAL_AUTHORITY",
        "DIRECTORATE",
        "DEPUTY_G_DIRECTOR",
        "G_DIRECTOR",
        "TEAM_LEADER",
        "NORMAL_WORKER",
        "DRIVER",
      ],
    },
    {
      id: "fuel",
      label: "Fuel Request",
      icon: Fuel,
      roles: ["CENTRAL_AUTHORITY", "DIRECTORATE", "G_DIRECTOR", "DRIVER"],
    },
    {
      id: "maintenance",
      label: "Garage & Alarms",
      icon: Wrench,
      roles: ["CENTRAL_AUTHORITY", "DRIVER"],
    },
    {
      id: "users",
      label: "User Admin",
      icon: UsersIcon,
      roles: ["CENTRAL_AUTHORITY"],
    },
    {
      id: "backups",
      label: "System Backup",
      icon: HardDrive,
      roles: ["CENTRAL_AUTHORITY"],
    },
    {
      id: "reports",
      label: "Analytics",
      icon: BarChart3,
      roles: [
        "CENTRAL_AUTHORITY",
        "DIRECTORATE",
        "DEPUTY_G_DIRECTOR",
        "G_DIRECTOR",
      ],
    },
    {
      id: "settings",
      label: "Settings",
      icon: Settings2,
      roles: [
        "CENTRAL_AUTHORITY",
        "DIRECTORATE",
        "DEPUTY_G_DIRECTOR",
        "G_DIRECTOR",
        "TEAM_LEADER",
        "NORMAL_WORKER",
        "DRIVER",
      ],
    },
  ];

  const filteredNavItems = navItems.filter((item) =>
    item.roles.includes(currentUser.role),
  );

  const renderSection = () => {
    switch (activeSection) {
      case "dashboard":
        return (
          <Dashboard
            user={currentUser}
            vehicles={vehicles}
            requests={requests}
            onSetSection={setActiveSection}
          />
        );
      case "vehicles":
        return (
          <VehicleInventory
            user={currentUser}
            vehicles={vehicles}
            setVehicles={setVehicles}
          />
        );
      case "requests":
        return (
          <RequestsList
            user={currentUser}
            requests={requests}
            setRequests={setRequests}
            vehicles={vehicles}
            setVehicles={setVehicles}
          />
        );
      case "fuel":
        return <FuelManager user={currentUser} vehicles={vehicles} />;
      case "maintenance":
        return (
          <MaintenancePortal
            user={currentUser}
            vehicles={vehicles}
            setVehicles={setVehicles}
          />
        );
      case "users":
        return <UserManager />;
      case "backups":
        return <BackupHistory />;
      case "reports":
        return <ReportsView vehicles={vehicles} requests={requests} />;
      case "settings":
        return (
          <Settings
            user={currentUser}
            theme={theme}
            onToggleTheme={() => setTheme(theme === "light" ? "dark" : "light")}
          />
        );
      default:
        return (
          <Dashboard
            user={currentUser}
            vehicles={vehicles}
            requests={requests}
            onSetSection={setActiveSection}
          />
        );
    }
  };

  return (
    <div
      className={cn(
        "flex h-screen overflow-hidden",
        theme === "dark"
          ? "bg-slate-950 text-slate-100"
          : "bg-[#f8fafc] text-slate-900",
      )}
    >
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      <aside
        className={cn(
          "fixed lg:relative w-72 bg-slate-900 text-white flex flex-col shrink-0 h-full z-50 transition-transform duration-300 transform no-print",
          isSidebarOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0",
        )}
      >
        <div className="p-8">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                <Car className="w-6 h-6 text-white" />
              </div>
              <h1 className="font-bold text-xl leading-tight tracking-tight">
                ESAA <span className="text-blue-400">VMS</span>
              </h1>
            </div>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="lg:hidden p-2 text-slate-400"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <nav className="space-y-1.5">
            {filteredNavItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveSection(item.id);
                  setIsSidebarOpen(false);
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group text-sm font-bold",
                  activeSection === item.id
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white",
                )}
              >
                <item.icon
                  className={cn(
                    "w-5 h-5",
                    activeSection === item.id
                      ? "text-white"
                      : "group-hover:text-white",
                  )}
                />
                <span className="tracking-tight">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto p-6 border-t border-slate-800">
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-800/40 mb-6">
            <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center flex-shrink-0">
              <UserIcon className="w-6 h-6 text-slate-300" />
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold truncate">{currentUser.name}</p>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                {currentUser.role.replace("_", " ")}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-rose-400 hover:bg-rose-500/10 transition-colors font-bold text-sm mb-6"
          >
            <LogOut className="w-5 h-5" />
            <span>Sign Out</span>
          </button>

          <footer className="px-4">
            <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest text-center">
              App Version 2.0.4
              <br />
              © ESAA VMS <br />
              OWNER: ESAA
            </p>
          </footer>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6 lg:px-10 shrink-0 no-print">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 -ml-2 lg:hidden text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
            <h2 className="text-2xl font-black text-slate-900 capitalize tracking-tighter hidden sm:block">
              {activeSection.replace("-", " ")}
            </h2>
          </div>

          <div className="flex items-center gap-4 lg:gap-8">
            <div className="relative group hidden md:block">
              <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Global Search..."
                className="bg-slate-50 border-none rounded-2xl pl-11 pr-6 py-2.5 text-sm font-medium focus:ring-2 focus:ring-blue-500 w-48 transition-all focus:w-64 outline-none"
              />
            </div>

            <div className="flex items-center gap-1">
              <button className="relative p-3 text-slate-400 hover:text-blue-600 transition-colors border-none bg-transparent">
                <Bell className="w-5 h-5" />
                <span className="absolute top-3 right-3 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
              </button>
              <div className="w-px h-8 bg-slate-200 mx-2 hidden sm:block"></div>
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">
                  Access Level
                </span>
                <span className="text-xs font-bold text-blue-600">
                  {currentUser.role.split("_")[0]}
                </span>
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 lg:p-10 relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="max-w-7xl mx-auto"
            >
              {renderSection()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
import axios from "axios";

interface EthioTelecomSmsResponse {
  statusCode: string;
  statusMessage: string;
  [key: string]: any; // for extra properties if any
}

const ETHIO_SMS_USER = process.env.ETHIO_SMS_USER || "";
const ETHIO_SMS_PASS = process.env.ETHIO_SMS_PASS || "";
const SENDER_ID = process.env.SENDER_ID || "";
const ETHIO_SMS_GATEWAY_URL = "https://smsc.ethionet.et:8080/api";

/**
 * Sends an SMS message via Ethiotelecom Bulk SMS Gateway.
 * @param to The destination phone number in international format.
 * @param message The message body.
 * @returns The parsed Ethiotelecom gateway response.
 */
export async function sendEthioSms(
  to: string,
  message: string,
): Promise<EthioTelecomSmsResponse> {
  try {
    // Ethiotelecom may accept either query params or JSON.
    // Let's use JSON body as default, adapt as needed.
    const payload = {
      Username: ETHIO_SMS_USER,
      Password: ETHIO_SMS_PASS,
      Dest_Addr: to,
      Sender_Id: SENDER_ID,
      Message: message,
      // Add further params as required by real API
    };

    const response = await axios.post(ETHIO_SMS_GATEWAY_URL, payload, {
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 6000, // 6 seconds timeout
    });

    // Ethiotelecom may return XML or JSON. Check 'content-type' header.
    if (
      response.headers["content-type"] &&
      response.headers["content-type"].includes("application/json")
    ) {
      // Already parsed by Axios
      return {
        statusCode: response.data.statusCode || "",
        statusMessage: response.data.statusMessage || "",
        ...response.data,
      };
    } else if (
      typeof response.data === "string" &&
      response.data.trim().startsWith("<")
    ) {
      // Parse XML response if required
      // Simple extraction for status code and message using regex (for demo)
      const statusCodeMatch = response.data.match(
        /<statusCode>(.*?)<\/statusCode>/,
      );
      const statusMessageMatch = response.data.match(
        /<statusMessage>(.*?)<\/statusMessage>/,
      );
      return {
        statusCode: statusCodeMatch ? statusCodeMatch[1] : "",
        statusMessage: statusMessageMatch ? statusMessageMatch[1] : "",
      };
    } else {
      return {
        statusCode: "",
        statusMessage: "Unrecognized response format",
      };
    }
  } catch (err: any) {
    // Basic error logging
    console.error("[EthioTelecom SMS] Failed to send SMS:", err);
    return {
      statusCode: "ERR",
      statusMessage: err.message || "Unknown Error",
    };
  }
}
