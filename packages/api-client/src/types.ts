/** Core DTOs exchanged with the Master Plane BFF. Mirrors apps/bff models. */
export type Status = "up" | "degraded" | "down" | "idle";
export type ServiceKind = "platform" | "domain" | "pjp";

export interface Me {
  sub: string;
  name: string;
  email: string;
  role: string;
  roleName: string;
  permissions: string[];
}

export interface Service {
  id: string;
  name: string;
  domain: string;
  kind: ServiceKind;
  url: string;
  tier: number;
  inst: number;
  region: string;
  ver: string;
  team: string;
  ro?: boolean;
}

export interface SnapNode extends Service {
  status: Status;
  pos: { x: number; y: number };
  rps: number;
  err: number;
  p99: number;
  cpu: number;
  mem: number;
}
export interface SnapEdge {
  from: string;
  to: string;
  rps: number;
  err: number;
  p99: number;
  status: Status;
}
export interface Snapshot {
  nodes: SnapNode[];
  edges: SnapEdge[];
  at: number;
  intervalSec: number;
}

export interface Tenant {
  id: string;
  name: string;
  plan: string;
  status: string;
  users: number;
  domains: string[];
  region: string;
  created: string;
}

export interface AuditEvent {
  id: string;
  action: string;
  target: string;
  result: string;
  sev: string;
  actor: string;
  role: string;
  at: number;
  trace: string;
  ip: string;
}

export interface Role {
  id: string;
  name: string;
  members: number;
  color: string;
  desc: string;
  grants: Record<string, number>;
}

export interface ConfigEntry {
  ns: string;
  key: string;
  val: string;
  type: string;
  env: string;
  editable: boolean;
  by: string;
  at: string;
  locked?: boolean;
}

export interface RegisterServiceInput {
  id: string;
  name: string;
  url: string;
  kind: ServiceKind;
  team?: string;
  region?: string;
  inst?: number;
}
