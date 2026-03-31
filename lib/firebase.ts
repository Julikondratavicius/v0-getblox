import { initializeApp, getApps } from 'firebase/app'
import { getFirestore, collection, addDoc, serverTimestamp } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyDoOpFZXOlOwSaeLt3Rv2ewhIcMNDlHEyY",
  authDomain: "blox-web.firebaseapp.com",
  projectId: "blox-web",
  storageBucket: "blox-web.firebasestorage.app",
  messagingSenderId: "756213196300",
  appId: "1:756213196300:web:b1069efa8efd0bc9e1b029",
  measurementId: "G-KKGD5PBXM2"
}

// Initialize Firebase only if not already initialized
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]
const db = getFirestore(app)

export async function addToWaitlist(data: { name: string; email: string }) {
  try {
    const docRef = await addDoc(collection(db, 'waitlist'), {
      name: data.name,
      email: data.email,
      createdAt: serverTimestamp(),
    })
    return { success: true, id: docRef.id }
  } catch (error) {
    console.error('Error adding to waitlist:', error)
    return { success: false, error }
  }
}

export { db }
