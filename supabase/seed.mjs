import { createClient } from '@supabase/supabase-js';
import {
  buildSeedBuses,
  buildSeedDistricts,
  buildSeedFleet,
  buildSeedRoutes,
  buildSeedStationContacts,
  buildSeedTouristPlaces,
  buildSeedUsers,
  buildSeedVehicles,
} from '../server/seed-data.mjs';

const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function upsertRows(table, rows, conflictCol = 'id') {
  if (!rows.length) return;
  const { error } = await supabase.from(table).upsert(rows, { onConflict: conflictCol });
  if (error) {
    throw new Error(`Failed seeding ${table}: ${error.message}`);
  }
  console.log(`Seeded ${table}: ${rows.length} rows`);
}

async function insertIgnoreRows(table, rows) {
  if (!rows.length) return;
  const { error } = await supabase.from(table).upsert(rows, {
    onConflict: 'id',
    ignoreDuplicates: true,
  });
  if (error) {
    throw new Error(`Failed seeding ${table}: ${error.message}`);
  }
  console.log(`Ensured ${table}: ${rows.length} rows`);
}

async function main() {
  const now = new Date().toISOString();
  const hasEnvAdmin = Boolean(
    String(process.env.ADMIN_EMAIL || '').trim() &&
      String(process.env.ADMIN_PASSWORD || '').length >= 6
  );

  const users = buildSeedUsers({ now, includeAdmin: !hasEnvAdmin });
  const { data: existingUsers } = await supabase.from('users').select('email');
  const existingEmails = new Set(
    (existingUsers || []).map((u) => String(u.email || '').trim().toLowerCase())
  );
  const missingUsers = users.filter(
    (u) => !existingEmails.has(String(u.email || '').trim().toLowerCase())
  );
  if (missingUsers.length) {
    await insertIgnoreRows('users', missingUsers);
  } else {
    console.log('Ensured users: all seed users already present');
  }

  await upsertRows('districts', buildSeedDistricts());
  await upsertRows('routes', buildSeedRoutes());
  await insertIgnoreRows('bus_fleet', buildSeedFleet(now));
  await insertIgnoreRows('buses', buildSeedBuses(now));
  await insertIgnoreRows('vehicles', buildSeedVehicles(now));
  await insertIgnoreRows('tourist_places', buildSeedTouristPlaces());
  await insertIgnoreRows('station_contacts', buildSeedStationContacts());

  console.log('Supabase seed complete.');
}

main().catch((err) => {
  console.error('[Supabase Seed Error]', err instanceof Error ? err.message : err);
  process.exit(1);
});
