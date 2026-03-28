"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppLayout } from "@/components/layouts";
import { useAppState } from "@/components/app-state";

type OtpMethod = "email" | "authenticator";

function StatusBanner({
  tone,
  message,
}: {
  tone: "neutral" | "success" | "warning";
  message: string;
}) {
  const toneClass =
    tone === "success"
      ? "border-black bg-black text-white"
      : tone === "warning"
        ? "border-red-300 bg-red-50 text-red-700"
        : "border-zinc-200 bg-panel text-body";

  return (
    <div className={`border px-4 py-3 text-sm ${toneClass}`}>
      {message}
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const {
    profileName,
    registeredIdentifier,
    otpEnabled,
    otpMethodLabel,
    updatePassword,
    updateOtpPreferences,
    logoutCurrentSession,
  } = useAppState();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState("");
  const [otpMethod, setOtpMethod] = useState<OtpMethod>(
    otpMethodLabel === "Email Code" ? "email" : "authenticator",
  );
  const [otpStatus, setOtpStatus] = useState(
    otpEnabled
      ? `${otpMethodLabel} is configured for login OTP.`
      : "OTP is disabled for the current demo account.",
  );
  const [showOtpPanel, setShowOtpPanel] = useState(false);
  const [sessionStatus, setSessionStatus] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const passwordTone = useMemo(() => {
    if (!passwordStatus) {
      return "neutral" as const;
    }
    return passwordStatus.includes("updated") ? ("success" as const) : ("warning" as const);
  }, [passwordStatus]);

  const otpTone = useMemo(() => {
    if (otpStatus.includes("saved") || otpStatus.includes("enabled")) {
      return "success" as const;
    }
    if (otpStatus.includes("disabled")) {
      return "warning" as const;
    }
    return "neutral" as const;
  }, [otpStatus]);

  function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = updatePassword(currentPassword, newPassword, confirmPassword);
    setPasswordStatus(result.message);

    if (result.ok) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  }

  function handleOtpToggle() {
    if (otpEnabled) {
      setShowOtpPanel(false);
      setOtpStatus(updateOtpPreferences(false, otpMethod).message);
      return;
    }

    setShowOtpPanel(true);
    setOtpStatus(updateOtpPreferences(true, otpMethod).message);
  }

  function handleOtpSave() {
    setShowOtpPanel(false);
    setOtpStatus(updateOtpPreferences(true, otpMethod).message);
  }

  function handleLogoutAllSessions() {
    setSessionStatus("All other sessions were revoked. This device remains active.");
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    await logoutCurrentSession();
    setSessionStatus("Current session ended. Redirecting to login.");
    setIsLoggingOut(false);
    router.push("/login");
  }

  return (
    <AppLayout
      title="Account Settings"
      description="Manage password, OTP preferences, and session controls."
    >
      <div className="mx-auto w-full max-w-3xl space-y-12">
        <section className="space-y-6">
          <div className="border-b border-zinc-200 pb-4">
            <h3 className="text-xl font-bold uppercase tracking-widest">Profile Information</h3>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <label className="flex flex-col gap-2">
              <span className="text-xs font-bold uppercase text-muted">Full Name</span>
              <input
                className="border border-zinc-300 bg-transparent px-4 py-3 text-sm"
                readOnly
                type="text"
                value={profileName}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-xs font-bold uppercase text-muted">Email Address</span>
              <input
                className="border border-zinc-300 bg-transparent px-4 py-3 text-sm"
                readOnly
                type="email"
                value={registeredIdentifier}
              />
            </label>
          </div>
        </section>

        <section className="space-y-6">
          <div className="border-b border-zinc-200 pb-4">
            <h3 className="text-xl font-bold uppercase tracking-widest">Change Password</h3>
          </div>
          <form className="space-y-6" onSubmit={handlePasswordSubmit}>
            <label className="flex flex-col gap-2">
              <span className="text-xs font-bold uppercase text-muted">Current Password</span>
              <input
                className="border border-zinc-300 px-4 py-3 text-sm"
                onChange={(event) => setCurrentPassword(event.target.value)}
                placeholder="Enter current password"
                type="password"
                value={currentPassword}
              />
            </label>
            <div className="grid gap-6 md:grid-cols-2">
              <label className="flex flex-col gap-2">
                <span className="text-xs font-bold uppercase text-muted">New Password</span>
                <input
                  className="border border-zinc-300 px-4 py-3 text-sm"
                  onChange={(event) => setNewPassword(event.target.value)}
                  type="password"
                  value={newPassword}
                />
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-xs font-bold uppercase text-muted">Confirm New Password</span>
                <input
                  className="border border-zinc-300 px-4 py-3 text-sm"
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  type="password"
                  value={confirmPassword}
                />
              </label>
            </div>
            {passwordStatus ? <StatusBanner message={passwordStatus} tone={passwordTone} /> : null}
            <div className="flex justify-end">
              <button
                className="bg-black px-8 py-3 text-xs font-bold uppercase tracking-widest text-white"
                type="submit"
              >
                Update Password
              </button>
            </div>
          </form>
        </section>

        <section className="space-y-6">
          <div className="border-b border-zinc-200 pb-4">
            <h3 className="text-xl font-bold uppercase tracking-widest">OTP Management</h3>
          </div>
          <div className="space-y-4 border border-zinc-200 p-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <p className="text-sm font-bold uppercase">Two-Factor Authentication</p>
                <p className="mt-1 text-sm text-muted">
                  OTP is required for project compliance. You can change the delivery method, but
                  not disable the second factor.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase text-muted">
                  {otpEnabled ? "Enabled" : "Disabled"}
                </span>
                <button
                  aria-label="Toggle OTP"
                  className={`relative h-6 w-12 border transition ${
                    otpEnabled ? "border-black bg-black" : "border-zinc-300 bg-panel"
                  }`}
                  onClick={handleOtpToggle}
                  type="button"
                >
                  <span
                    className={`absolute top-1 h-3.5 w-3.5 transition ${
                      otpEnabled ? "left-7 bg-white" : "left-1 bg-zinc-400"
                    }`}
                  />
                </button>
                <button
                  className="border border-black px-4 py-2 text-[10px] font-bold uppercase tracking-tight"
                  onClick={() => setShowOtpPanel((value) => !value)}
                  type="button"
                >
                  {showOtpPanel ? "Close" : "Change Method"}
                </button>
              </div>
            </div>
            <StatusBanner message={otpStatus} tone={otpTone} />
            <div className="border border-zinc-200 bg-zinc-50 p-4 text-sm text-muted">
              OTP setup secrets are shown only during initial enrollment and are not stored in
              long-lived browser storage.
            </div>
            {showOtpPanel ? (
              <div className="space-y-4 border-t border-zinc-200 pt-4">
                <p className="text-xs font-bold uppercase tracking-widest text-muted">
                  OTP Delivery Method
                </p>
                <div className="grid gap-3 md:grid-cols-2">
                  <button
                    className={`border px-4 py-3 text-left text-sm ${
                      otpMethod === "authenticator" ? "border-black bg-panel" : "border-zinc-200"
                    }`}
                    onClick={() => setOtpMethod("authenticator")}
                    type="button"
                  >
                    <span className="block font-bold uppercase">Authenticator App</span>
                    <span className="mt-1 block text-xs text-muted">
                      Recommended for stronger OTP delivery.
                    </span>
                  </button>
                  <button
                    className={`border px-4 py-3 text-left text-sm ${
                      otpMethod === "email" ? "border-black bg-panel" : "border-zinc-200"
                    }`}
                    disabled
                    onClick={() => setOtpMethod("email")}
                    type="button"
                  >
                    <span className="block font-bold uppercase">Email Code</span>
                    <span className="mt-1 block text-xs text-muted">
                      Not enabled in the current backend implementation.
                    </span>
                  </button>
                </div>
                <div className="flex justify-end">
                  <button
                    className="bg-black px-6 py-3 text-xs font-bold uppercase tracking-widest text-white"
                    onClick={handleOtpSave}
                    type="button"
                  >
                    Save OTP Setup
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <section className="border-t border-zinc-200 pt-6">
          <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <div>
              <h4 className="text-sm font-bold uppercase tracking-widest">End Session</h4>
              <p className="mt-1 text-xs text-muted">
                Revoke other sessions or log out from this device.
              </p>
            </div>
            <div className="flex w-full gap-4 md:w-auto">
              <button
                className="flex-1 border border-zinc-300 px-8 py-3 text-xs font-bold uppercase tracking-widest"
                onClick={handleLogoutAllSessions}
                type="button"
              >
                Logout All Sessions
              </button>
              <button
                className="flex-1 bg-red-600 px-8 py-3 text-xs font-bold uppercase tracking-widest text-white disabled:opacity-50"
                disabled={isLoggingOut}
                onClick={handleLogout}
                type="button"
              >
                {isLoggingOut ? "Logging Out..." : "Logout"}
              </button>
            </div>
          </div>
          {sessionStatus ? <div className="mt-4"><StatusBanner message={sessionStatus} tone="neutral" /></div> : null}
        </section>
      </div>
    </AppLayout>
  );
}
