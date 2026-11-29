import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../lib/store';
import { ShieldCheck, ArrowRight } from 'lucide-react';

const GOOGLE_CLIENT_ID = '991104064928-r9v2tcb04lpgjo412np3tr1riep2gjeq.apps.googleusercontent.com';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAppStore();

  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Trigger Google OAuth 2.0 Account Picker Popup
  const handleGoogleSignIn = () => {
    setLoading(true);
    setAuthError(null);

    try {
      const google = (window as any).google;

      if (google?.accounts?.oauth2) {
        const client = google.accounts.oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: 'email profile openid',
          prompt: 'select_account',
          callback: async (tokenResponse: any) => {
            if (tokenResponse.error) {
              console.warn('Google OAuth prompt closed or error:', tokenResponse);
              setLoading(false);
              return;
            }

            if (tokenResponse.access_token) {
              try {
                // Fetch authenticated user profile directly from Google
                const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                  headers: {
                    Authorization: `Bearer ${tokenResponse.access_token}`,
                  },
                });

                if (res.ok) {
                  const profile = await res.json();
                  if (profile?.email) {
                    await completeLogin(profile.email, profile.name);
                    return;
                  }
                }
              } catch (fetchErr) {
                console.warn('Failed to fetch Google userinfo:', fetchErr);
              }

              setLoading(false);
            }
          },
        });

        // Force Google Account Chooser so you always choose a fresh account
        client.requestAccessToken({ prompt: 'select_account' });
      } else {
        setAuthError('Google Sign-In is initializing. Please try again in a moment.');
        setLoading(false);
      }
    } catch (err) {
      console.warn('Google Auth popup error:', err);
      setAuthError('Could not open Google sign-in window. Please check pop-up blockers.');
      setLoading(false);
    }
  };

  const completeLogin = async (email: string, displayName?: string) => {
    try {
      const res = await login(email, displayName);
      if (res.success) {
        navigate('/dashboard');
      } else {
        setAuthError(res.error || 'Authentication failed.');
      }
    } catch {
      setAuthError('An unexpected error occurred during sign-in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] flex flex-col justify-center items-center p-4 selection:bg-blue-500 selection:text-white">
      {/* Background glow effect */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Container */}
      <div className="w-full max-w-sm space-y-6 relative z-10">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-white text-slate-900 font-extrabold text-2xl shadow-xl shadow-blue-500/10 mb-1">
            S
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            SignalOS Enterprise
          </h1>
          <p className="text-xs text-zinc-400 max-w-xs mx-auto leading-relaxed">
            Autonomous multi-channel prospect discovery &amp; AI SDR outreach.
          </p>
        </div>

        {/* Card */}
        <div className="bg-[#121214] border border-zinc-800/80 rounded-2xl p-6 sm:p-8 shadow-2xl backdrop-blur-sm space-y-6">
          <div className="text-center space-y-1">
            <h2 className="text-sm font-semibold text-white">Welcome Back</h2>
            <p className="text-xs text-zinc-500">
              Sign in with your Google Account to access your workspace.
            </p>
          </div>

          {authError && (
            <div className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800/80 p-3 rounded-xl text-center">
              {authError}
            </div>
          )}

          {/* Google Sign-in Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-white hover:bg-zinc-100 active:bg-zinc-200 text-zinc-900 font-semibold py-3.5 px-4 rounded-xl text-sm transition cursor-pointer shadow-lg hover:shadow-xl active:scale-[0.99] disabled:opacity-50"
          >
            {loading ? (
              <div className="flex items-center gap-2.5">
                <div className="w-4 h-4 border-2 border-zinc-800 border-t-transparent rounded-full animate-spin" />
                <span>Signing in with Google...</span>
              </div>
            ) : (
              <>
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Sign in with Google</span>
                <ArrowRight className="w-4 h-4 text-zinc-500 ml-auto" />
              </>
            )}
          </button>
        </div>

        {/* Security footer */}
        <div className="text-center text-xs text-zinc-600 flex items-center justify-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Encrypted Session · Google OAuth 2.0</span>
        </div>
      </div>
    </div>
  );
}
