// GitHub Pages liegt im Unterordner /netzschwinger-nyc/; Bauen und Vorschau (Browserprüfung) nutzen ihn,
// beim Entwickeln (npm run dev) bleibt alles unter /.
import { defineConfig } from 'vite';

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/netzschwinger-nyc/' : '/',
}));
