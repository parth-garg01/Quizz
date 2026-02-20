import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api';

const UsernameSetup = () => {
    const [username, setUsername] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const isValid = /^[a-zA-Z0-9_]{3,20}$/.test(username);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isValid) return;

        try {
            setLoading(true);
            setError('');
            await api.setUsername(username);
            navigate('/dashboard');
        } catch (err) {
            setError(err.message);
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-grid relative">
            <div className="bg-radial-glow" />

            <div className="glass-card p-10 w-full max-w-md relative z-10 animate-scale-in">
                {/* Icon */}
                <div className="flex justify-center mb-6">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-accent-500 to-neon-blue flex items-center justify-center animate-float">
                        <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
                        </svg>
                    </div>
                </div>

                <h1 className="text-3xl font-bold text-center mb-2" style={{ fontFamily: 'var(--font-display)' }}>
                    <span className="gradient-text">Choose Your Username</span>
                </h1>
                <p className="text-center text-dark-300 mb-8 text-sm">
                    This will be your identity in quizzes. Choose wisely!
                </p>

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-dark-400 text-lg">@</span>
                            <input
                                id="username-input"
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                                placeholder="your_username"
                                maxLength={20}
                                className="input-field pl-10"
                                autoFocus
                            />
                        </div>

                        {/* Validation indicators */}
                        <div className="mt-3 space-y-1.5">
                            <div className={`flex items-center gap-2 text-xs transition-colors ${username.length >= 3 ? 'text-neon-green' : 'text-dark-400'}`}>
                                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                    {username.length >= 3 ? (
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    ) : (
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                                    )}
                                </svg>
                                <span>3–20 characters ({username.length}/20)</span>
                            </div>
                            <div className={`flex items-center gap-2 text-xs transition-colors ${isValid || username.length === 0 ? (isValid ? 'text-neon-green' : 'text-dark-400') : 'text-neon-red'}`}>
                                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                    {isValid ? (
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    ) : (
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                                    )}
                                </svg>
                                <span>Letters, numbers, and underscores only</span>
                            </div>
                        </div>
                    </div>

                    {error && (
                        <div className="bg-neon-red/10 border border-neon-red/30 text-neon-red px-4 py-3 rounded-xl text-sm animate-fade-in">
                            {error}
                        </div>
                    )}

                    <button
                        id="submit-username-btn"
                        type="submit"
                        disabled={!isValid || loading}
                        className="btn-primary w-full text-base py-3.5"
                    >
                        {loading ? (
                            <span className="flex items-center justify-center gap-2">
                                <span className="spinner !w-5 !h-5 !border-2" />
                                Setting up...
                            </span>
                        ) : (
                            'Continue →'
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default UsernameSetup;
