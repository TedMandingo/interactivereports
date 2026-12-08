import fs from 'node:fs';
import path from 'node:path';
import { AppStore } from './store.ts';
import { createAppServer } from './app.ts';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const store = new AppStore(path.join(dataDir, 'scrollcraft.sqlite'));
// Ensure a default demo user exists for quick local testing
if (!store.getUserByEmail('demo@scrollcraft.app')) {
  store.createUserWithWorkspace({
    email: 'demo@scrollcraft.app',
    name: 'Demo Creator',
    password: 'demo-password-123',
    planId: 'free',
    emailVerified: true,
  });
}

const distDir = path.resolve(process.cwd(), 'dist');
const server = createAppServer(store, { distDir });
const port = Number(process.env.PORT || 3001);
const host = process.env.HOST || '0.0.0.0';

server.listen(port, host, () => {
  console.log(`ScrollCraft server listening on http://${host}:${port}`);
});
