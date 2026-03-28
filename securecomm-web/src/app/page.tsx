import { PublicNavbar } from "@/components/navigation";
import { Button, SectionCard } from "@/components/ui";

export default function LandingPage() {
  return (
    <div className="page-shell">
      <PublicNavbar />
      <main className="mx-auto flex max-w-4xl flex-col items-start gap-12 px-6 py-20 md:py-40">
        <div className="flex flex-col gap-6 w-full">
          <h1 className="text-6xl font-black tracking-tighter uppercase leading-none md:text-8xl">
            SecureComm
          </h1>
          <p className="max-w-2xl text-xl leading-relaxed text-zinc-700 md:text-2xl">
            End-to-end encrypted messaging for university security projects. Built for researchers, by researchers.
          </p>
        </div>
        <div className="flex flex-wrap gap-4 w-full">
          <Button href="/register" variant="solid" className="min-w-[160px] border-2 px-8 py-4 text-base">
            Register
          </Button>
          <Button href="/login" variant="outline" className="min-w-[160px] border-2 px-8 py-4 text-base">
            Login
          </Button>
        </div>
        <div className="grid w-full grid-cols-1 gap-0 border-l border-t border-zinc-200 md:grid-cols-3">
          <SectionCard title="Password + OTP">
            <p className="text-sm text-muted">
              Two-step login flow for the project demo using password authentication followed by OTP verification.
            </p>
          </SectionCard>
          <SectionCard title="Contact Verification">
            <p className="text-sm text-muted">
              Fingerprint visibility, verified contact state, and key-change warnings are available in the chat workflow.
            </p>
          </SectionCard>
          <SectionCard title="Timed Messages">
            <p className="text-sm text-muted">
              One-to-one conversations support delivery states, offline queue behavior, and timed self-destruct settings.
            </p>
          </SectionCard>
        </div>
      </main>
      <footer className="border-t border-zinc-200 px-6 py-12 md:px-20">
        <div className="mx-auto flex max-w-6xl flex-col gap-10">
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bold uppercase tracking-tighter">SecureComm</span>
              </div>
              <p className="text-xs uppercase tracking-widest text-muted">COMP3334 Secure Messaging Prototype</p>
            </div>
            <div className="flex flex-wrap gap-8">
              <span className="text-xs font-bold uppercase tracking-widest">Password + OTP</span>
              <span className="text-xs font-bold uppercase tracking-widest">1-to-1 E2EE</span>
              <span className="text-xs font-bold uppercase tracking-widest">TTL Messaging</span>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-zinc-100 pt-8">
            <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-400">
              2026 Course Project Prototype. Prepared for demonstration only.
            </p>
            <div className="flex gap-4 text-zinc-400">
              <span className="text-sm">P2P</span>
              <span className="text-sm">E2EE</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
