const { initializeApp } = require("firebase/app");
const { getFirestore, collection, addDoc, getDocs, deleteDoc, doc } = require("firebase/firestore");
const fs = require("fs");

// Using the same config as in the app
const firebaseConfig = {
  apiKey: "AIzaSyDwbTqSh7iTTjsmuK0teOM8BJcqRSeiZ80",
  authDomain: "zyntro360-route.firebaseapp.com",
  projectId: "zyntro360-route",
  storageBucket: "zyntro360-route.firebasestorage.app",
  messagingSenderId: "461819779158",
  appId: "1:461819779158:web:f96c2c2b1660925ab983f7"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const OLC = require("open-location-code").OpenLocationCode;
const olc = new OLC();

async function seed() {
  const mills = JSON.parse(fs.readFileSync("mills.json", "utf8"));
  console.log(`Found ${mills.length} mills. Seeding to Firestore...`);

  const millsCol = collection(db, "mills");

  for (const mill of mills) {
    try {
      // Remove local id to let Firebase generate its own
      const { id, ...millData } = mill;
      
      // Ensure plusCode is a full code for consistent duplicate checking
      if (millData.plusCode && millData.plusCode.length < 10) {
        try {
          millData.plusCode = olc.recoverNearest(millData.plusCode, millData.lat, millData.lng);
        } catch (e) {
          console.warn(`Could not recover full code for ${mill.name}`);
        }
      }

      await addDoc(millsCol, {
        ...millData,
        isVisited: millData.isVisited || false
      });
      console.log(`Added: ${mill.name}`);
    } catch (e) {
      console.error(`Error adding ${mill.name}:`, e.message);
    }
  }

  console.log("Seeding complete!");
  process.exit(0);
}

seed();
