
const { Firestore } = require('@google-cloud/firestore');

async function wipeDatabase() {
  const db = new Firestore({
    projectId: 'studio-4918051490-3d243',
    databaseId: 'vaananba-pos'
  });

  const collections = ['orders', 'bills', 'tables', 'payments', 'stock', 'menu', 'staff', 'settings', 'expenses', 'cancellations', 'consumptions', 'restockRecords', 'activities'];

  for (const collectionName of collections) {
    console.log(`Wiping collection: ${collectionName}`);
    const snapshot = await db.collection(collectionName).get();
    const batch = db.batch();
    snapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });
    await batch.commit();
  }
  console.log('Database wiped successfully.');
}

wipeDatabase().catch(console.error);
