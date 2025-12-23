// Konfigurasi Firebase
const firebaseConfig = {
  apiKey: "AIzaSyAdyTHc3t7MvoT0nwAbM4m1876vQj907yw",
  authDomain: "ecommerce-project-123.firebaseapp.com",
  projectId: "ecommerce-project-123",
  storageBucket: "ecommerce-project-123.firebasestorage.app",
  messagingSenderId: "676579870922",
  appId: "1:676579870922:web:ab3871ee1559f293a48c33"
};

// Inisialisasi Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();
const storage = firebase.storage();