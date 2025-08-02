import React from 'react';
import { Box, Typography, Button, Alert, Paper } from '@mui/material';
import { FaBug, FaHome } from 'react-icons/fa';
import { Link } from 'react-router-dom';

/**
 * Error Boundary component to catch and display errors gracefully
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { 
      hasError: false, 
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Log the error to console
    console.error('Error caught by ErrorBoundary:', error, errorInfo);
    this.setState({ errorInfo });
    
    // You could also log the error to an error reporting service here
  }

  render() {
    const { hasError, error, errorInfo } = this.state;
    const { children, fallback, resetErrorBoundary } = this.props;

    if (hasError) {
      // If a custom fallback is provided, use it
      if (fallback) {
        return fallback({ error, resetErrorBoundary: this.resetErrorBoundary });
      }

      // Otherwise, use the default fallback UI
      return (
        <Box 
          sx={{ 
            p: 3, 
            display: 'flex', 
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '50vh'
          }}
        >
          <Paper 
            elevation={3} 
            sx={{ 
              p: 4, 
              maxWidth: 600, 
              width: '100%',
              borderRadius: 2
            }}
          >
            <Box 
              sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                mb: 2,
                color: 'error.main'
              }}
            >
              <FaBug size={24} style={{ marginRight: 8 }} />
              <Typography variant="h5" component="h2" fontWeight="bold">
                Something went wrong
              </Typography>
            </Box>

            <Alert severity="error" sx={{ mb: 3 }}>
              {error?.message || 'An unexpected error occurred'}
            </Alert>

            {this.props.showDetails && errorInfo && (
              <Box 
                sx={{ 
                  mt: 2, 
                  p: 2, 
                  bgcolor: 'grey.100', 
                  borderRadius: 1,
                  overflow: 'auto',
                  maxHeight: 200
                }}
              >
                <Typography variant="body2" component="pre" fontFamily="monospace" fontSize="0.8rem">
                  {errorInfo.componentStack}
                </Typography>
              </Box>
            )}

            <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
              <Button 
                variant="contained" 
                color="primary" 
                onClick={() => {
                  this.setState({ hasError: false, error: null, errorInfo: null });
                  if (resetErrorBoundary) resetErrorBoundary();
                }}
              >
                Try Again
              </Button>
              <Button 
                variant="outlined" 
                component={Link} 
                to="/" 
                startIcon={<FaHome />}
              >
                Go Home
              </Button>
            </Box>
          </Paper>
        </Box>
      );
    }

    return children;
  }
}

export default ErrorBoundary;
