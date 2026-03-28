import { ReactNode } from "react";
import { AppNavbar, AuthNavbar } from "@/components/navigation";

export function AuthLayout({
  navTitle = "SecureMsg",
  title,
  description,
  children,
}: {
  navTitle?: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="page-shell flex min-h-screen flex-col">
      <AuthNavbar title={navTitle} />
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md panel">
          <div className="border-b border-black px-6 py-5">
            <p className="section-title">Secure Messaging System</p>
            <h1 className="mt-3 text-3xl font-black uppercase tracking-tight">{title}</h1>
            <p className="mt-2 helper-text">{description}</p>
          </div>
          <div className="px-6 py-6">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function AppLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="page-shell min-h-screen">
      <AppNavbar description={description} title={title} />
      <main className="mx-auto max-w-7xl px-6 py-6">{children}</main>
    </div>
  );
}
