"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { AuthNavbar } from "@/components/navigation";
import { useAppState } from "@/components/app-state";

export default function RegisterPage() {
  const { registerAccount, otpSetupSecret } = useAppState();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [status, setStatus] = useState(
    "Create an account for the secure messaging system. After registration, save the OTP setup secret before logging in.",
  );
  const statusClass = status.includes("successful")
    ? "border-black bg-black text-white"
    : status.includes("must") || status.includes("Provide") || status.includes("do not match")
      || status.includes("already in use") || status.includes("failed")
      ? "border-red-300 bg-red-50 text-red-700"
      : "border-black bg-panel text-black";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!identifier || !password || !confirmPassword) {
      setStatus("Provide a username/email, password, and matching confirmation.");
      return;
    }

    if (password.length < 10 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
      setStatus("Password must be at least 10 characters and include uppercase, lowercase, and a number.");
      return;
    }

    if (password !== confirmPassword) {
      setStatus("Password and confirmation do not match.");
      return;
    }

    setIsSubmitting(true);
    const result = await registerAccount(identifier, password);
    setStatus(result.message);
    setIsSubmitting(false);

    if (result.ok) {
      setRegistrationComplete(true);
    }
  }

  return (
    <div className="page-shell flex min-h-screen flex-col">
      <AuthNavbar title="SecureMsg" />
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-[440px]">
          <div className="mb-8">
            <h2 className="text-3xl tracking-tight">Create Account</h2>
            <p className="mt-2 text-sm text-muted">
              Join our end-to-end encrypted communication network.
            </p>
          </div>
          <div className={`mb-6 border p-4 text-sm ${statusClass}`}>
            {status}
          </div>
          {registrationComplete && otpSetupSecret ? (
            <div className="mb-6 border border-black bg-panel p-4 text-sm">
              <p className="section-title">OTP Setup Secret</p>
              <p className="mt-3 text-sm text-muted">
                Add this secret to your authenticator app now. This setup value should only be
                shown during enrollment, not during normal login.
              </p>
              <div className="mono mt-4 border border-zinc-300 bg-white px-4 py-3 text-sm break-all">
                {otpSetupSecret}
              </div>
              <div className="mt-4 flex items-center justify-between gap-4">
                <p className="text-[10px] uppercase tracking-[0.16em] text-muted">
                  Save it before continuing
                </p>
                <Link
                  className="border border-black bg-black px-4 py-2 text-xs font-bold uppercase tracking-widest text-white"
                  href="/login"
                >
                  Continue to Login
                </Link>
              </div>
            </div>
          ) : null}
          <form className="space-y-5" onSubmit={handleSubmit}>
            <label className="flex flex-col gap-2">
              <span className="section-title">Username or Email</span>
              <input
                className="border border-zinc-300 px-4 py-3 text-sm"
                onChange={(event) => setIdentifier(event.target.value)}
                placeholder="yourname@example.com"
                type="text"
                value={identifier}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="section-title">Password</span>
              <input
                className="border border-zinc-300 px-4 py-3 text-sm"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter password"
                type="password"
                value={password}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="section-title">Confirm Password</span>
              <input
                className="border border-zinc-300 px-4 py-3 text-sm"
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Repeat password"
                type="password"
                value={confirmPassword}
              />
            </label>
            <button
              className="flex w-full items-center justify-center bg-black px-6 py-3.5 text-sm font-bold text-white disabled:opacity-50"
              disabled={isSubmitting || registrationComplete}
              type="submit"
            >
              {isSubmitting ? "Creating..." : "Create Secure Account"}
            </button>
            <div className="flex items-center justify-center gap-2 pt-2 text-sm">
              <span className="text-muted">Already have an account?</span>
              <Link className="font-bold underline underline-offset-4" href="/login">
                Login
              </Link>
            </div>
          </form>
          <div className="mt-8 border-t border-zinc-200 pt-8">
            <p className="text-center text-[10px] uppercase tracking-[0.2em] text-muted">
              Authenticator-based OTP required
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
