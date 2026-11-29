import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
const frontend = fileURLToPath(new URL('../frontend/', import.meta.url));
const tests = fileURLToPath(new URL('./', import.meta.url));
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5182', '--strictPort'], {
  cwd: frontend, stdio: 'inherit', env: { ...process.env, VITE_API_BASE_URL: '/api' }, windowsHide: true,
});
let runner;
const stop = () => { if (runner && runner.exitCode === null) runner.kill(); if (server.exitCode === null) server.kill(); };
process.on('SIGINT', () => { stop(); process.exitCode = 130; });
process.on('SIGTERM', () => { stop(); process.exitCode = 143; });
try {
  let ready = false;
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null) throw new Error('Serwer testowy nie uruchomił się. Sprawdź port 5182.');
    try {
      const response = await fetch('http://127.0.0.1:5182/', { signal: AbortSignal.timeout(1000) });
      if (response.ok) { ready = true; break; }
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  if (!ready) throw new Error('Przekroczono czas uruchomienia serwera testowego.');
  runner = spawn(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', '--config', 'stabilization.config.js'], {
    cwd: tests, stdio: 'inherit', env: process.env, windowsHide: true,
  });
  const [code] = await once(runner, 'exit');
  process.exitCode = code ?? 1;
} catch (error) {
  console.error(error.message); process.exitCode = 1;
} finally { stop(); }
