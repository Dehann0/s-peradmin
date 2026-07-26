/**
 * Static Super Admin operators — server-only.
 * Never import this module from client components.
 */

export type StaticAdmin = {
  email: string;
  password: string;
};

const STATIC_ADMINS: readonly StaticAdmin[] = [
  {
    email: "dehann.yavuzer@gmail.com",
    password: "Dehan6565!",
  },
  {
    email: "eniac@gmail.com",
    password: "eniac2558!",
  },
] as const;

function timingSafeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) {
    // still walk to reduce timing leak on length
    let acc = 0;
    const max = Math.max(a.length, b.length);
    for (let i = 0; i < max; i++) {
      acc |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
    }
    return false;
  }
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

/** Returns normalized email on success, otherwise null. */
export function verifyStaticAdmin(
  email: string,
  password: string
): string | null {
  const e = email.trim().toLowerCase();
  const p = password;
  if (!e || !p) return null;

  for (const user of STATIC_ADMINS) {
    const emailOk = timingSafeEqualString(e, user.email.toLowerCase());
    const passOk = timingSafeEqualString(p, user.password);
    if (emailOk && passOk) return user.email.toLowerCase();
  }
  return null;
}
