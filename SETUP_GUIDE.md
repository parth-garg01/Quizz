# Project Setup Guide

I have initialized the project structure and implemented the Authentication logic. To get the app running, you need to provide your Firebase credentials.

## 1. Firebase Client Config (Frontend)
1. Go to `client/src/firebase.js`.
2. Replace the `firebaseConfig` object with your actual keys from the Firebase Console (Project Settings -> General -> Your Apps -> Web App).

```javascript
// client/src/firebase.js
const firebaseConfig = {
  apiKey: "YOUR_ACTUAL_API_KEY",
  authDomain: "...",
  // ...
};
```

## 2. Firebase Admin SDK (Backend)
1. Go to Firebase Console -> Project Settings -> Service Accounts.
2. Click **Generate new private key**.
3. Open the downloaded JSON file.
4. Copy its **entire content**.
5. Paste it into `server/serviceAccountKey.json`, replacing the placeholder.

## 3. Running the App
Open two terminals:

**Terminal 1 (Backend):**
```bash
cd server
npm run start
# Or if you haven't added a start script yet: node server.js
```

**Terminal 2 (Frontend):**
```bash
cd client
npm run dev
```

Visit `http://localhost:5173`.
