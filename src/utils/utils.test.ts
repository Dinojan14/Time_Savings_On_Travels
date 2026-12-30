import test from 'node:test';
import assert from 'node:assert/strict';
import { haversineDistanceKm, findNearestPlace } from './distance';
import { timeToMinutes, matchesTimeWindow, getLocalizedField, getLocalizedName } from './time';
import type { Place } from '../types';

test('haversineDistanceKm computes zero distance for identical coordinates', () => {
  assert.equal(haversineDistanceKm(9.2671, 80.8142, 9.2671, 80.8142), 0);
});

test('haversineDistanceKm computes approximate Mullaitivu to Vavuniya distance', () => {
  const dist = haversineDistanceKm(9.2671, 80.8142, 8.7514, 80.4971);
  assert.ok(dist > 60 && dist < 75, `expected ~67km, got ${dist}`);
});

test('findNearestPlace returns null for empty list and closest place otherwise', () => {
  assert.equal(findNearestPlace(9.2671, 80.8142, []), null);
  const places: Place[] = [
    { id: 'vavuniya', name_en: 'Vavuniya', name_ta: 'வவுனியா', name_si: 'වවුනියාව', lat: 8.7514, lng: 80.4971 },
    { id: 'mullaitivu', name_en: 'Mullaitivu', name_ta: 'முல்லைத்தீவு', name_si: 'මුලතිව්', lat: 9.2671, lng: 80.8142 },
  ];
  const nearest = findNearestPlace(9.26, 80.81, places);
  assert.ok(nearest);
  assert.equal(nearest.place.id, 'mullaitivu');
  assert.ok(nearest.distanceKm < 2);
});

test('timeToMinutes parses HH:MM correctly and handles invalid input', () => {
  assert.equal(timeToMinutes('00:00'), 0);
  assert.equal(timeToMinutes('06:30'), 390);
  assert.equal(timeToMinutes('14:45'), 885);
  assert.equal(timeToMinutes('bad:val'), 0);
});

test('matchesTimeWindow buckets morning, afternoon, evening, and all', () => {
  assert.equal(matchesTimeWindow('06:00', 'all'), true);
  assert.equal(matchesTimeWindow('06:00', 'morning'), true);
  assert.equal(matchesTimeWindow('03:59', 'morning'), false);
  assert.equal(matchesTimeWindow('12:00', 'afternoon'), true);
  assert.equal(matchesTimeWindow('16:59', 'afternoon'), true);
  assert.equal(matchesTimeWindow('17:00', 'evening'), true);
  assert.equal(matchesTimeWindow('16:59', 'evening'), false);
});

test('getLocalizedField and getLocalizedName fall back to English', () => {
  const item = { name_en: 'Mullaitivu', name_ta: 'முல்லைத்தீவு', name_si: '' };
  assert.equal(getLocalizedName(item, 'en'), 'Mullaitivu');
  assert.equal(getLocalizedName(item, 'ta'), 'முல்லைத்தீவு');
  assert.equal(getLocalizedName(item, 'si'), 'Mullaitivu');
  assert.equal(getLocalizedField(item, 'name', 'ta'), 'முல்லைத்தீவு');
  assert.equal(getLocalizedField(item, 'name', 'si'), 'Mullaitivu');
});
