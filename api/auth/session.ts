import fs from 'fs';
import path from 'path';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const SUPER_ADMIN_EMAIL = 'anupamtestbook9555@gmail.com';
const firebaseJwks = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function getFirebaseProjectId(): string {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
      return parsed.projectId.trim();
    }
  } catch {
    // Fallback to env if file is omitted in serverless bundle
  }
  return process.env.FIREBASE_PROJECT_ID?.trim() || 'vibrant-analyzer-m67m6';
}

function resolveRole(email: string, emailVerified: boolean): 'SUPER_ADMIN' | 'ADMIN' | 'CLIENT' {
  if (!email || !emailVerified) return 'CLIENT';
  const normalized = normalizeEmail(email);
  if (normalized === normalizeEmail(SUPER_ADMIN_EMAIL)) {
    return 'SUPER_ADMIN';
  }
  const allowlist = (process.env.ADMIN_EMAIL_ALLOWLIST || '')
    .split(',')
    .map(normalizeEmail)
    .filter(Boolean);
  if (allowlist.includes(normalized)) {
    return 'ADMIN';
  }
  return 'CLIENT';
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const rawHeader = req.headers?.authorization || req.headers?.Authorization;
  const header = typeof rawHeader === 'string' ? rawHeader : '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  const projectId = getFirebaseProjectId();

  try {
    const { payload } = await jwtVerify(token, firebaseJwks, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });

    const uid = String(payload.sub || '');
    const email = typeof payload.email === 'string' ? normalizeEmail(payload.email) : '';
    const emailVerified = payload.email_verified === true;
    const name = typeof payload.name === 'string' ? payload.name : email.split('@')[0] || 'User';

    if (!uid || !email) {
      res.status(401).json({ error: 'Token missing subject or email.' });
      return;
    }

    const role = resolveRole(email, emailVerified);
    const destination = role === 'SUPER_ADMIN' || role === 'ADMIN' ? '/admin/dashboard' : '/';

    res.status(200).json({
      uid,
      email,
      emailVerified,
      name,
      role,
      destination,
    });
  } catch (err) {
    console.error('Vercel /api/auth/session token verification failed:', err);
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}
