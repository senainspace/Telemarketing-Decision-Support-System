import { Activity, Gauge, LayoutDashboard, MessagesSquare, PhoneCall, PhoneForwarded, Target, Users, Workflow, type LucideIcon } from 'lucide-react';
import type { Role } from '../api/types';

export interface AppRoute {
  path: string;
  label: string; // i18n key
  icon: LucideIcon;
  group: 'operations' | 'analytics' | 'admin';
  roles: Role[];
}

// Single source of truth for the menu, the breadcrumb and role checks.
export const APP_ROUTES: AppRoute[] = [
  { path: '/queue', label: 'nav.queue', icon: PhoneCall, group: 'operations', roles: ['agent'] },
  { path: '/monitor', label: 'nav.monitor', icon: Gauge, group: 'operations', roles: ['manager', 'admin'] },
  { path: '/callbacks', label: 'nav.callbacks', icon: PhoneForwarded, group: 'operations', roles: ['agent'] },
  { path: '/me', label: 'nav.me', icon: Activity, group: 'operations', roles: ['agent'] },
  { path: '/team', label: 'nav.team', icon: Users, group: 'operations', roles: ['manager', 'admin'] },
  { path: '/overview', label: 'nav.overview', icon: LayoutDashboard, group: 'analytics', roles: ['manager', 'admin'] },
  { path: '/planner', label: 'nav.planner', icon: Target, group: 'analytics', roles: ['manager', 'admin'] },
  { path: '/bi', label: 'nav.bi', icon: MessagesSquare, group: 'analytics', roles: ['manager', 'admin'] },
  { path: '/pipeline', label: 'nav.pipeline', icon: Workflow, group: 'admin', roles: ['admin'] },
];

export const NAV_GROUPS: AppRoute['group'][] = ['operations', 'analytics', 'admin'];

export const HOME: Record<Role, string> = { agent: '/queue', manager: '/overview', admin: '/overview' };

export const canAccess = (role: Role, path: string) => APP_ROUTES.some((r) => r.path === path && r.roles.includes(role));
