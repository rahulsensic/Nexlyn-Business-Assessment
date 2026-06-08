import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Wordmark } from "@/components/Brand";
import {
  LayoutGrid,
  Workflow,
  Network,
  Zap,
  Boxes,
  ClipboardCheck,
} from "lucide-react";

const NAV = [
  { name: "Process Architect", icon: LayoutGrid, status: "active", to: "/workspace" },
  { name: "SOP Builder", icon: ClipboardCheck, status: "soon" },
  { name: "Workflow Designer", icon: Workflow, status: "soon" },
  { name: "CRM Architecture", icon: Network, status: "soon" },
  { name: "Automation", icon: Zap, status: "soon" },
  { name: "ClickUp System", icon: Boxes, status: "soon" },
  { name: "Process Audit", icon: ClipboardCheck, status: "soon" },
];

export default function Sidebar({ onNavigate }) {
  const location = useLocation();
  return (
    <div className="flex flex-col h-full" data-testid="sidebar">
      <div className="p-5 border-b border-border">
        <Link to="/" onClick={onNavigate}>
          <Wordmark />
        </Link>
      </div>
      <div className="px-3 pt-5 pb-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        Modules
      </div>
      <nav className="px-2 flex-1 overflow-y-auto">
        {NAV.map((item) => {
          const isActive = item.status === "active" && location.pathname === item.to;
          const Icon = item.icon;
          if (item.status === "active") {
            return (
              <Link
                key={item.name}
                to={item.to}
                onClick={onNavigate}
                data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, "-")}`}
                className={`group flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? "bg-muted text-white"
                    : "text-foreground/80 hover:text-white hover:bg-muted"
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? "text-primary" : "text-muted-foreground group-hover:text-primary"}`} />
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          }
          return (
            <div
              key={item.name}
              data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, "-")}-soon`}
              className="flex items-center justify-between gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground/70 cursor-not-allowed select-none"
              aria-disabled="true"
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4" />
                <span>{item.name}</span>
              </span>
              <span className="text-[9px] uppercase tracking-[0.16em] bg-border/70 text-muted-foreground px-1.5 py-0.5 rounded-sm">
                Soon
              </span>
            </div>
          );
        })}
      </nav>
      <div className="mt-auto p-4 border-t border-border">
        <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-1.5">
          Engine
        </div>
        <div className="text-xs text-foreground/80">Claude Sonnet 4.5</div>
        <div className="text-[10px] text-muted-foreground mt-0.5">
          Tuned as senior ops consultant
        </div>
      </div>
    </div>
  );
}
