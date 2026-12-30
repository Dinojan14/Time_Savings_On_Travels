import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { hashPassword, requireRole, safeUser } from './auth.mjs';
import {
  countUsersByRole,
  deleteUserById,
  ensureDbReady,
  findUserByEmail,
  findUserById,
  insertUser,
  listUsersByRole,
  seedSupabaseIfEmpty,
  updateUser,
} from './repository.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const STANDALONE_HTML_PATH = path.join(ROOT_DIR, 'admin', 'index.html');

export const APP_ID = (process.env.APP_ID || 'b5e92369-36d7-4a6c-b80e-ab1e0b05fea9').trim();
export const ADMIN_ROUTE = `/admin/${APP_ID}`;
export const ADMIN_PORT = Number(process.env.ADMIN_PORT || 3002);

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

export async function listAdmins() {
  const rows = await listUsersByRole('admin');
  return rows.map(safeUser);
}

export async function upsertAdminUser({
  name,
  email,
  password,
  phone = null,
  districtId = 'mullaitivu',
  stationName = 'Master Admin Desk',
  licenseRef = null,
}) {
  const cleanName = String(name || '').trim();
  const cleanEmail = normalizeEmail(email);
  const cleanPassword = String(password || '');

  if (cleanName.length < 2) {
    throw new Error('Admin name must be at least 2 characters.');
  }
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('A valid admin email address is required.');
  }
  if (cleanPassword.length < 6) {
    throw new Error('Admin password must be at least 6 characters.');
  }

  const existing = await findUserByEmail(cleanEmail);
  const now = new Date().toISOString();
  const cleanPhone = phone ? String(phone).trim() : null;
  const cleanLicense = licenseRef
    ? String(licenseRef).trim()
    : `ADMIN-${APP_ID.slice(0, 8).toUpperCase()}`;

  if (existing) {
    const updated = await updateUser(existing.id, {
      name: cleanName,
      password_hash: hashPassword(cleanPassword),
      role: 'admin',
      phone: cleanPhone ?? existing.phone,
      district_id: districtId || existing.district_id,
      station_name: stationName || existing.station_name,
      operator_type: 'both',
      license_ref: cleanLicense || existing.license_ref,
      verification_status: 'approved',
    });
    return { action: 'updated', user: safeUser(updated) };
  }

  const id = `usr-admin-${Date.now()}`;
  const created = await insertUser({
    id,
    name: cleanName,
    email: cleanEmail,
    password_hash: hashPassword(cleanPassword),
    role: 'admin',
    phone: cleanPhone,
    district_id: districtId || 'mullaitivu',
    station_name: stationName || 'Master Admin Desk',
    operator_type: 'both',
    license_ref: cleanLicense,
    verification_status: 'approved',
    created_at: now,
  });
  return { action: 'created', user: safeUser(created) };
}

export async function ensureEnvAdmin() {
  const email = normalizeEmail(process.env.ADMIN_EMAIL);
  const password = String(process.env.ADMIN_PASSWORD || '');
  if (!email || !password) {
    return { action: 'skipped', reason: 'ADMIN_EMAIL or ADMIN_PASSWORD not set' };
  }
  if (password.length < 6) {
    console.warn('[Admin Setup] Skipped env admin creation: ADMIN_PASSWORD must be at least 6 characters.');
    return { action: 'skipped', reason: 'ADMIN_PASSWORD too short' };
  }

  const result = await upsertAdminUser({
    name: process.env.ADMIN_NAME || 'Linked App Admin',
    email,
    password,
    phone: process.env.ADMIN_PHONE || null,
    districtId: process.env.ADMIN_DISTRICT_ID || 'mullaitivu',
    stationName: process.env.ADMIN_STATION_NAME || 'Linked App Admin Desk',
    licenseRef: process.env.ADMIN_LICENSE_REF || null,
  });

  console.log(`[Admin Setup] ${result.action} admin account (${result.user.email}) for app ${APP_ID}`);
  return result;
}

function assertAppId(req, res) {
  if (req.params.appId !== APP_ID) {
    res.status(404).json({ error: 'App link not found.' });
    return false;
  }
  return true;
}

export function registerAdminRoutes(app, { broadcastEvent } = {}) {
  const emitUsersChanged = (payload) => {
    if (typeof broadcastEvent === 'function') {
      broadcastEvent('users:changed', payload);
    }
  };

  app.get('/api/admin/:appId/status', async (req, res, next) => {
    try {
      if (!assertAppId(req, res)) return;
      const adminCount = await countUsersByRole('admin');
      res.json({
        ok: true,
        linked: true,
        appId: APP_ID,
        adminCount,
        envAdminConfigured: Boolean(
          normalizeEmail(process.env.ADMIN_EMAIL) && String(process.env.ADMIN_PASSWORD || '').length >= 6
        ),
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/:appId/seed', requireRole('admin'), async (req, res, next) => {
    try {
      if (!assertAppId(req, res)) return;
      const result = await seedSupabaseIfEmpty({ forceCatalog: true });
      res.json({ appId: APP_ID, ...result });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/:appId/admins', requireRole('admin'), async (req, res, next) => {
    try {
      if (!assertAppId(req, res)) return;
      res.json({
        appId: APP_ID,
        admins: await listAdmins(),
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/:appId/admins', requireRole('admin'), async (req, res, next) => {
    try {
      if (!assertAppId(req, res)) return;
      const { name, email, password, phone, districtId, stationName, licenseRef } = req.body || {};
      const cleanEmail = normalizeEmail(email);

      const existing = await findUserByEmail(cleanEmail);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const result = await upsertAdminUser({
        name,
        email: cleanEmail,
        password,
        phone: phone || null,
        districtId: districtId || 'mullaitivu',
        stationName: stationName || 'Master Admin Desk',
        licenseRef: licenseRef || null,
      });
      emitUsersChanged({ id: result.user.id, role: 'admin', appId: APP_ID });
      res.status(201).json({
        appId: APP_ID,
        user: result.user,
      });
    } catch (err) {
      if (err instanceof Error && /Admin|email|password/i.test(err.message)) {
        res.status(400).json({ error: err.message });
        return;
      }
      next(err);
    }
  });

  app.delete('/api/admin/:appId/admins/:id', requireRole('admin'), async (req, res, next) => {
    try {
      if (!assertAppId(req, res)) return;
      const targetId = req.params.id;
      const existing = await findUserById(targetId);
      if (!existing || existing.role !== 'admin') {
        res.status(404).json({ error: 'Admin account not found.' });
        return;
      }
      if (targetId === req.user.id) {
        res.status(400).json({ error: 'You cannot remove your own active admin account.' });
        return;
      }
      if (targetId === 'usr-admin') {
        res.status(400).json({ error: 'The primary seeded Master Admin account cannot be removed.' });
        return;
      }
      const totalAdmins = await countUsersByRole('admin');
      if (totalAdmins <= 1) {
        res.status(400).json({ error: 'At least one admin account must remain.' });
        return;
      }

      await deleteUserById(targetId);
      emitUsersChanged({ id: targetId, deleted: true, appId: APP_ID });
      res.json({ ok: true, id: targetId });
    } catch (err) {
      next(err);
    }
  });
}

function prompt(rl, question) {
  return new Promise((resolve) => rl.question(question, (ans) => resolve(ans.trim())));
}

async function runCreateAdminCli() {
  await ensureDbReady();
  console.log(`\nLinked App ID : ${APP_ID}`);
  console.log(`Admin Route   : ${ADMIN_ROUTE}\n`);

  if (normalizeEmail(process.env.ADMIN_EMAIL) && String(process.env.ADMIN_PASSWORD || '').length >= 6) {
    await ensureEnvAdmin();
    return;
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const name = await prompt(rl, 'Admin Name: ');
    const email = await prompt(rl, 'Admin Email: ');
    const phone = await prompt(rl, 'Phone (optional): ');
    const licenseRef = await prompt(rl, 'License Ref (optional): ');
    const password = await prompt(rl, 'Admin Password (min 6 chars): ');

    const result = await upsertAdminUser({
      name,
      email,
      password,
      phone: phone || null,
      licenseRef: licenseRef || null,
    });
    console.log(`\nSuccess: ${result.action} admin "${result.user.name}" <${result.user.email}>`);
    console.log(`Sign in at: http://localhost:${ADMIN_PORT} or http://localhost:${process.env.PORT || 3000}${ADMIN_ROUTE}`);
  } finally {
    rl.close();
  }
}

function startStandaloneServer() {
  ensureDbReady()
    .then(() => ensureEnvAdmin())
    .then(() => {
      const server = http.createServer((req, res) => {
        const urlPath = (req.url || '/').split('?')[0];
        res.setHeader('X-App-Id', APP_ID);

        if (urlPath === '/health') {
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(
            JSON.stringify({
              ok: true,
              service: 'standalone-master-admin',
              appId: APP_ID,
              port: ADMIN_PORT,
              adminRoute: ADMIN_ROUTE,
            })
          );
          return;
        }

        if (urlPath === '/' || urlPath === '/index.html' || urlPath === ADMIN_ROUTE) {
          if (!fs.existsSync(STANDALONE_HTML_PATH)) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('admin/index.html not found.');
            return;
          }
          const html = fs.readFileSync(STANDALONE_HTML_PATH, 'utf8');
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(html);
          return;
        }

        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
      });

      server.listen(ADMIN_PORT, () => {
        console.log(`Standalone Master Admin running on http://localhost:${ADMIN_PORT}`);
        console.log(`Linked App ID: ${APP_ID}`);
        console.log(`Serving: ${STANDALONE_HTML_PATH}`);
        console.log(`Web Admin Route: ${ADMIN_ROUTE}`);
      });
    })
    .catch((err) => {
      console.error('[Admin Server Error]', err instanceof Error ? err.message : err);
      process.exit(1);
    });
}

const isDirectRun =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isDirectRun) {
  const args = new Set(process.argv.slice(2));
  if (args.has('--create-admin') || args.has('--create')) {
    runCreateAdminCli().catch((err) => {
      console.error('[Admin CLI Error]', err instanceof Error ? err.message : err);
      process.exit(1);
    });
  } else {
    startStandaloneServer();
  }
}
