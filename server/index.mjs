import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import express from 'express';
import { APP_ID, ADMIN_ROUTE, ensureEnvAdmin, registerAdminRoutes } from './admin.mjs';
import {
  createSession,
  deleteSession,
  hashPassword,
  optionalAuth,
  requireAuth,
  requireRole,
  safeUser,
  verifyPassword,
} from './auth.mjs';
import {
  deleteBusById,
  deleteFleetById,
  deleteTouristPlaceById,
  deleteVehicleById,
  DuplicateError,
  ensureDbReady,
  findBusById,
  findFleetById,
  findTouristPlaceById,
  findUserByEmail,
  findUserById,
  findVehicleById,
  getDbHealthStats,
  getStorageMode,
  insertBus,
  insertContactMessage,
  insertFeedback,
  insertFleet,
  insertTouristPlace,
  insertUser,
  insertVehicle,
  listBuses,
  listContactMessages,
  listDistricts,
  listFeedback,
  listFleet,
  listRoutes,
  listStationContacts,
  listTouristPlaces,
  listUsers,
  listVehicles,
  updateBusById,
  updateUser,
  updateVehicleById,
} from './repository.mjs';
import { getSupabaseClient, getSupabaseStorageBucket, isSupabaseConfigured } from './supabase.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(__dirname, 'data', 'uploads');
const PORT = Number(process.env.PORT || 3000);
const IS_VERCEL = Boolean(process.env.VERCEL);

const ALLOWED_ORIGINS = new Set(
  String(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
);

if (!IS_VERCEL && !isSupabaseConfigured()) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

let bootPromise = null;
function initOnce() {
  if (!bootPromise) {
    bootPromise = ensureDbReady()
      .then(() => ensureEnvAdmin())
      .catch((err) => {
        bootPromise = null;
        throw err;
      });
  }
  return bootPromise;
}

export const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '25mb' }));

// CORS headers for explicit cross-origin callers only (same-origin requests require none)
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
  } else if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

// Ensure backend database is initialized lazily on first request
app.use('/api', async (_req, _res, next) => {
  try {
    await initOnce();
    next();
  } catch (err) {
    next(err);
  }
});

if (!IS_VERCEL) {
  app.use('/uploads', express.static(UPLOADS_DIR));
}

// ==================== REAL-TIME SSE BROADCAST ====================
const sseClients = new Set();

function broadcastEvent(type, payload = {}) {
  if (IS_VERCEL) return;
  const data = `event: ${type}\ndata: ${JSON.stringify({ type, payload, ts: Date.now() })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(data);
    } catch {
      sseClients.delete(res);
    }
  }
}

if (!IS_VERCEL) {
  setInterval(() => {
    for (const res of sseClients) {
      try {
        res.write(': keepalive\n\n');
      } catch {
        sseClients.delete(res);
      }
    }
  }, 25000).unref();
}

app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');
  if (IS_VERCEL) {
    res.write(`retry: 30000\nevent: connected\ndata: ${JSON.stringify({ ok: true, mode: 'serverless' })}\n\n`);
    res.end();
    return;
  }
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`retry: 5000\nevent: connected\ndata: ${JSON.stringify({ ok: true, clients: sseClients.size + 1 })}\n\n`);
  sseClients.add(res);
  const cleanup = () => {
    sseClients.delete(res);
  };
  req.on('close', cleanup);
  res.on('close', cleanup);
  res.on('error', cleanup);
});

// ==================== IMAGE FILE UPLOADS ====================
const ALLOWED_MIME = new Map([
  ['image/jpeg', '.jpg'],
  ['image/jpg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

app.post('/api/uploads', requireAuth, async (req, res, next) => {
  try {
    const dataUrl = String(req.body?.dataUrl || '');
    const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/);
    if (!match) {
      res.status(400).json({ error: 'Only JPG, PNG, or WebP images are supported.' });
      return;
    }
    const mime = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
    const ext = ALLOWED_MIME.get(match[1]) || '.jpg';
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length > 2 * 1024 * 1024) {
      res.status(413).json({ error: 'Image must be 2MB or smaller.' });
      return;
    }
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;

    if (isSupabaseConfigured()) {
      const sb = getSupabaseClient();
      const bucket = getSupabaseStorageBucket();
      const storagePath = `uploads/${filename}`;
      const { error } = await sb.storage.from(bucket).upload(storagePath, buf, {
        contentType: mime,
        upsert: false,
      });
      if (error) {
        console.error('[Supabase Storage Error]', error.message);
        res.status(500).json({ error: 'Unable to upload image to storage.' });
        return;
      }
      const { data: pub } = sb.storage.from(bucket).getPublicUrl(storagePath);
      res.status(201).json({ url: pub.publicUrl, size: buf.length });
      return;
    }

    if (IS_VERCEL) {
      res.status(503).json({ error: 'Configure Supabase Storage to upload images on Vercel.' });
      return;
    }

    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    const outPath = path.resolve(UPLOADS_DIR, filename);
    if (!outPath.startsWith(path.resolve(UPLOADS_DIR) + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(outPath, buf);
    res.status(201).json({ url: `/uploads/${filename}`, size: buf.length });
  } catch (err) {
    next(err);
  }
});

// Row mappers
function mapDistrict(row) {
  return {
    id: row.id,
    name_en: row.name_en,
    name_ta: row.name_ta,
    name_si: row.name_si,
    hasFullData: Boolean(row.has_full_data),
    places: JSON.parse(row.places_json || '[]'),
  };
}

function mapRoute(row) {
  return {
    id: row.id,
    from: row.from_place,
    to: row.to_place,
    via: row.via,
    via_ta: row.via_ta || undefined,
    via_si: row.via_si || undefined,
    waypoints: JSON.parse(row.waypoints_json || '[]'),
    stopIds: JSON.parse(row.stop_ids_json || '[]'),
    label_en: row.label_en,
    label_ta: row.label_ta || undefined,
    label_si: row.label_si || undefined,
    distanceKm: row.distance_km ?? undefined,
    durationMinutes: row.duration_minutes ?? undefined,
  };
}

function mapBus(row, includePrivate = false) {
  return {
    id: row.id,
    operator: row.operator,
    isAC: Boolean(row.is_ac),
    departure: row.departure,
    toleranceMinutes: row.tolerance_minutes,
    routeId: row.route_id,
    stopTimes: row.stop_times_json ? JSON.parse(row.stop_times_json) : undefined,
    note: row.note || undefined,
    specialDayNote: Boolean(row.special_day_note),
    serviceLabel: row.service_label || undefined,
    busName: row.bus_name || undefined,
    busNumber: row.bus_number || undefined,
    ownerName: includePrivate ? row.owner_name || undefined : undefined,
    routePermitNo: includePrivate ? row.route_permit_no || undefined : undefined,
    permitValidUntil: includePrivate ? row.permit_valid_until || undefined : undefined,
    assignedBusId: row.assigned_bus_id || undefined,
    actualDeparture: row.actual_departure || undefined,
    returnDeparture: row.return_departure || undefined,
    depot: row.depot || undefined,
    submittedBy: row.submitted_by || undefined,
    submittedByName: row.submitted_by_name || undefined,
    status: row.status || 'approved',
    liveStatus: row.live_status || 'scheduled',
    liveUpdatedAt: row.live_updated_at || undefined,
    liveUpdatedBy: row.live_updated_by || undefined,
    liveReason: row.live_reason || undefined,
    createdAt: row.created_at || undefined,
  };
}

function mapFleet(row) {
  return {
    id: row.id,
    busName: row.bus_name,
    busNumber: row.bus_number,
    ownerName: row.owner_name,
    operator: row.operator,
    isAC: Boolean(row.is_ac),
    routePermitNo: row.route_permit_no || undefined,
    permitValidUntil: row.permit_valid_until || undefined,
    stationDistrictId: row.station_district_id,
    routeId: row.route_id || undefined,
    createdAt: row.created_at || undefined,
  };
}

function mapVehicle(row) {
  return {
    id: row.id,
    ownerId: row.owner_id,
    ownerEmail: row.owner_email,
    ownerName: row.owner_name,
    type: row.type,
    brand: row.brand,
    model: row.model,
    year: row.year,
    seats: row.seats,
    isAC: Boolean(row.is_ac),
    contact: row.contact,
    address: row.address || undefined,
    districtId: row.district_id,
    placeId: row.place_id,
    price: row.price,
    priceUnit: row.price_unit || 'day',
    extraDetails: row.extra_details || undefined,
    photos: JSON.parse(row.photos_json || '[]'),
    updatedAt: row.updated_at || undefined,
  };
}

function mapTouristPlace(row) {
  return {
    id: row.id,
    districtId: row.district_id,
    name_en: row.name_en,
    name_ta: row.name_ta,
    name_si: row.name_si,
    shortDesc_en: row.short_desc_en || undefined,
    shortDesc_ta: row.short_desc_ta || undefined,
    shortDesc_si: row.short_desc_si || undefined,
    description_en: row.description_en,
    description_ta: row.description_ta || undefined,
    description_si: row.description_si || undefined,
    photos: JSON.parse(row.photos_json || '[]'),
    model3d: row.model_3d || undefined,
    lat: row.lat,
    lng: row.lng,
    bestTime_en: row.best_time_en || undefined,
    bestTime_ta: row.best_time_ta || undefined,
    bestTime_si: row.best_time_si || undefined,
    howToReach_en: row.how_to_reach_en || undefined,
    howToReach_ta: row.how_to_reach_ta || undefined,
    howToReach_si: row.how_to_reach_si || undefined,
    nearestBusPlaceId: row.nearest_bus_place_id || undefined,
    category: row.category || undefined,
    submittedBy: row.submitted_by || undefined,
  };
}

function mapContact(row) {
  return {
    id: row.id,
    districtId: row.district_id,
    district_en: row.district_en,
    district_ta: row.district_ta,
    district_si: row.district_si,
    name_en: row.name_en,
    name_ta: row.name_ta,
    name_si: row.name_si,
    operator: row.operator,
    phone: row.phone,
    altPhone: row.alt_phone || undefined,
    address: row.address || undefined,
    source: row.source || undefined,
  };
}

// Health & Database Stats
app.get('/api/health', async (_req, res, next) => {
  try {
    const info = await getDbHealthStats();
    res.json({ ok: true, engine: info.engine, stats: info.stats });
  } catch (err) {
    next(err);
  }
});

// ==================== AUTH ====================
app.post('/api/auth/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const existing = await findUserByEmail(email);
    if (!existing || !verifyPassword(password, existing.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (existing.role === 'timekeeper' && existing.verification_status === 'pending') {
      res.status(403).json({
        error: 'Your station/timekeeper account is awaiting Master Admin approval. You can log in once approved.',
      });
      return;
    }
    if (existing.role === 'timekeeper' && existing.verification_status === 'rejected') {
      res.status(403).json({
        error: 'Your station/timekeeper application was rejected. Please contact support.',
      });
      return;
    }
    const token = await createSession(existing.id);
    res.json({ token, user: safeUser(existing) });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/register', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (name.length < 2 || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Valid name, email, and password (min 6 chars) are required.' });
      return;
    }
    const dup = await findUserByEmail(email);
    if (dup) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }
    const id = `usr-${Date.now()}`;
    const now = new Date().toISOString();
    const created = await insertUser({
      id,
      name,
      email,
      password_hash: hashPassword(password),
      role: 'owner',
      verification_status: 'approved',
      created_at: now,
    });
    const token = await createSession(id);
    res.status(201).json({ token, user: safeUser(created) });
  } catch (err) {
    if (err instanceof DuplicateError) {
      res.status(409).json({ error: err.message });
      return;
    }
    next(err);
  }
});

app.post('/api/auth/register-timekeeper', async (req, res, next) => {
  try {
    const { name, email, password, phone, districtId, stationName, operatorType, licenseRef } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!name || !cleanEmail.includes('@') || !password || String(password).length < 6 || !stationName || !licenseRef) {
      res.status(400).json({ error: 'All timekeeper fields are required (password min 6 chars).' });
      return;
    }
    const dup = await findUserByEmail(cleanEmail);
    if (dup) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }
    const id = `usr-tk-${Date.now()}`;
    const now = new Date().toISOString();
    const created = await insertUser({
      id,
      name: String(name).trim(),
      email: cleanEmail,
      password_hash: hashPassword(String(password)),
      role: 'timekeeper',
      phone: String(phone || '').trim() || null,
      district_id: String(districtId || 'mullaitivu'),
      station_name: String(stationName).trim(),
      operator_type: ['private', 'sltb', 'both'].includes(operatorType) ? operatorType : 'private',
      license_ref: String(licenseRef).trim(),
      verification_status: 'pending',
      created_at: now,
    });
    broadcastEvent('users:changed', { id });
    res.status(201).json({ pending: true, user: safeUser(created) });
  } catch (err) {
    if (err instanceof DuplicateError) {
      res.status(409).json({ error: err.message });
      return;
    }
    next(err);
  }
});

app.post('/api/auth/logout', optionalAuth, async (req, res, next) => {
  try {
    await deleteSession(req.token);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// ==================== ADMIN USER MANAGEMENT ====================
app.get('/api/users', requireRole('admin'), async (_req, res, next) => {
  try {
    const rows = await listUsers(false);
    res.json(rows.map(safeUser));
  } catch (err) {
    next(err);
  }
});

app.patch('/api/users/:id/status', requireRole('admin'), async (req, res, next) => {
  try {
    const status = String(req.body?.status || '');
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      res.status(400).json({ error: 'Invalid verification status.' });
      return;
    }
    const existing = await findUserById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const updated = await updateUser(req.params.id, { verification_status: status });
    broadcastEvent('users:changed', { id: req.params.id, status });
    res.json(safeUser(updated));
  } catch (err) {
    next(err);
  }
});

// ==================== DISTRICTS / ROUTES / CONTACTS ====================
app.get('/api/districts', async (_req, res, next) => {
  try {
    const rows = await listDistricts();
    res.json(rows.map(mapDistrict));
  } catch (err) {
    next(err);
  }
});

app.get('/api/routes', async (_req, res, next) => {
  try {
    const rows = await listRoutes();
    res.json(rows.map(mapRoute));
  } catch (err) {
    next(err);
  }
});

app.get('/api/station-contacts', async (req, res, next) => {
  try {
    const rows = await listStationContacts(req.query.districtId);
    res.json(rows.map(mapContact));
  } catch (err) {
    next(err);
  }
});

// ==================== BUSES & LIVE DISPATCH ====================
app.get('/api/buses', optionalAuth, async (req, res, next) => {
  try {
    const wantAll = req.query.all === '1';
    const submitter = String(req.query.submitter || '').trim();
    const routeId = String(req.query.routeId || '').trim();

    if (wantAll) {
      if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'timekeeper')) {
        res.status(403).json({ error: 'Admin or timekeeper access required.' });
        return;
      }
      const rows = await listBuses({ all: true });
      res.json(rows.map((r) => mapBus(r, true)));
      return;
    }

    if (submitter) {
      if (!req.user || (req.user.role !== 'admin' && req.user.id !== submitter)) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }
      const rows = await listBuses({ submitter });
      res.json(rows.map((r) => mapBus(r, true)));
      return;
    }

    const includePriv = Boolean(req.user && (req.user.role === 'admin' || req.user.role === 'timekeeper'));
    const rows = await listBuses({ routeId });
    res.json(rows.map((r) => mapBus(r, includePriv)));
  } catch (err) {
    next(err);
  }
});

app.post('/api/buses', requireRole('timekeeper', 'admin'), async (req, res, next) => {
  try {
    const b = req.body || {};
    if (!b.routeId || !b.departure) {
      res.status(400).json({ error: 'Route and departure time are required.' });
      return;
    }
    const isVerified = req.user.role === 'admin' || req.user.verificationStatus === 'approved';
    const status = isVerified ? 'approved' : 'pending';
    const id = `bus-${Date.now()}`;
    const now = new Date().toISOString();

    const created = await insertBus({
      id,
      operator: b.operator === 'sltb' ? 'sltb' : 'private',
      is_ac: b.isAC ? 1 : 0,
      departure: String(b.departure),
      tolerance_minutes: Number(b.toleranceMinutes ?? 10),
      route_id: String(b.routeId),
      stop_times_json: Array.isArray(b.stopTimes) ? JSON.stringify(b.stopTimes) : null,
      note: b.note ? String(b.note).trim() : null,
      special_day_note: b.specialDayNote === false ? 0 : 1,
      service_label: b.serviceLabel ? String(b.serviceLabel).trim() : null,
      bus_name: b.busName ? String(b.busName).trim() : null,
      bus_number: b.busNumber ? String(b.busNumber).trim() : null,
      owner_name: b.ownerName ? String(b.ownerName).trim() : null,
      route_permit_no: b.routePermitNo ? String(b.routePermitNo).trim() : null,
      permit_valid_until: b.permitValidUntil ? String(b.permitValidUntil).trim() : null,
      return_departure: b.returnDeparture ? String(b.returnDeparture).trim() : null,
      depot: b.depot ? String(b.depot).trim() : req.user.stationName || null,
      submitted_by: req.user.id,
      submitted_by_name: req.user.name,
      status,
      live_status: 'scheduled',
      created_at: now,
    });
    const bus = mapBus(created);
    broadcastEvent('buses:changed', { id: bus.id, routeId: bus.routeId });
    res.status(201).json(bus);
  } catch (err) {
    next(err);
  }
});

app.put('/api/buses/:id', requireRole('timekeeper', 'admin'), async (req, res, next) => {
  try {
    const existing = await findBusById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Bus not found.' });
      return;
    }
    if (req.user.role !== 'admin' && existing.submitted_by !== req.user.id) {
      res.status(403).json({ error: 'Only Admin or the submitter can edit this bus entry.' });
      return;
    }
    const b = req.body || {};
    const updated = await updateBusById(req.params.id, {
      operator:
        b.operator === 'sltb' ? 'sltb' : b.operator === 'private' ? 'private' : existing.operator,
      is_ac: b.isAC !== undefined ? (b.isAC ? 1 : 0) : existing.is_ac,
      departure: String(b.departure ?? existing.departure),
      tolerance_minutes: Number(b.toleranceMinutes ?? existing.tolerance_minutes),
      route_id: String(b.routeId ?? existing.route_id),
      note: b.note !== undefined ? (b.note ? String(b.note).trim() : null) : existing.note,
      bus_number:
        b.busNumber !== undefined
          ? b.busNumber
            ? String(b.busNumber).trim()
            : null
          : existing.bus_number,
      depot: b.depot !== undefined ? (b.depot ? String(b.depot).trim() : null) : existing.depot,
    });
    const bus = mapBus(updated);
    broadcastEvent('buses:changed', { id: bus.id, routeId: bus.routeId });
    res.json(bus);
  } catch (err) {
    next(err);
  }
});

app.patch('/api/buses/:id/status', requireRole('admin'), async (req, res, next) => {
  try {
    const status = String(req.body?.status || '');
    if (!['approved', 'pending', 'rejected'].includes(status)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const existing = await findBusById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Bus not found.' });
      return;
    }
    const updated = await updateBusById(req.params.id, { status });
    const bus = mapBus(updated);
    broadcastEvent('buses:changed', { id: bus.id, routeId: bus.routeId });
    res.json(bus);
  } catch (err) {
    next(err);
  }
});

app.patch('/api/buses/:id/live', requireRole('timekeeper', 'admin'), async (req, res, next) => {
  try {
    if (req.user.role === 'timekeeper' && req.user.verificationStatus !== 'approved') {
      res.status(403).json({ error: 'Your timekeeper account must be approved by Admin first.' });
      return;
    }
    const liveStatus = String(req.body?.liveStatus || '');
    if (!['scheduled', 'departed', 'cancelled'].includes(liveStatus)) {
      res.status(400).json({ error: 'Invalid live status.' });
      return;
    }
    const existing = await findBusById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Bus not found.' });
      return;
    }
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const patch = {
      live_status: liveStatus,
      live_updated_at: hhmm,
      live_updated_by: req.user.name,
      live_reason: req.body?.reason ? String(req.body.reason).trim() : null,
    };

    const assignedBusId = req.body?.assignedBusId ? String(req.body.assignedBusId).trim() : null;
    const actualDeparture = req.body?.actualDeparture ? String(req.body.actualDeparture).trim() : null;
    if (assignedBusId) patch.assigned_bus_id = assignedBusId;
    if (actualDeparture) patch.actual_departure = actualDeparture;
    if (req.body?.busName) patch.bus_name = String(req.body.busName).trim();
    if (req.body?.busNumber) patch.bus_number = String(req.body.busNumber).trim();

    if (assignedBusId) {
      const fleetRow = await findFleetById(assignedBusId);
      if (fleetRow) {
        patch.bus_name = fleetRow.bus_name;
        patch.bus_number = fleetRow.bus_number;
        patch.owner_name = fleetRow.owner_name;
        patch.route_permit_no = fleetRow.route_permit_no;
        patch.permit_valid_until = fleetRow.permit_valid_until;
      }
    }

    const updated = await updateBusById(req.params.id, patch);
    const bus = mapBus(updated, false);
    broadcastEvent('buses:live', {
      id: bus.id,
      routeId: bus.routeId,
      liveStatus: bus.liveStatus,
      busName: bus.busName,
      busNumber: bus.busNumber,
      actualDeparture: bus.actualDeparture,
      liveReason: bus.liveReason,
      liveUpdatedAt: bus.liveUpdatedAt,
    });
    res.json(mapBus(updated, true));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/buses/:id', requireAuth, async (req, res, next) => {
  try {
    const existing = await findBusById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Bus not found.' });
      return;
    }
    if (req.user.role !== 'admin' && existing.submitted_by !== req.user.id) {
      res.status(403).json({ error: 'Only Admin or the submitter can delete this bus entry.' });
      return;
    }
    await deleteBusById(req.params.id);
    broadcastEvent('buses:changed', { id: req.params.id, deleted: true });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ==================== BUS FLEET REGISTRY ====================
app.get('/api/fleet', requireRole('timekeeper', 'admin'), async (req, res, next) => {
  try {
    const op = String(req.query.operator || '').trim();
    let rows = await listFleet();
    if (req.user.role === 'timekeeper' && req.user.operatorType && req.user.operatorType !== 'both') {
      rows = rows.filter((r) => r.operator === req.user.operatorType);
    } else if (op === 'private' || op === 'sltb') {
      rows = rows.filter((r) => r.operator === op);
    }
    res.json(rows.map(mapFleet));
  } catch (err) {
    next(err);
  }
});

app.post('/api/fleet', requireRole('timekeeper', 'admin'), async (req, res, next) => {
  try {
    const f = req.body || {};
    if (!f.busName || !f.busNumber || !f.ownerName) {
      res.status(400).json({ error: 'Bus name, bus number, and owner name are required.' });
      return;
    }
    const op =
      req.user.role === 'timekeeper' && req.user.operatorType && req.user.operatorType !== 'both'
        ? req.user.operatorType
        : f.operator === 'sltb'
          ? 'sltb'
          : 'private';
    const id = `flt-${Date.now()}`;
    const now = new Date().toISOString();
    const created = await insertFleet({
      id,
      bus_name: String(f.busName).trim(),
      bus_number: String(f.busNumber).trim(),
      owner_name: String(f.ownerName).trim(),
      operator: op,
      is_ac: f.isAC ? 1 : 0,
      route_permit_no: f.routePermitNo ? String(f.routePermitNo).trim() : null,
      permit_valid_until: f.permitValidUntil ? String(f.permitValidUntil).trim() : null,
      station_district_id: String(f.stationDistrictId || req.user.districtId || 'mullaitivu'),
      route_id: f.routeId ? String(f.routeId) : null,
      created_at: now,
    });
    broadcastEvent('buses:changed', { fleetId: id });
    res.status(201).json(mapFleet(created));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/fleet/:id', requireRole('timekeeper', 'admin'), async (req, res, next) => {
  try {
    const existing = await findFleetById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Fleet bus not found.' });
      return;
    }
    await deleteFleetById(req.params.id);
    broadcastEvent('buses:changed', { fleetId: req.params.id, deleted: true });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ==================== VEHICLES ====================
app.get('/api/vehicles', async (req, res, next) => {
  try {
    let rows = (await listVehicles()).map(mapVehicle);
    const { districtId, placeId, type, minSeats, ac, maxPrice, ownerId, ownerEmail } = req.query;

    if (ownerId || ownerEmail) {
      const emailLower = String(ownerEmail || '').toLowerCase();
      rows = rows.filter(
        (v) =>
          (ownerId && v.ownerId === String(ownerId)) ||
          (emailLower && v.ownerEmail.toLowerCase() === emailLower)
      );
    }
    if (districtId && districtId !== 'all') rows = rows.filter((v) => v.districtId === String(districtId));
    if (placeId && placeId !== 'all') rows = rows.filter((v) => v.placeId === String(placeId));
    if (type && type !== 'all') rows = rows.filter((v) => v.type === String(type));
    if (minSeats && Number(minSeats) > 0) rows = rows.filter((v) => v.seats >= Number(minSeats));
    if (ac === 'ac') rows = rows.filter((v) => v.isAC);
    if (ac === 'non-ac') rows = rows.filter((v) => !v.isAC);
    if (maxPrice && Number(maxPrice) > 0) rows = rows.filter((v) => v.price <= Number(maxPrice));

    res.json(rows);
  } catch (err) {
    next(err);
  }
});

app.get('/api/vehicles/:id', async (req, res, next) => {
  try {
    const row = await findVehicleById(req.params.id);
    if (!row) {
      res.status(404).json({ error: 'Vehicle not found.' });
      return;
    }
    res.json(mapVehicle(row));
  } catch (err) {
    next(err);
  }
});

app.post('/api/vehicles', requireAuth, async (req, res, next) => {
  try {
    const v = req.body || {};
    if (!v.ownerName || !v.brand || !v.model || !v.contact || !v.districtId || !v.placeId) {
      res.status(400).json({ error: 'Missing required vehicle fields.' });
      return;
    }
    const photos = Array.isArray(v.photos) ? v.photos.slice(0, 10) : [];
    const id = `veh-${Date.now()}`;
    const now = new Date().toISOString();

    const created = await insertVehicle({
      id,
      owner_id: req.user.id,
      owner_email: req.user.email,
      owner_name: String(v.ownerName).trim(),
      type: ['car', 'van', 'bus'].includes(v.type) ? v.type : 'car',
      brand: String(v.brand).trim(),
      model: String(v.model).trim(),
      year: Number(v.year || new Date().getFullYear()),
      seats: Number(v.seats || 4),
      is_ac: v.isAC ? 1 : 0,
      contact: String(v.contact).trim(),
      address: v.address ? String(v.address).trim() : null,
      district_id: String(v.districtId),
      place_id: String(v.placeId),
      price: Number(v.price || 0),
      price_unit: v.priceUnit === 'km' ? 'km' : 'day',
      extra_details: v.extraDetails ? String(v.extraDetails).trim() : null,
      photos_json: JSON.stringify(photos),
      updated_at: now,
    });
    const vehicle = mapVehicle(created);
    broadcastEvent('vehicles:changed', { id: vehicle.id });
    res.status(201).json(vehicle);
  } catch (err) {
    next(err);
  }
});

app.put('/api/vehicles/:id', requireAuth, async (req, res, next) => {
  try {
    const existing = await findVehicleById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Vehicle not found.' });
      return;
    }
    const isOwner =
      existing.owner_id === req.user.id ||
      existing.owner_email.toLowerCase() === req.user.email.toLowerCase();
    if (req.user.role !== 'admin' && !isOwner) {
      res.status(403).json({ error: 'Only the owner or Admin can update this vehicle.' });
      return;
    }
    const v = req.body || {};
    const updated = await updateVehicleById(req.params.id, {
      owner_name: String(v.ownerName ?? existing.owner_name).trim(),
      type: v.type ?? existing.type,
      brand: String(v.brand ?? existing.brand).trim(),
      model: String(v.model ?? existing.model).trim(),
      year: Number(v.year ?? existing.year),
      seats: Number(v.seats ?? existing.seats),
      is_ac: v.isAC !== undefined ? (v.isAC ? 1 : 0) : existing.is_ac,
      contact: String(v.contact ?? existing.contact).trim(),
      address: v.address !== undefined ? String(v.address || '').trim() || null : existing.address,
      district_id: String(v.districtId ?? existing.district_id),
      place_id: String(v.placeId ?? existing.place_id),
      price: Number(v.price ?? existing.price),
      price_unit: v.priceUnit ?? existing.price_unit,
      extra_details:
        v.extraDetails !== undefined ? String(v.extraDetails || '').trim() || null : existing.extra_details,
      photos_json: Array.isArray(v.photos) ? JSON.stringify(v.photos.slice(0, 10)) : existing.photos_json,
      updated_at: new Date().toISOString(),
    });
    const vehicle = mapVehicle(updated);
    broadcastEvent('vehicles:changed', { id: vehicle.id });
    res.json(vehicle);
  } catch (err) {
    next(err);
  }
});

app.delete('/api/vehicles/:id', requireAuth, async (req, res, next) => {
  try {
    const existing = await findVehicleById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Vehicle not found.' });
      return;
    }
    const isOwner =
      existing.owner_id === req.user.id ||
      existing.owner_email.toLowerCase() === req.user.email.toLowerCase();
    if (req.user.role !== 'admin' && !isOwner) {
      res.status(403).json({ error: 'Only the owner or Admin can delete this vehicle.' });
      return;
    }
    await deleteVehicleById(req.params.id);
    broadcastEvent('vehicles:changed', { id: req.params.id, deleted: true });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ==================== TOURIST PLACES ====================
app.get('/api/tourist-places', async (req, res, next) => {
  try {
    const rows = await listTouristPlaces(req.query.districtId);
    res.json(rows.map(mapTouristPlace));
  } catch (err) {
    next(err);
  }
});

app.get('/api/tourist-places/:id', async (req, res, next) => {
  try {
    const row = await findTouristPlaceById(req.params.id);
    if (!row) {
      res.status(404).json({ error: 'Tourist place not found.' });
      return;
    }
    res.json(mapTouristPlace(row));
  } catch (err) {
    next(err);
  }
});

app.post('/api/tourist-places', requireAuth, async (req, res, next) => {
  try {
    const tp = req.body || {};
    if (!tp.name_en || !tp.description_en || !tp.districtId) {
      res.status(400).json({ error: 'Place name, district, and description are required.' });
      return;
    }
    const id = `tp-${Date.now()}`;
    const photos =
      Array.isArray(tp.photos) && tp.photos.length > 0
        ? tp.photos
        : ['/images/hero-mullaitivu-coast.jpg'];
    const created = await insertTouristPlace({
      id,
      district_id: String(tp.districtId),
      name_en: String(tp.name_en).trim(),
      name_ta: String(tp.name_ta || tp.name_en).trim(),
      name_si: String(tp.name_si || tp.name_en).trim(),
      short_desc_en: String(tp.shortDesc_en || tp.description_en).slice(0, 110),
      description_en: String(tp.description_en).trim(),
      description_ta: tp.description_ta || null,
      description_si: tp.description_si || null,
      photos_json: JSON.stringify(photos),
      lat: Number(tp.lat || 9.2671),
      lng: Number(tp.lng || 80.8142),
      category: tp.category ? String(tp.category).trim() : 'Heritage',
      submitted_by: req.user.id,
    });
    const place = mapTouristPlace(created);
    broadcastEvent('tourist:changed', { id: place.id });
    res.status(201).json(place);
  } catch (err) {
    next(err);
  }
});

app.delete('/api/tourist-places/:id', requireAuth, async (req, res, next) => {
  try {
    const existing = await findTouristPlaceById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Tourist place not found.' });
      return;
    }
    if (req.user.role !== 'admin' && existing.submitted_by !== req.user.id) {
      res.status(403).json({ error: 'Only Admin or the creator can remove this place.' });
      return;
    }
    await deleteTouristPlaceById(req.params.id);
    broadcastEvent('tourist:changed', { id: req.params.id, deleted: true });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ==================== FEEDBACK & CONTACT ====================
app.post('/api/feedback', async (req, res, next) => {
  try {
    const { rating, category, comment } = req.body || {};
    if (!rating || !comment) {
      res.status(400).json({ error: 'Rating and comment are required.' });
      return;
    }
    const id = `fb-${Date.now()}`;
    const now = new Date().toISOString();
    await insertFeedback({
      id,
      rating: Number(rating),
      category: String(category || 'other'),
      comment: String(comment).trim(),
      created_at: now,
    });
    res.status(201).json({
      id,
      rating: Number(rating),
      category: String(category || 'other'),
      comment: String(comment).trim(),
      createdAt: now,
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/feedback', requireRole('admin'), async (_req, res, next) => {
  try {
    const rows = await listFeedback();
    res.json(
      rows.map((r) => ({
        id: r.id,
        rating: r.rating,
        category: r.category,
        comment: r.comment,
        createdAt: r.created_at,
      }))
    );
  } catch (err) {
    next(err);
  }
});

app.post('/api/contacts', async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body || {};
    if (!name || !email || !subject || !message) {
      res.status(400).json({ error: 'All fields are required.' });
      return;
    }
    const id = `msg-${Date.now()}`;
    const now = new Date().toISOString();
    await insertContactMessage({
      id,
      name: String(name).trim(),
      email: String(email).trim(),
      subject: String(subject).trim(),
      message: String(message).trim(),
      created_at: now,
    });
    res.status(201).json({ id, name, email, subject, message, createdAt: now });
  } catch (err) {
    next(err);
  }
});

app.get('/api/contacts', requireRole('admin'), async (_req, res, next) => {
  try {
    const rows = await listContactMessages();
    res.json(
      rows.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        subject: r.subject,
        message: r.message,
        createdAt: r.created_at,
      }))
    );
  } catch (err) {
    next(err);
  }
});

// ==================== LINKED ADMIN MODULE ====================
registerAdminRoutes(app, { broadcastEvent });

// ==================== LOCAL / STANDALONE STATIC FRONTEND ====================
async function mountLocalFrontend() {
  if (IS_VERCEL) return;
  if (fs.existsSync(DIST_DIR)) {
    app.use(
      express.static(DIST_DIR, {
        setHeaders(res, filePath) {
          if (filePath.toLowerCase().endsWith('.pdf')) {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `inline; filename="${path.basename(filePath)}"`);
            res.setHeader('X-Content-Type-Options', 'nosniff');
          }
        },
      })
    );
    app.use((req, res, next) => {
      if (
        req.method === 'GET' &&
        !req.path.startsWith('/api/') &&
        !req.path.toLowerCase().endsWith('.pdf')
      ) {
        res.sendFile(path.join(DIST_DIR, 'index.html'));
        return;
      }
      next();
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }
}

app.use((err, _req, res, _next) => {
  console.error('[API Error]', err instanceof Error ? err.message : err);
  res.status(500).json({ error: 'Internal server error.' });
});

const isDirectRun =
  !IS_VERCEL && process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isDirectRun) {
  initOnce()
    .then(() => mountLocalFrontend())
    .then(() => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`Time Savings on Travels API (${getStorageMode()}) listening on http://0.0.0.0:${PORT}`);
        console.log(`Linked App ID: ${APP_ID}`);
        console.log(`Private Admin Route: ${ADMIN_ROUTE}`);
      });
    })
    .catch((err) => {
      console.error('[Startup Error]', err instanceof Error ? err.message : err);
      process.exit(1);
    });
}

export default app;
