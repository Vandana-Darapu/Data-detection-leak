import { db } from './server/config/firebase.js';

async function cleanupZombieApprovals() {
  console.log('Scanning for zombie Approved requests...');
  const snap = await db.collection('downloadRequests').where('status', '==', 'Approved').get();
  
  if (snap.empty) {
    console.log('✅ No Approved records found. DB is already clean!');
    process.exit(0);
  }

  console.log(`Found ${snap.size} Approved record(s). Analyzing...`);

  // Group by userId+fileId — keep only the NEWEST per combination
  const grouped = new Map();
  snap.docs.forEach(doc => {
    const d = doc.data();
    const key = `${d.userId}__${d.fileId}`;
    const ts = d.requestedAt ? d.requestedAt.toDate().getTime() : 0;
    const existing = grouped.get(key);
    if (!existing || ts > existing.ts) {
      grouped.set(key, { id: doc.id, ref: doc.ref, ts });
    }
  });

  const keepIds = new Set(Array.from(grouped.values()).map(v => v.id));
  const batch = db.batch();
  let expiredCount = 0;

  snap.docs.forEach(doc => {
    if (!keepIds.has(doc.id)) {
      batch.update(doc.ref, { status: 'Consumed', consumedAt: new Date(), note: 'Zombie cleanup - stale approval' });
      expiredCount++;
      console.log(`  → Expiring zombie: ${doc.id} (file: ${doc.data().fileId}, user: ${doc.data().userId})`);
    }
  });

  if (expiredCount > 0) {
    await batch.commit();
    console.log(`\n✅ Expired ${expiredCount} zombie Approved records.`);
  } else {
    console.log('\n✅ All Approved records are already the latest for their file. Nothing to clean.');
  }
  
  console.log(`Kept ${keepIds.size} valid Approved record(s).`);
  process.exit(0);
}

cleanupZombieApprovals().catch(e => {
  console.error('Cleanup failed:', e);
  process.exit(1);
});
