import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Users, 
  Building2, 
  Shield, 
  ShieldCheck, 
  Database,
  Activity
} from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Patients", href: "/patients", icon: Users },
  { name: "Hospitals", href: "/hospitals", icon: Building2 },
  { name: "Generate Watermark", href: "/watermark", icon: Shield },
  { name: "Verify Watermark", href: "/verify", icon: ShieldCheck },
  { name: "Records", href: "/records", icon: Database },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="flex h-full w-64 flex-col bg-sidebar border-r border-sidebar-border">
      <div className="flex h-16 shrink-0 items-center px-6 bg-sidebar-primary">
        <Activity className="h-6 w-6 text-sidebar-primary-foreground mr-2" />
        <span className="font-bold text-sidebar-primary-foreground tracking-tight">MedMark Security</span>
      </div>
      <div className="flex flex-1 flex-col overflow-y-auto py-4">
        <nav className="flex-1 space-y-1 px-3">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground",
                  "group flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors"
                )}
                data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <item.icon
                  className={cn(
                    isActive ? "text-sidebar-accent-foreground" : "text-sidebar-foreground/70 group-hover:text-sidebar-accent-foreground",
                    "mr-3 h-5 w-5 flex-shrink-0"
                  )}
                  aria-hidden="true"
                />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center px-3 py-2 text-sm font-medium text-sidebar-foreground">
          <div className="w-8 h-8 rounded-full bg-sidebar-primary flex items-center justify-center mr-3 text-sidebar-primary-foreground font-bold">
            Dr
          </div>
          <div>
            <p className="text-sm font-medium">Dr. Admin</p>
            <p className="text-xs text-sidebar-foreground/70">System Administrator</p>
          </div>
        </div>
      </div>
    </div>
  );
}
