import { Link } from "@tanstack/react-router";
import {
  Building2,
  Users,
  LayoutDashboard,
  ChartNoAxesCombined,
  ChevronDown,
  ShieldCheck,
  LogIn,
  LogOut,
  ArrowUpRight,
  Layers3,
  UserCog,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
export function WorkforceShell({
  children,
  demo,
  section = "employees",
  email = "",
  isAdmin = false,
}: {
  children: ReactNode;
  demo: boolean;
  section?: string;
  email?: string;
  isAdmin?: boolean;
}) {
  const items = [
    {
      key: "overview",
      label: "Overview",
      icon: LayoutDashboard,
      path: demo ? "/" : "/workspace",
    },
    {
      key: "employees",
      label: "Employees",
      icon: Users,
      path: demo ? "/employees" : "/workspace/employees",
    },
    {
      key: "departments",
      label: "Departments",
      icon: Building2,
      path: demo ? "/departments" : "/workspace/departments",
    },
    {
      key: "reports",
      label: "Reports",
      icon: ChartNoAxesCombined,
      path: demo ? "/reports" : "/workspace/reports",
    },
    ...(!demo && isAdmin
      ? [{ key: "users", label: "Users", icon: UserCog, path: "/workspace/users" as const }]
      : []),
  ];
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="flex items-center gap-2.5 mb-0 sm:mb-10">
          <span className="brand-icon flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Layers3 size={19} />
          </span>
          <div className="brand-word text-lg font-semibold">
            WorkForce <span className="text-shell-muted">HQ</span>
            <div className="brand-caption text-[9px] font-normal text-shell-muted mt-1">
              HITACHI ENERGY
            </div>
          </div>
        </Link>
        <div className="side-section text-[10px] text-shell-muted px-3 mb-3">WORKSPACE</div>
        <nav className="space-y-1">
          {items.map((item) => (
            <Button
              asChild
              variant="ghost"
              className={`side-link ${section === item.key ? "active" : ""}`}
              key={item.key}
              title={item.label}
            >
              <Link to={item.path}>
                <item.icon size={18} />
                <span className="nav-label">{item.label}</span>
              </Link>
            </Button>
          ))}
        </nav>
        <div className="side-bottom mt-9 px-3">
          <div className="side-section text-[10px] text-shell-muted mb-4">FACILITY</div>
          <div className="flex gap-3 items-center text-sm">
            <Building2 size={16} className="text-shell-muted" />
            <span className="nav-label">Main facility</span>
          </div>
          <div className="nav-label text-[11px] text-shell-muted ml-7 mt-2">
            One location · One workforce
          </div>
        </div>
        <div className="sidebar-footer mt-auto">
          <div className="border-t border-shell-muted/20 pt-5 flex gap-2.5 px-2">
            <span className="flex size-8 items-center justify-center rounded-md bg-shell-foreground/10">
              <ShieldCheck size={16} />
            </span>
            <div className="min-w-0">
              <p className="text-xs truncate">{demo ? "Workforce workspace" : email}</p>
              <p className="text-[10px] text-shell-muted mt-1">
                {demo ? "Fictional sample records" : "Secure management access"}
              </p>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="h-16 bg-card border-b border-border flex items-center justify-between px-5 sm:px-9">
          <div className="text-xs text-muted-foreground flex items-center gap-2">
            <span className="hidden sm:inline">Workspace</span>
            <span className="hidden sm:inline">/</span>
            <span className="text-foreground capitalize">{section}</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden md:flex items-center gap-2 text-xs text-muted-foreground">
              <span className="size-1.5 rounded-full bg-success" /> Main facility{" "}
              <ChevronDown size={13} />
            </span>
            {demo ? (
              <Button asChild variant="outline" size="sm">
                <Link to="/auth">
                  <LogIn /> Sign in
                </Link>
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => supabase.auth.signOut()}
                title="Sign out"
              >
                <LogOut />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            )}
          </div>
        </header>
        {children}
        <footer className="px-5 sm:px-9 pb-6 flex justify-between text-[10px] text-muted-foreground">
          <span>© 2026 Hitachi Energy · WorkForce HQ</span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={11} /> Internal use only
          </span>
        </footer>
      </div>
    </div>
  );
}
export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap justify-between gap-4 items-end mb-7">
      <div>
        <div className="text-[10px] text-primary font-semibold mb-2 uppercase">{eyebrow}</div>
        <h1 className="text-[28px] font-semibold leading-tight">{title}</h1>
        <p className="mt-2 text-[13px] text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}
export function DemoNotice() {
  return (
    <div className="mt-5 flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <ShieldCheck size={13} /> Sample workspace · Fictional employee records
      </span>
      <Link to="/auth" className="flex items-center gap-1 text-primary shrink-0">
        Open your workspace <ArrowUpRight size={12} />
      </Link>
    </div>
  );
}
