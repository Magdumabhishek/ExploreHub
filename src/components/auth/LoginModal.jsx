import { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { login, register, socialLogin, clearError } from '../../redux/slices/authSlice'
import { FaGoogle, FaFacebook, FaTimes } from 'react-icons/fa'
import { toast } from 'react-toastify'

const LoginModal = ({ open, onClose, onLoginSuccess }) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  
  const dispatch = useDispatch()
  const { isLoading, error } = useSelector(state => state.auth)
  
  // Clear error when toggling between sign in and sign up
  useEffect(() => {
    if (error) {
      dispatch(clearError())
    }
  }, [isSignUp, dispatch, error])

  // Reset form when modal is opened
  useEffect(() => {
    if (open) {
      setEmail('')
      setPassword('')
      setName('')
      setIsSignUp(false)
    }
  }, [open])
  
  const handleSubmit = (e) => {
    e.preventDefault()
    
    if (isSignUp) {
      if (!name.trim()) {
        toast.error('Please enter your name')
        return
      }
      
      dispatch(register({ name, email, password }))
        .unwrap()
        .then(() => {
          toast.success('Registration successful')
          if (onLoginSuccess) {
            onLoginSuccess()
          } else {
            onClose()
          }
        })
        .catch((error) => {
          toast.error(error || 'Registration failed')
        })
    } else {
      dispatch(login({ email, password }))
        .unwrap()
        .then(() => {
          toast.success('Login successful')
          if (onLoginSuccess) {
            onLoginSuccess()
          } else {
            onClose()
          }
        })
        .catch((error) => {
          toast.error(error || 'Login failed')
        })
    }
  }
  
  const handleSocialLogin = (provider) => {
    dispatch(socialLogin({ provider }))
      .unwrap()
      .then(() => {
        toast.success(`${provider} login successful`)
        if (onLoginSuccess) {
          onLoginSuccess()
        } else {
          onClose()
        }
      })
      .catch((error) => {
        toast.error(error || `${provider} login failed`)
      })
  }
  
  const toggleMode = () => {
    setIsSignUp(!isSignUp)
    setEmail('')
    setPassword('')
    setName('')
  }
  
  // If modal is not open, don't render anything
  if (!open) return null;
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md relative animate-fadeIn">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
          type="button"
        >
          <FaTimes size={24} />
        </button>
        
        <div className="p-6">
          <h2 className="text-2xl font-bold text-center mb-6">
            {isSignUp ? 'Create an Account' : 'Welcome Back'}
          </h2>
          
          <div className="space-y-4 mb-6">
            <button 
              onClick={() => handleSocialLogin('google')}
              className="w-full flex items-center justify-center gap-2 bg-white border border-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-50 transition-colors"
              disabled={isLoading}
            >
              <FaGoogle className="text-red-500" />
              Continue with Google
            </button>
            
            <button 
              onClick={() => handleSocialLogin('facebook')}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
              disabled={isLoading}
            >
              <FaFacebook />
              Continue with Facebook
            </button>
          </div>
          
          <div className="relative flex items-center justify-center mb-6">
            <div className="border-t border-gray-300 absolute w-full"></div>
            <span className="bg-white px-2 text-sm text-gray-500 relative">or</span>
          </div>
          
          <form onSubmit={handleSubmit}>
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}
            
            {isSignUp && (
              <div className="mb-4">
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input"
                  required
                />
              </div>
            )}
            
            <div className="mb-4">
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                required
              />
            </div>
            
            <div className="mb-6">
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                required
                minLength={6}
              />
              {isSignUp && (
                <p className="text-xs text-gray-500 mt-1">
                  Password must be at least 6 characters
                </p>
              )}
            </div>
            
            <button 
              type="submit" 
              className="btn-primary w-full"
              disabled={isLoading}
            >
              {isLoading ? 'Loading...' : (isSignUp ? 'Sign Up' : 'Sign In')}
            </button>
          </form>
          
          <div className="mt-4 text-center">
            <button 
              onClick={toggleMode}
              className="text-primary-600 hover:text-primary-700 text-sm"
              disabled={isLoading}
            >
              {isSignUp ? 'Already have an account? Sign In' : 'Don\'t have an account? Sign Up'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginModal
