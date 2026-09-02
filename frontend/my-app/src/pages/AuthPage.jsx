import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

export default function AuthPage({ defaultTab = 'signin' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register, isAuthenticated, user } = useAuth();

  const [activeTab, setActiveTab] = useState(defaultTab); // 'signin' or 'signup'
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Form states
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [signUpFullName, setSignUpFullName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpConfirmPassword, setSignUpConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      if (user?.has_report || user?.latest_report) {
        navigate('/dashboard', { state: { report: user?.latest_report }, replace: true });
      } else {
        const from = location.state?.from?.pathname || '/questionnaire';
        navigate(from, { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate, location]);

  const handleSignIn = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setLoading(true);

    try {
      const loggedUser = await login(signInEmail, signInPassword);
      setSuccessMessage('Authenticated. Redirecting...');
      setTimeout(() => {
        if (loggedUser?.has_report || loggedUser?.latest_report) {
          navigate('/dashboard', { state: { report: loggedUser.latest_report }, replace: true });
        } else {
          const from = location.state?.from?.pathname || '/questionnaire';
          navigate(from, { replace: true });
        }
      }, 400);
    } catch (err) {
      setErrorMessage(err.message || 'Sign in failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (signUpPassword !== signUpConfirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    if (signUpPassword.length < 4) {
      setErrorMessage('Password must be at least 4 characters.');
      return;
    }

    if (!agreeTerms) {
      setErrorMessage('Please accept the fiduciary risk assessment terms.');
      return;
    }

    setLoading(true);

    try {
      await register(signUpEmail, signUpPassword, signUpFullName);
      setSuccessMessage('Account created. Redirecting to questionnaire...');
      setTimeout(() => {
        navigate('/questionnaire', { replace: true });
      }, 400);
    } catch (err) {
      setErrorMessage(err.message || 'Account creation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-main)] font-sans antialiased">
      {/* Top Header */}
      <header className="w-full px-6 py-4 flex justify-between items-center border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-md bg-[var(--primary-base)] text-[var(--primary-text)] flex items-center justify-center font-serif text-sm font-bold shadow-xs">
            GW
          </span>
          <span className="font-extrabold text-base tracking-tight text-[var(--text-main)]">GoalWiser</span>
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            to="/"
            className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>Home</span>
          </Link>
        </div>
      </header>

      {/* Main Split Layout */}
      <main className="flex-1 flex flex-col lg:flex-row max-w-7xl w-full mx-auto p-6 md:p-12 gap-12 items-center justify-center">
        {/* Left Side: Institutional Trust Summary */}
        <section className="hidden lg:flex flex-col justify-center max-w-lg space-y-8">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--text-muted)]">Fiduciary Wealth Terminal</span>
            <h1 className="text-3xl font-extrabold text-[var(--text-main)] mt-1.5 tracking-tight leading-tight">
              Objective, unconflicted wealth planning for Indian investors.
            </h1>
            <p className="text-sm text-[var(--text-muted)] mt-3 leading-relaxed">
              Create an account or sign in to save your comprehensive multi-agent financial blueprint, track cash flow allocations, and adjust future milestones.
            </p>
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-start gap-3.5">
              <span className="material-symbols-outlined text-[20px] text-[var(--success-emerald)] mt-0.5">verified_user</span>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-[var(--text-main)]">Zero Product Commissions</h4>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">All calculations prioritize low-cost direct index funds and sovereign debt.</p>
              </div>
            </div>

            <div className="p-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-start gap-3.5">
              <span className="material-symbols-outlined text-[20px] text-[var(--success-emerald)] mt-0.5">account_tree</span>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-[var(--text-main)]">8-Agent Reasoning Pipeline</h4>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">Provable step-by-step logic spanning risk, cash flows, and tax optimization.</p>
              </div>
            </div>

            <div className="p-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-start gap-3.5">
              <span className="material-symbols-outlined text-[20px] text-[var(--success-emerald)] mt-0.5">lock</span>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-[var(--text-main)]">Confidential Session Storage</h4>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">Your personal asset data is never sold or shared with commercial lenders.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Right Side: Auth Card */}
        <section className="w-full max-w-md">
          <div className="card-fiduciary p-6 sm:p-8 bg-[var(--bg-surface)]">
            {/* Tab Switcher */}
            <div className="flex p-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] mb-6">
              <button
                type="button"
                onClick={() => { setActiveTab('signin'); setErrorMessage(''); setSuccessMessage(''); }}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  activeTab === 'signin'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs font-bold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setActiveTab('signup'); setErrorMessage(''); setSuccessMessage(''); }}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  activeTab === 'signup'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs font-bold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Header Text */}
            <div className="mb-6">
              <h2 className="text-xl font-bold text-[var(--text-main)]">
                {activeTab === 'signin' ? 'Sign in to your account' : 'Create a new account'}
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                {activeTab === 'signin'
                  ? 'Access your saved portfolios and planning reports.'
                  : 'Start your objective financial blueprint in minutes.'}
              </p>
            </div>

            {/* Alerts */}
            {errorMessage && (
              <div className="mb-5 p-3 rounded-lg border border-[var(--danger-rose)]/30 bg-[var(--danger-subtle)] text-[var(--danger-rose)] text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] flex-shrink-0">error</span>
                <span>{errorMessage}</span>
              </div>
            )}
            {successMessage && (
              <div className="mb-5 p-3 rounded-lg border border-[var(--success-emerald)]/30 bg-[var(--success-subtle)] text-[var(--success-emerald)] text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] flex-shrink-0">check_circle</span>
                <span>{successMessage}</span>
              </div>
            )}

            {/* Sign In Form */}
            {activeTab === 'signin' && (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-main)] uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={signInEmail}
                    onChange={(e) => setSignInEmail(e.target.value)}
                    placeholder="investor@example.com"
                    className="w-full px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-main)] uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={signInPassword}
                      onChange={(e) => setSignInPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 pr-10 rounded-lg text-xs sm:text-sm font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-[var(--text-muted)] hover:text-[var(--text-main)]"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-lg btn-primary text-xs font-semibold uppercase tracking-wider shadow-xs cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span>Sign In</span>
                  )}
                </button>
              </form>
            )}

            {/* Sign Up Form */}
            {activeTab === 'signup' && (
              <form onSubmit={handleSignUp} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-main)] uppercase tracking-wider mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={signUpFullName}
                    onChange={(e) => setSignUpFullName(e.target.value)}
                    placeholder="Aditya Sharma"
                    className="w-full px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-main)] uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    placeholder="investor@example.com"
                    className="w-full px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-main)] uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={signUpPassword}
                      onChange={(e) => setSignUpPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 pr-10 rounded-lg text-xs sm:text-sm font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-[var(--text-muted)] hover:text-[var(--text-main)]"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-main)] uppercase tracking-wider mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={signUpConfirmPassword}
                    onChange={(e) => setSignUpConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-medium"
                  />
                </div>

                <div className="flex items-start gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="agree"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-0.5 rounded border-[var(--border-hairline)]"
                  />
                  <label htmlFor="agree" className="text-xs text-[var(--text-muted)] cursor-pointer">
                    I understand GoalWiser operates under an objective, unconflicted fiduciary framework.
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-lg btn-primary text-xs font-semibold uppercase tracking-wider shadow-xs cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span>Create Account</span>
                  )}
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
