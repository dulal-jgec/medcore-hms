// ─────────────────────────────────────────────────────────────
//  DEMO ACCOUNTS — ENV DRIVEN ONLY
//  Real credentials NEVER hardcoded here.
// ─────────────────────────────────────────────────────────────

const RAW = process.env.NEXT_PUBLIC_DEMO_ACCOUNTS || "";
const MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

// Safe dummy fallback only (if env missing)
const EXAMPLE_ACCOUNTS = [
  {
    role: "Super Admin",
    email: "super.admin@example.com",
    password: "Example@123",
    note: "Platform",
  },
  {
    role: "Hospital Admin",
    email: "admin@example-hospital.com",
    password: "Example@123",
    note: "Example Hospital",
  },
  {
    role: "Doctor",
    email: "doctor@example-hospital.com",
    password: "Example@123",
    note: "Example Hospital",
  },
];

function normalize(list) {
  return list
    .filter(
      (a) =>
        a &&
        typeof a.email === "string" &&
        typeof a.password === "string" &&
        a.email.trim().length > 0 &&
        a.password.length > 0
    )
    .map((a) => ({
      role:
        typeof a.role === "string" && a.role.trim() ? a.role.trim() : "Demo",
      email: a.email.trim(),
      password: a.password,
      note: typeof a.note === "string" ? a.note.trim() : "",
    }));
}

export function isDemoModeEnabled() {
  return MODE && getDemoAccounts().length > 0;
}

export function getDemoAccounts() {
  if (!MODE) return [];

  if (RAW.trim()) {
    try {
      const parsed = JSON.parse(RAW);
      if (Array.isArray(parsed)) {
        return normalize(parsed);
      }
    } catch {
      // fall through to example accounts
    }
  }

  return normalize(EXAMPLE_ACCOUNTS);
}