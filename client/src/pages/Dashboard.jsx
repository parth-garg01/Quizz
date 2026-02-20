import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

const Dashboard = () => {
    const { currentUser, logout } = useAuth();
    const navigate = useNavigate();
    const [userData, setUserData] = useState(null);
    const [quizCode, setQuizCode] = useState('');
    const [joinError, setJoinError] = useState('');
    const [joinLoading, setJoinLoading] = useState(false);
    const [showMenu, setShowMenu] = useState(false);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const data = await api.getMe();
                setUserData(data.user);
                // If no username, redirect to setup
                if (!data.user.username) {
                    navigate('/setup-username');
                }
            } catch (err) {
                console.error('Failed to fetch user:', err);
            }
        };
        fetchUser();
    }, [navigate]);

    const handleJoinQuiz = async (e) => {
        e.preventDefault();
        if (!quizCode || quizCode.length !== 6) {
            setJoinError('Please enter a valid 6-digit code');
            return;
        }

        try {
            setJoinLoading(true);
            setJoinError('');
            await api.joinQuiz(quizCode);
            navigate(`/quiz/${quizCode}/lobby`);
        } catch (err) {
            setJoinError(err.message);
            setJoinLoading(false);
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-grid relative">
            <div className="bg-radial-glow" />

            {/* Navbar */}
            <nav className="relative z-10 border-b border-dark-700/50">
                <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-accent-500 to-neon-blue flex items-center justify-center">
                            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 5.25h.008v.008H12v-.008Z" />
                            </svg>
                        </div>
                        <h1 className="text-xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
                            <span className="gradient-text">QuizArena</span>
                        </h1>
                    </div>

                    {/* User Menu */}
                    <div className="relative">
                        <button
                            id="user-menu-btn"
                            onClick={() => setShowMenu(!showMenu)}
                            className="flex items-center gap-3 glass-card px-4 py-2 cursor-pointer hover:border-accent-500/30 transition-all"
                            style={{ borderRadius: '12px' }}
                        >
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent-500 to-neon-cyan flex items-center justify-center text-white text-sm font-bold">
                                {(userData?.username || currentUser?.email || '?')[0].toUpperCase()}
                            </div>
                            <span className="text-dark-200 text-sm hidden sm:block">
                                {userData?.username || currentUser?.email?.split('@')[0]}
                            </span>
                            <svg className="w-4 h-4 text-dark-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                            </svg>
                        </button>

                        {showMenu && (
                            <div className="absolute right-0 mt-2 w-48 glass-card py-2 animate-fade-in z-50" style={{ borderRadius: '12px' }}>
                                <div className="px-4 py-2 border-b border-dark-700/50">
                                    <p className="text-xs text-dark-400">Signed in as</p>
                                    <p className="text-sm text-dark-200 truncate">{currentUser?.email}</p>
                                </div>
                                <button
                                    id="logout-btn"
                                    onClick={handleLogout}
                                    className="w-full text-left px-4 py-2.5 text-sm text-neon-red hover:bg-dark-800/50 transition-colors flex items-center gap-2"
                                >
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75" />
                                    </svg>
                                    Sign Out
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <main className="relative z-10 max-w-6xl mx-auto px-6 py-12">
                {/* Welcome Section */}
                <div className="mb-12 animate-fade-in-up">
                    <h2 className="text-4xl font-bold mb-3" style={{ fontFamily: 'var(--font-display)' }}>
                        Welcome back, <span className="gradient-text">{userData?.username || 'Quizzer'}</span>! 👋
                    </h2>
                    <p className="text-dark-300 text-lg">Ready to test your knowledge? Join a quiz or create your own.</p>
                </div>

                {/* Action Cards Grid */}
                <div className="grid md:grid-cols-2 gap-8 stagger-children">
                    {/* Join Quiz Card */}
                    <div className="glass-card p-8" style={{ animationDelay: '0.1s' }}>
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-12 h-12 rounded-xl bg-neon-blue/10 flex items-center justify-center">
                                <svg className="w-6 h-6 text-neon-blue" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.042 21.672 13.684 16.6m0 0-2.51 2.225.569-9.47 5.227 7.917-3.286-.672Zm-7.518-.267A8.25 8.25 0 1 1 20.25 10.5M8.288 14.212A5.25 5.25 0 1 1 17.25 10.5" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-dark-100" style={{ fontFamily: 'var(--font-display)' }}>Join a Quiz</h3>
                                <p className="text-dark-400 text-sm">Enter the 6-digit code to join</p>
                            </div>
                        </div>

                        <form onSubmit={handleJoinQuiz} className="space-y-4">
                            <div className="flex gap-3">
                                <input
                                    id="quiz-code-input"
                                    type="text"
                                    value={quizCode}
                                    onChange={(e) => {
                                        setQuizCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                                        setJoinError('');
                                    }}
                                    placeholder="Enter 6-digit code"
                                    maxLength={6}
                                    className="input-field text-center text-2xl tracking-[0.5em] font-mono"
                                    style={{ letterSpacing: '0.3em' }}
                                />
                            </div>

                            {joinError && (
                                <p className="text-neon-red text-sm animate-fade-in">{joinError}</p>
                            )}

                            <button
                                id="join-quiz-btn"
                                type="submit"
                                disabled={quizCode.length !== 6 || joinLoading}
                                className="btn-primary w-full"
                            >
                                {joinLoading ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <span className="spinner !w-5 !h-5 !border-2" />
                                        Joining...
                                    </span>
                                ) : (
                                    <span className="flex items-center justify-center gap-2">
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                                        </svg>
                                        Join Quiz
                                    </span>
                                )}
                            </button>
                        </form>
                    </div>

                    {/* Create Quiz Card */}
                    <div className="glass-card-hover p-8 cursor-pointer group" onClick={() => navigate('/create-quiz')} style={{ animationDelay: '0.2s' }}>
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-12 h-12 rounded-xl bg-accent-500/10 flex items-center justify-center group-hover:bg-accent-500/20 transition-colors">
                                <svg className="w-6 h-6 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-dark-100" style={{ fontFamily: 'var(--font-display)' }}>Create a Quiz</h3>
                                <p className="text-dark-400 text-sm">Build and host your own quiz</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center gap-3 text-dark-300 text-sm">
                                <svg className="w-5 h-5 text-neon-green" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                                Add multiple questions with options
                            </div>
                            <div className="flex items-center gap-3 text-dark-300 text-sm">
                                <svg className="w-5 h-5 text-neon-green" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                                Set custom timers per question
                            </div>
                            <div className="flex items-center gap-3 text-dark-300 text-sm">
                                <svg className="w-5 h-5 text-neon-green" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                                Real-time leaderboard tracking
                            </div>
                            <div className="flex items-center gap-3 text-dark-300 text-sm">
                                <svg className="w-5 h-5 text-neon-green" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                                Share 6-digit code with participants
                            </div>

                            <div className="btn-secondary w-full text-center group-hover:bg-accent-500/20 mt-2">
                                Create New Quiz →
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick Stats */}
                <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4 stagger-children">
                    <div className="glass-card p-5 text-center">
                        <div className="text-3xl font-bold gradient-text" style={{ fontFamily: 'var(--font-display)' }}>∞</div>
                        <div className="text-dark-400 text-xs mt-1">Quizzes Available</div>
                    </div>
                    <div className="glass-card p-5 text-center">
                        <div className="text-3xl font-bold text-neon-blue" style={{ fontFamily: 'var(--font-display)' }}>⚡</div>
                        <div className="text-dark-400 text-xs mt-1">Real-Time</div>
                    </div>
                    <div className="glass-card p-5 text-center">
                        <div className="text-3xl font-bold text-neon-green" style={{ fontFamily: 'var(--font-display)' }}>🏆</div>
                        <div className="text-dark-400 text-xs mt-1">Live Leaderboard</div>
                    </div>
                    <div className="glass-card p-5 text-center">
                        <div className="text-3xl font-bold text-neon-orange" style={{ fontFamily: 'var(--font-display)' }}>🎯</div>
                        <div className="text-dark-400 text-xs mt-1">Score & Compete</div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Dashboard;
