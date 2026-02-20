import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api';

const Login = () => {
    const { loginWithGoogle, error } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        try {
            setLoading(true);
            await loginWithGoogle();

            // Verify with backend and check username
            try {
                const data = await api.verifyUser();
                if (data.hasUsername) {
                    navigate('/dashboard');
                } else {
                    navigate('/setup-username');
                }
            } catch {
                // If backend verification fails, still go to dashboard
                navigate('/dashboard');
            }
        } catch (err) {
            console.error("Login Error:", err);
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-grid relative overflow-hidden">
            <div className="bg-radial-glow" />

            {/* Floating Decorative Elements */}
            <div className="absolute top-20 left-10 w-72 h-72 bg-accent-500/5 rounded-full blur-3xl animate-float" />
            <div className="absolute bottom-20 right-10 w-96 h-96 bg-neon-blue/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '1.5s' }} />

            <div className="relative z-10 w-full max-w-md px-6">
                {/* Logo / Brand */}
                <div className="text-center mb-10 animate-fade-in-up">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-accent-500 to-neon-blue mb-6 animate-float shadow-lg shadow-accent-500/20">
                        <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 5.25h.008v.008H12v-.008Z" />
                        </svg>
                    </div>
                    <h1 className="text-4xl font-black mb-3" style={{ fontFamily: 'var(--font-display)' }}>
                        <span className="gradient-text">QuizArena</span>
                    </h1>
                    <p className="text-dark-300 text-base">
                        Real-time quizzes for workshops & events
                    </p>
                </div>

                {/* Login Card */}
                <div className="glass-card p-8 animate-fade-in-up" style={{ animationDelay: '0.15s' }}>
                    <h2 className="text-xl font-semibold text-dark-100 text-center mb-2" style={{ fontFamily: 'var(--font-display)' }}>
                        Welcome! 👋
                    </h2>
                    <p className="text-center text-dark-400 text-sm mb-8">
                        Sign in with your Google account to continue
                    </p>

                    {error && (
                        <div className="bg-neon-red/10 border border-neon-red/30 text-neon-red px-4 py-3 rounded-xl text-sm mb-6 animate-fade-in" role="alert">
                            <span>{error}</span>
                        </div>
                    )}

                    <button
                        id="google-login-btn"
                        onClick={handleLogin}
                        disabled={loading}
                        className={`w-full flex items-center justify-center gap-3 py-4 px-6 rounded-xl font-semibold text-base transition-all duration-300 ${loading
                                ? 'bg-dark-700 text-dark-400 cursor-not-allowed'
                                : 'bg-white text-gray-800 hover:bg-gray-50 hover:shadow-lg hover:shadow-white/10 hover:-translate-y-0.5 active:translate-y-0'
                            }`}
                    >
                        {loading ? (
                            <>
                                <span className="spinner !w-5 !h-5 !border-2 !border-dark-400 !border-t-accent-500" />
                                Signing in...
                            </>
                        ) : (
                            <>
                                <svg className="w-5 h-5" viewBox="0 0 24 24">
                                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                                </svg>
                                Sign in with Google
                            </>
                        )}
                    </button>

                    <div className="mt-6 text-center">
                        <p className="text-dark-500 text-xs">
                            By signing in, you agree to participate in real-time quizzes
                        </p>
                    </div>
                </div>

                {/* Features */}
                <div className="mt-8 grid grid-cols-3 gap-4 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                    <div className="text-center">
                        <div className="text-2xl mb-1">⚡</div>
                        <p className="text-dark-500 text-xs">Real-Time</p>
                    </div>
                    <div className="text-center">
                        <div className="text-2xl mb-1">🏆</div>
                        <p className="text-dark-500 text-xs">Leaderboards</p>
                    </div>
                    <div className="text-center">
                        <div className="text-2xl mb-1">🎯</div>
                        <p className="text-dark-500 text-xs">Compete</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
