import { useState, useEffect, lazy, Suspense } from 'react'
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import { useDispatch, useSelector } from 'react-redux'
import { getCurrentUser } from './redux/slices/authSlice'
import { initializeApp } from 'firebase/app'
import FIREBASE_CONFIG from './config/firebase.config'
import 'react-toastify/dist/ReactToastify.css'
import { AuthProvider } from './contexts/AuthContext'
import ErrorBoundary from './components/common/ErrorBoundary'
import mockSocket from './utils/mockSocket'

// Initialize Firebase
try {
  initializeApp(FIREBASE_CONFIG)
} catch (error) {
  console.error('Failed to initialize Firebase:', error)
}

// Initialize Socket.io or use mock
window.socket = mockSocket.connect();

// Layouts
import MainLayout from './layouts/MainLayout'

// Lazy-loaded pages for better performance
const Home = lazy(() => import('./pages/Home'))
const Explore = lazy(() => import('./pages/Explore'))
const PlaceDetails = lazy(() => import('./pages/PlaceDetails'))
const Insights = lazy(() => import('./pages/Insights'))
const Community = lazy(() => import('./pages/Community'))
const Stories = lazy(() => import('./pages/Stories'))
const Profile = lazy(() => import('./pages/Profile'))
const NotFound = lazy(() => import('./pages/NotFound'))
const DirectionsPage = lazy(() => import('./pages/DirectionsPage'))
const Login = lazy(() => import('./pages/Login'))
const MyPlace = lazy(()=> import('./components/MyPlace'))

// Components
import LoginModal from './components/auth/LoginModal'
import ProtectedRoute from './components/auth/ProtectedRoute'

// Loading component for suspense fallback
const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
  </div>
)

// Error fallback component
const ErrorFallback = ({ error }) => (
  <div className="flex flex-col items-center justify-center min-h-screen p-4 text-center">
    <h2 className="text-2xl font-bold text-red-600 mb-4">Something went wrong</h2>
    <p className="mb-4 text-gray-700">{error?.message || 'An unexpected error occurred'}</p>
    <button 
      onClick={() => window.location.href = '/'}
      className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
    >
      Go to Home Page
    </button>
  </div>
)

function App() {
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [loginRedirectPath, setLoginRedirectPath] = useState(null)
  const location = useLocation()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { user, isLoading, authChecked } = useSelector(state => state.auth)
  
  useEffect(() => {
    if (location.state?.showLogin) {
      setShowLoginModal(true)
      if (location.state?.from) {
        setLoginRedirectPath(location.state.from)
      }
    }
  }, [location.state])
  
  useEffect(() => {
    try {
      dispatch(getCurrentUser())
    } catch (error) {
      console.error('Error fetching current user:', error)
    }
  }, [dispatch])
  
  // Show login popup after a few seconds for non-logged in users on homepage only
  useEffect(() => {
    if (user || location.pathname !== '/' || !authChecked) return // Don't show if logged in, not on homepage, or auth not checked
    
    const timer = setTimeout(() => {
      setShowLoginModal(true)
    }, 10000) // 10 seconds
    
    return () => clearTimeout(timer)
  }, [user, location.pathname, authChecked])
  
  // Handle login modal close
  const handleLoginModalClose = () => {
    setShowLoginModal(false)
  }
  
  // Handle successful login
  const handleLoginSuccess = () => {
    setShowLoginModal(false)
    if (loginRedirectPath) {
      navigate(loginRedirectPath)
      setLoginRedirectPath(null)
    }
  }

  return (
    <div className="app">
      <ToastContainer position="bottom-right" autoClose={3000} />
      
      <ErrorBoundary fallback={ErrorFallback}>
        <AuthProvider>
          <LoginModal 
            open={showLoginModal} 
            onClose={handleLoginModalClose}
            onLoginSuccess={handleLoginSuccess}
          />
          
          <Suspense fallback={<LoadingSpinner />}>
            <Routes>
              <Route path="/" element={<MainLayout onLoginClick={() => setShowLoginModal(true)} />}>
                <Route index element={<Home onLoginClick={() => setShowLoginModal(true)} />} />
                <Route path="explore" element={<Explore />} />
                <Route path="place/:id" element={<PlaceDetails />} />
                <Route path='myplace/:id' element={<MyPlace />} />
                <Route path="insights" element={<Insights />} />
                <Route path="community" element={
                  <ProtectedRoute>
                    <Community />
                  </ProtectedRoute>
                } />
                <Route path="stories" element={<Stories />} />
                <Route path="directions" element={<DirectionsPage />} />
                <Route path="profile" element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                } />
                <Route path="login" element={<Login />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Suspense>
        </AuthProvider>
      </ErrorBoundary>
    </div>
  )
}

export default App
