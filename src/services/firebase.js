import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import {getDatabase} from 'firebase/database'
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider, 
  FacebookAuthProvider,
  signOut,
  updateProfile as firebaseUpdateProfile,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence
} from 'firebase/auth';
import FIREBASE_CONFIG from '../config/firebase.config';
import { getStorage } from 'firebase/storage';


// Initialize Firebase
const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const database = getDatabase(app)

// Set persistence to LOCAL for better user experience
setPersistence(auth, browserLocalPersistence)
  .catch(error => {
    console.error('Firebase persistence error:', error);
  });

// Configure providers
const googleProvider = new GoogleAuthProvider();
const facebookProvider = new FacebookAuthProvider();

// Add scopes for better profile data
googleProvider.addScope('profile');
googleProvider.addScope('email');
facebookProvider.addScope('email');

// Firebase authentication service
const firebaseService = {
  // Get current auth state
  getCurrentAuth: () => auth,
  
  // Email & Password Authentication
  loginWithEmailPassword: async (email, password) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return {
        user: userCredential.user,
        token: await userCredential.user.getIdToken()
      };
    } catch (error) {
      throw handleAuthError(error);
    }
  },
  
  registerWithEmailPassword: async (email, password, name) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // Update user profile with name
      await firebaseUpdateProfile(userCredential.user, {
        displayName: name
      });
      
      return {
        user: userCredential.user,
        token: await userCredential.user.getIdToken()
      };
    } catch (error) {
      throw handleAuthError(error);
    }
  },
  
  // Social Authentication
  loginWithGoogle: async () => {
    try {
      // Force new selection to avoid cached credentials issues
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      
      const userCredential = await signInWithPopup(auth, googleProvider);
      return {
        user: userCredential.user,
        token: await userCredential.user.getIdToken()
      };
    } catch (error) {
      throw handleAuthError(error);
    }
  },
  
  loginWithFacebook: async () => {
    try {
      const userCredential = await signInWithPopup(auth, facebookProvider);
      return {
        user: userCredential.user,
        token: await userCredential.user.getIdToken()
      };
    } catch (error) {
      throw handleAuthError(error);
    }
  },
  
  // Sign out
  logout: async () => {
    try {
      await signOut(auth);
      return true;
    } catch (error) {
      throw handleAuthError(error);
    }
  },
  
  // Get current user
  getCurrentUser: () => {
    return new Promise((resolve, reject) => {
      // Use the onAuthStateChanged observer instead of currentUser
      // This ensures we get the most up-to-date user data
      const unsubscribe = onAuthStateChanged(auth, user => {
        unsubscribe();
        console.log('Firebase auth state changed:', user ? 'User logged in' : 'No user');
        resolve(user);
      }, error => {
        unsubscribe();
        console.error('Firebase auth state error:', error);
        reject(error);
      });
      
      // Set a timeout to avoid hanging indefinitely
      setTimeout(() => {
        unsubscribe();
        const currentUser = auth.currentUser;
        console.log('Firebase auth timeout reached, falling back to currentUser:', currentUser ? 'User exists' : 'No user');
        resolve(currentUser); // Fallback to currentUser if observer takes too long
      }, 3000);
    });
  },
  
  // Update user profile
  updateUserProfile: async (userData) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error('No authenticated user found');
      
      // Only update Firebase profile if we have name or profile picture
      if (userData.name || userData.profilePicture) {
        const updateData = {};
        if (userData.name) updateData.displayName = userData.name;
        if (userData.profilePicture) updateData.photoURL = userData.profilePicture;
        
        await firebaseUpdateProfile(currentUser, updateData);
      }
      
      // Return complete user data including fields not stored in Firebase
      return {
        uid: currentUser.uid,
        email: currentUser.email,
        name: userData.name || currentUser.displayName || '',
        avatar: userData.profilePicture || currentUser.photoURL || '',
        bio: userData.bio || '',
        location: userData.location || '',
        emailVerified: currentUser.emailVerified
      };
    } catch (error) {
      console.error('Update profile error:', error);
      throw handleAuthError(error);
    }
  }
};

// Helper function to handle Firebase auth errors
const handleAuthError = (error) => {
  let message = 'Authentication failed';
  console.error('Firebase auth error:', error.code, error.message);
  
  switch (error.code) {
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      message = 'Invalid email or password';
      break;
    case 'auth/email-already-in-use':
      message = 'Email is already in use';
      break;
    case 'auth/weak-password':
      message = 'Password is too weak';
      break;
    case 'auth/invalid-email':
      message = 'Invalid email address';
      break;
    case 'auth/account-exists-with-different-credential':
      message = 'An account already exists with the same email address but different sign-in credentials';
      break;
    case 'auth/popup-closed-by-user':
      message = 'Sign-in popup was closed before completing the sign in';
      break;
    case 'auth/network-request-failed':
      message = 'Network error. Please check your internet connection.';
      break;
    case 'auth/too-many-requests':
      message = 'Too many unsuccessful login attempts. Please try again later.';
      break;
    case 'auth/user-disabled':
      message = 'This account has been disabled.';
      break;
    default:
      message = error.message || 'Authentication failed';
  }
  
  return message;
};

export default firebaseService;
