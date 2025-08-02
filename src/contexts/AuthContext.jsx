import React, { createContext, useContext, useState, useEffect } from 'react';

// Create the auth context
const AuthContext = createContext();

// Custom hook to use the auth context
export const useAuth = () => {
  return useContext(AuthContext);
};

// Auth provider component
export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // For demo purposes, we'll create a mock user
  useEffect(() => {
    // Simulate fetching user data
    const fetchUser = async () => {
      try {
        // In a real app, this would be an API call or Firebase auth check
        // For now, we'll just use a mock user
        const mockUser = {
          uid: 'user123',
          displayName: 'Demo User',
          email: 'demo@example.com',
          photoURL: 'https://randomuser.me/api/portraits/men/1.jpg'
        };
        
        // Simulate a delay to mimic authentication
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setCurrentUser(mockUser);
        setAuthError(null);
      } catch (error) {
        console.error('Authentication error:', error);
        setAuthError(error.message || 'Failed to authenticate');
        
        // Set a guest user as fallback
        setCurrentUser({
          uid: 'guest',
          displayName: 'Guest User',
          email: 'guest@example.com',
          photoURL: 'https://randomuser.me/api/portraits/lego/1.jpg',
          isGuest: true
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchUser();
  }, []);

  // Auth functions
  const login = async (email, password) => {
    try {
      // In a real app, this would call Firebase or your auth service
      console.log('Login attempt with:', email, password);
      
      // Mock successful login
      setCurrentUser({
        uid: 'user123',
        displayName: 'Demo User',
        email: email,
        photoURL: 'https://randomuser.me/api/portraits/men/1.jpg'
      });
      
      setAuthError(null);
      return true;
    } catch (error) {
      console.error('Login error:', error);
      setAuthError(error.message || 'Failed to login');
      return false;
    }
  };

  const signup = async (email, password, displayName) => {
    try {
      // In a real app, this would call Firebase or your auth service
      console.log('Signup attempt with:', email, password, displayName);
      
      // Mock successful signup
      setCurrentUser({
        uid: 'user123',
        displayName: displayName || 'New User',
        email: email,
        photoURL: 'https://randomuser.me/api/portraits/men/1.jpg'
      });
      
      setAuthError(null);
      return true;
    } catch (error) {
      console.error('Signup error:', error);
      setAuthError(error.message || 'Failed to signup');
      return false;
    }
  };

  const logout = async () => {
    try {
      // In a real app, this would call Firebase or your auth service
      console.log('Logout attempt');
      
      // Mock successful logout
      setCurrentUser(null);
      
      setAuthError(null);
      return true;
    } catch (error) {
      console.error('Logout error:', error);
      setAuthError(error.message || 'Failed to logout');
      return false;
    }
  };

  const value = {
    currentUser,
    login,
    signup,
    logout,
    loading,
    authError
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
