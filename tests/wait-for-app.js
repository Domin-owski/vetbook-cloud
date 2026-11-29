const base = process.env.LIVE_APP_URL;
if (!base) throw new Error('Brak LIVE_APP_URL');
let last = '';
for (let attempt = 1; attempt <= 30; attempt++) {
  try {
    const response = await fetch(new URL('/health', base), { signal: AbortSignal.timeout(10000) });
    const body = await response.json();
    if (response.status === 200 && body.status === 'UP' && body.database === 'UP') {
      console.log('Aplikacja i baza są gotowe. Rozpoczynam testy.');
      process.exit(0);
    }
    last = `HTTP ${response.status}, status=${body.status}, database=${body.database}`;
  } catch (error) { last = error.message; }
  console.log(`Oczekiwanie na aplikację: próba ${attempt}/30, ${last}`);
  await new Promise((resolve) => setTimeout(resolve, 3000));
}
throw new Error('Aplikacja nie jest gotowa: ' + last);
