"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppState } from "@/components/app-state";

export default function LoginPage() {
  const router = useRouter();
  const { beginLogin, registeredIdentifier, isAuthenticated } = useAppState();
  const [identifier, setIdentifier] = useState(registeredIdentifier);
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState("Use the saved demo account or your newly registered account.");
  const statusClass = status.includes("accepted") || status.includes("authenticated")
    ? "border-black bg-black text-white"
    : status.includes("not found") || status.includes("mismatch") || status.includes("Invalid")
      ? "border-red-300 bg-red-50 text-red-700"
      : "border-black bg-panel text-black";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setIsSubmitting(true);
    const result = await beginLogin(identifier, password);
    setStatus(result.message);
    setIsSubmitting(false);

    if (result.ok) {
      router.push("/otp");
    }
  }

  return (
    <div className="page-shell flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md border border-black bg-white shadow-[6px_6px_0_0_#111]">
        <header className="flex items-center justify-between border-b border-black px-6 py-5">
          <div>
            <p className="section-title">SecureMsg</p>
            <h1 className="mt-2 text-3xl font-black uppercase tracking-tight">
              Login Required
            </h1>
          </div>
          <p className="mono text-[10px] uppercase text-muted">build 0.1</p>
        </header>
        <main className="px-8 py-8">
          <p className="mb-6 text-sm uppercase tracking-[0.14em] text-muted">
            Access encrypted messaging node
          </p>
          <div className={`mb-6 border p-4 text-xs leading-6 ${statusClass}`}>
            {status}
          </div>
          <form className="space-y-6" onSubmit={handleSubmit}>
            <label className="flex flex-col gap-2">
              <span className="section-title">Username or Email</span>
              <input
                className="border-2 border-black px-4 py-3 text-sm"
                onChange={(event) => setIdentifier(event.target.value)}
                placeholder="student01"
                type="text"
                value={identifier}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="section-title">Passcode</span>
              <input
                className="border-2 border-black px-4 py-3 text-sm"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter password"
                type="password"
                value={password}
              />
            </label>
            <button
              className="flex w-full items-center justify-center bg-black px-5 py-4 text-sm font-black uppercase tracking-[0.18em] text-white disabled:opacity-50"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? "Authorizing..." : "Authorize Session"}
            </button>
          </form>
          <div className="mt-8 border-t border-zinc-200 pt-6 text-center">
            <p className="text-xs font-bold uppercase text-muted">
              No access code?
              <Link className="ml-1 underline underline-offset-4" href="/register">
                Request registration
              </Link>
            </p>
            {isAuthenticated ? (
              <p className="mt-3 text-[10px] uppercase tracking-widest text-muted">
                Session already authenticated. Open
                <Link className="ml-1 underline underline-offset-4" href="/chat">
                  chat
                </Link>
              </p>
            ) : null}
          </div>
        </main>
        <div className="h-1 bg-black" />
      </div>
    </div>
  );
}
