import { test, expect } from '@playwright/test';
import { appointmentsPath, marker, expectJson, expectAppointment, cleanup } from './helpers.js';

test('GET /health: API i PostgreSQL są dostępne', async ({ request }) => {
  const response = await request.get('/health');
  expectJson(response, 200);
  expect(await response.json()).toMatchObject({ status: 'UP', database: 'UP', service: 'VetBook API' });
});

test('GET /api/appointments: status, nagłówek i struktura listy', async ({ request }) => {
  const response = await request.get(appointmentsPath);
  expectJson(response, 200);
  const rows = await response.json();
  expect(Array.isArray(rows)).toBe(true);
  rows.forEach(expectAppointment);
});

test('POST, GET, PATCH, DELETE: pełny cykl wizyty i trwałość danych', async ({ request }) => {
  const service = marker('API');
  const data = {
    date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    time: '11:15',
    doctor: 'lek. wet. Anna Kowalska',
    service,
    available: true,
  };
  try {
    const created = await request.post(appointmentsPath, { data });
    expectJson(created, 201);
    const saved = await created.json();
    expectAppointment(saved);
    expect(saved).toMatchObject(data);
    const endpoint = `${appointmentsPath}/${saved.id}`;
    const read = await request.get(endpoint);
    expectJson(read, 200);
    expect(await read.json()).toEqual(saved);
    const list = await request.get(appointmentsPath);
    expectJson(list, 200);
    expect(await list.json()).toContainEqual(saved);
    const updated = await request.patch(endpoint, { data: { available: false } });
    expectJson(updated, 200);
    expect(await updated.json()).toMatchObject({ ...data, id: saved.id, available: false });
    const reread = await request.get(endpoint);
    expectJson(reread, 200);
    expect(await reread.json()).toMatchObject({ id: saved.id, available: false });
    const removed = await request.delete(endpoint);
    expectJson(removed, 200);
    expect(await removed.json()).toMatchObject({ appointment: { id: saved.id, service } });
    const missing = await request.get(endpoint);
    expectJson(missing, 404);
    expect(await missing.json()).toHaveProperty('error', expect.any(String));
  } finally {
    await cleanup(request, service);
  }
});

test('POST: niepełne dane zwracają 400 i opis walidacji', async ({ request }) => {
  const service = marker('INVALID');
  try {
    const response = await request.post(appointmentsPath, { data: { service } });
    expectJson(response, 400);
    const body = await response.json();
    expect(body.error).toEqual(expect.any(String));
    expect(Array.isArray(body.details)).toBe(true);
    expect(body.details.length).toBeGreaterThan(0);
  } finally {
    await cleanup(request, service);
  }
});

test('Nieistniejący endpoint zwraca 404 i JSON', async ({ request }) => {
  const response = await request.get('/api/test-blok11-nieistniejacy-endpoint');
  expectJson(response, 404);
  expect(await response.json()).toHaveProperty('error', expect.any(String));
});
