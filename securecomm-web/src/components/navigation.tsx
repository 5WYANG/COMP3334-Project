import Link from "next/link";

const appNavItems = [
  { href: "/chat", label: "Chat" },
  { href: "/contacts", label: "Contacts" },
  { href: "/settings", label: "Settings" },
];

export function PublicNavbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white px-6 py-6 md:px-20">
      <div className="mx-auto flex max-w-6xl items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center justify-center">
            <span className="text-3xl font-black">T</span>
          </div>
          <h2 className="text-xl font-bold tracking-tighter uppercase">SecureComm</h2>
        </div>
        <div className="flex flex-1 items-center justify-end gap-8">
          <div className="hidden md:flex items-center gap-10">
            <span className="text-sm font-medium">Features</span>
            <span className="text-sm font-medium">Security</span>
            <span className="text-sm font-medium">Docs</span>
          </div>
          <Link
            className="inline-flex min-w-[100px] items-center justify-center border-2 border-black bg-black px-6 py-2 text-sm font-bold uppercase text-white"
            href="/login"
          >
            Login
          </Link>
        </div>
      </div>
    </header>
  );
}

export function AuthNavbar({ title = "SecureMsg" }: { title?: string }) {
  return (
    <header className="sticky top-0 z-50 flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-4 md:px-20">
      <div>
        <p className="section-title">{title}</p>
      </div>
      <span className="text-sm text-muted">Help</span>
    </header>
  );
}

export function AppNavbar({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <header className="sticky top-0 z-50 border-b border-black bg-white px-6 py-4">
      <div className="mx-auto flex max-w-7xl flex-col gap-5">
        <div>
          <p className="section-title">SecureComm Console</p>
          <h1 className="mt-2 text-3xl font-black uppercase tracking-tight">{title}</h1>
          <p className="mt-2 helper-text">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {appNavItems.map((item) => (
            <Link
              className="border border-black px-3 py-2 text-xs font-semibold uppercase tracking-[0.1em]"
              href={item.href}
              key={item.href}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}
