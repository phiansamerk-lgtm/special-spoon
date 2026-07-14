import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  FacebookAuthProvider, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  signInAnonymously
} from "firebase/auth";
import { getFirestore, collection, addDoc, getDocs, query, orderBy, where, limit } from "firebase/firestore";
import { getStorage, ref, uploadString, getDownloadURL } from "firebase/storage";

// Load config from firebase-applet-config.json
const firebaseConfig = {
  apiKey: "AIzaSyA0gtHk_1zO8qhuORDPtysKOanG_-D3pFI",
  authDomain: "automatic-host-rgtt6.firebaseapp.com",
  projectId: "automatic-host-rgtt6",
  storageBucket: "automatic-host-rgtt6.firebasestorage.app",
  messagingSenderId: "883965669510",
  appId: "1:883965669510:web:81bdeac473633cde5c6107"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export const facebookProvider = new FacebookAuthProvider();
export const googleProvider = new GoogleAuthProvider();

// Standard Facebook custom configurations if needed
facebookProvider.setCustomParameters({
  'display': 'popup'
});

export { 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  signInAnonymously,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  where,
  limit,
  ref,
  uploadString,
  getDownloadURL
};
