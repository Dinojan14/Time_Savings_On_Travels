import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'travels.db');
const SEED_DIR = path.join(ROOT_DIR, 'src', 'data');

fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA busy_timeout = 5000;');
db.exec('PRAGMA foreign_keys = ON;');

function hashSeedPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'owner',
      phone TEXT,
      district_id TEXT,
      station_name TEXT,
      operator_type TEXT,
      license_ref TEXT,
      verification_status TEXT NOT NULL DEFAULT 'approved',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS districts (
      id TEXT PRIMARY KEY,
      name_en TEXT NOT NULL,
      name_ta TEXT NOT NULL,
      name_si TEXT NOT NULL,
      has_full_data INTEGER NOT NULL DEFAULT 0,
      places_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS routes (
      id TEXT PRIMARY KEY,
      from_place TEXT NOT NULL,
      to_place TEXT NOT NULL,
      via TEXT NOT NULL,
      via_ta TEXT,
      via_si TEXT,
      waypoints_json TEXT NOT NULL,
      stop_ids_json TEXT NOT NULL,
      label_en TEXT NOT NULL,
      label_ta TEXT,
      label_si TEXT,
      distance_km REAL,
      duration_minutes INTEGER
    );

    CREATE TABLE IF NOT EXISTS buses (
      id TEXT PRIMARY KEY,
      operator TEXT NOT NULL,
      is_ac INTEGER NOT NULL DEFAULT 0,
      departure TEXT NOT NULL,
      tolerance_minutes INTEGER NOT NULL DEFAULT 10,
      route_id TEXT NOT NULL,
      stop_times_json TEXT,
      note TEXT,
      special_day_note INTEGER DEFAULT 1,
      service_label TEXT,
      bus_number TEXT,
      depot TEXT,
      submitted_by TEXT,
      submitted_by_name TEXT,
      status TEXT NOT NULL DEFAULT 'approved',
      live_status TEXT NOT NULL DEFAULT 'scheduled',
      live_updated_at TEXT,
      live_updated_by TEXT,
      live_reason TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vehicles (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      owner_email TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      type TEXT NOT NULL,
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      year INTEGER NOT NULL,
      seats INTEGER NOT NULL,
      is_ac INTEGER NOT NULL DEFAULT 0,
      contact TEXT NOT NULL,
      address TEXT,
      district_id TEXT NOT NULL,
      place_id TEXT NOT NULL,
      price REAL NOT NULL,
      price_unit TEXT DEFAULT 'day',
      extra_details TEXT,
      photos_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tourist_places (
      id TEXT PRIMARY KEY,
      district_id TEXT NOT NULL,
      name_en TEXT NOT NULL,
      name_ta TEXT NOT NULL,
      name_si TEXT NOT NULL,
      short_desc_en TEXT,
      short_desc_ta TEXT,
      short_desc_si TEXT,
      description_en TEXT NOT NULL,
      description_ta TEXT,
      description_si TEXT,
      photos_json TEXT NOT NULL,
      model_3d TEXT,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      best_time_en TEXT,
      best_time_ta TEXT,
      best_time_si TEXT,
      how_to_reach_en TEXT,
      how_to_reach_ta TEXT,
      how_to_reach_si TEXT,
      nearest_bus_place_id TEXT,
      category TEXT,
      submitted_by TEXT
    );

    CREATE TABLE IF NOT EXISTS station_contacts (
      id TEXT PRIMARY KEY,
      district_id TEXT NOT NULL,
      district_en TEXT NOT NULL,
      district_ta TEXT NOT NULL,
      district_si TEXT NOT NULL,
      name_en TEXT NOT NULL,
      name_ta TEXT NOT NULL,
      name_si TEXT NOT NULL,
      operator TEXT NOT NULL,
      phone TEXT NOT NULL,
      alt_phone TEXT,
      address TEXT,
      source TEXT
    );

    CREATE TABLE IF NOT EXISTS feedback (
      id TEXT PRIMARY KEY,
      rating INTEGER NOT NULL,
      category TEXT NOT NULL,
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bus_fleet (
      id TEXT PRIMARY KEY,
      bus_name TEXT NOT NULL,
      bus_number TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      operator TEXT NOT NULL,
      is_ac INTEGER NOT NULL DEFAULT 0,
      route_permit_no TEXT,
      permit_valid_until TEXT,
      station_district_id TEXT NOT NULL,
      route_id TEXT,
      created_at TEXT NOT NULL
    );
  `);

  runMigrations();
  seedIfEmpty();
}

function addColumnIfMissing(table, col, def) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((r) => r.name);
  if (!cols.includes(col)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def};`);
  }
}

function runMigrations() {
  addColumnIfMissing('buses', 'bus_name', 'TEXT');
  addColumnIfMissing('buses', 'owner_name', 'TEXT');
  addColumnIfMissing('buses', 'route_permit_no', 'TEXT');
  addColumnIfMissing('buses', 'permit_valid_until', 'TEXT');
  addColumnIfMissing('buses', 'assigned_bus_id', 'TEXT');
  addColumnIfMissing('buses', 'actual_departure', 'TEXT');
  addColumnIfMissing('buses', 'return_departure', 'TEXT');
}

function readSeed(file) {
  return JSON.parse(fs.readFileSync(path.join(SEED_DIR, file), 'utf8'));
}

function seedIfEmpty() {
  const now = new Date().toISOString();

  // Users
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (id, name, email, password_hash, role, phone, district_id, station_name, operator_type, license_ref, verification_status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertUser.run(
      'usr-admin',
      'Admin (M. Dinojan)',
      'admin@travels.lk',
      hashSeedPassword('password123'),
      'admin',
      '0776403863',
      'mullaitivu',
      'Master Admin Desk',
      'both',
      'ADMIN-MD-001',
      'approved',
      now
    );
    insertUser.run(
      'usr-tk-mullai',
      'S. Thanushan (Mullaitivu Depot)',
      'timekeeper@travels.lk',
      hashSeedPassword('password123'),
      'timekeeper',
      '0772345678',
      'mullaitivu',
      'Mullaitivu Central Bus Stand',
      'both',
      'NP-MTV-TK-014',
      'approved',
      now
    );
    insertUser.run(
      'usr-tk-mannar',
      'A. Fernando (Mannar Driver)',
      'mannar.driver@travels.lk',
      hashSeedPassword('password123'),
      'timekeeper',
      '0768912345',
      'mannar',
      'Mannar Bus Stand',
      'private',
      'NP-MNR-DRV-209',
      'pending',
      now
    );
    insertUser.run(
      'usr-demo',
      'K. Selvarajah',
      'demo@travels.lk',
      hashSeedPassword('password123'),
      'owner',
      '0774128930',
      'mullaitivu',
      null,
      null,
      null,
      'approved',
      now
    );
  }

  // Sync latest districts & routes (preserves new micro-villages like Unnappilavu, Mancholai, Thaneerutru, Karuvellankandal, Koolamurippu)
  const districts = readSeed('districts.json');
  const upsertDist = db.prepare(`
    INSERT INTO districts (id, name_en, name_ta, name_si, has_full_data, places_json)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name_en = excluded.name_en,
      name_ta = excluded.name_ta,
      name_si = excluded.name_si,
      has_full_data = excluded.has_full_data,
      places_json = excluded.places_json
  `);
  for (const d of districts) {
    upsertDist.run(d.id, d.name_en, d.name_ta, d.name_si, d.hasFullData ? 1 : 0, JSON.stringify(d.places || []));
  }

  const routes = readSeed('routes.json');
  const upsertRoute = db.prepare(`
    INSERT INTO routes (id, from_place, to_place, via, via_ta, via_si, waypoints_json, stop_ids_json, label_en, label_ta, label_si, distance_km, duration_minutes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      via = excluded.via,
      via_ta = excluded.via_ta,
      via_si = excluded.via_si,
      waypoints_json = excluded.waypoints_json,
      stop_ids_json = excluded.stop_ids_json,
      label_en = excluded.label_en,
      label_ta = excluded.label_ta,
      label_si = excluded.label_si,
      distance_km = excluded.distance_km,
      duration_minutes = excluded.duration_minutes
  `);
  for (const r of routes) {
    upsertRoute.run(
      r.id,
      r.from,
      r.to,
      r.via,
      r.via_ta || null,
      r.via_si || null,
      JSON.stringify(r.waypoints || []),
      JSON.stringify(r.stopIds || []),
      r.label_en,
      r.label_ta || null,
      r.label_si || null,
      r.distanceKm ?? null,
      r.durationMinutes ?? null
    );
  }

  // Ensure dedicated separate Private & SLTB Station Accounts exist
  const stationUsers = [
    {
      id: 'usr-tk-mtv-pvt',
      name: 'Mullaitivu Private Bus Stand',
      email: 'mtv.private@travels.lk',
      phone: '0212290334',
      district_id: 'mullaitivu',
      station_name: 'Mullaitivu Private Bus Stand',
      operator_type: 'private',
      license_ref: 'RPTA-NP-MTV-PVT-01',
      status: 'approved',
    },
    {
      id: 'usr-tk-mtv-sltb',
      name: 'Mullaitivu SLTB / CTB Depot',
      email: 'mtv.sltb@travels.lk',
      phone: '0212290139',
      district_id: 'mullaitivu',
      station_name: 'Mullaitivu SLTB Depot',
      operator_type: 'sltb',
      license_ref: 'SLTB-NP-MTV-DEP-01',
      status: 'approved',
    },
    {
      id: 'usr-tk-vav-pvt',
      name: 'Vavuniya Private Bus Stand',
      email: 'vav.private@travels.lk',
      phone: '0242229685',
      district_id: 'vavuniya',
      station_name: 'Vavuniya Private Bus Stand',
      operator_type: 'private',
      license_ref: 'RPTA-NP-VAV-PVT-01',
      status: 'approved',
    },
    {
      id: 'usr-tk-vav-sltb',
      name: 'Vavuniya SLTB / CTB Depot',
      email: 'vav.sltb@travels.lk',
      phone: '0242223481',
      district_id: 'vavuniya',
      station_name: 'Vavuniya SLTB Depot',
      operator_type: 'sltb',
      license_ref: 'SLTB-NP-VAV-DEP-01',
      status: 'approved',
    },
  ];
  const insertStation = db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, password_hash, role, phone, district_id, station_name, operator_type, license_ref, verification_status, created_at)
    VALUES (?, ?, ?, ?, 'timekeeper', ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const su of stationUsers) {
    insertStation.run(
      su.id,
      su.name,
      su.email,
      hashSeedPassword('password123'),
      su.phone,
      su.district_id,
      su.station_name,
      su.operator_type,
      su.license_ref,
      su.status,
      now
    );
  }

  // Seed Bus Fleet Master Registry (Owner names kept private to Timekeeper/Admin; Bus Name shown to passengers!)
  const fleetCount = db.prepare('SELECT COUNT(*) AS c FROM bus_fleet').get().c;
  if (fleetCount === 0) {
    const fleetSeed = [
      ['flt-1', 'DTN Travels', 'NP NC-4521', 'M. Dinojan', 'private', 0, 'RPTA-MTV-014', '2027-06-30', 'mullaitivu', 'mtv-jaf-ptk'],
      ['flt-2', 'Dino Travels', 'NP ND-8812', 'M. Dinojan', 'private', 1, 'RPTA-MTV-022', '2027-08-15', 'mullaitivu', 'mtv-jaf-ptk'],
      ['flt-3', 'Vattapalai Express', 'NP NB-6304', 'S. Kamalraj', 'private', 0, 'RPTA-MTV-031', '2027-04-30', 'mullaitivu', 'mtv-jaf-vattapalai'],
      ['flt-4', 'Nanthikadal Super', 'NP NC-7710', 'K. Thiruchelvam', 'private', 0, 'RPTA-MTV-045', '2027-09-20', 'mullaitivu', 'mtv-vavuniya-vattapalai'],
      ['flt-5', 'Mullai Star', 'NP ND-3195', 'T. Sivakumar', 'private', 1, 'RPTA-MTV-052', '2027-12-31', 'mullaitivu', 'mtv-jaf-ptk'],
      ['flt-6', 'Kannaki Amman Travels', 'NP NB-9241', 'R. Rajendran', 'private', 0, 'RPTA-MTV-063', '2027-05-15', 'mullaitivu', 'mtv-vavuniya-vattapalai'],
      ['flt-7', 'Mullai Coastal Queen', 'NP NC-5088', 'P. Jeeva', 'private', 0, 'RPTA-MTV-071', '2027-07-01', 'mullaitivu', 'mtv-trinco'],
      ['flt-8', 'Wanni Express', 'NP ND-1420', 'V. Aravinth', 'private', 0, 'RPTA-VAV-018', '2027-10-10', 'vavuniya', 'vavuniya-mtv'],
      ['flt-9', 'Vavuniya Rani', 'NP NB-7803', 'N. Suthan', 'private', 0, 'RPTA-VAV-029', '2027-03-31', 'vavuniya', 'vavuniya-mtv'],
      ['flt-10', 'SLTB Mullaitivu (NP-4210)', 'SLTB NP-4210', 'SLTB Mullaitivu Depot', 'sltb', 0, 'SLTB-MTV-101', '2028-12-31', 'mullaitivu', 'mtv-jaf-ptk'],
      ['flt-11', 'SLTB Mullaitivu (NP-4382)', 'SLTB NP-4382', 'SLTB Mullaitivu Depot', 'sltb', 0, 'SLTB-MTV-104', '2028-12-31', 'mullaitivu', 'mtv-vavuniya-vattapalai'],
      ['flt-12', 'SLTB Mullaitivu (NP-4409)', 'SLTB NP-4409', 'SLTB Mullaitivu Depot', 'sltb', 0, 'SLTB-MTV-109', '2028-12-31', 'mullaitivu', 'mtv-jaf-mankulam'],
      ['flt-13', 'SLTB Vavuniya (NB-2115)', 'SLTB NB-2115', 'SLTB Vavuniya Depot', 'sltb', 0, 'SLTB-VAV-202', '2028-12-31', 'vavuniya', 'vavuniya-mtv'],
      ['flt-14', 'SLTB Jaffna (NA-3340)', 'SLTB NA-3340', 'SLTB Jaffna Depot', 'sltb', 0, 'SLTB-JAF-305', '2028-12-31', 'jaffna', 'jaf-mtv-ptk'],
    ];
    const insertFleet = db.prepare(`
      INSERT INTO bus_fleet (id, bus_name, bus_number, owner_name, operator, is_ac, route_permit_no, permit_valid_until, station_district_id, route_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const f of fleetSeed) {
      insertFleet.run(...f, now);
    }
  }

  // Seed Buses if empty
  const busCount = db.prepare('SELECT COUNT(*) AS c FROM buses').get().c;
  if (busCount === 0) {
    const buses = readSeed('buses.json');
    const stmt = db.prepare(`
      INSERT INTO buses (id, operator, is_ac, departure, tolerance_minutes, route_id, stop_times_json, note, special_day_note, service_label, bus_number, depot, submitted_by, submitted_by_name, status, live_status, live_updated_at, live_updated_by, live_reason, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const b of buses) {
      stmt.run(
        b.id,
        b.operator,
        b.isAC ? 1 : 0,
        b.departure,
        b.toleranceMinutes ?? 10,
        b.routeId,
        b.stopTimes ? JSON.stringify(b.stopTimes) : null,
        b.note || null,
        b.specialDayNote === false ? 0 : 1,
        b.serviceLabel || null,
        b.busNumber || null,
        b.depot || null,
        b.submittedBy || null,
        b.submittedByName || null,
        b.status || 'approved',
        b.liveStatus || 'scheduled',
        b.liveUpdatedAt || null,
        b.liveUpdatedBy || null,
        b.liveReason || null,
        now
      );
    }
  }

  // Seed Vehicles if empty
  const vehCount = db.prepare('SELECT COUNT(*) AS c FROM vehicles').get().c;
  if (vehCount === 0) {
    const vehicles = readSeed('vehicles.json');
    const stmt = db.prepare(`
      INSERT INTO vehicles (id, owner_id, owner_email, owner_name, type, brand, model, year, seats, is_ac, contact, address, district_id, place_id, price, price_unit, extra_details, photos_json, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const v of vehicles) {
      stmt.run(
        v.id,
        v.ownerId,
        v.ownerEmail,
        v.ownerName,
        v.type,
        v.brand,
        v.model,
        v.year,
        v.seats,
        v.isAC ? 1 : 0,
        v.contact,
        v.address || null,
        v.districtId,
        v.placeId,
        v.price,
        v.priceUnit || 'day',
        v.extraDetails || null,
        JSON.stringify(v.photos || []),
        v.updatedAt || now
      );
    }
  }

  // Seed Tourist Places if empty
  const tpCount = db.prepare('SELECT COUNT(*) AS c FROM tourist_places').get().c;
  if (tpCount === 0) {
    const places = readSeed('tourist-places.json');
    const stmt = db.prepare(`
      INSERT INTO tourist_places (id, district_id, name_en, name_ta, name_si, short_desc_en, short_desc_ta, short_desc_si, description_en, description_ta, description_si, photos_json, model_3d, lat, lng, best_time_en, best_time_ta, best_time_si, how_to_reach_en, how_to_reach_ta, how_to_reach_si, nearest_bus_place_id, category, submitted_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const tp of places) {
      stmt.run(
        tp.id,
        tp.districtId,
        tp.name_en,
        tp.name_ta,
        tp.name_si,
        tp.shortDesc_en || null,
        tp.shortDesc_ta || null,
        tp.shortDesc_si || null,
        tp.description_en,
        tp.description_ta || null,
        tp.description_si || null,
        JSON.stringify(tp.photos || []),
        tp.model3d || null,
        tp.lat,
        tp.lng,
        tp.bestTime_en || null,
        tp.bestTime_ta || null,
        tp.bestTime_si || null,
        tp.howToReach_en || null,
        tp.howToReach_ta || null,
        tp.howToReach_si || null,
        tp.nearestBusPlaceId || null,
        tp.category || null,
        tp.submittedBy || null
      );
    }
  }

  // Assign default friendly Bus Names & Permits to existing buses if missing
  const unassignedBuses = db.prepare("SELECT id, operator, is_ac, route_id FROM buses WHERE bus_name IS NULL OR bus_name = ''").all();
  if (unassignedBuses.length > 0) {
    const pvtNames = ['DTN Travels', 'Dino Travels', 'Vattapalai Express', 'Nanthikadal Super', 'Mullai Star', 'Kannaki Amman Travels', 'Mullai Coastal Queen', 'Wanni Express', 'Vavuniya Rani'];
    const pvtNums = ['NP NC-4521', 'NP ND-8812', 'NP NB-6304', 'NP NC-7710', 'NP ND-3195', 'NP NB-9241', 'NP NC-5088', 'NP ND-1420', 'NP NB-7803'];
    const pvtOwners = ['M. Dinojan', 'M. Dinojan', 'S. Kamalraj', 'K. Thiruchelvam', 'T. Sivakumar', 'R. Rajendran', 'P. Jeeva', 'V. Aravinth', 'N. Suthan'];
    const sltbList = [
      ['SLTB Mullaitivu (NP-4210)', 'SLTB NP-4210'],
      ['SLTB Mullaitivu (NP-4382)', 'SLTB NP-4382'],
      ['SLTB Mullaitivu (NP-4409)', 'SLTB NP-4409'],
      ['SLTB Vavuniya (NB-2115)', 'SLTB NB-2115'],
      ['SLTB Jaffna (NA-3340)', 'SLTB NA-3340'],
    ];
    const upd = db.prepare(`UPDATE buses SET bus_name = ?, bus_number = ?, owner_name = ?, route_permit_no = ?, permit_valid_until = ? WHERE id = ?`);
    unassignedBuses.forEach((b, idx) => {
      if (b.operator === 'sltb') {
        const s = sltbList[idx % sltbList.length];
        upd.run(s[0], s[1], 'SLTB Depot', `SLTB-NP-${100 + (idx % 99)}`, '2028-12-31', b.id);
      } else {
        const p = idx % pvtNames.length;
        upd.run(pvtNames[p], pvtNums[p], pvtOwners[p], `RPTA-NP-${200 + (idx % 99)}`, '2027-06-30', b.id);
      }
    });
  }

  // Station Contacts
  const scCount = db.prepare('SELECT COUNT(*) AS c FROM station_contacts').get().c;
  if (scCount === 0) {
    const contacts = readSeed('station-contacts.json');
    const stmt = db.prepare(`
      INSERT INTO station_contacts (id, district_id, district_en, district_ta, district_si, name_en, name_ta, name_si, operator, phone, alt_phone, address, source)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const c of contacts) {
      stmt.run(
        c.id,
        c.districtId,
        c.district_en,
        c.district_ta,
        c.district_si,
        c.name_en,
        c.name_ta,
        c.name_si,
        c.operator,
        c.phone,
        c.altPhone || null,
        c.address || null,
        c.source || null
      );
    }
  }
}

export function getDbPath() {
  return DB_PATH;
}
