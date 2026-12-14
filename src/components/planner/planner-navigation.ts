import { BookOpenText, BriefcaseBusiness, CalendarDays, ClipboardCheck, ContactRound, LayoutDashboard, NotebookPen, ReceiptText, Settings, UserRound, UsersRound, Wallet } from "@/components/ui/icons";
export const plannerNavGroups = [
  { label: "Plan", items: [
    { label: "Overview", href: "/planner", icon: LayoutDashboard },
    { label: "Events", href: "/planner/events", icon: CalendarDays },
    { label: "Notes", href: "/planner/notes", icon: NotebookPen },
    { label: "Budget", href: "/planner/budget", icon: Wallet },
    { label: "Tasks", href: "/planner/tasks", icon: ClipboardCheck },
  ] },
  { label: "Business", items: [
    { label: "Profile", href: "/planner/profile", icon: UserRound },
    { label: "Invoices", href: "/planner/invoices", icon: ReceiptText },
    { label: "Vendors", href: "/planner/vendors", icon: BriefcaseBusiness },
    { label: "Clients", href: "/planner/clients", icon: ContactRound },
    { label: "Team", href: "/planner/team", icon: UsersRound },
  ] },
] as const;
export const plannerAccountLinks = [
  { label: "Tutorial", href: "/planner/guide", icon: BookOpenText },
  { label: "Settings", href: "/planner/settings", icon: Settings },
] as const;
