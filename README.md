# SpotifyAuthFlow

This module manages the **Spotify OAuth flow** for Localify, including both login initiation and redirect handling.

## Components

### 1. `spotifyLogin()`
- Starts the Spotify login process.  
- Generates a random state string, stores it locally, and hashes it with SHA-256.  
- Encodes the hash to a URL-friendly format.  
- Redirects the user to the backend `/v1/auth/spotify/login` endpoint with:
  - `redirect` → the frontend callback URL (`/spotify-login`)  
  - `state` → the hashed value, used to validate the login request  

### 2. `SpotifyLinkRedirect` (React Component)
- Handles Spotify’s redirect back to the app.  
- Reads `mergeableToken` from query params.  
- Calls the backend to check if the Spotify account can be merged.  
- If mergeable, displays `MergeAccountsModal` to confirm account linking.  
- On confirmation, merges accounts, stores new credentials, and redirects the user to **Settings**.  
- Shows a loading indicator while connecting and an error message if something fails.  

## Flow Summary
1. User clicks **Link Spotify** → `spotifyLogin()` runs → user is redirected to Spotify.  
2. After Spotify auth, user is redirected back to `/spotify-login`.  
3. `SpotifyLinkRedirect` validates the mergeable token, shows modal if needed, and finalizes login.  

## Notes
- Endpoints are configurable via `REACT_APP_BACKEND_URL` and `REACT_APP_FRONTEND_URL`.  
- Random string + hash ensure secure state verification.  
- Errors and edge cases (e.g., missing token, invalid merge) are handled.  
