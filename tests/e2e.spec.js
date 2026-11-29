import { test, expect } from '@playwright/test';
import { appointmentsPath, marker, expectJson, cleanup } from './helpers.js';

test('Dodanie wizyty przez formularz i odczyt po odświeżeniu strony', async ({ page, request }, testInfo) => {
  const service = marker('E2E');
  try {
    // Aplikacja po odświeżeniu wybiera pierwszy dzień z dostępną wizytą.
    // Korzystamy z tego samego dnia, nie zmieniając istniejących terminów.
    const list = await request.get(appointmentsPath);
    expectJson(list, 200);
    const rows = await list.json();
    expect(Array.isArray(rows)).toBe(true);
    const date = (rows.find((item) => item.available) ?? rows[0])?.date
      ?? new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    const initialLoad = page.waitForResponse((response) =>
      new URL(response.url()).pathname === appointmentsPath && response.request().method() === 'GET'
    );
    await page.goto('/');
    expect((await initialLoad).status()).toBe(200);
    await expect(page.getByRole('heading', { name: 'Dostępne wizyty weterynaryjne' })).toBeVisible();

    await page.getByLabel('Data', { exact: true }).fill(date);
    await page.getByLabel('Godzina', { exact: true }).fill('11:30');
    await page.getByRole('combobox', { name: /Lekarz/ }).selectOption({ label: 'lek. wet. Anna Kowalska' });
    await page.getByLabel('Usługa', { exact: true }).fill(service);
    await page.getByLabel('Termin dostępny', { exact: true }).check();

    const savedResponse = page.waitForResponse((response) =>
      new URL(response.url()).pathname === appointmentsPath && response.request().method() === 'POST'
    );
    await page.getByRole('button', { name: 'Dodaj wizytę', exact: true }).click();
    const saved = await savedResponse;
    expect(saved.status()).toBe(201);
    const created = await saved.json();
    expect(created).toMatchObject({ date, time: '11:30', service, available: true });
    await expect(page.getByText('Nowa wizyta została dodana', { exact: true })).toBeVisible();
    const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: service, exact: true }) });
    await expect(card).toBeVisible();
    await expect(card).toContainText('11:30');

    const reloaded = page.waitForResponse((response) =>
      new URL(response.url()).pathname === appointmentsPath && response.request().method() === 'GET'
    );
    await page.reload();
    const persisted = await reloaded;
    expect(persisted.status()).toBe(200);
    expect(await persisted.json()).toContainEqual(created);
    await expect(card).toBeVisible();
    await expect(card).toContainText('lek. wet. Anna Kowalska');

    const screenshot = testInfo.outputPath('E2E-wizyta-po-odswiezeniu.png');
    await page.screenshot({ path: screenshot, fullPage: true });
    await testInfo.attach('Wizyta pozostała po odświeżeniu', { path: screenshot, contentType: 'image/png' });

    // Opcjonalny, jawnie oznaczony test mechanizmu zapisu artefaktów.
    // Nie wywołuje awarii aplikacji ani bazy.
    if (process.env.E2E_FORCE_FAILURE === 'true') {
      expect(false, 'Kontrolowana porażka testu do weryfikacji screenshot/video/trace').toBe(true);
    }
  } finally {
    await cleanup(request, service);
  }
});
