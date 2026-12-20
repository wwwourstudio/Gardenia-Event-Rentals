import { BarChart3, BrainCircuit, CalendarDays, Cloud, FileText, Globe2, Images, LayoutDashboard, Mail, Package, PlugZap, Settings2, ShoppingBag, Tags, Users } from "lucide-react";

export const adminNavigation = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, group: "DAILY OPERATIONS", start: true, className: "nav-overview", keywords: "home daily focus workflows preflight learning history" },
  { to: "/dashboard/quotes", label: "Quote requests", icon: FileText, group: "DAILY OPERATIONS", start: false, className: "nav-quotes", keywords: "inquiries sales proposals" },
  { to: "/dashboard/orders", label: "Orders & payments", icon: ShoppingBag, group: "DAILY OPERATIONS", start: false, className: "nav-orders", keywords: "bookings balances deposits collections" },
  { to: "/dashboard/calendar", label: "Inventory calendar", icon: CalendarDays, group: "DAILY OPERATIONS", start: false, className: "nav-calendar", keywords: "events stock conflicts delivery" },
  { to: "/dashboard/clients", label: "Clients", icon: Users, group: "DAILY OPERATIONS", start: false, className: "nav-clients", keywords: "contacts customers" },
  { to: "/dashboard/email", label: "Correspondence", icon: Mail, group: "DAILY OPERATIONS", start: false, className: "nav-email", keywords: "email inbox drafts messages" },
  { to: "/dashboard/products", label: "Products", icon: Package, group: "COLLECTION & CONTENT", start: true, className: "nav-products", keywords: "rentals catalog inventory prices" },
  { to: "/dashboard/categories", label: "Categories", icon: Tags, group: "COLLECTION & CONTENT", start: false, className: "nav-categories", keywords: "rental groups" },
  { to: "/dashboard/gallery", label: "Galleries", icon: Images, group: "COLLECTION & CONTENT", start: false, className: "nav-gallery", keywords: "images photos portfolio" },
  { to: "/dashboard/journal", label: "Journal", icon: FileText, group: "COLLECTION & CONTENT", start: false, className: "nav-journal", keywords: "blog write stories posts" },
  { to: "/dashboard/website", label: "Website & publishing", icon: Globe2, group: "COLLECTION & CONTENT", start: false, className: "nav-website", keywords: "public pages preview publish deploy release connect photos website sync content" },
  { to: "/dashboard/intelligence", label: "Intelligence lab", icon: BrainCircuit, group: "INSIGHTS & GUIDANCE", start: true, className: "nav-intelligence", keywords: "jepa compass world model ai local agents helpers workers grounding caption drafts audit training feedback" },
  { to: "/dashboard/analytics", label: "Analytics", icon: BarChart3, group: "INSIGHTS & GUIDANCE", start: false, className: "nav-analytics", keywords: "reports revenue performance" },
  { to: "/dashboard/atelier", label: "ATELIER activity", icon: Images, group: "INSIGHTS & GUIDANCE", start: false, className: "nav-atelier", keywords: "saved boards design briefs requested categories jepa approval review inspiration" },
  { to: "/dashboard/connections", label: "Connections & launch", icon: PlugZap, group: "STUDIO SETTINGS", start: true, className: "nav-connections", keywords: "google github godaddy domain https publish hosting onboarding endpoint contract tests diagnostics services health" },
  { to: "/dashboard/data", label: "Data & access", icon: Cloud, group: "STUDIO SETTINGS", start: false, className: "nav-data", keywords: "firebase database authentication backup" },
  { to: "/dashboard/settings", label: "Settings", icon: Settings2, group: "STUDIO SETTINGS", start: false, className: "nav-settings", keywords: "minimum delivery tax notifications" },
];
