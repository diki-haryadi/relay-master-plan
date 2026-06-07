/* ============================================================
   MASTER PLANE — client state (Zustand)
   Replaces the prototype App's lifted useState + callbacks.
   Tweaks are persisted to localStorage.
   ============================================================ */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { type AuditEvent, MP, type Service } from "./data";

export type ThemeMode = "dark" | "light";
export type NavMode = "sidebar" | "top" | "command";
export type FontMode = "grotesk" | "plex" | "mono";
export type AccentKey = "indigo" | "azure" | "violet" | "magenta";
export type DensityMode = "comfortable" | "compact";

export interface Tweaks {
  theme: ThemeMode;
  nav: NavMode;
  font: FontMode;
  accent: AccentKey;
  density: DensityMode;
}

interface MPState {
  // tweaks (persisted)
  tweaks: Tweaks;
  setTweak: <K extends keyof Tweaks>(k: K, v: Tweaks[K]) => void;

  // session / auth
  authed: boolean;
  login: () => void;
  logout: () => void;

  // rbac persona
  role: string;
  setRole: (r: string) => void;

  // graph engine
  paused: boolean;
  togglePause: () => void;

  // impersonation
  impersonating: { name: string; email: string } | null;
  setImpersonating: (u: { name: string; email: string } | null) => void;

  // runtime collections
  tenants: typeof MP.TENANTS;
  setTenants: (t: typeof MP.TENANTS) => void;
  config: typeof MP.CONFIG;
  setConfig: (c: typeof MP.CONFIG) => void;
  log: AuditEvent[];
  clients: typeof MP.CLIENTS;
  setClients: (c: typeof MP.CLIENTS) => void;
  sessions: typeof MP.SESSIONS;
  setSessions: (s: typeof MP.SESSIONS) => void;
  orgs: typeof MP.ORGS;
  setOrgs: (o: typeof MP.ORGS) => void;
  idpUsers: typeof MP.IDP_USERS;
  setIdpUsers: (u: typeof MP.IDP_USERS) => void;
  extraServices: Service[];

  // actions
  pushAudit: (action: string, target: string, sev?: string) => void;
  registerService: (svc: Service) => void;
}

const DEFAULT_TWEAKS: Tweaks = {
  theme: "dark",
  nav: "sidebar",
  font: "grotesk",
  accent: "indigo",
  density: "comfortable",
};

export const useStore = create<MPState>()(
  persist(
    (set, get) => ({
      tweaks: DEFAULT_TWEAKS,
      setTweak: (k, v) => set((s) => ({ tweaks: { ...s.tweaks, [k]: v } })),

      authed: false,
      login: () => set({ authed: true }),
      logout: () => set({ authed: false }),

      role: "platform-admin",
      setRole: (role) => set({ role }),

      paused: false,
      togglePause: () => set((s) => ({ paused: !s.paused })),

      impersonating: null,
      setImpersonating: (impersonating) => set({ impersonating }),

      tenants: MP.TENANTS,
      setTenants: (tenants) => set({ tenants }),
      config: MP.CONFIG,
      setConfig: (config) => set({ config }),
      log: MP.buildAudit(60),
      clients: MP.CLIENTS,
      setClients: (clients) => set({ clients }),
      sessions: MP.SESSIONS,
      setSessions: (sessions) => set({ sessions }),
      orgs: MP.ORGS,
      setOrgs: (orgs) => set({ orgs }),
      idpUsers: MP.IDP_USERS,
      setIdpUsers: (idpUsers) => set({ idpUsers }),
      extraServices: [],

      pushAudit: (action, target, sev) => {
        const role = get().role;
        const roleName = MP.ROLES.find((r) => r.id === role)?.name ?? role;
        const evt: AuditEvent = {
          id: `evt_${Date.now()}`,
          action,
          target,
          sev: sev ?? "write",
          result: "success",
          actor: "dimas.prakoso",
          role: roleName,
          at: Date.now(),
          trace: `4bf92f${Math.random().toString(16).slice(2, 12)}`,
          ip: "10.42.0.7",
        };
        set((s) => ({ log: [evt, ...s.log] }));
      },

      registerService: (svc) => {
        set((s) => {
          const slot = MP.FREE_SLOTS[s.extraServices.length % MP.FREE_SLOTS.length];
          return { extraServices: [...s.extraServices, { ...svc, pos: svc.pos || slot }] };
        });
        get().pushAudit("service.register", `${svc.id} → ${svc.url}`, "write");
      },
    }),
    {
      name: "master-plane-tweaks",
      partialize: (s) => ({ tweaks: s.tweaks }),
    },
  ),
);

// ---- RBAC helper ----
export function useCan(): (perm: string) => boolean {
  const role = useStore((s) => s.role);
  const grants = MP.ROLES.find((r) => r.id === role)?.grants ?? {};
  return (perm: string) => !!(grants as Record<string, number>)[perm];
}
