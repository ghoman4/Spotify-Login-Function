// spotifyAuth.tsx
// Handles Spotify login + redirect flow for Localify
// ---------------------------------------------------

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Local imports
import * as Store from "../backend/storage";
import * as apiService from "../backend/apiService";
import * as loginApi from "../backend/loginApi";
import { LoginStrategy, MergeableAccount } from "../backend/loginApi";

import "../style/App.scss";
import ActivityIndicator from "../components/ActivityIndicator";
import MergeAccountsModal from "../components/MergeAccountsModal";

// Config endpoints
const backendEndpoint = process.env.REACT_APP_BACKEND_URL ?? "http://localhost:8080/";
const frontendEndpoint = process.env.REACT_APP_FRONTEND_URL ?? "http://localhost:3000/";

/**
 * Starts the Spotify OAuth login process.
 * Generates a random state string, hashes it, and redirects to backend.
 */
export const spotifyLogin = async () => {
    // Activate the Spotify login button state
    setSpotifyButtonActive(true);

    // Generate random secret & store it locally
    let random = randomstring.generate({ length: 32, charset: "alphabetic" });
    await Store.storeSpotifySecret(random);

    // Append "_localify-auth" and hash with SHA-256
    const inputString = random + '_localify-auth';
    const encoder = new TextEncoder();
    const data = encoder.encode(inputString);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);

    // Convert buffer → base64 → URL-safe string
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const sha256Hash = hashArray.map(byte => String.fromCharCode(byte)).join('');
    const base64Hash = btoa(sha256Hash);
    const urlFriendlyHash = base64Hash.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

    // Redirect user to backend login with state + redirect params
    window.location.href = `${backendEndpoint}v1/auth/spotify/login?redirect=${frontendEndpoint}spotify-login&state=${urlFriendlyHash}=`
};


/**
 * Handles Spotify redirect back to app.
 * If a mergeable account is found, shows modal to merge accounts.
 */
const SpotifyLinkRedirect = () => {
    const navigate = useNavigate();

    // State
    const [mergeableAccount, setMergeableAccount] = useState<MergeableAccount | undefined>();
    const [errorMessage, setErrorMessage] = useState<string | undefined>();
    const [loading, setLoading] = useState<boolean>(true);

    // On mount: parse token, call backend
    useEffect(() => {
        setLoading(true);

        const mergeableAccountHandler = async () => {
            const queryParams = new URLSearchParams(window.location.search);
            const mergeableToken = queryParams.get("mergeableToken");

            if (!mergeableToken) {
                navigate('/user/settings');
            } else {
                apiService.getMergeableAccount(mergeableToken)
                    .then((mergeable) => {
                        console.log(mergeable);
                        setMergeableAccount(mergeable);
                    })
                    .catch((error) => setErrorMessage(error.message))
                    .finally(() => setLoading(false));
            }
        };

        mergeableAccountHandler().then(() => null);
    }, [navigate]);

    // Handle account merge confirmation
    const handleSubmitMerge = async () => {
        loginApi.handleAccountMerge(
            mergeableAccount?.id,
            mergeableAccount?.authToken,
            false
        ).then(async creds => {
            if (creds.token) {
                await Store.storeTokenData(creds);
                Store.storeUserLoginStrategy(LoginStrategy.SPOTIFY);

                // Navigate back to settings once merged
                navigate('/user/settings');
            } else {
                throw new Error("Token is null");
            }
        });
    };

    // Error case
    if (errorMessage) {
        return (
            <div className="error">
                <h6>{errorMessage}</h6>
            </div>
        );
    }

    // Default render: loading, or merge modal
    return (
        <div className="App-body">
            {loading && (
                <div className="center-loading-button">
                    <ActivityIndicator />
                    <p>Connecting to Spotify...</p>
                </div>
            )}
            {mergeableAccount && (
                <MergeAccountsModal
                    onClose={() => navigate('/user/settings')}
                    mergeableAccount={mergeableAccount}
                    onSubmit={handleSubmitMerge}
                    fromSpotify={true}
                    email={undefined}
                />
            )}
        </div>
    );
};

export default SpotifyLinkRedirect;
