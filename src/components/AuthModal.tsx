import React, { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, KeyRound, ShieldCheck, UserCheck, UserPlus, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { SecurityCaptcha } from './SecurityCaptcha';
import {
  formatDisplayIdentifier,
  generateCaptchaChallenge,
  normalizeLoginIdentifier,
  validatePassword,
  verifyCaptchaAnswer,
  type CaptchaChallenge,
} from '../utils/authUtils';

export interface UserPasswordAuthPayload {
  mode: 'signin' | 'register';
  identifier: string;
  password: string;
  displayName?: string;
}

interface AuthModalProps {
  isOpen: boolean;
  initialTab?: 'user' | 'admin';
  loading: boolean;
  error: string | null;
  currentUserEmail?: string | null;
  allowNewRegistrations?: boolean;
  onClose: () => void;
  onUserPasswordAuth: (payload: UserPasswordAuthPayload) => Promise<void>;
  onAdminGoogleLogin: () => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialTab = 'user',
  loading,
  error,
  currentUserEmail,
  allowNewRegistrations = true,
  onClose,
  onUserPasswordAuth,
  onAdminGoogleLogin,
}) => {
  const [tab, setTab] = useState<'user' | 'admin'>(initialTab);
  const [userMode, setUserMode] = useState<'signin' | 'register'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // CAPTCHA state (required on both User ID/Password and Admin Gmail login)
  const [captcha, setCaptcha] = useState<CaptchaChallenge>(() => generateCaptchaChallenge(6));
  const [captchaInput, setCaptchaInput] = useState('');
  const [captchaError, setCaptchaError] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const resetCaptcha = () => {
    setCaptcha(generateCaptchaChallenge(6));
    setCaptchaInput('');
    setCaptchaError(null);
  };

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setUserMode('signin');
      setPassword('');
      setShowPassword(false);
      setLocalError(null);
      resetCaptcha();
    }
  }, [isOpen, initialTab]);

  // Regenerate CAPTCHA if a server/Firebase error comes back
  useEffect(() => {
    if (error) {
      setCaptcha(generateCaptchaChallenge(6));
      setCaptchaInput('');
    }
  }, [error]);

  if (!isOpen) return null;

  const isCaptchaVerified = verifyCaptchaAnswer(captcha.code, captchaInput);
  const formattedCurrentAccount = formatDisplayIdentifier(currentUserEmail);

  const handleSwitchTab = (nextTab: 'user' | 'admin') => {
    setTab(nextTab);
    setLocalError(null);
    resetCaptcha();
  };

  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setCaptchaError(null);

    if (userMode === 'register' && !allowNewRegistrations) {
      setLocalError('New user registrations are currently paused by the administrator.');
      return;
    }

    if (userMode === 'register' && displayName.trim().length < 2) {
      setLocalError('Please enter your display name (at least 2 characters).');
      return;
    }

    const idCheck = normalizeLoginIdentifier(identifier);
    if (!idCheck.ok) {
      setLocalError(idCheck.error ?? 'Please enter a valid User ID or email.');
      return;
    }

    const pwError = validatePassword(password, userMode === 'register');
    if (pwError) {
      setLocalError(pwError);
      return;
    }

    if (!verifyCaptchaAnswer(captcha.code, captchaInput)) {
      setCaptchaError('Incorrect CAPTCHA code. A fresh challenge has been generated.');
      setCaptcha(generateCaptchaChallenge(6));
      setCaptchaInput('');
      return;
    }

    await onUserPasswordAuth({
      mode: userMode,
      identifier: identifier.trim(),
      password,
      displayName: userMode === 'register' ? displayName.trim() : undefined,
    });
  };

  const handleAdminClick = async () => {
    setLocalError(null);
    setCaptchaError(null);

    if (!verifyCaptchaAnswer(captcha.code, captchaInput)) {
      setCaptchaError('Complete the CAPTCHA verification above before opening Admin Gmail login.');
      setCaptcha(generateCaptchaChallenge(6));
      setCaptchaInput('');
      return;
    }

    await onAdminGoogleLogin();
  };

  const activeAlert = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-heading"
    >
      <div className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131926] p-5 sm:p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center text-center pt-1">
          <BrandLogo variant="stacked" size="md" />
          <h2
            id="auth-modal-heading"
            className="mt-3.5 font-display text-xl font-bold text-slate-950 dark:text-white"
          >
            {tab === 'admin' ? 'Admin Portal Login' : 'User ID Login'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {tab === 'admin'
              ? 'Authorized administrators sign in exclusively with Gmail & CAPTCHA.'
              : 'Sign in or register using your User ID, password, and CAPTCHA.'}
          </p>
          {formattedCurrentAccount && (
            <p className="mt-1.5 text-[11px] font-medium text-blue-600 dark:text-blue-400">
              Currently signed in as {formattedCurrentAccount}
            </p>
          )}
        </div>

        {/* Account Type Switcher */}
        <div
          className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1"
          role="tablist"
          aria-label="Account login type"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'user'}
            onClick={() => handleSwitchTab('user')}
            className={`inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold transition-colors min-h-[42px] whitespace-nowrap ${
              tab === 'user'
                ? 'bg-white dark:bg-[#1C2538] text-slate-950 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <UserCheck className="h-4 w-4 shrink-0" />
            <span>User ID Login</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'admin'}
            onClick={() => handleSwitchTab('admin')}
            className={`inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold transition-colors min-h-[42px] whitespace-nowrap ${
              tab === 'admin'
                ? 'bg-white dark:bg-[#1C2538] text-slate-950 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Admin Gmail</span>
          </button>
        </div>

        {activeAlert && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{activeAlert}</span>
          </div>
        )}

        {/* USER ID & PASSWORD FORM (NO GOOGLE LOGIN) */}
        {tab === 'user' ? (
          <form onSubmit={handleUserSubmit} className="mt-4 space-y-3.5" noValidate>
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-2.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {userMode === 'signin' ? 'Sign in with ID & Password' : 'Create New User Account'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setUserMode((prev) => (prev === 'signin' ? 'register' : 'signin'));
                  setLocalError(null);
                  setCaptchaError(null);
                }}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                {userMode === 'signin' ? 'Create Account' : 'Back to Sign In'}
              </button>
            </div>

            {userMode === 'register' && (
              <div>
                <label
                  htmlFor="auth-display-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                >
                  Full Name
                </label>
                <input
                  id="auth-display-name"
                  type="text"
                  autoComplete="name"
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Rahul Verma"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-500 focus:outline-none min-h-[44px]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-user-id"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
              >
                User ID or Email
              </label>
              <input
                id="auth-user-id"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={254}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. rahul.dev or rahul@example.com"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-500 focus:outline-none min-h-[44px]"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={userMode === 'register' ? 'new-password' : 'current-password'}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-3.5 pr-11 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-500 focus:outline-none min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <SecurityCaptcha
              challenge={captcha}
              value={captchaInput}
              verified={isCaptchaVerified}
              error={captchaError}
              onChange={(next) => {
                setCaptchaInput(next);
                if (captchaError) setCaptchaError(null);
              }}
              onRefresh={resetCaptcha}
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-4 py-3 text-sm font-semibold text-white transition-colors min-h-[48px]"
            >
              {userMode === 'register' ? (
                <UserPlus className="h-4 w-4" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              <span>
                {loading
                  ? 'Verifying credentials...'
                  : userMode === 'register'
                    ? 'Create User Account'
                    : 'Sign In with User ID'}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors min-h-[42px]"
            >
              Continue Browsing Feed
            </button>
          </form>
        ) : (
          /* ADMIN LOGIN TAB — GMAIL (GOOGLE) + CAPTCHA ONLY */
          <div className="mt-4 space-y-3.5">
            <SecurityCaptcha
              challenge={captcha}
              value={captchaInput}
              verified={isCaptchaVerified}
              error={captchaError}
              onChange={(next) => {
                setCaptchaInput(next);
                if (captchaError) setCaptchaError(null);
              }}
              onRefresh={resetCaptcha}
            />

            <button
              type="button"
              disabled={loading}
              onClick={handleAdminClick}
              className="w-full inline-flex items-center justify-center gap-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-4 py-3 text-sm font-semibold text-white transition-colors min-h-[48px]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.24-.92 2.29-1.96 3v2.49h3.17c1.86-1.71 2.93-4.23 2.93-7.21 0-.41-.04-.81-.23-1.2z"
                />
                <path
                  fill="currentColor"
                  d="M12.17 22c2.65 0 4.88-.88 6.51-2.39l-3.17-2.49c-.88.59-2 .94-3.34.94-2.57 0-4.74-1.73-5.52-4.06H3.38v2.56C5 19.79 8.33 22 12.17 22z"
                />
                <path
                  fill="currentColor"
                  d="M6.65 14c-.2-.59-.31-1.22-.31-1.88s.11-1.29.31-1.88V7.68H3.38A9.87 9.87 0 0 0 2.33 12.12c0 1.6.38 3.11 1.05 4.44L6.65 14z"
                />
                <path
                  fill="currentColor"
                  d="M12.17 6.18c1.44 0 2.74.5 3.76 1.47l2.82-2.82C17.04 3.24 14.82 2.24 12.17 2.24 8.33 2.24 5 4.45 3.38 7.68l3.27 2.56c.78-2.33 2.95-4.06 5.52-4.06z"
                />
              </svg>
              <span>
                {loading
                  ? 'Verifying Admin Gmail...'
                  : formattedCurrentAccount
                    ? 'Switch to Admin Login with Gmail'
                    : 'Continue to Admin Login with Gmail'}
              </span>
            </button>

            <p className="text-xs text-center text-slate-500 dark:text-slate-400 leading-relaxed">
              Gmail login is reserved strictly for authorized administrators verified by Cloud
              Firestore security rules. Standard user accounts use User ID &amp; Password only.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
