import { db } from './server/config/firebase.js';

async function check() {
  const reqs = await db.collection('downloadRequests').get();
  reqs.forEach(r => console.log('Request:', r.id, r.data()));
  const files = await db.collection('files').get();
  files.forEach(f => console.log('File:', f.id, f.data()));
  process.exit(0);
}
check();
