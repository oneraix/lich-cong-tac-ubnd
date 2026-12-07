import * as fs from 'fs';
import * as path from 'path';

export const BACKEND_ROOT = path.resolve(__dirname, '..', '..');

export function resolveFrontendDist(): string | null {
  const candidates = [
    path.resolve(BACKEND_ROOT, '..', 'frontend', 'dist'),
    path.resolve(process.cwd(), 'frontend', 'dist'),
    path.resolve(process.cwd(), '..', 'frontend', 'dist'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, 'index.html'))) {
      return candidate;
    }
  }
  return null;
}
