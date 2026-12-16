import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDocs
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

// COLE AQUI AS 6 CHAVES DO SEU PROJETO FIREBASE (ficboxd-app):
const firebaseConfig = {
  apiKey: "AIzaSyCy7jxNxXqbwVfOoRkxlRlqC0Y_EjLPGNs",
  authDomain: "ficboxd-app.firebaseapp.com",
  projectId: "ficboxd-app",
  storageBucket: "ficboxd-app.firebasestorage.app",
  messagingSenderId: "112604364683",
  appId: "1:112604364683:web:6628ec70a6cb95949bb98e"
};

const app = initializeApp(firebaseConfig);
const firestore = getFirestore(app);
const PROFILES_COLLECTION = 'profiles';

// Cache local (IndexedDB) para carregamento instantâneo e resiliência offline
const DB_NAME = 'FicboxdCloudCacheDB';
const DB_VERSION = 1;
const STORE_NAME = 'app_data';

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadLocalCache(defaultData) {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get('root');
      req.onsuccess = () => resolve(req.result || defaultData);
      req.onerror = () => resolve(defaultData);
    });
  } catch {
    return defaultData;
  }
}

export async function saveLocalCache(data) {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(data, 'root');
      tx.oncomplete = () => resolve(true);
    });
  } catch {
    return false;
  }
}

export async function syncProfileToCloud(profile) {
  if (!profile || !profile.id) return false;
  try {
    const cleanProfile = JSON.parse(JSON.stringify(profile));
    cleanProfile.updatedAt = new Date().toISOString();
    await setDoc(doc(firestore, PROFILES_COLLECTION, profile.id), cleanProfile);
    return true;
  } catch (err) {
    console.error('Erro ao sincronizar com Firestore:', err);
    return false;
  }
}

export async function fetchAllCloudProfiles() {
  try {
    const snapshot = await getDocs(collection(firestore, PROFILES_COLLECTION));
    const profiles = [];
    snapshot.forEach((docSnap) => {
      profiles.push(docSnap.data());
    });
    return profiles;
  } catch (err) {
    console.error('Erro ao buscar perfis na nuvem:', err);
    return [];
  }
}