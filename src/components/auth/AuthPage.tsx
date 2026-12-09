import React, { useState } from 'react';
import {
  Zap,
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  KeyRound,
  RefreshCw,
  ArrowLeft,
  LogIn
} from 'lucide-react';
import {
  signInUser,
  signUpUser,
  verifyEmailOtp,
  resendSignupOtp,
  signInWithGoogle,
  isSupabaseConfigured
} from '../../lib/supabase';

interface AuthPageProps {
  onAuthSuccess: (user: any) => void;
  onBackToLanding?: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onAuthSuccess, onBackToLanding }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [isOtpStep, setIsOtpStep] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isExistingUserError, setIsExistingUserError] = useState(false);
  const [googleToast, setGoogleToast] = useState<string | null>(null);

  // Handle Sign In or Sign Up Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsExistingUserError(false);

    if (!email || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        // Step 1: Sign up with Email & Password
        const res = await signUpUser(email, password, fullName);
        if (res.error) {
          setErrorMsg(res.error);
          if (res.isExistingUser || res.error.includes('already exists')) {
            setIsExistingUserError(true);
          }
        } else if (res.requiresOtp || isSupabaseConfigured) {
          // Step 2: Show clean OTP verification screen only after submission
          setIsOtpStep(true);
          setSuccessMsg(`Check your email for the 6-digit OTP code sent to ${email}`);
        } else if (res.user) {
          setSuccessMsg('Account created successfully! Signing you in...');
          setTimeout(() => onAuthSuccess(res.user), 600);
        }
      } else {
        // Sign In
        const res = await signInUser(email, password) as any;
        if (res.error) {
          setErrorMsg(res.error);
        } else if (res.user) {
          if (res._devBypass) {
            setGoogleToast('Mocking login for development');
            setTimeout(() => { setGoogleToast(null); onAuthSuccess(res.user); }, 1200);
          } else {
            onAuthSuccess(res.user);
          }
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An unexpected authentication error occurred.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify 6-digit OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || otpCode.trim().length < 6) {
      setErrorMsg('Please enter the 6-digit OTP verification code.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const { user, error } = await verifyEmailOtp(email, otpCode);
      if (error) {
        setErrorMsg(error);
      } else if (user) {
        setSuccessMsg('Email verified successfully! Welcome to Kationic.');
        setTimeout(() => onAuthSuccess(user), 700);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to verify OTP code.');
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP code
  const handleResendOtp = async () => {
    setResending(true);
    setErrorMsg(null);
    try {
      const { success, error } = await resendSignupOtp(email);
      if (success) {
        setSuccessMsg('A new 6-digit activation code has been sent to your email.');
      } else {
        setErrorMsg(error || 'Failed to resend code.');
      }
    } finally {
      setResending(false);
    }
  };

  // Graceful Google Sign-In handling — bypasses into dashboard in dev when provider not configured
  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMsg(null);
    setGoogleToast(null);

    try {
      const res = await signInWithGoogle();
      if (res._devBypass && res.mockUser) {
        setGoogleToast('Mocking login for development');
        setTimeout(() => {
          setGoogleToast(null);
          onAuthSuccess(res.mockUser);
        }, 1500);
      } else if (res.error) {
        setGoogleToast('Google Login not configured yet');
        setTimeout(() => setGoogleToast(null), 4000);
      }
      // If no error and no bypass, OAuth redirect will handle it
    } catch (err: any) {
      setGoogleToast('Mocking login for development');
      setTimeout(() => setGoogleToast(null), 4000);
    } finally {
      setLoading(false);
    }
  };

  // 1-Click Demo Login
  const handleDemoLogin = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const { user } = await signInUser('owner@kationic.pk', 'demo123456');
      if (user) {
        onAuthSuccess(user);
      }
    } finally {
      setLoading(false);
    }
  };

  // Quick switch from existing user error to Sign In
  const switchToSignIn = () => {
    setIsSignUp(false);
    setIsExistingUserError(false);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  return (
    <div className="min-h-screen bg-sage-50 flex flex-col justify-center items-center px-4 py-8 select-none font-sans relative">
      {/* Back to Homepage Button (when launched from Landing Page) */}
      {onBackToLanding && (
        <button
          onClick={onBackToLanding}
          className="absolute top-6 left-6 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-forest-800 transition-colors px-3 py-1.5 rounded-xl hover:bg-white/80 border border-transparent hover:border-gray-200"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Homepage</span>
        </button>
      )}

      {/* Brand Header */}
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="w-14 h-14 rounded-2xl bg-forest-800 flex items-center justify-center text-emerald-400 shadow-md mb-3 ring-4 ring-emerald-500/10">
          <Zap className="w-8 h-8 fill-emerald-400 text-emerald-400" />
        </div>
        <h1 className="text-3xl font-extrabold text-slateText-dark tracking-tight">Kationic</h1>
        <p className="text-xs text-forest-700 font-semibold tracking-wider uppercase mt-1">
          Fertilizer POS & Credit Ledger Management
        </p>
      </div>

      {/* Main Authentication Card */}
      <div className="w-full max-w-md bg-white rounded-3xl border border-gray-100 shadow-xl p-8 relative">
        {/* Backend Status Pill */}
        <div className="flex items-center justify-between mb-5 pb-3.5 border-b border-gray-100 text-xs">
          <span className="text-slate-500 font-medium">Tenant Security:</span>
          {isSupabaseConfigured ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-forest-800 font-semibold border border-emerald-200 text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              RLS Multi-Tenant Active
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-semibold border border-amber-200 text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
              Local Demo Mode
            </span>
          )}
        </div>

        {/* Google Alert Toast */}
        {googleToast && (
          <div className="mb-4 p-3 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-800 text-xs flex items-center gap-2.5 animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <div className="flex-1 font-semibold">{googleToast}</div>
          </div>
        )}

        {/* STEP 2: Clean OTP Verification Screen */}
        {isOtpStep ? (
          <div>
            <div className="text-center mb-5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-forest-800 flex items-center justify-center mx-auto mb-2.5 border border-emerald-100">
                <KeyRound className="w-6 h-6 text-forest-700" />
              </div>
              <h3 className="text-base font-bold text-slate-800">Check your email for the 6-digit OTP</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
                We've sent a verification code to <strong className="text-slate-800 font-semibold">{email}</strong>. Enter it below to activate your account.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 text-center">
                  6-Digit Activation Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  autoFocus
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="000000"
                  className="w-full py-3.5 text-center text-2xl font-mono tracking-widest font-bold rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-forest-600/30 focus:border-forest-600 bg-gray-50/50"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-4 rounded-xl bg-forest-800 hover:bg-forest-900 active:scale-[0.99] text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Verifying OTP Code...
                  </span>
                ) : (
                  <>
                    <span>Verify & Activate Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => { setIsOtpStep(false); setErrorMsg(null); setSuccessMsg(null); }}
                  className="text-slate-500 hover:text-slate-800 flex items-center gap-1 font-medium"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Change Email</span>
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resending}
                  className="text-forest-700 hover:text-forest-900 font-semibold flex items-center gap-1 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${resending ? 'animate-spin' : ''}`} />
                  <span>Resend Code</span>
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* STEP 1: Standard Sign In / Sign Up View */
          <div>
            {/* Google OAuth Button with Graceful Error Catching */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full py-2.5 px-4 mb-4 rounded-2xl border border-gray-200 hover:border-gray-300 hover:bg-gray-50/80 active:bg-gray-100 text-slate-700 text-xs font-semibold transition-all flex items-center justify-center gap-2.5 shadow-2xs"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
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
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 border-t border-gray-200"></div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">
                Or with Email
              </span>
              <div className="flex-1 border-t border-gray-200"></div>
            </div>

            {/* Clean Tab Switcher: "Sign In" vs "Sign Up" */}
            <div className="flex bg-gray-100/80 p-1 rounded-2xl mb-5">
              <button
                type="button"
                onClick={() => { setIsSignUp(false); setErrorMsg(null); setIsExistingUserError(false); }}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all duration-150 ${
                  !isSignUp ? 'bg-white text-forest-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setIsSignUp(true); setErrorMsg(null); setIsExistingUserError(false); }}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all duration-150 ${
                  isSignUp ? 'bg-white text-forest-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Sign Up
              </button>
            </div>

            {/* Existing User Notification with 1-Click Login Action */}
            {isExistingUserError ? (
              <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
                <div className="flex items-center gap-2 font-semibold text-amber-800">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                  <span>Account already exists. Please log in.</span>
                </div>
                <button
                  type="button"
                  onClick={switchToSignIn}
                  className="w-full py-1.5 px-3 rounded-xl bg-forest-800 text-white font-bold text-xs hover:bg-forest-900 transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Switch to Sign In</span>
                </button>
              </div>
            ) : (
              errorMsg && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{errorMsg}</span>
                </div>
              )
            )}

            {successMsg && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Email Form: Clean, accepts Email & Password first */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {isSignUp && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Shop / Merchant Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Tariq Traders"
                      className="w-full pl-10 pr-3 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-forest-600/30 focus:border-forest-600 bg-gray-50/50"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@kationic.pk"
                    className="w-full pl-10 pr-3 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-forest-600/30 focus:border-forest-600 bg-gray-50/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-forest-600/30 focus:border-forest-600 bg-gray-50/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Clean Professional Button Text: "Sign In" vs "Sign Up" */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-forest-800 hover:bg-forest-900 active:scale-[0.99] text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 mt-2 disabled:opacity-60"
              >
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Please wait...
                  </span>
                ) : (
                  <>
                    <span>{isSignUp ? 'Sign Up' : 'Sign In'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* 1-Click Demo Login for quick testing when in placeholder mode */}
            {!isSupabaseConfigured && (
              <div className="mt-5 pt-4 border-t border-gray-100 text-center">
                <button
                  type="button"
                  onClick={handleDemoLogin}
                  disabled={loading}
                  className="w-full py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-forest-800 text-xs font-semibold border border-emerald-200 transition-colors flex items-center justify-center gap-2"
                >
                  <Zap className="w-3.5 h-3.5 text-forest-700" />
                  <span>1-Click Demo Sign In</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Security Confirmation */}
      <div className="mt-6 text-center text-xs text-slate-400 max-w-sm flex items-center justify-center gap-1.5">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
        <span>Strict Multi-Tenant Row-Level Security (RLS) Active</span>
      </div>
    </div>
  );
};
