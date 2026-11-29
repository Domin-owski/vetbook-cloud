import { expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

export const appointmentsPath = '/api/appointments';
export const marker = (kind) => `TEST-${kind}-${randomUUID()}`;

export function expectJson(response, status) {
  expect(response.status()).toBe(status);
  expect(response.headers()['content-type']).toMatch(/^application\/json\b/i);
}

export function expectAppointment(value) {
  expect(value).toEqual(expect.objectContaining({
    id: expect.any(Number),
    date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    time: expect.stringMatching(/^\d{2}:\d{2}$/),
    doctor: expect.any(String),
    service: expect.any(String),
    available: expect.any(Boolean),
  }));
  expect(value.id).toBeGreaterThan(0);
}

// Usuwamy wyłącznie rekordy o dokładnej, unikalnej nazwie tego testu.
// Wyszukanie po nazwie działa również, jeśli POST zapisał dane, ale odpowiedź zaginęła.
export async function cleanup(request, service) {
  const list = await request.get(appointmentsPath);
  expectJson(list, 200);
  const rows = await list.json();
  expect(Array.isArray(rows)).toBe(true);
  for (const row of rows.filter((item) => item.service === service)) {
    const removed = await request.delete(`${appointmentsPath}/${row.id}`);
    expectJson(removed, 200);
    const check = await request.get(`${appointmentsPath}/${row.id}`);
    expectJson(check, 404);
  }
}
