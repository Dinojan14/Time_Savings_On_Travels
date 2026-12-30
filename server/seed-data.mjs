import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

export const DISTRICTS_SEED = require('../src/data/districts.json');
export const ROUTES_SEED = require('../src/data/routes.json');
export const BUSES_SEED = require('../src/data/buses.json');
export const VEHICLES_SEED = require('../src/data/vehicles.json');
export const TOURIST_PLACES_SEED = require('../src/data/tourist-places.json');
export const STATION_CONTACTS_SEED = require('../src/data/station-contacts.json');

export function hashSeedPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export const FLEET_SEED_ROWS = [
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

export const PVT_BUS_NAMES = [
  'DTN Travels',
  'Dino Travels',
  'Vattapalai Express',
  'Nanthikadal Super',
  'Mullai Star',
  'Kannaki Amman Travels',
  'Mullai Coastal Queen',
  'Wanni Express',
  'Vavuniya Rani',
];
export const PVT_BUS_NUMS = [
  'NP NC-4521',
  'NP ND-8812',
  'NP NB-6304',
  'NP NC-7710',
  'NP ND-3195',
  'NP NB-9241',
  'NP NC-5088',
  'NP ND-1420',
  'NP NB-7803',
];
export const PVT_BUS_OWNERS = [
  'M. Dinojan',
  'M. Dinojan',
  'S. Kamalraj',
  'K. Thiruchelvam',
  'T. Sivakumar',
  'R. Rajendran',
  'P. Jeeva',
  'V. Aravinth',
  'N. Suthan',
];
export const SLTB_BUS_LIST = [
  ['SLTB Mullaitivu (NP-4210)', 'SLTB NP-4210'],
  ['SLTB Mullaitivu (NP-4382)', 'SLTB NP-4382'],
  ['SLTB Mullaitivu (NP-4409)', 'SLTB NP-4409'],
  ['SLTB Vavuniya (NB-2115)', 'SLTB NB-2115'],
  ['SLTB Jaffna (NA-3340)', 'SLTB NA-3340'],
];

export function buildSeedUsers({ now = new Date().toISOString(), includeAdmin = true, password = process.env.SEED_DEMO_PASSWORD || 'password123' } = {}) {
  const passwordHash = hashSeedPassword(password);
  const all = [
    {
      id: 'usr-admin',
      name: 'Admin (M. Dinojan)',
      email: 'admin@travels.lk',
      password_hash: passwordHash,
      role: 'admin',
      phone: '0776403863',
      district_id: 'mullaitivu',
      station_name: 'Master Admin Desk',
      operator_type: 'both',
      license_ref: 'ADMIN-MD-001',
      verification_status: 'approved',
      created_at: now,
    },
    {
      id: 'usr-tk-mullai',
      name: 'S. Thanushan (Mullaitivu Depot)',
      email: 'timekeeper@travels.lk',
      password_hash: passwordHash,
      role: 'timekeeper',
      phone: '0772345678',
      district_id: 'mullaitivu',
      station_name: 'Mullaitivu Central Bus Stand',
      operator_type: 'both',
      license_ref: 'NP-MTV-TK-014',
      verification_status: 'approved',
      created_at: now,
    },
    {
      id: 'usr-tk-mannar',
      name: 'A. Fernando (Mannar Driver)',
      email: 'mannar.driver@travels.lk',
      password_hash: passwordHash,
      role: 'timekeeper',
      phone: '0768912345',
      district_id: 'mannar',
      station_name: 'Mannar Bus Stand',
      operator_type: 'private',
      license_ref: 'NP-MNR-DRV-209',
      verification_status: 'pending',
      created_at: now,
    },
    {
      id: 'usr-demo',
      name: 'K. Selvarajah',
      email: 'demo@travels.lk',
      password_hash: passwordHash,
      role: 'owner',
      phone: '0774128930',
      district_id: 'mullaitivu',
      station_name: null,
      operator_type: null,
      license_ref: null,
      verification_status: 'approved',
      created_at: now,
    },
    {
      id: 'usr-tk-mtv-pvt',
      name: 'Mullaitivu Private Bus Stand',
      email: 'mtv.private@travels.lk',
      password_hash: passwordHash,
      role: 'timekeeper',
      phone: '0212290334',
      district_id: 'mullaitivu',
      station_name: 'Mullaitivu Private Bus Stand',
      operator_type: 'private',
      license_ref: 'RPTA-NP-MTV-PVT-01',
      verification_status: 'approved',
      created_at: now,
    },
    {
      id: 'usr-tk-mtv-sltb',
      name: 'Mullaitivu SLTB / CTB Depot',
      email: 'mtv.sltb@travels.lk',
      password_hash: passwordHash,
      role: 'timekeeper',
      phone: '0212290139',
      district_id: 'mullaitivu',
      station_name: 'Mullaitivu SLTB Depot',
      operator_type: 'sltb',
      license_ref: 'SLTB-NP-MTV-DEP-01',
      verification_status: 'approved',
      created_at: now,
    },
    {
      id: 'usr-tk-vav-pvt',
      name: 'Vavuniya Private Bus Stand',
      email: 'vav.private@travels.lk',
      password_hash: passwordHash,
      role: 'timekeeper',
      phone: '0242229685',
      district_id: 'vavuniya',
      station_name: 'Vavuniya Private Bus Stand',
      operator_type: 'private',
      license_ref: 'RPTA-NP-VAV-PVT-01',
      verification_status: 'approved',
      created_at: now,
    },
    {
      id: 'usr-tk-vav-sltb',
      name: 'Vavuniya SLTB / CTB Depot',
      email: 'vav.sltb@travels.lk',
      password_hash: passwordHash,
      role: 'timekeeper',
      phone: '0242223481',
      district_id: 'vavuniya',
      station_name: 'Vavuniya SLTB Depot',
      operator_type: 'sltb',
      license_ref: 'SLTB-NP-VAV-DEP-01',
      verification_status: 'approved',
      created_at: now,
    },
  ];
  return includeAdmin ? all : all.filter((u) => u.id !== 'usr-admin');
}

export function buildSeedDistricts() {
  return DISTRICTS_SEED.map((d) => ({
    id: d.id,
    name_en: d.name_en,
    name_ta: d.name_ta,
    name_si: d.name_si,
    has_full_data: d.hasFullData ? 1 : 0,
    places_json: JSON.stringify(d.places || []),
  }));
}

export function buildSeedRoutes() {
  return ROUTES_SEED.map((r) => ({
    id: r.id,
    from_place: r.from,
    to_place: r.to,
    via: r.via,
    via_ta: r.via_ta || null,
    via_si: r.via_si || null,
    waypoints_json: JSON.stringify(r.waypoints || []),
    stop_ids_json: JSON.stringify(r.stopIds || []),
    label_en: r.label_en,
    label_ta: r.label_ta || null,
    label_si: r.label_si || null,
    distance_km: r.distanceKm ?? null,
    duration_minutes: r.durationMinutes ?? null,
  }));
}

export function buildSeedFleet(now = new Date().toISOString()) {
  return FLEET_SEED_ROWS.map((f) => ({
    id: f[0],
    bus_name: f[1],
    bus_number: f[2],
    owner_name: f[3],
    operator: f[4],
    is_ac: f[5],
    route_permit_no: f[6],
    permit_valid_until: f[7],
    station_district_id: f[8],
    route_id: f[9],
    created_at: now,
  }));
}

export function buildSeedBuses(now = new Date().toISOString()) {
  return BUSES_SEED.map((b, idx) => {
    const isSltb = b.operator === 'sltb';
    const sltb = SLTB_BUS_LIST[idx % SLTB_BUS_LIST.length];
    const p = idx % PVT_BUS_NAMES.length;
    return {
      id: b.id,
      operator: b.operator,
      is_ac: b.isAC ? 1 : 0,
      departure: b.departure,
      tolerance_minutes: b.toleranceMinutes ?? 10,
      route_id: b.routeId,
      stop_times_json: b.stopTimes ? JSON.stringify(b.stopTimes) : null,
      note: b.note || null,
      special_day_note: b.specialDayNote === false ? 0 : 1,
      service_label: b.serviceLabel || null,
      bus_name: isSltb ? sltb[0] : PVT_BUS_NAMES[p],
      bus_number: b.busNumber || (isSltb ? sltb[1] : PVT_BUS_NUMS[p]),
      owner_name: isSltb ? 'SLTB Depot' : PVT_BUS_OWNERS[p],
      route_permit_no: isSltb ? `SLTB-NP-${100 + (idx % 99)}` : `RPTA-NP-${200 + (idx % 99)}`,
      permit_valid_until: isSltb ? '2028-12-31' : '2027-06-30',
      depot: b.depot || null,
      submitted_by: b.submittedBy || null,
      submitted_by_name: b.submittedByName || null,
      status: b.status || 'approved',
      live_status: b.liveStatus || 'scheduled',
      live_updated_at: b.liveUpdatedAt || null,
      live_updated_by: b.liveUpdatedBy || null,
      live_reason: b.liveReason || null,
      created_at: now,
    };
  });
}

export function buildSeedVehicles(now = new Date().toISOString()) {
  return VEHICLES_SEED.map((v) => ({
    id: v.id,
    owner_id: v.ownerId,
    owner_email: v.ownerEmail,
    owner_name: v.ownerName,
    type: v.type,
    brand: v.brand,
    model: v.model,
    year: v.year,
    seats: v.seats,
    is_ac: v.isAC ? 1 : 0,
    contact: v.contact,
    address: v.address || null,
    district_id: v.districtId,
    place_id: v.placeId,
    price: v.price,
    price_unit: v.priceUnit || 'day',
    extra_details: v.extraDetails || null,
    photos_json: JSON.stringify(v.photos || []),
    updated_at: v.updatedAt || now,
  }));
}

export function buildSeedTouristPlaces() {
  return TOURIST_PLACES_SEED.map((tp) => ({
    id: tp.id,
    district_id: tp.districtId,
    name_en: tp.name_en,
    name_ta: tp.name_ta,
    name_si: tp.name_si,
    short_desc_en: tp.shortDesc_en || null,
    short_desc_ta: tp.shortDesc_ta || null,
    short_desc_si: tp.shortDesc_si || null,
    description_en: tp.description_en,
    description_ta: tp.description_ta || null,
    description_si: tp.description_si || null,
    photos_json: JSON.stringify(tp.photos || []),
    model_3d: tp.model3d || null,
    lat: tp.lat,
    lng: tp.lng,
    best_time_en: tp.bestTime_en || null,
    best_time_ta: tp.bestTime_ta || null,
    best_time_si: tp.bestTime_si || null,
    how_to_reach_en: tp.howToReach_en || null,
    how_to_reach_ta: tp.howToReach_ta || null,
    how_to_reach_si: tp.howToReach_si || null,
    nearest_bus_place_id: tp.nearestBusPlaceId || null,
    category: tp.category || null,
    submitted_by: tp.submittedBy || null,
  }));
}

export function buildSeedStationContacts() {
  return STATION_CONTACTS_SEED.map((c) => ({
    id: c.id,
    district_id: c.districtId,
    district_en: c.district_en,
    district_ta: c.district_ta,
    district_si: c.district_si,
    name_en: c.name_en,
    name_ta: c.name_ta,
    name_si: c.name_si,
    operator: c.operator,
    phone: c.phone,
    alt_phone: c.altPhone || null,
    address: c.address || null,
    source: c.source || null,
  }));
}
