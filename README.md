# ExploreHub

ExploreHub is a travel and community platform that allows users to discover and interact with locations around the world. The application features location-based chat rooms where travelers can connect with others in the same area.

## Features

- **Location-based Chat Rooms**: Join chat rooms based on your location or search for any place worldwide
- **Real-time Messaging**: Communicate with other travelers in real-time
- **Google Maps Integration**: Search for locations using Google Places API
- **User Authentication**: Secure login with Firebase authentication
- **Responsive Design**: Works on desktop and mobile devices
- **Favorite Places**: Mark places as favorites and view them in your profile

## Favorite/Unfavorite Places

You can mark any place as a favorite by clicking the heart icon on its card in the Explore section. Favorited places will appear with a filled heart and are collected in your Profile under the "Favorites" tab.

- **How to Favorite a Place:**
  - Go to the Explore page
  - Click the heart icon on any place card (sign in required)
  - The place will be added to your Favorites

- **How to View Favorites:**
  - Go to your Profile page
  - Click the "Favorites" tab in the sidebar
  - All your favorited places will be shown as cards

- **How to Unfavorite:**
  - Click the filled heart icon again on a favorited place (in Explore)

**Note:**
- Favorites are now stored in your user document in Firebase Firestore. They are synced across devices and browsers when you are logged in.
- If you log in from another device or browser, your favorites will be available in your profile and Explore page.

## Development Setup

1. Clone the repository
2. Install dependencies:
   ```
   npm install
   ```
3. Create a `.env` file with the following variables (or use the existing one):
   ```
   VITE_API_URL=http://localhost:5000/api
   VITE_SOCKET_URL=http://localhost:5000
   VITE_USE_MOCK_SERVER=true
   VITE_FIREBASE_API_KEY=your-firebase-api-key
   VITE_FIREBASE_PROJECT_ID=your-firebase-project-id
   VITE_FIREBASE_AUTH_DOMAIN=your-firebase-auth-domain
   VITE_FIREBASE_STORAGE_BUCKET=your-firebase-storage-bucket
   VITE_GOOGLE_MAPS_API_KEY=your-google-maps-api-key
   ```
4. Start the development server:
   ```
   npm run dev
   ```

## Production Deployment

To deploy the application to production:

1. Create a `.env.production` file with your production settings:
   ```
   VITE_API_URL=/api
   VITE_SOCKET_URL=
   VITE_USE_MOCK_SERVER=false
   VITE_FIREBASE_API_KEY=your-firebase-api-key
   VITE_FIREBASE_PROJECT_ID=your-firebase-project-id
   VITE_FIREBASE_AUTH_DOMAIN=your-firebase-auth-domain
   VITE_FIREBASE_STORAGE_BUCKET=your-firebase-storage-bucket
   VITE_GOOGLE_MAPS_API_KEY=your-google-maps-api-key
   ```

2. Build the application:
   ```
   npm run build
   ```

3. Deploy the contents of the `dist` folder to your web server.

4. Set up a backend server with Socket.io support:
   - The backend should implement the same API endpoints and Socket.io events as the mock server
   - Configure your web server to proxy API requests to your backend server
   - Ensure CORS is properly configured on your backend server

## Backend Requirements

Your production backend server needs to implement the following:

1. **API Endpoints**:
   - `GET /api/community/chat-rooms/location` - Get chat rooms by location
   - `GET /api/community/chat-rooms/:roomId/messages` - Get messages for a chat room
   - `GET /api/user/profile` - Get user profile

2. **Socket.io Events**:
   - `user_connected` - Handle user connection
   - `join_room` - Handle room joining
   - `leave_room` - Handle room leaving
   - `send_message` - Handle sending messages
   - `typing` - Handle typing indicators

## Environment Variables

- `VITE_API_URL`: URL for API requests
- `VITE_SOCKET_URL`: URL for Socket.io connection
- `VITE_USE_MOCK_SERVER`: Whether to use the mock server in development
- `VITE_FIREBASE_API_KEY`: Firebase API key
- `VITE_FIREBASE_PROJECT_ID`: Firebase project ID
- `VITE_FIREBASE_AUTH_DOMAIN`: Firebase auth domain
- `VITE_FIREBASE_STORAGE_BUCKET`: Firebase storage bucket
- `VITE_GOOGLE_MAPS_API_KEY`: Google Maps API key

## License

This project is licensed under the MIT License.
