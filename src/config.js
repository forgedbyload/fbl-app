// Öffentliche Konfiguration. Der Publishable Key ist kein Geheimnis: der Zugriff ist über RLS geschützt.
export const APP_VERSION = '2.0.0';
export const SUPABASE_URL = 'https://qbmoclbzhixsfvkazjpd.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_diAOa1sPJmdVUXeoY_6lhw_1BHxExT3';
// Vorschau-Version ohne Server; wird nur von tools/preview.mjs auf true gesetzt
export const PREVIEW = false;
// Bekannte Hantelgewichte (kg); in den Einstellungen änderbar
export const DEFAULT_RACK = {
  dumbbell: [6, 7, 8, 10, 10.5, 11, 12, 12.5, 14, 15, 16, 17, 18, 19.5, 20, 22, 24, 26, 28.5, 33, 35, 36, 38, 40],
  kettlebell: [20],
  barbell: [],
};
