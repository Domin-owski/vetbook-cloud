import { test, expect } from '@playwright/test';
const row = { id: 1, date: '2026-11-12', time: '09:00', doctor: 'lek. wet. Anna Kowalska', service: 'Konsultacja', available: true };
async function setup(page, rows = [row]) {
  await page.route('**/api/appointments**', route => route.fulfill({ json: rows }));
  await page.goto('/');
  await expect(page.getByText('Ładowanie wizyt…')).toHaveCount(0);
}
async function form(page, service = 'Kontrola testowa') {
  await page.getByLabel(/^Data/).fill('2026-11-12');
  await page.getByLabel(/^Godzina/).fill('11:30');
  await page.getByRole('combobox', { name: /Lekarz/ }).selectOption({ label: row.doctor });
  await page.getByLabel(/^Usługa/).fill(service);
}
async function shot(page, info, name) { await page.screenshot({ path: info.outputPath(name + '.png'), fullPage: true }); }
test('Puste dane i zbyt długa nazwa nie wysyłają POST', async ({ page }, info) => {
  let posts = 0;
  page.on('request', r => { if (r.method() === 'POST') posts++; });
  await setup(page);
  await page.getByRole('button', { name: 'Dodaj wizytę', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Popraw dane');
  await expect(page.getByText('Wybierz datę', { exact: true })).toBeVisible();
  await form(page, 'X'.repeat(121));
  await page.getByRole('button', { name: 'Dodaj wizytę', exact: true }).click();
  await expect(page.getByText('Nazwa usługi może mieć najwyżej 120 znaków')).toBeVisible();
  expect(posts).toBe(0);
  await shot(page, info, 'E4-walidacja');
});
test('HTTP 500 pokazuje komunikat i umożliwia ponowny odczyt', async ({ page }, info) => {
  await page.route('**/api/appointments**', route => route.fulfill({ status: 500, body: 'database unavailable' }));
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Usługa jest chwilowo niedostępna');
  await shot(page, info, 'E4-blad-serwera');
  await page.unroute('**/api/appointments**');
  await page.route('**/api/appointments**', route => route.fulfill({ json: [row] }));
  await page.getByRole('button', { name: 'Odśwież listę wizyt' }).click();
  await expect(page.getByRole('article')).toContainText('Konsultacja');
  await expect(page.getByRole('alert')).toHaveCount(0);
});
test('Brak sieci zachowuje formularz i blokuje zapis', async ({ page, context }, info) => {
  await setup(page); await form(page);
  await context.setOffline(true);
  await expect(page.getByRole('alert')).toContainText('Brak połączenia z internetem');
  await expect(page.getByRole('button', { name: 'Dodaj wizytę', exact: true })).toBeDisabled();
  await expect(page.getByLabel(/^Usługa/)).toHaveValue('Kontrola testowa');
  await shot(page, info, 'E4-offline');
  await context.setOffline(false);
  await expect(page.getByRole('button', { name: 'Dodaj wizytę', exact: true })).toBeEnabled();
});
test('Wolny zapis blokuje kolejne akcje i wysyła jeden POST', async ({ page }, info) => {
  await setup(page); await form(page); let posts=0; let release;
  const gate=new Promise(resolve=>{release=resolve;});
  await page.route('**/api/appointments', async route => {
    if(route.request().method()==='POST'){posts++; await gate; await route.fulfill({status:201,json:{...row,id:2,service:'Kontrola testowa'}});}
    else await route.fulfill({json:[row]});
  });
  await page.getByRole('button', { name: 'Dodaj wizytę', exact: true }).click();
  await expect(page.getByText('Zapisywanie zmian…')).toBeVisible();
  for(const name of ['Dodaj wizytę','Rezerwuj','Edytuj','Usuń']) await expect(page.getByRole('button',{name,exact:true})).toBeDisabled();
  await shot(page,info,'E4-wolne-polaczenie');
  release();
  await expect(page.getByText('Nowa wizyta została dodana',{exact:true})).toBeVisible();
  expect(posts).toBe(1);
});
test('Błąd zapisu zachowuje dane i przywraca możliwość działania', async ({page})=>{
  await setup(page);await form(page);
  await page.route('**/api/appointments',route=>route.request().method()==='POST'?route.fulfill({status:500,json:{error:'internal'}}):route.fulfill({json:[row]}));
  await page.getByRole('button',{name:'Dodaj wizytę',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Usługa jest chwilowo niedostępna');
  await expect(page.getByLabel('Usługa',{exact:true})).toHaveValue('Kontrola testowa');
  await expect(page.getByRole('button',{name:'Dodaj wizytę',exact:true})).toBeEnabled();
});
test('Nieprawidłowa odpowiedź JSON nie powoduje białej strony',async({page})=>{
  await page.route('**/api/appointments**',route=>route.fulfill({json:{unexpected:true}}));await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Nie udało się odczytać listy wizyt');
  await expect(page.getByRole('heading',{name:'Dostępne wizyty weterynaryjne'})).toBeVisible();
});
test('Znaki specjalne są tekstem, a długie nazwy mieszczą się na telefonie',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  await setup(page,[{...row,service:'<script>alert(1)</script>'+'X'.repeat(95)}]);
  await expect(page.getByRole('article')).toContainText('<script>alert(1)</script>');
  expect(await page.locator('.slot-details script').count()).toBe(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await shot(page,info,'E4-znaki-specjalne');
});
