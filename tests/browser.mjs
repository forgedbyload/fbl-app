// Startet den Test-Browser ohne Fenster. Absichtlich NICHT das installierte Chrome: Dessen Passwortverwaltung prüft bei jedem
// frischen Profil mit einer Windows-Anmeldung, ob das Kennwort leer ist. Nach zehn Teststarts sperrt Windows das Konto.
// Fehlt der Browser: npx playwright-core install chromium-headless-shell
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

/** Neuster vorhandener Test-Browser, auch wenn er nicht genau zur Version von playwright-core passt. */
function installed() {
  const root = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  const dirs = fs.existsSync(root) ? fs.readdirSync(root).filter(d => /^chromium_headless_shell-\d+$/.test(d)) : [];
  return dirs.sort((a, b) => b.split('-')[1] - a.split('-')[1]).map(d => path.join(root, d, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe')).find(f => fs.existsSync(f));
}
/** Mit Grafikkarte zeichnet der Browser die 3D-Figuren zügig, sonst rechnet er sie auf dem Prozessor. */
export const GPU = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];
export const launch = (args = []) => chromium.launch({ headless: true, executablePath: installed(), args });
