import React from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import store from './redux/store'
import './index.css'

// Initialize mock Socket.io server ONLY in development mode
// In production, this will be handled by a real backend server
if (import.meta.env.DEV) {
  try {
    console.log('Initializing mock Socket.io server...');
    // Import Buffer polyfill first
    import('./mocks/buffer-polyfill.js').then(() => {
      import('./mocks/socketServer.js').then(({ initMockSocketServer }) => {
        try {
          initMockSocketServer();
          console.log('Mock Socket.io server initialized successfully');
        } catch (serverError) {
          console.error('Error during mock Socket.io server initialization:', serverError);
        }
      }).catch(err => {
        console.error('Failed to import mock Socket.io server:', err);
      });
    }).catch(err => {
      console.error('Failed to load Buffer polyfill:', err);
    });
  } catch (error) {
    console.error('Error in mock server setup:', error);
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>,
)
