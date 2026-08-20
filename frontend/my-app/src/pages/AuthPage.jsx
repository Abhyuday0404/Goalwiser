import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AuthPage = ({ defaultTab = 'signin' }) => {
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
  const [rememberMe, setRememberMe] = useState(true);

  const [signUpFullName, setSignUpFullName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpConfirmPassword, setSignUpConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  // Redirect if already logged in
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
      setSuccessMessage('Successfully authenticated. Redirecting...');
      setTimeout(() => {
        if (loggedUser?.has_report || loggedUser?.latest_report) {
          navigate('/dashboard', { state: { report: loggedUser.latest_report }, replace: true });
        } else {
          const from = location.state?.from?.pathname || '/questionnaire';
          navigate(from, { replace: true });
        }
      }, 500);
    } catch (err) {
      setErrorMessage(err.message || 'Sign in failed. Please try again.');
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

    if (signUpPassword.length < 3) {
      setErrorMessage('Password must be at least 3 characters.');
      return;
    }

    if (!agreeTerms) {
      setErrorMessage('Please accept the SEBI / RBI risk profiling disclosure.');
      return;
    }

    setLoading(true);

    try {
      await register(signUpEmail, signUpPassword, signUpFullName);
      setSuccessMessage('Account created successfully! Redirecting to questionnaire...');
      setTimeout(() => {
        navigate('/questionnaire', { replace: true });
      }, 600);
    } catch (err) {
      setErrorMessage(err.message || 'Account creation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex antialiased relative overflow-hidden bg-[#071327] text-[#d7e2ff] font-['Geist',sans-serif]">
      {/* Ambient Atmospheric Glows */}
      <div className="absolute top-[-120px] left-[-120px] w-[600px] h-[600px] rounded-full pointer-events-none z-0 bg-[radial-gradient(circle,rgba(118,214,213,0.12)_0%,rgba(7,19,39,0)_70%)]" />
      <div className="absolute bottom-[-120px] right-[-120px] w-[600px] h-[600px] rounded-full pointer-events-none z-0 bg-[radial-gradient(circle,rgba(0,128,128,0.16)_0%,rgba(7,19,39,0)_70%)]" />

      <main className="w-full min-h-screen flex relative z-10">
        {/* Left Side: Trust Banner (Hidden on Mobile) */}
        <section className="hidden lg:flex w-1/2 bg-[#071327]/90 flex-col justify-between p-12 xl:p-16 border-r border-[#3e4949]/30 relative overflow-hidden">
          {/* Subtle Grid Background */}
          <div
            className="absolute inset-0 opacity-15 pointer-events-none"
            style={{
              backgroundImage: `linear-gradient(rgba(7, 19, 39, 0.95), rgba(7, 19, 39, 0.95)),
                                repeating-linear-gradient(0deg, transparent, transparent 23px, rgba(118, 214, 213, 0.1) 24px),
                                repeating-linear-gradient(90deg, transparent, transparent 23px, rgba(118, 214, 213, 0.1) 24px)`,
              backgroundSize: '100% 100%, 48px 48px, 48px 48px',
            }}
          />

          {/* Top Brand & Mission */}
          <div className="relative z-10">
            <Link to="/" className="inline-flex items-center gap-3 mb-10 group">
              <span className="material-symbols-outlined text-[#76d6d5] text-4xl group-hover:scale-105 transition-transform" style={{ fontVariationSettings: "'FILL' 1" }}>
                psychology
              </span>
              <h1 className="font-['Hanken_Grotesk'] text-3xl font-bold text-[#76d6d5] tracking-tight">
                GoalWiser <span className="text-[#d7e2ff]">AI</span>
              </h1>
            </Link>

            <h2 className="font-['Hanken_Grotesk'] text-3xl xl:text-4xl font-semibold text-[#d7e2ff] mb-4 leading-tight max-w-lg">
              Institutional Autonomous AI Wealth Planning
            </h2>
            <p className="text-[#bdc9c8] text-base leading-relaxed max-w-md">
              Experience precision asset allocation powered by an 8-agent intelligence engine, fully aligned with SEBI & RBI regulatory guidelines.
            </p>
          </div>

          {/* Institutional Trust Metrics */}
          <div className="relative z-10 grid gap-4 my-8 max-w-md">
            {/* Metric 1 */}
            <div className="bg-[#1b263b]/60 backdrop-blur-xl rounded-xl p-4 border-l-4 border-l-[#76d6d5] border border-[#76d6d5]/15 flex items-start gap-4 shadow-lg">
              <span className="material-symbols-outlined text-[#76d6d5] text-2xl mt-0.5">
                monitoring
              </span>
              <div>
                <div className="font-['Hanken_Grotesk'] text-2xl font-bold text-[#d7e2ff]">₹2,500+ Cr</div>
                <div className="text-xs uppercase tracking-wider text-[#bdc9c8] font-medium">Simulated Wealth Optimized</div>
              </div>
            </div>

            {/* Metric 2 */}
            <div className="bg-[#1b263b]/60 backdrop-blur-xl rounded-xl p-4 border-l-4 border-l-[#76d6d5] border border-[#76d6d5]/15 flex items-start gap-4 shadow-lg">
              <span className="material-symbols-outlined text-[#76d6d5] text-2xl mt-0.5">
                account_balance
              </span>
              <div>
                <div className="font-['Hanken_Grotesk'] text-2xl font-bold text-[#d7e2ff]">SEBI / RBI Aligned</div>
                <div className="text-xs uppercase tracking-wider text-[#bdc9c8] font-medium">Rule-Grounded Asset Allocation</div>
              </div>
            </div>

            {/* Metric 3 */}
            <div className="bg-[#1b263b]/60 backdrop-blur-xl rounded-xl p-4 border-l-4 border-l-[#76d6d5] border border-[#76d6d5]/15 flex items-start gap-4 shadow-lg">
              <span className="material-symbols-outlined text-[#76d6d5] text-2xl mt-0.5">
                hub
              </span>
              <div>
                <div className="font-['Hanken_Grotesk'] text-2xl font-bold text-[#d7e2ff]">8 Autonomous</div>
                <div className="text-xs uppercase tracking-wider text-[#bdc9c8] font-medium">Multi-Agent Advisory Pipeline</div>
              </div>
            </div>
          </div>

          {/* Security & Integrity Footer */}
          <div className="relative z-10 flex items-center gap-6 border-t border-[#3e4949]/40 pt-5 text-xs text-[#bdc9c8]">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#76d6d5] text-lg">encrypted</span>
              <span>256-bit Bank-Grade Encryption</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#76d6d5] text-lg">gpp_good</span>
              <span>Zero Commercial Data Selling</span>
            </div>
          </div>
        </section>

        {/* Right Side: Auth Container */}
        <section className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 relative overflow-y-auto">
          {/* Mobile Top Brand Bar */}
          <div className="absolute top-6 left-0 w-full px-6 lg:hidden flex justify-between items-center">
            <Link to="/" className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#76d6d5] text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                psychology
              </span>
              <span className="font-['Hanken_Grotesk'] text-xl font-bold text-[#76d6d5]">GoalWiser AI</span>
            </Link>
            <Link to="/" className="text-xs text-[#76d6d5] hover:underline flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">arrow_back</span> Home
            </Link>
          </div>

          <div className="bg-[#1b263b]/70 backdrop-blur-2xl rounded-2xl w-full max-w-md p-8 sm:p-10 border border-[#76d6d5]/25 shadow-2xl relative overflow-hidden my-12 lg:my-0">
            {/* Subtle internal accent glow */}
            <div className="absolute top-0 right-0 w-36 h-36 bg-[#76d6d5]/15 rounded-full blur-3xl -mt-10 -mr-10 pointer-events-none" />

            {/* Tab Switcher */}
            <div className="flex bg-[#142034] p-1.5 rounded-xl mb-6 relative z-10 border border-[#3e4949]/40">
              <button
                type="button"
                onClick={() => { setActiveTab('signin'); setErrorMessage(''); setSuccessMessage(''); }}
                className={`flex-1 py-2.5 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all text-center ${
                  activeTab === 'signin'
                    ? 'bg-[#008080] text-[#e3fffe] shadow-md'
                    : 'text-[#bdc9c8] hover:text-[#d7e2ff]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setActiveTab('signup'); setErrorMessage(''); setSuccessMessage(''); }}
                className={`flex-1 py-2.5 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all text-center ${
                  activeTab === 'signup'
                    ? 'bg-[#008080] text-[#e3fffe] shadow-md'
                    : 'text-[#bdc9c8] hover:text-[#d7e2ff]'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Header Text */}
            <div className="text-center mb-6 relative z-10">
              <h3 className="font-['Hanken_Grotesk'] text-2xl sm:text-3xl font-bold text-[#d7e2ff] mb-1">
                {activeTab === 'signin' ? 'Welcome Back' : 'Create an Account'}
              </h3>
              <p className="text-xs text-[#bdc9c8]">
                {activeTab === 'signin'
                  ? 'Access your institutional wealth portfolio terminal.'
                  : 'Start your autonomous financial planning in under 2 minutes.'}
              </p>
            </div>

            {/* Error & Success Alerts */}
            {errorMessage && (
              <div className="mb-5 p-3 rounded-lg bg-[#93000a]/30 border border-[#ffb4ab]/40 text-[#ffb4ab] text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-sm flex-shrink-0">error</span>
                <span>{errorMessage}</span>
              </div>
            )}
            {successMessage && (
              <div className="mb-5 p-3 rounded-lg bg-[#004f4f]/40 border border-[#76d6d5]/40 text-[#93f2f2] text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-sm flex-shrink-0">check_circle</span>
                <span>{successMessage}</span>
              </div>
            )}

            {/* Sign In Form */}
            {activeTab === 'signin' && (
              <form onSubmit={handleSignIn} className="space-y-4 relative z-10">
                <div>
                  <label className="block text-xs font-medium text-[#bdc9c8] mb-1.5" htmlFor="signin-email">
                    Email Address
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#879392] text-lg">
                      mail
                    </span>
                    <input
                      id="signin-email"
                      type="email"
                      required
                      value={signInEmail}
                      onChange={(e) => setSignInEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full bg-[#142034]/70 border border-[#3e4949] focus:border-[#76d6d5] rounded-lg py-2.5 pl-10 pr-4 text-sm text-[#d7e2ff] placeholder-[#879392] focus:outline-none focus:ring-1 focus:ring-[#76d6d5] transition-all"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-medium text-[#bdc9c8]" htmlFor="signin-password">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => alert('Password reset link feature: In development. For now, please create a new account or check your credentials.')}
                      className="text-xs text-[#76d6d5] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#879392] text-lg">
                      lock
                    </span>
                    <input
                      id="signin-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={signInPassword}
                      onChange={(e) => setSignInPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-[#142034]/70 border border-[#3e4949] focus:border-[#76d6d5] rounded-lg py-2.5 pl-10 pr-10 text-sm text-[#d7e2ff] placeholder-[#879392] focus:outline-none focus:ring-1 focus:ring-[#76d6d5] transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#879392] hover:text-[#d7e2ff] transition-colors"
                    >
                      <span className="material-symbols-outlined text-base">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-[#bdc9c8]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-[#3e4949] bg-transparent text-[#008080] focus:ring-0"
                    />
                    Remember me for 30 days
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-3 py-3 rounded-xl bg-gradient-to-r from-[#76d6d5] to-[#008080] text-[#003737] font-bold text-xs uppercase tracking-widest hover:shadow-[0_0_20px_rgba(118,214,213,0.4)] hover:opacity-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-[#003737] border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Sign In</span>
                      <span className="material-symbols-outlined text-sm">arrow_forward</span>
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Sign Up Form */}
            {activeTab === 'signup' && (
              <form onSubmit={handleSignUp} className="space-y-3.5 relative z-10">
                <div>
                  <label className="block text-xs font-medium text-[#bdc9c8] mb-1.5" htmlFor="signup-name">
                    Full Name
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#879392] text-lg">
                      person
                    </span>
                    <input
                      id="signup-name"
                      type="text"
                      required
                      value={signUpFullName}
                      onChange={(e) => setSignUpFullName(e.target.value)}
                      placeholder="e.g. Vikram Sharma"
                      className="w-full bg-[#142034]/70 border border-[#3e4949] focus:border-[#76d6d5] rounded-lg py-2.5 pl-10 pr-4 text-sm text-[#d7e2ff] placeholder-[#879392] focus:outline-none focus:ring-1 focus:ring-[#76d6d5] transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#bdc9c8] mb-1.5" htmlFor="signup-email">
                    Email Address
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#879392] text-lg">
                      mail
                    </span>
                    <input
                      id="signup-email"
                      type="email"
                      required
                      value={signUpEmail}
                      onChange={(e) => setSignUpEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full bg-[#142034]/70 border border-[#3e4949] focus:border-[#76d6d5] rounded-lg py-2.5 pl-10 pr-4 text-sm text-[#d7e2ff] placeholder-[#879392] focus:outline-none focus:ring-1 focus:ring-[#76d6d5] transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#bdc9c8] mb-1.5" htmlFor="signup-password">
                    Password
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#879392] text-lg">
                      lock
                    </span>
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={signUpPassword}
                      onChange={(e) => setSignUpPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full bg-[#142034]/70 border border-[#3e4949] focus:border-[#76d6d5] rounded-lg py-2.5 pl-10 pr-10 text-sm text-[#d7e2ff] placeholder-[#879392] focus:outline-none focus:ring-1 focus:ring-[#76d6d5] transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#879392] hover:text-[#d7e2ff] transition-colors"
                    >
                      <span className="material-symbols-outlined text-base">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#bdc9c8] mb-1.5" htmlFor="signup-confirm-password">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#879392] text-lg">
                      lock_reset
                    </span>
                    <input
                      id="signup-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={signUpConfirmPassword}
                      onChange={(e) => setSignUpConfirmPassword(e.target.value)}
                      placeholder="Repeat your password"
                      className="w-full bg-[#142034]/70 border border-[#3e4949] focus:border-[#76d6d5] rounded-lg py-2.5 pl-10 pr-4 text-sm text-[#d7e2ff] placeholder-[#879392] focus:outline-none focus:ring-1 focus:ring-[#76d6d5] transition-all"
                    />
                  </div>
                </div>

                <div className="pt-1">
                  <label className="flex items-start gap-2 cursor-pointer text-xs text-[#bdc9c8]">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      className="w-4 h-4 mt-0.5 rounded border-[#3e4949] bg-transparent text-[#008080] focus:ring-0"
                    />
                    <span>
                      I agree to GoalWiser's algorithmic AI risk-profiling terms and confidentiality standards.
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-3 py-3 rounded-xl bg-gradient-to-r from-[#76d6d5] to-[#008080] text-[#003737] font-bold text-xs uppercase tracking-widest hover:shadow-[0_0_20px_rgba(118,214,213,0.4)] hover:opacity-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-[#003737] border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Create Account</span>
                      <span className="material-symbols-outlined text-sm">arrow_forward</span>
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Social OAuth Options */}
            <div className="mt-6 relative z-10">
              <div className="relative flex items-center justify-center">
                <div className="w-full border-t border-[#3e4949]/50" />
                <span className="px-3 bg-[#1b263b] text-[#879392] text-xs uppercase tracking-wider absolute">
                  Or continue with
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => alert('Google OAuth sign-in will be enabled with your Google Cloud Client ID.')}
                  className="bg-[#142034]/60 hover:bg-[#1f2a3f] transition-all flex items-center justify-center py-2.5 px-3 rounded-xl border border-[#3e4949]/50 text-xs font-medium text-[#d7e2ff] gap-2 hover:border-[#76d6d5]/40"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#EA4335"
                      d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.9C6.2 7.3 8.9 5 12 5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.3 14.7c-.2-.7-.4-1.5-.4-2.3 0-.8.2-1.6.4-2.3L1.6 7.2C.6 9.2 0 11.5 0 14s.6 4.8 1.6 6.8l3.7-2.9z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.3-6.7-5.3L1.6 16c1.9 3.8 5.8 7 10.4 7z"
                    />
                  </svg>
                  <span>Google</span>
                </button>

                <button
                  type="button"
                  onClick={() => alert('Apple OAuth sign-in will be enabled with your Apple Developer ID.')}
                  className="bg-[#142034]/60 hover:bg-[#1f2a3f] transition-all flex items-center justify-center py-2.5 px-3 rounded-xl border border-[#3e4949]/50 text-xs font-medium text-[#d7e2ff] gap-2 hover:border-[#76d6d5]/40"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.86c.66-.8 1.11-1.92.99-3.04-.96.04-2.12.64-2.8 1.44-.6.69-1.12 1.83-1 2.94 1.07.08 2.15-.55 2.81-1.34z" />
                  </svg>
                  <span>Apple</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default AuthPage;
