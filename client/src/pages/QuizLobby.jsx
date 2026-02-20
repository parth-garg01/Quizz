import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

const QuizLobby = () => {
    const { quizCode } = useParams();
    const { socket } = useSocket();
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    const [quiz, setQuiz] = useState(null);
    const [participants, setParticipants] = useState([]);
    const [participantCount, setParticipantCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isAdmin, setIsAdmin] = useState(false);
    const [username, setUsername] = useState('');

    useEffect(() => {
        const init = async () => {
            try {
                // Get quiz info
                const { quiz: quizData } = await api.getQuiz(quizCode);
                setQuiz(quizData);
                setIsAdmin(quizData.adminId === currentUser?.uid);

                // Get username
                const { user } = await api.getMe();
                setUsername(user.username || user.displayName);

                // Join socket room
                if (socket) {
                    socket.emit('quiz:join', {
                        quizCode,
                        userId: currentUser?.uid,
                        username: user.username || user.displayName
                    });
                }

                setLoading(false);
            } catch (err) {
                console.error('Lobby error:', err);
                navigate('/dashboard');
            }
        };

        init();
    }, [quizCode, socket, currentUser, navigate]);

    useEffect(() => {
        if (!socket) return;

        socket.on('quiz:participantJoined', ({ participantCount: count, participants: p }) => {
            setParticipantCount(count);
            setParticipants(p);
        });

        socket.on('quiz:participantLeft', ({ participantCount: count, participants: p }) => {
            setParticipantCount(count);
            setParticipants(p);
        });

        socket.on('quiz:started', () => {
            if (isAdmin) {
                navigate(`/quiz/${quizCode}/admin`);
            } else {
                navigate(`/quiz/${quizCode}/play`);
            }
        });

        return () => {
            socket.off('quiz:participantJoined');
            socket.off('quiz:participantLeft');
            socket.off('quiz:started');
        };
    }, [socket, quizCode, isAdmin, navigate]);

    const handleStartQuiz = () => {
        if (socket && isAdmin) {
            socket.emit('quiz:start', { quizCode });
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-grid">
                <div className="bg-radial-glow" />
                <div className="spinner" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-grid relative flex flex-col">
            <div className="bg-radial-glow" />

            {/* Header */}
            <header className="relative z-10 border-b border-dark-700/50">
                <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="text-dark-300 hover:text-dark-100 transition-colors flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
                        </svg>
                        Leave
                    </button>
                    <div className="text-center">
                        <h1 className="text-lg font-bold gradient-text" style={{ fontFamily: 'var(--font-display)' }}>
                            {quiz?.quizName}
                        </h1>
                    </div>
                    <div className="w-16" />
                </div>
            </header>

            {/* Main */}
            <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-12 max-w-4xl mx-auto w-full">
                {/* Quiz Code Display */}
                <div className="glass-card p-8 text-center mb-8 animate-scale-in w-full max-w-md">
                    <p className="text-dark-400 text-sm mb-2 uppercase tracking-wider">Quiz Code</p>
                    <div className="text-5xl font-black tracking-[0.3em] gradient-text mb-3" style={{ fontFamily: 'var(--font-display)' }}>
                        {quizCode}
                    </div>
                    <p className="text-dark-500 text-xs">Share this code with participants</p>
                </div>

                {/* Waiting Animation */}
                <div className="text-center mb-8 animate-fade-in-up">
                    <div className="flex items-center justify-center gap-2 mb-3">
                        <div className="w-2 h-2 rounded-full bg-accent-400 animate-bounce" style={{ animationDelay: '0s' }} />
                        <div className="w-2 h-2 rounded-full bg-neon-blue animate-bounce" style={{ animationDelay: '0.15s' }} />
                        <div className="w-2 h-2 rounded-full bg-neon-cyan animate-bounce" style={{ animationDelay: '0.3s' }} />
                    </div>
                    <h2 className="text-2xl font-bold text-dark-100 mb-1" style={{ fontFamily: 'var(--font-display)' }}>
                        Waiting for players...
                    </h2>
                    <p className="text-dark-400">The quiz will begin when the host starts it</p>
                </div>

                {/* Participant Count */}
                <div className="glass-card p-6 w-full max-w-md mb-8 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <svg className="w-5 h-5 text-neon-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
                            </svg>
                            <span className="text-dark-200 font-medium">Players Joined</span>
                        </div>
                        <span className="text-2xl font-bold text-neon-green" style={{ fontFamily: 'var(--font-display)' }}>
                            {participantCount}
                        </span>
                    </div>

                    {/* Participant List */}
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                        {participants.map((name, i) => (
                            <div
                                key={i}
                                className="flex items-center gap-3 px-3 py-2 rounded-lg bg-dark-800/50 animate-slide-right"
                                style={{ animationDelay: `${i * 0.05}s` }}
                            >
                                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-accent-500 to-neon-cyan flex items-center justify-center text-white text-xs font-bold">
                                    {name[0]?.toUpperCase()}
                                </div>
                                <span className="text-dark-200 text-sm">{name}</span>
                                {name === username && (
                                    <span className="ml-auto text-xs text-accent-400 bg-accent-500/10 px-2 py-0.5 rounded-full">You</span>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Admin Controls */}
                {isAdmin && (
                    <div className="w-full max-w-md animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                        <button
                            id="start-quiz-btn"
                            onClick={handleStartQuiz}
                            disabled={participantCount < 1}
                            className="btn-success w-full py-4 text-lg animate-pulse-glow"
                        >
                            <span className="flex items-center justify-center gap-2">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
                                </svg>
                                Start Quiz
                            </span>
                        </button>
                        <p className="text-center text-dark-500 text-xs mt-2">
                            {participantCount < 1 ? 'Waiting for at least 1 player...' : `${participantCount} player(s) ready`}
                        </p>
                    </div>
                )}
            </main>
        </div>
    );
};

export default QuizLobby;
