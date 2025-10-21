export type JwtPayload = {
  userId?: string;
  tenantId?: string;
  organization_role?: string;
  email?: string;
  exp?: number;
};

export function readToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

export function decodeJwt(token: string | null): JwtPayload | null {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const json = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

export function currentUser(): JwtPayload | null {
  return decodeJwt(readToken());
}

export function isAdmin(): boolean {
  const u = currentUser();
  return (u?.organization_role ?? '') === 'admin';
}

