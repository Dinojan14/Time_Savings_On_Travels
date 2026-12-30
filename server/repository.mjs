import { getSupabaseClient, isSupabaseConfigured } from './supabase.mjs';
import {
  buildSeedBuses,
  buildSeedDistricts,
  buildSeedFleet,
  buildSeedRoutes,
  buildSeedStationContacts,
  buildSeedTouristPlaces,
  buildSeedUsers,
  buildSeedVehicles,
} from './seed-data.mjs';

let sqliteModulePromise = null;
let sqliteInitialized = false;
let supabaseSeeded = false;
let supabaseSeedPromise = null;

async function getSqlite() {
  if (!sqliteModulePromise) {
    sqliteModulePromise = import('./db.mjs');
  }
  const mod = await sqliteModulePromise;
  if (!sqliteInitialized) {
    mod.initDatabase();
    sqliteInitialized = true;
  }
  return mod;
}

export function getStorageMode() {
  return isSupabaseConfigured() ? 'supabase' : 'sqlite';
}

async function getSupabaseCount(sb, table) {
  const { count, error } = await sb.from(table).select('id', { count: 'exact', head: true });
  if (error) {
    console.error(`[Supabase Seed Check Error: ${table}]`, error.message);
    throw error;
  }
  return count ?? 0;
}

async function insertIgnoreSupabase(sb, table, rows) {
  if (!rows.length) return 0;
  const { error } = await sb.from(table).upsert(rows, {
    onConflict: 'id',
    ignoreDuplicates: true,
  });
  if (error) {
    console.error(`[Supabase Seed Insert Error: ${table}]`, error.message);
    throw error;
  }
  return rows.length;
}

export async function seedSupabaseIfEmpty({ forceCatalog = false } = {}) {
  if (!isSupabaseConfigured()) {
    return { skipped: true, reason: 'not-supabase' };
  }
  const sb = getSupabaseClient();
  const now = new Date().toISOString();
  const seeded = {};

  const tableJobs = [
    ['districts', () => buildSeedDistricts()],
    ['routes', () => buildSeedRoutes()],
    ['bus_fleet', () => buildSeedFleet(now)],
    ['buses', () => buildSeedBuses(now)],
    ['vehicles', () => buildSeedVehicles(now)],
    ['tourist_places', () => buildSeedTouristPlaces()],
    ['station_contacts', () => buildSeedStationContacts()],
  ];

  await Promise.all(
    tableJobs.map(async ([table, buildRows]) => {
      const existingCount = await getSupabaseCount(sb, table);
      if (forceCatalog || existingCount === 0) {
        seeded[table] = await insertIgnoreSupabase(sb, table, buildRows());
      } else {
        seeded[table] = 0;
      }
    })
  );

  // Seed missing demo station/owner accounts without overwriting existing admins.
  // Only insert default usr-admin if ADMIN_EMAIL/ADMIN_PASSWORD is NOT configured and no admin exists.
  const hasEnvAdmin = Boolean(
    String(process.env.ADMIN_EMAIL || '').trim() &&
      String(process.env.ADMIN_PASSWORD || '').length >= 6
  );
  const { count: adminCount } = await sb
    .from('users')
    .select('id', { count: 'exact', head: true })
    .eq('role', 'admin');
  const includeAdmin = !hasEnvAdmin && (adminCount ?? 0) === 0;
  const { count: userCount } = await sb
    .from('users')
    .select('id', { count: 'exact', head: true });
  if (forceCatalog || (userCount ?? 0) <= 1) {
    const seedUsers = buildSeedUsers({ now, includeAdmin });
    const { data: existingUsers } = await sb.from('users').select('email');
    const existingEmails = new Set(
      (existingUsers || []).map((u) => String(u.email || '').trim().toLowerCase())
    );
    const missingUsers = seedUsers.filter(
      (u) => !existingEmails.has(String(u.email || '').trim().toLowerCase())
    );
    seeded.users = missingUsers.length
      ? await insertIgnoreSupabase(sb, 'users', missingUsers)
      : 0;
  } else {
    seeded.users = 0;
  }

  const totalInserted = Object.values(seeded).reduce((sum, n) => sum + Number(n || 0), 0);
  if (totalInserted > 0) {
    console.log('[Supabase Auto-Seed] Populated missing rows:', seeded);
  }
  return { ok: true, seeded, totalInserted };
}

export async function ensureDbReady() {
  if (isSupabaseConfigured()) {
    if (supabaseSeeded) return;
    if (!supabaseSeedPromise) {
      supabaseSeedPromise = seedSupabaseIfEmpty()
        .then(() => {
          supabaseSeeded = true;
        })
        .catch((err) => {
          supabaseSeedPromise = null;
          console.error('[Supabase Auto-Seed Failed]', err instanceof Error ? err.message : err);
        });
    }
    await supabaseSeedPromise;
    return;
  }
  if (process.env.VERCEL) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in Vercel Environment Variables.');
  }
  await getSqlite();
}

export async function getDbHealthStats() {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const tables = [
      ['users', 'users'],
      ['districts', 'districts'],
      ['routes', 'routes'],
      ['buses', 'buses'],
      ['vehicles', 'vehicles'],
      ['touristPlaces', 'tourist_places'],
      ['stationContacts', 'station_contacts'],
      ['feedback', 'feedback'],
      ['messages', 'contact_messages'],
    ];
    const entries = await Promise.all(
      tables.map(async ([key, table]) => {
        const { count, error } = await sb.from(table).select('id', { count: 'exact', head: true });
        if (error) throw error;
        return [key, count ?? 0];
      })
    );
    return { engine: 'supabase', stats: Object.fromEntries(entries) };
  }

  const { db, getDbPath } = await getSqlite();
  return {
    engine: 'node:sqlite',
    dbPath: getDbPath(),
    stats: {
      users: db.prepare('SELECT COUNT(*) AS c FROM users').get().c,
      districts: db.prepare('SELECT COUNT(*) AS c FROM districts').get().c,
      routes: db.prepare('SELECT COUNT(*) AS c FROM routes').get().c,
      buses: db.prepare('SELECT COUNT(*) AS c FROM buses').get().c,
      vehicles: db.prepare('SELECT COUNT(*) AS c FROM vehicles').get().c,
      touristPlaces: db.prepare('SELECT COUNT(*) AS c FROM tourist_places').get().c,
      stationContacts: db.prepare('SELECT COUNT(*) AS c FROM station_contacts').get().c,
      feedback: db.prepare('SELECT COUNT(*) AS c FROM feedback').get().c,
      messages: db.prepare('SELECT COUNT(*) AS c FROM contact_messages').get().c,
    },
  };
}

function isUniqueViolation(err) {
  if (!err) return false;
  if (err.code === '23505') return true;
  return /UNIQUE constraint|duplicate key value/i.test(String(err.message || ''));
}

export class DuplicateError extends Error {
  constructor(message = 'Record already exists.') {
    super(message);
    this.name = 'DuplicateError';
  }
}

function assertSb(error, context) {
  if (!error) return;
  if (isUniqueViolation(error)) {
    throw new DuplicateError('An account with this email already exists. Please sign in.');
  }
  console.error(`[Supabase Error: ${context}]`, error.message);
  throw new Error(`Database error (${context}).`, { cause: error });
}

// ==================== USERS & SESSIONS ====================
export async function findUserByEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return null;
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('users').select('*').ilike('email', clean).maybeSingle();
    assertSb(error, 'findUserByEmail');
    return data || null;
  }
  const { db } = await getSqlite();
  return db.prepare('SELECT * FROM users WHERE email = ?').get(clean) || null;
}

export async function findUserById(id) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('users').select('*').eq('id', id).maybeSingle();
    assertSb(error, 'findUserById');
    return data || null;
  }
  const { db } = await getSqlite();
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) || null;
}

export async function listUsers(orderAsc = false) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('users')
      .select('*')
      .order('created_at', { ascending: orderAsc });
    assertSb(error, 'listUsers');
    return data || [];
  }
  const { db } = await getSqlite();
  return db
    .prepare(`SELECT * FROM users ORDER BY created_at ${orderAsc ? 'ASC' : 'DESC'}`)
    .all();
}

export async function listUsersByRole(role) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('users')
      .select('*')
      .eq('role', role)
      .order('created_at', { ascending: true });
    assertSb(error, 'listUsersByRole');
    return data || [];
  }
  const { db } = await getSqlite();
  return db.prepare('SELECT * FROM users WHERE role = ? ORDER BY created_at ASC').all(role);
}

export async function countUsersByRole(role) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { count, error } = await sb
      .from('users')
      .select('id', { count: 'exact', head: true })
      .eq('role', role);
    assertSb(error, 'countUsersByRole');
    return count ?? 0;
  }
  const { db } = await getSqlite();
  return db.prepare('SELECT COUNT(*) AS c FROM users WHERE role = ?').get(role).c;
}

export async function insertUser(record) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('users').insert(record).select('*').single();
    assertSb(error, 'insertUser');
    return data;
  }
  const { db } = await getSqlite();
  try {
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, role, phone, district_id, station_name, operator_type, license_ref, verification_status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      record.id,
      record.name,
      record.email,
      record.password_hash,
      record.role,
      record.phone ?? null,
      record.district_id ?? null,
      record.station_name ?? null,
      record.operator_type ?? null,
      record.license_ref ?? null,
      record.verification_status ?? 'approved',
      record.created_at
    );
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new DuplicateError('An account with this email already exists. Please sign in.');
    }
    throw err;
  }
  return db.prepare('SELECT * FROM users WHERE id = ?').get(record.id);
}

const USER_UPDATE_COLS = new Set([
  'name',
  'password_hash',
  'role',
  'phone',
  'district_id',
  'station_name',
  'operator_type',
  'license_ref',
  'verification_status',
]);

export async function updateUser(id, patch) {
  const safePatch = Object.fromEntries(
    Object.entries(patch).filter(([k]) => USER_UPDATE_COLS.has(k))
  );
  if (Object.keys(safePatch).length === 0) return findUserById(id);
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('users').update(safePatch).eq('id', id).select('*').single();
    assertSb(error, 'updateUser');
    return data;
  }
  const { db } = await getSqlite();
  const keys = Object.keys(safePatch);
  const setSql = keys.map((k) => `${k} = ?`).join(', ');
  const values = keys.map((k) => safePatch[k]);
  db.prepare(`UPDATE users SET ${setSql} WHERE id = ?`).run(...values, id);
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}

export async function deleteUserById(id) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { error } = await sb.from('users').delete().eq('id', id);
    assertSb(error, 'deleteUserById');
    return;
  }
  const { db } = await getSqlite();
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
}

export async function insertSession(token, userId, expiresAt) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { error } = await sb.from('sessions').insert({ token, user_id: userId, expires_at: expiresAt });
    assertSb(error, 'insertSession');
    return;
  }
  const { db } = await getSqlite();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
    token,
    userId,
    expiresAt
  );
}

export async function deleteSessionByToken(token) {
  if (!token) return;
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { error } = await sb.from('sessions').delete().eq('token', token);
    assertSb(error, 'deleteSessionByToken');
    return;
  }
  const { db } = await getSqlite();
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export async function findSessionWithUser(token) {
  if (!token) return null;
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data: session, error: sErr } = await sb
      .from('sessions')
      .select('token, user_id, expires_at')
      .eq('token', token)
      .maybeSingle();
    assertSb(sErr, 'findSession');
    if (!session) return null;
    const user = await findUserById(session.user_id);
    if (!user) return null;
    return { ...user, expires_at: Number(session.expires_at) };
  }
  const { db } = await getSqlite();
  return (
    db
      .prepare(
        `SELECT u.*, s.expires_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ?`
      )
      .get(token) || null
  );
}

// ==================== DISTRICTS / ROUTES / CONTACTS ====================
export async function listDistricts() {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('districts').select('*');
    assertSb(error, 'listDistricts');
    return data || [];
  }
  const { db } = await getSqlite();
  return db.prepare('SELECT * FROM districts').all();
}

export async function listRoutes() {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('routes').select('*');
    assertSb(error, 'listRoutes');
    return data || [];
  }
  const { db } = await getSqlite();
  return db.prepare('SELECT * FROM routes').all();
}

export async function listStationContacts(districtId) {
  const clean = String(districtId || '').trim();
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    let query = sb.from('station_contacts').select('*');
    if (clean && clean !== 'all') {
      const safe = clean.replace(/[^a-zA-Z0-9_-]/g, '');
      query = query.in('district_id', [safe, 'all']);
    }
    const { data, error } = await query;
    assertSb(error, 'listStationContacts');
    return data || [];
  }
  const { db } = await getSqlite();
  return clean && clean !== 'all'
    ? db
        .prepare('SELECT * FROM station_contacts WHERE district_id = ? OR district_id = ?')
        .all(clean, 'all')
    : db.prepare('SELECT * FROM station_contacts').all();
}

// ==================== BUSES ====================
export async function listBuses({ all = false, submitter = '', routeId = '' } = {}) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    let query = sb.from('buses').select('*').order('departure', { ascending: true });
    if (submitter) {
      query = query.eq('submitted_by', submitter);
    } else if (!all) {
      query = query.eq('status', 'approved');
      if (routeId) query = query.eq('route_id', routeId);
    }
    const { data, error } = await query;
    assertSb(error, 'listBuses');
    return data || [];
  }
  const { db } = await getSqlite();
  if (all) return db.prepare('SELECT * FROM buses ORDER BY departure ASC').all();
  if (submitter) {
    return db.prepare('SELECT * FROM buses WHERE submitted_by = ? ORDER BY departure ASC').all(submitter);
  }
  if (routeId) {
    return db
      .prepare("SELECT * FROM buses WHERE route_id = ? AND status = 'approved' ORDER BY departure ASC")
      .all(routeId);
  }
  return db.prepare("SELECT * FROM buses WHERE status = 'approved' ORDER BY departure ASC").all();
}

export async function findBusById(id) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('buses').select('*').eq('id', id).maybeSingle();
    assertSb(error, 'findBusById');
    return data || null;
  }
  const { db } = await getSqlite();
  return db.prepare('SELECT * FROM buses WHERE id = ?').get(id) || null;
}

export async function insertBus(record) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('buses').insert(record).select('*').single();
    assertSb(error, 'insertBus');
    return data;
  }
  const { db } = await getSqlite();
  db.prepare(
    `INSERT INTO buses (id, operator, is_ac, departure, tolerance_minutes, route_id, stop_times_json, note, special_day_note, service_label, bus_name, bus_number, owner_name, route_permit_no, permit_valid_until, return_departure, depot, submitted_by, submitted_by_name, status, live_status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    record.id,
    record.operator,
    record.is_ac,
    record.departure,
    record.tolerance_minutes,
    record.route_id,
    record.stop_times_json,
    record.note,
    record.special_day_note,
    record.service_label,
    record.bus_name,
    record.bus_number,
    record.owner_name,
    record.route_permit_no,
    record.permit_valid_until,
    record.return_departure,
    record.depot,
    record.submitted_by,
    record.submitted_by_name,
    record.status,
    record.live_status,
    record.created_at
  );
  return db.prepare('SELECT * FROM buses WHERE id = ?').get(record.id);
}

const BUS_UPDATE_COLS = new Set([
  'operator',
  'is_ac',
  'departure',
  'tolerance_minutes',
  'route_id',
  'note',
  'bus_name',
  'bus_number',
  'owner_name',
  'route_permit_no',
  'permit_valid_until',
  'assigned_bus_id',
  'actual_departure',
  'depot',
  'status',
  'live_status',
  'live_updated_at',
  'live_updated_by',
  'live_reason',
]);

export async function updateBusById(id, patch) {
  const safePatch = Object.fromEntries(
    Object.entries(patch).filter(([k]) => BUS_UPDATE_COLS.has(k))
  );
  if (Object.keys(safePatch).length === 0) return findBusById(id);
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('buses').update(safePatch).eq('id', id).select('*').single();
    assertSb(error, 'updateBusById');
    return data;
  }
  const { db } = await getSqlite();
  const keys = Object.keys(safePatch);
  const setSql = keys.map((k) => `${k} = ?`).join(', ');
  db.prepare(`UPDATE buses SET ${setSql} WHERE id = ?`).run(...keys.map((k) => safePatch[k]), id);
  return db.prepare('SELECT * FROM buses WHERE id = ?').get(id);
}

export async function deleteBusById(id) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { error } = await sb.from('buses').delete().eq('id', id);
    assertSb(error, 'deleteBusById');
    return;
  }
  const { db } = await getSqlite();
  db.prepare('DELETE FROM buses WHERE id = ?').run(id);
}

// ==================== FLEET ====================
export async function listFleet() {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('bus_fleet')
      .select('*')
      .order('operator', { ascending: true })
      .order('bus_name', { ascending: true });
    assertSb(error, 'listFleet');
    return data || [];
  }
  const { db } = await getSqlite();
  return db.prepare('SELECT * FROM bus_fleet ORDER BY operator ASC, bus_name ASC').all();
}

export async function findFleetById(id) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('bus_fleet').select('*').eq('id', id).maybeSingle();
    assertSb(error, 'findFleetById');
    return data || null;
  }
  const { db } = await getSqlite();
  return db.prepare('SELECT * FROM bus_fleet WHERE id = ?').get(id) || null;
}

export async function insertFleet(record) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('bus_fleet').insert(record).select('*').single();
    assertSb(error, 'insertFleet');
    return data;
  }
  const { db } = await getSqlite();
  db.prepare(
    `INSERT INTO bus_fleet (id, bus_name, bus_number, owner_name, operator, is_ac, route_permit_no, permit_valid_until, station_district_id, route_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    record.id,
    record.bus_name,
    record.bus_number,
    record.owner_name,
    record.operator,
    record.is_ac,
    record.route_permit_no,
    record.permit_valid_until,
    record.station_district_id,
    record.route_id,
    record.created_at
  );
  return db.prepare('SELECT * FROM bus_fleet WHERE id = ?').get(record.id);
}

export async function deleteFleetById(id) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { error } = await sb.from('bus_fleet').delete().eq('id', id);
    assertSb(error, 'deleteFleetById');
    return;
  }
  const { db } = await getSqlite();
  db.prepare('DELETE FROM bus_fleet WHERE id = ?').run(id);
}

// ==================== VEHICLES ====================
export async function listVehicles() {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('vehicles').select('*').order('updated_at', { ascending: false });
    assertSb(error, 'listVehicles');
    return data || [];
  }
  const { db } = await getSqlite();
  return db.prepare('SELECT * FROM vehicles ORDER BY updated_at DESC').all();
}

export async function findVehicleById(id) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('vehicles').select('*').eq('id', id).maybeSingle();
    assertSb(error, 'findVehicleById');
    return data || null;
  }
  const { db } = await getSqlite();
  return db.prepare('SELECT * FROM vehicles WHERE id = ?').get(id) || null;
}

export async function insertVehicle(record) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('vehicles').insert(record).select('*').single();
    assertSb(error, 'insertVehicle');
    return data;
  }
  const { db } = await getSqlite();
  db.prepare(
    `INSERT INTO vehicles (id, owner_id, owner_email, owner_name, type, brand, model, year, seats, is_ac, contact, address, district_id, place_id, price, price_unit, extra_details, photos_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    record.id,
    record.owner_id,
    record.owner_email,
    record.owner_name,
    record.type,
    record.brand,
    record.model,
    record.year,
    record.seats,
    record.is_ac,
    record.contact,
    record.address,
    record.district_id,
    record.place_id,
    record.price,
    record.price_unit,
    record.extra_details,
    record.photos_json,
    record.updated_at
  );
  return db.prepare('SELECT * FROM vehicles WHERE id = ?').get(record.id);
}

const VEHICLE_UPDATE_COLS = new Set([
  'owner_name',
  'type',
  'brand',
  'model',
  'year',
  'seats',
  'is_ac',
  'contact',
  'address',
  'district_id',
  'place_id',
  'price',
  'price_unit',
  'extra_details',
  'photos_json',
  'updated_at',
]);

export async function updateVehicleById(id, patch) {
  const safePatch = Object.fromEntries(
    Object.entries(patch).filter(([k]) => VEHICLE_UPDATE_COLS.has(k))
  );
  if (Object.keys(safePatch).length === 0) return findVehicleById(id);
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('vehicles').update(safePatch).eq('id', id).select('*').single();
    assertSb(error, 'updateVehicleById');
    return data;
  }
  const { db } = await getSqlite();
  const keys = Object.keys(safePatch);
  const setSql = keys.map((k) => `${k} = ?`).join(', ');
  db.prepare(`UPDATE vehicles SET ${setSql} WHERE id = ?`).run(...keys.map((k) => safePatch[k]), id);
  return db.prepare('SELECT * FROM vehicles WHERE id = ?').get(id);
}

export async function deleteVehicleById(id) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { error } = await sb.from('vehicles').delete().eq('id', id);
    assertSb(error, 'deleteVehicleById');
    return;
  }
  const { db } = await getSqlite();
  db.prepare('DELETE FROM vehicles WHERE id = ?').run(id);
}

// ==================== TOURIST PLACES ====================
export async function listTouristPlaces(districtId) {
  const clean = String(districtId || '').trim();
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    let query = sb.from('tourist_places').select('*');
    if (clean) query = query.eq('district_id', clean);
    const { data, error } = await query;
    assertSb(error, 'listTouristPlaces');
    return data || [];
  }
  const { db } = await getSqlite();
  return clean
    ? db.prepare('SELECT * FROM tourist_places WHERE district_id = ?').all(clean)
    : db.prepare('SELECT * FROM tourist_places').all();
}

export async function findTouristPlaceById(id) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('tourist_places').select('*').eq('id', id).maybeSingle();
    assertSb(error, 'findTouristPlaceById');
    return data || null;
  }
  const { db } = await getSqlite();
  return db.prepare('SELECT * FROM tourist_places WHERE id = ?').get(id) || null;
}

export async function insertTouristPlace(record) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('tourist_places').insert(record).select('*').single();
    assertSb(error, 'insertTouristPlace');
    return data;
  }
  const { db } = await getSqlite();
  db.prepare(
    `INSERT INTO tourist_places (id, district_id, name_en, name_ta, name_si, short_desc_en, description_en, description_ta, description_si, photos_json, lat, lng, category, submitted_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    record.id,
    record.district_id,
    record.name_en,
    record.name_ta,
    record.name_si,
    record.short_desc_en,
    record.description_en,
    record.description_ta,
    record.description_si,
    record.photos_json,
    record.lat,
    record.lng,
    record.category,
    record.submitted_by
  );
  return db.prepare('SELECT * FROM tourist_places WHERE id = ?').get(record.id);
}

export async function deleteTouristPlaceById(id) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { error } = await sb.from('tourist_places').delete().eq('id', id);
    assertSb(error, 'deleteTouristPlaceById');
    return;
  }
  const { db } = await getSqlite();
  db.prepare('DELETE FROM tourist_places WHERE id = ?').run(id);
}

// ==================== FEEDBACK & CONTACT MESSAGES ====================
export async function insertFeedback(record) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { error } = await sb.from('feedback').insert(record);
    assertSb(error, 'insertFeedback');
    return record;
  }
  const { db } = await getSqlite();
  db.prepare(
    'INSERT INTO feedback (id, rating, category, comment, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(record.id, record.rating, record.category, record.comment, record.created_at);
  return record;
}

export async function listFeedback() {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb.from('feedback').select('*').order('created_at', { ascending: false });
    assertSb(error, 'listFeedback');
    return data || [];
  }
  const { db } = await getSqlite();
  return db.prepare('SELECT * FROM feedback ORDER BY created_at DESC').all();
}

export async function insertContactMessage(record) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { error } = await sb.from('contact_messages').insert(record);
    assertSb(error, 'insertContactMessage');
    return record;
  }
  const { db } = await getSqlite();
  db.prepare(
    'INSERT INTO contact_messages (id, name, email, subject, message, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(record.id, record.name, record.email, record.subject, record.message, record.created_at);
  return record;
}

export async function listContactMessages() {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });
    assertSb(error, 'listContactMessages');
    return data || [];
  }
  const { db } = await getSqlite();
  return db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC').all();
}
