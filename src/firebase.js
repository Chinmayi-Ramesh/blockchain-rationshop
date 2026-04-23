import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDPPFiGB8Y1z3P-kmltpEmQkd5x09w6gJg",
  authDomain: "aueqi-web.firebaseapp.com",
  projectId: "aueqi-web",
  storageBucket: "aueqi-web.firebasestorage.app",
  messagingSenderId: "1013345096187",
  appId: "1:1013345096187:web:76151d02adc9ad1f94fb5e"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;