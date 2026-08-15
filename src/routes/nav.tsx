import type { ComponentType } from "react";
import {
  Activity,
  AppWindow,
  Archive,
  Box,
  CalendarClock,
  Container,
  Cpu,
  Database,
  FileText,
  Flame,
  Gauge,
  GitBranch,
  Globe,
  HardDrive,
  LayoutDashboard,
  ListTree,
  Monitor,
  Network,
  Package,
  Power,
  Route,
  ScrollText,
  Server,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  TerminalSquare,
  Users,
  Wrench,
  type LucideProps,
} from "lucide-react";
import type { Capabilities } from "@/types/system";

export type FeatureStatus = "ready" | "planned";

export interface NavItem {
  label: string;
  path: string;
  icon: ComponentType<LucideProps>;
  /** Capability required for this feature to be usable. */
  capability?: keyof Capabilities;
  status: FeatureStatus;
  description: string;
}

export interface NavSection {
  id: string;
  label: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    id: "overview",
    label: "Overview",
    items: [
      {
        label: "Dashboard",
        path: "/",
        icon: LayoutDashboard,
        status: "ready",
        description: "System overview, health and quick actions",
      },
    ],
  },
  {
    id: "monitoring",
    label: "Monitoring",
    items: [
      {
        label: "System",
        path: "/monitoring/system",
        icon: Monitor,
        status: "ready",
        description: "Detailed system information",
      },
      {
        label: "Processes",
        path: "/monitoring/processes",
        icon: Activity,
        capability: "systemd",
        status: "planned",
        description: "Graphical process manager",
      },
      {
        label: "Resources",
        path: "/monitoring/resources",
        icon: Gauge,
        status: "planned",
        description: "Realtime CPU, memory, disk and network charts",
      },
    ],
  },
  {
    id: "software",
    label: "Software",
    items: [
      {
        label: "Packages",
        path: "/software/packages",
        icon: Package,
        capability: "apt",
        status: "planned",
        description: "APT and dpkg package management",
      },
      {
        label: "Updates",
        path: "/software/updates",
        icon: Archive,
        capability: "apt",
        status: "planned",
        description: "System and security updates",
      },
      {
        label: "Repositories",
        path: "/software/repositories",
        icon: GitBranch,
        capability: "apt",
        status: "planned",
        description: "APT repositories and PPAs",
      },
      {
        label: "Snap",
        path: "/software/snap",
        icon: Box,
        capability: "snap",
        status: "planned",
        description: "Snap package management",
      },
    ],
  },
  {
    id: "users",
    label: "Users",
    items: [
      {
        label: "Users & Groups",
        path: "/users",
        icon: Users,
        status: "planned",
        description: "Manage user accounts and groups",
      },
    ],
  },
  {
    id: "network",
    label: "Network",
    items: [
      {
        label: "Interfaces",
        path: "/network/interfaces",
        icon: Network,
        status: "planned",
        description: "Network interface management",
      },
      {
        label: "Routing",
        path: "/network/routing",
        icon: Route,
        status: "planned",
        description: "IP routing table",
      },
      {
        label: "DNS",
        path: "/network/dns",
        icon: Globe,
        status: "planned",
        description: "DNS configuration and lookup",
      },
      {
        label: "Network Tools",
        path: "/network/tools",
        icon: Wrench,
        status: "planned",
        description: "Ping, traceroute and connectivity tools",
      },
    ],
  },
  {
    id: "security",
    label: "Security",
    items: [
      {
        label: "Firewall",
        path: "/firewall",
        icon: Flame,
        capability: "ufw",
        status: "planned",
        description: "UFW firewall management",
      },
      {
        label: "Services",
        path: "/services",
        icon: Server,
        capability: "systemd",
        status: "planned",
        description: "Systemd service management",
      },
      {
        label: "Security",
        path: "/security",
        icon: ShieldCheck,
        status: "planned",
        description: "Security audit and hardening",
      },
      {
        label: "SSH",
        path: "/security/ssh",
        icon: TerminalSquare,
        status: "planned",
        description: "SSH server configuration",
      },
      {
        label: "AppArmor",
        path: "/security/apparmor",
        icon: Shield,
        capability: "apparmor",
        status: "planned",
        description: "AppArmor profiles",
      },
    ],
  },
  {
    id: "storage",
    label: "Storage",
    items: [
      {
        label: "Storage",
        path: "/storage",
        icon: HardDrive,
        status: "planned",
        description: "Disks, partitions and mounts",
      },
      {
        label: "Files",
        path: "/files",
        icon: ListTree,
        status: "planned",
        description: "Filesystem browser and disk usage",
      },
    ],
  },
  {
    id: "system",
    label: "System",
    items: [
      {
        label: "Logs",
        path: "/logs",
        icon: ScrollText,
        capability: "journalctl",
        status: "planned",
        description: "Journal and log viewer",
      },
      {
        label: "Scheduled Tasks",
        path: "/tasks",
        icon: CalendarClock,
        capability: "systemdTimers",
        status: "planned",
        description: "Cron jobs and systemd timers",
      },
      {
        label: "Hardware",
        path: "/hardware",
        icon: Cpu,
        status: "planned",
        description: "CPU, GPU, RAM and devices",
      },
      {
        label: "Power",
        path: "/power",
        icon: Power,
        status: "planned",
        description: "Power management and battery",
      },
      {
        label: "Diagnostics",
        path: "/diagnostics",
        icon: Activity,
        status: "planned",
        description: "Automated troubleshooting",
      },
    ],
  },
  {
    id: "advanced",
    label: "Advanced",
    items: [
      {
        label: "Docker",
        path: "/containers/docker",
        icon: Container,
        capability: "docker",
        status: "planned",
        description: "Docker containers and images",
      },
      {
        label: "Virtual Machines",
        path: "/virtual-machines",
        icon: AppWindow,
        capability: "libvirt",
        status: "planned",
        description: "KVM / QEMU virtual machines",
      },
      {
        label: "Backup",
        path: "/backup",
        icon: Database,
        status: "planned",
        description: "Backups and restore",
      },
      {
        label: "History",
        path: "/history",
        icon: FileText,
        status: "planned",
        description: "Administration audit history",
      },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    items: [
      {
        label: "Settings",
        path: "/settings",
        icon: SlidersHorizontal,
        status: "planned",
        description: "Application settings",
      },
    ],
  },
];

/** Whether a nav item should be shown given the detected capabilities. */
export function isNavItemAvailable(item: NavItem, capabilities: Capabilities | null): boolean {
  if (!item.capability) return true;
  if (!capabilities) return true; // unknown yet — show until detected
  return Boolean(capabilities[item.capability]);
}

/** Description shown in the planned-page placeholder. */
export function findNavItem(path: string): NavItem | undefined {
  for (const section of NAV_SECTIONS) {
    const item = section.items.find((i) => i.path === path);
    if (item) return item;
  }
  return undefined;
}
