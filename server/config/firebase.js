const admin = require('firebase-admin');

// Initialize Firebase Admin (only once)
let db;
try {
    const serviceAccount = require('../serviceAccountKey.json');
    if (!admin.apps.length) {
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
        console.log('Firebase Admin Initialized');
    }
    db = admin.firestore();
} catch (error) {
    console.error('Error initializing Firebase Admin:', error.message);
}

module.exports = { admin, db };
