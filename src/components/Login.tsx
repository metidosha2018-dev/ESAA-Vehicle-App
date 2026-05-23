import React, { useState } from "react";
import { LogIn, Lock, User as UserIcon, Car, ShieldAlert } from "lucide-react";
import { motion } from "motion/react";
import { api } from "../services/api";

interface LoginProps {
  onLogin: (user: any, token: string) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState("");
  const [isSendingRecovery, setIsSendingRecovery] = useState(false);

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError("");
    setForgotSuccess("");
    setIsSendingRecovery(true);

    try {
      const data = await api.forgotPassword(identifier);
      setForgotSuccess(
        data?.message || "Recovery email sent if the account exists.",
      );
      setIdentifier("");
    } catch (err: any) {
      setForgotError(err?.message || "Failed to send recovery email.");
    } finally {
      setIsSendingRecovery(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const data = await api.login({ username, password });
      if (!data?.token || !data?.user) {
        setError("Invalid username or password");
        return;
      }
      onLogin(data.user, data.token);
    } catch (err) {
      setError("Invalid username or password");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200 border border-slate-100 overflow-hidden"
      >
        <div className="bg-slate-900 p-8 text-center text-white relative">
          <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-500/20">
            <Car className="w-10 h-10" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">ESAA VMS</h1>
          <p className="text-slate-400 text-sm mt-1">
            Electric Service Administration Authority
          </p>

          <div className="absolute top-4 right-4 group">
            <ShieldAlert className="w-5 h-5 text-slate-700 cursor-help" />
            <div className="absolute top-full right-0 mt-2 p-2 bg-white text-slate-900 text-[10px] font-bold rounded shadow-xl hidden group-hover:block whitespace-nowrap z-50">
              Admin: admin / admin123
            </div>
          </div>
        </div>

        <form
          onSubmit={forgotMode ? handleForgotSubmit : handleSubmit}
          className="p-8 space-y-6"
        >
          {error && (
            <div className="bg-rose-50 text-rose-600 p-3 rounded-xl text-sm font-bold border border-rose-100 animate-shake">
              {error}
            </div>
          )}

          <div className="space-y-4">
            {forgotMode ? (
              <>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                    Username or Recovery Email
                  </label>
                  <div className="relative">
                    <UserIcon className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className="w-full bg-slate-50 border-none rounded-xl py-3 pl-11 pr-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold"
                      placeholder="Enter username or recovery email"
                    />
                  </div>
                </div>
                <p className="text-sm text-slate-400 px-1">
                  We will send a temporary password to your registered recovery
                  email.
                </p>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                    Username
                  </label>
                  <div className="relative">
                    <UserIcon className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-slate-50 border-none rounded-xl py-3 pl-11 pr-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold"
                      placeholder="Enter your system username"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-slate-50 border-none rounded-xl py-3 pl-11 pr-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            type="submit"
            disabled={forgotMode ? isSendingRecovery : isLoading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <>
                <LogIn className="w-5 h-5" />
                <span>Sign In</span>
              </>
            )}
          </button>

          {forgotMode && (
            <div className="space-y-4 pt-4">
              {forgotError && (
                <div className="bg-rose-50 text-rose-600 p-3 rounded-xl text-sm font-bold border border-rose-100">
                  {forgotError}
                </div>
              )}
              {forgotSuccess && (
                <div className="bg-emerald-50 text-emerald-700 p-3 rounded-xl text-sm font-bold border border-emerald-100">
                  {forgotSuccess}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col items-center gap-4">
            {forgotMode ? (
              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setForgotError("");
                  setForgotSuccess("");
                }}
                className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-blue-500 transition-colors"
              >
                Back to Sign In
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setForgotMode(true)}
                className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-blue-500 transition-colors"
              >
                Forgot Password?
              </button>
            )}
          </div>
        </form>
      </motion.div>
    </div>
  );
}
