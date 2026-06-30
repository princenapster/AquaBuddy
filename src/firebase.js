// AquaBuddy - Firebase & Mock DB Provider
// If environment variables are available, this connects to a real Firebase instance.
// Otherwise, it falls back to a persistent LocalStorage-based mock database for seamless local testing.

import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  addDoc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  onSnapshot,
  query,
  orderBy
} from 'firebase/firestore';

// Environment variables check
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const hasFirebaseConfig = 
  firebaseConfig.apiKey && 
  firebaseConfig.apiKey !== 'YOUR_API_KEY' &&
  firebaseConfig.apiKey !== '';

let app = null;
let realAuth = null;
let realDb = null;

if (hasFirebaseConfig) {
  try {
    app = initializeApp(firebaseConfig);
    realAuth = getAuth(app);
    realDb = getFirestore(app);
    console.log('AquaBuddy initialized with Firebase Firestore connection.');
  } catch (error) {
    console.error('Failed to initialize real Firebase, falling back to mock mode:', error);
  }
} else {
  console.log('Running AquaBuddy in Local Mock Mode (using persistent LocalStorage). Setup VITE_FIREBASE_* environment variables to connect to Firestore.');
}

export const isMockMode = !realDb;

// ==========================================
// SIMULATED DATABASE (LOCALSTORAGE) IMPLEMENTATION
// ==========================================

const getStorageItem = (key, defaultValue) => {
  const data = localStorage.getItem(`aquabuddy_${key}`);
  return data ? JSON.parse(data) : defaultValue;
};

const setStorageItem = (key, value) => {
  localStorage.setItem(`aquabuddy_${key}`, JSON.stringify(value));
  // Trigger custom event for real-time reactivity in tabs
  window.dispatchEvent(new CustomEvent(`aquabuddy_update_${key}`, { detail: value }));
};

// Seed Initial Mock Data
const initMockDatabase = () => {
  if (!localStorage.getItem('aquabuddy_customers')) {
    setStorageItem('customers', [
      { id: 'c1', name: 'Maria Santos', address: '123 Rizal St, Barangay Central', contact: '09171234567', balance: 450, gallonCount: { full: 2, empty: 3 }, isVIP: true, createdAt: new Date().toISOString() },
      { id: 'c2', name: 'Juan Dela Cruz', address: '456 Mabini St, Barangay San Jose', contact: '09189876543', balance: 0, gallonCount: { full: 1, empty: 1 }, isVIP: false, createdAt: new Date().toISOString() },
      { id: 'c3', name: 'Aling Nena Store', address: 'Market Site, Barangay East', contact: '09223334444', balance: 1200, gallonCount: { full: 5, empty: 5 }, isVIP: true, createdAt: new Date().toISOString() },
      { id: 'c4', name: 'Ronaldo Reyes', address: '789 Bonifacio Ave, Barangay Central', contact: '09055551234', balance: 150, gallonCount: { full: 0, empty: 2 }, isVIP: false, createdAt: new Date().toISOString() }
    ]);
  }

  if (!localStorage.getItem('aquabuddy_riders')) {
    setStorageItem('riders', [
      { id: 'r1', name: 'Kiko Delivery', contact: '09151112222', status: 'Active', route: 'Barangay Central' },
      { id: 'r2', name: 'Jomar Rider', contact: '09278889999', status: 'On Delivery', route: 'Barangay San Jose' },
      { id: 'r3', name: 'Lito Speed', contact: '09094445555', status: 'Inactive', route: 'Barangay East' }
    ]);
  }

  if (!localStorage.getItem('aquabuddy_inventory')) {
    setStorageItem('inventory', {
      fullGallons: 120,
      emptyGallons: 85,
      lowStockThreshold: 30
    });
  }

  if (!localStorage.getItem('aquabuddy_deliveries')) {
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

    setStorageItem('deliveries', [
      { id: 'd1', customerId: 'c1', customerName: 'Maria Santos', riderId: 'r1', riderName: 'Kiko Delivery', status: 'Delivered', date: yesterday, scheduledDate: yesterday, items: [{ itemType: '5-Gallon Slim', quantity: 2, price: 30 }], totalAmount: 60, paymentStatus: 'Paid', paymentMethod: 'Cash', timestamp: new Date(Date.now() - 86400000).toISOString() },
      { id: 'd2', customerId: 'c3', customerName: 'Aling Nena Store', riderId: 'r2', riderName: 'Jomar Rider', status: 'In Progress', date: today, scheduledDate: today, items: [{ itemType: '5-Gallon Round', quantity: 5, price: 35 }], totalAmount: 175, paymentStatus: 'Unpaid', paymentMethod: 'Credit', timestamp: new Date().toISOString() },
      { id: 'd3', customerId: 'c2', customerName: 'Juan Dela Cruz', riderId: 'r1', riderName: 'Kiko Delivery', status: 'Pending', date: today, scheduledDate: today, items: [{ itemType: '5-Gallon Slim', quantity: 1, price: 30 }], totalAmount: 30, paymentStatus: 'Unpaid', paymentMethod: null, timestamp: new Date().toISOString() },
      { id: 'd4', customerId: 'c4', customerName: 'Ronaldo Reyes', riderId: null, riderName: null, status: 'Pending', date: tomorrow, scheduledDate: tomorrow, items: [{ itemType: '5-Gallon Slim', quantity: 2, price: 30 }], totalAmount: 60, paymentStatus: 'Unpaid', paymentMethod: null, timestamp: new Date().toISOString() }
    ]);
  }

  if (!localStorage.getItem('aquabuddy_payments')) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    setStorageItem('payments', [
      { id: 'p1', customerId: 'c1', customerName: 'Maria Santos', deliveryId: 'd1', amount: 60, date: yesterday, method: 'Cash', notes: 'Paid directly on delivery' },
      { id: 'p2', customerId: 'c3', customerName: 'Aling Nena Store', deliveryId: null, amount: 500, date: yesterday, method: 'GCash', notes: 'Suki credit partial payment' }
    ]);
  }

  if (!localStorage.getItem('aquabuddy_auth_user')) {
    // Standard mock user
    setStorageItem('auth_user', null);
  }
};

if (isMockMode) {
  initMockDatabase();
}

// ==========================================
// UNIFIED SERVICE API (FIRESTORE OR MOCK)
// ==========================================

// --- AUTHENTICATION ---
export const authService = {
  login: async (email, password) => {
    if (isMockMode) {
      if (email === 'admin@aquabuddy.com' && password === 'admin123') {
        const mockUser = { email: 'admin@aquabuddy.com', role: 'admin', uid: 'mock-uid-123' };
        setStorageItem('auth_user', mockUser);
        return mockUser;
      } else {
        throw new Error('Invalid credentials (Use admin@aquabuddy.com / admin123 in mock mode)');
      }
    } else {
      const userCredential = await signInWithEmailAndPassword(realAuth, email, password);
      return userCredential.user;
    }
  },

  logout: async () => {
    if (isMockMode) {
      setStorageItem('auth_user', null);
      return true;
    } else {
      await signOut(realAuth);
    }
  },

  subscribeAuth: (callback) => {
    if (isMockMode) {
      const handleUpdate = () => {
        callback(getStorageItem('auth_user', null));
      };
      window.addEventListener('aquabuddy_update_auth_user', handleUpdate);
      // Trigger initial value
      callback(getStorageItem('auth_user', null));
      return () => {
        window.removeEventListener('aquabuddy_update_auth_user', handleUpdate);
      };
    } else {
      return onAuthStateChanged(realAuth, callback);
    }
  }
};

// --- CUSTOMERS ---
export const customerService = {
  subscribe: (callback) => {
    if (isMockMode) {
      const handleUpdate = () => callback(getStorageItem('customers', []));
      window.addEventListener('aquabuddy_update_customers', handleUpdate);
      callback(getStorageItem('customers', []));
      return () => window.removeEventListener('aquabuddy_update_customers', handleUpdate);
    } else {
      const q = query(collection(realDb, 'customers'), orderBy('name'));
      return onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        callback(data);
      });
    }
  },

  add: async (data) => {
    const customer = { ...data, createdAt: new Date().toISOString() };
    if (isMockMode) {
      const list = getStorageItem('customers', []);
      const newCustomer = { id: `c_${Date.now()}`, ...customer };
      list.push(newCustomer);
      setStorageItem('customers', list);
      return newCustomer;
    } else {
      const docRef = await addDoc(collection(realDb, 'customers'), customer);
      return { id: docRef.id, ...customer };
    }
  },

  update: async (id, data) => {
    if (isMockMode) {
      const list = getStorageItem('customers', []);
      const index = list.findIndex(c => c.id === id);
      if (index > -1) {
        list[index] = { ...list[index], ...data };
        setStorageItem('customers', list);
      }
      return list[index];
    } else {
      const docRef = doc(realDb, 'customers', id);
      await updateDoc(docRef, data);
    }
  },

  delete: async (id) => {
    if (isMockMode) {
      const list = getStorageItem('customers', []);
      const filtered = list.filter(c => c.id !== id);
      setStorageItem('customers', filtered);
    } else {
      await deleteDoc(doc(realDb, 'customers', id));
    }
  }
};

// --- DELIVERIES ---
export const deliveryService = {
  subscribe: (callback) => {
    if (isMockMode) {
      const handleUpdate = () => callback(getStorageItem('deliveries', []));
      window.addEventListener('aquabuddy_update_deliveries', handleUpdate);
      callback(getStorageItem('deliveries', []));
      return () => window.removeEventListener('aquabuddy_update_deliveries', handleUpdate);
    } else {
      const q = query(collection(realDb, 'deliveries'), orderBy('timestamp', 'desc'));
      return onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        callback(data);
      });
    }
  },

  add: async (data) => {
    const delivery = { ...data, timestamp: new Date().toISOString() };
    if (isMockMode) {
      const list = getStorageItem('deliveries', []);
      const newDelivery = { id: `d_${Date.now()}`, ...delivery };
      list.push(newDelivery);
      setStorageItem('deliveries', list);
      return newDelivery;
    } else {
      const docRef = await addDoc(collection(realDb, 'deliveries'), delivery);
      return { id: docRef.id, ...delivery };
    }
  },

  update: async (id, data) => {
    if (isMockMode) {
      const list = getStorageItem('deliveries', []);
      const index = list.findIndex(d => d.id === id);
      if (index > -1) {
        list[index] = { ...list[index], ...data };
        setStorageItem('deliveries', list);
      }
      return list[index];
    } else {
      const docRef = doc(realDb, 'deliveries', id);
      await updateDoc(docRef, data);
    }
  },

  delete: async (id) => {
    if (isMockMode) {
      const list = getStorageItem('deliveries', []);
      const filtered = list.filter(d => d.id !== id);
      setStorageItem('deliveries', filtered);
    } else {
      await deleteDoc(doc(realDb, 'deliveries', id));
    }
  }
};

// --- INVENTORY ---
export const inventoryService = {
  subscribe: (callback) => {
    if (isMockMode) {
      const handleUpdate = () => callback(getStorageItem('inventory', { fullGallons: 0, emptyGallons: 0, lowStockThreshold: 10 }));
      window.addEventListener('aquabuddy_update_inventory', handleUpdate);
      callback(getStorageItem('inventory', { fullGallons: 0, emptyGallons: 0, lowStockThreshold: 10 }));
      return () => window.removeEventListener('aquabuddy_update_inventory', handleUpdate);
    } else {
      return onSnapshot(doc(realDb, 'inventory', 'global'), (docSnap) => {
        if (docSnap.exists()) {
          callback(docSnap.data());
        } else {
          // Initialize if empty
          const initial = { fullGallons: 100, emptyGallons: 50, lowStockThreshold: 20 };
          setDoc(doc(realDb, 'inventory', 'global'), initial);
          callback(initial);
        }
      });
    }
  },

  update: async (data) => {
    if (isMockMode) {
      const current = getStorageItem('inventory', {});
      const updated = { ...current, ...data };
      setStorageItem('inventory', updated);
      return updated;
    } else {
      await setDoc(doc(realDb, 'inventory', 'global'), data, { merge: true });
    }
  }
};

// --- PAYMENTS ---
export const paymentService = {
  subscribe: (callback) => {
    if (isMockMode) {
      const handleUpdate = () => callback(getStorageItem('payments', []));
      window.addEventListener('aquabuddy_update_payments', handleUpdate);
      callback(getStorageItem('payments', []));
      return () => window.removeEventListener('aquabuddy_update_payments', handleUpdate);
    } else {
      const q = query(collection(realDb, 'payments'), orderBy('date', 'desc'));
      return onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        callback(data);
      });
    }
  },

  add: async (data) => {
    const payment = { ...data };
    if (isMockMode) {
      const list = getStorageItem('payments', []);
      const newPayment = { id: `p_${Date.now()}`, ...payment };
      list.push(newPayment);
      setStorageItem('payments', list);
      return newPayment;
    } else {
      const docRef = await addDoc(collection(realDb, 'payments'), payment);
      return { id: docRef.id, ...payment };
    }
  }
};

// --- RIDERS ---
export const riderService = {
  subscribe: (callback) => {
    if (isMockMode) {
      const handleUpdate = () => callback(getStorageItem('riders', []));
      window.addEventListener('aquabuddy_update_riders', handleUpdate);
      callback(getStorageItem('riders', []));
      return () => window.removeEventListener('aquabuddy_update_riders', handleUpdate);
    } else {
      return onSnapshot(collection(realDb, 'riders'), (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        callback(data);
      });
    }
  },

  add: async (data) => {
    if (isMockMode) {
      const list = getStorageItem('riders', []);
      const newRider = { id: `r_${Date.now()}`, ...data };
      list.push(newRider);
      setStorageItem('riders', list);
      return newRider;
    } else {
      const docRef = await addDoc(collection(realDb, 'riders'), data);
      return { id: docRef.id, ...data };
    }
  },

  update: async (id, data) => {
    if (isMockMode) {
      const list = getStorageItem('riders', []);
      const index = list.findIndex(r => r.id === id);
      if (index > -1) {
        list[index] = { ...list[index], ...data };
        setStorageItem('riders', list);
      }
      return list[index];
    } else {
      const docRef = doc(realDb, 'riders', id);
      await updateDoc(docRef, data);
    }
  },

  delete: async (id) => {
    if (isMockMode) {
      const list = getStorageItem('riders', []);
      const filtered = list.filter(r => r.id !== id);
      setStorageItem('riders', filtered);
    } else {
      await deleteDoc(doc(realDb, 'riders', id));
    }
  }
};
