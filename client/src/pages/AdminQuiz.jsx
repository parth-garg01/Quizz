import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

const AdminQuiz = () => {
    const { quizCode } = useParams();
    const { socket } = useSocket();
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    const [quiz, setQuiz] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(-1);
    const [timeRemaining, setTimeRemaining] = useState(0);
    const [totalTime, setTotalTime] = useState(0);
    const [responseCount, setResponseCount] = useState(0);
    const [totalParticipants, setTotalParticipants] = useState(0);
    const [leaderboard, setLeaderboard] = useState([]);
    const [status, setStatus] = useState('waiting');
    const [quizEnded, setQuizEnded] = useState(false);
    const [finalLeaderboard, setFinalLeaderboard] = useState([]);
    const [loading, setLoading] = useState(true);
    const [participants, setParticipants] = useState([]);

    useEffect(() => {
        const init = async () => {
            try {
                const { quiz: quizData } = await api.getQuiz(quizCode);
                setQuiz(quizData);
                setStatus(quizData.status);

                if (quizData.adminId !== currentUser?.uid) {
                    navigate(`/quiz/${quizCode}/play`);
                    return;
                }

                const { questions: questionsData } = await api.getQuizQuestions(quizCode);
                setQuestions(questionsData);

                // Get username and join socket
                const { user } = await api.getMe();
                if (socket) {
                    socket.emit('quiz:join', {
                        quizCode,
                        userId: currentUser?.uid,
                        username: user.username || 'Admin'
                    });
                }

                setLoading(false);
            } catch (err) {
                console.error('Admin init error:', err);
                navigate('/dashboard');
            }
        };
        init();
    }, [quizCode, socket, currentUser, navigate]);

    useEffect(() => {
        if (!socket) return;

        socket.on('quiz:participantJoined', ({ participantCount, participants: p }) => {
            setTotalParticipants(participantCount);
            setParticipants(p);
        });

        socket.on('quiz:participantLeft', ({ participantCount, participants: p }) => {
            setTotalParticipants(participantCount);
            setParticipants(p);
        });

        socket.on('question:receive', (data) => {
            setCurrentQuestionIndex(data.index);
            setTimeRemaining(data.timeLimit);
            setTotalTime(data.timeLimit);
            setResponseCount(0);
            setStatus('live');
        });

        socket.on('timer:tick', ({ timeRemaining: remaining }) => {
            setTimeRemaining(remaining);
        });

        socket.on('quiz:responseCount', ({ count, totalParticipants: total }) => {
            setResponseCount(count);
            setTotalParticipants(total);
        });

        socket.on('leaderboard:update', ({ leaderboard: lb }) => {
            setLeaderboard(lb);
        });

        socket.on('quiz:paused', () => setStatus('paused'));
        socket.on('quiz:resumed', () => setStatus('live'));

        socket.on('quiz:ended', ({ leaderboard: lb }) => {
            setQuizEnded(true);
            setFinalLeaderboard(lb);
            setStatus('ended');
        });

        return () => {
            socket.off('quiz:participantJoined');
            socket.off('quiz:participantLeft');
            socket.off('question:receive');
            socket.off('timer:tick');
            socket.off('quiz:responseCount');
            socket.off('leaderboard:update');
            socket.off('quiz:paused');
            socket.off('quiz:resumed');
            socket.off('quiz:ended');
        };
    }, [socket]);

    const handleStart = () => {
        socket?.emit('quiz:start', { quizCode });
    };

    const handleNextQuestion = () => {
        socket?.emit('quiz:nextQuestion', { quizCode });
    };

    const handlePause = () => {
        socket?.emit('quiz:pause', { quizCode });
    };

    const handleResume = () => {
        socket?.emit('quiz:resume', { quizCode });
    };

    const handleEnd = () => {
        if (window.confirm('Are you sure you want to end the quiz?')) {
            socket?.emit('quiz:end', { quizCode });
        }
    };

    const timerPercent = totalTime > 0 ? (timeRemaining / totalTime) * 100 : 0;
    const timerColor = timeRemaining <= 5 ? 'text-neon-red' : timeRemaining <= 10 ? 'text-neon-orange' : 'text-neon-green';

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-grid">
                <div className="bg-radial-glow" />
                <div className="spinner" />
            </div>
        );
    }

    // Final Results Screen
    if (quizEnded) {
        return (
            <div className="min-h-screen bg-grid relative">
                <div className="bg-radial-glow" />
                <div className="relative z-10 max-w-3xl mx-auto px-6 py-12">
                    <div className="text-center mb-8 animate-scale-in">
                        <div className="text-6xl mb-4">🎉</div>
                        <h1 className="text-3xl font-black gradient-text mb-2" style={{ fontFamily: 'var(--font-display)' }}>
                            Quiz Complete!
                        </h1>
                        <p className="text-dark-400">{quiz?.quizName} • {questions.length} questions</p>
                    </div>

                    {/* Final Leaderboard */}
                    <div className="glass-card p-6 mb-6 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                        <h2 className="text-xl font-bold text-dark-100 mb-4" style={{ fontFamily: 'var(--font-display)' }}>
                            🏆 Final Rankings
                        </h2>
                        <div className="space-y-2 stagger-children">
                            {finalLeaderboard.map((entry, i) => (
                                <div
                                    key={entry.userId}
                                    className={`flex items-center gap-4 px-4 py-3 rounded-xl border transition-all ${i === 0 ? 'leaderboard-gold' : i === 1 ? 'leaderboard-silver' : i === 2 ? 'leaderboard-bronze' : 'bg-dark-800/30 border-dark-700/30'
                                        }`}
                                >
                                    <span className="text-2xl font-bold w-10 text-center" style={{ fontFamily: 'var(--font-display)' }}>
                                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                                    </span>
                                    <div className="flex-1">
                                        <span className="text-dark-100 font-semibold">{entry.username}</span>
                                        <span className="text-dark-400 text-xs block">
                                            {entry.correctAnswers}/{entry.questionsAnswered} correct • Avg {entry.avgTime}s
                                        </span>
                                    </div>
                                    <span className="text-2xl font-bold text-accent-400" style={{ fontFamily: 'var(--font-display)' }}>
                                        {entry.score}
                                    </span>
                                </div>
                            ))}
                            {finalLeaderboard.length === 0 && (
                                <p className="text-dark-400 text-center py-8">No responses yet</p>
                            )}
                        </div>
                    </div>

                    <button
                        onClick={() => navigate('/dashboard')}
                        className="btn-primary w-full py-3"
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    const currentQ = currentQuestionIndex >= 0 ? questions[currentQuestionIndex] : null;

    return (
        <div className="min-h-screen bg-grid relative">
            <div className="bg-radial-glow" />

            {/* Timer Bar */}
            {status === 'live' && (
                <div className="relative z-10 h-2 bg-dark-800">
                    <div
                        className={`h-full transition-all duration-1000 ease-linear ${timeRemaining <= 5 ? 'bg-neon-red' : timeRemaining <= 10 ? 'bg-neon-orange' : 'bg-neon-green'
                            }`}
                        style={{ width: `${timerPercent}%` }}
                    />
                </div>
            )}

            {/* Header */}
            <header className="relative z-10 border-b border-dark-700/50">
                <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
                    <div>
                        <h1 className="text-lg font-bold gradient-text" style={{ fontFamily: 'var(--font-display)' }}>
                            {quiz?.quizName}
                        </h1>
                        <div className="flex items-center gap-4 text-sm text-dark-400 mt-1">
                            <span>Code: <span className="text-accent-400 font-mono">{quizCode}</span></span>
                            <span>•</span>
                            <span>{totalParticipants} player(s)</span>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {status === 'live' && (
                            <div className={`text-3xl font-black ${timerColor} ${timeRemaining <= 5 ? 'animate-countdown' : ''}`} style={{ fontFamily: 'var(--font-display)' }}>
                                {timeRemaining}s
                            </div>
                        )}
                        <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${status === 'live' ? 'bg-neon-green/10 text-neon-green border border-neon-green/30' :
                                status === 'paused' ? 'bg-neon-orange/10 text-neon-orange border border-neon-orange/30' :
                                    'bg-dark-700 text-dark-300 border border-dark-600'
                            }`}>
                            {status}
                        </div>
                    </div>
                </div>
            </header>

            <main className="relative z-10 max-w-6xl mx-auto px-6 py-8">
                <div className="grid lg:grid-cols-3 gap-6">
                    {/* Main Content - 2 cols */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Current Question */}
                        {currentQ ? (
                            <div className="glass-card p-6 animate-fade-in-up">
                                <div className="flex items-center justify-between mb-4">
                                    <span className="text-sm text-dark-400">
                                        Question {currentQuestionIndex + 1} of {questions.length}
                                    </span>
                                    <span className="text-sm text-accent-400">
                                        {responseCount}/{totalParticipants} answered
                                    </span>
                                </div>

                                <h2 className="text-2xl font-bold text-dark-100 mb-6" style={{ fontFamily: 'var(--font-display)' }}>
                                    {currentQ.questionText}
                                </h2>

                                <div className="grid md:grid-cols-2 gap-3">
                                    {currentQ.options.map((option, i) => (
                                        <div
                                            key={i}
                                            className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${i === currentQ.correctOption
                                                    ? 'bg-neon-green/10 border-neon-green/30'
                                                    : 'bg-dark-800/30 border-dark-700/30'
                                                }`}
                                        >
                                            <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${i === currentQ.correctOption ? 'bg-neon-green text-dark-950' : 'bg-dark-700 text-dark-300'
                                                }`}>
                                                {['A', 'B', 'C', 'D'][i]}
                                            </span>
                                            <span className="text-dark-200 text-sm">{option}</span>
                                            {i === currentQ.correctOption && (
                                                <svg className="w-4 h-4 text-neon-green ml-auto" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                </svg>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                {/* Response Progress */}
                                <div className="mt-4 bg-dark-800/50 rounded-full h-2 overflow-hidden">
                                    <div
                                        className="h-full bg-accent-500 transition-all duration-500"
                                        style={{ width: `${totalParticipants > 0 ? (responseCount / totalParticipants) * 100 : 0}%` }}
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="glass-card p-12 text-center animate-scale-in">
                                <div className="text-5xl mb-4">🎯</div>
                                <h2 className="text-2xl font-bold text-dark-100 mb-2" style={{ fontFamily: 'var(--font-display)' }}>
                                    Ready to Start
                                </h2>
                                <p className="text-dark-400 mb-6">
                                    {questions.length} questions prepared. {totalParticipants} player(s) in the lobby.
                                </p>
                                <button
                                    id="start-quiz-admin-btn"
                                    onClick={handleStart}
                                    className="btn-success py-4 px-12 text-lg animate-pulse-glow"
                                >
                                    <span className="flex items-center justify-center gap-2">
                                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
                                        </svg>
                                        Start Quiz
                                    </span>
                                </button>
                            </div>
                        )}

                        {/* Admin Controls */}
                        {status !== 'waiting' && !quizEnded && (
                            <div className="glass-card p-4 animate-fade-in-up">
                                <div className="flex items-center gap-3 flex-wrap">
                                    {status === 'live' && (
                                        <button onClick={handlePause} className="btn-secondary flex items-center gap-2">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25v13.5m-7.5-13.5v13.5" />
                                            </svg>
                                            Pause
                                        </button>
                                    )}
                                    {status === 'paused' && (
                                        <button onClick={handleResume} className="btn-success flex items-center gap-2">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
                                            </svg>
                                            Resume
                                        </button>
                                    )}

                                    <button
                                        id="next-question-btn"
                                        onClick={handleNextQuestion}
                                        className="btn-primary flex items-center gap-2"
                                        disabled={currentQuestionIndex >= questions.length - 1}
                                    >
                                        Next Question
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                                        </svg>
                                    </button>

                                    <button onClick={handleEnd} className="btn-danger flex items-center gap-2 ml-auto">
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 7.5A2.25 2.25 0 0 1 7.5 5.25h9a2.25 2.25 0 0 1 2.25 2.25v9a2.25 2.25 0 0 1-2.25 2.25h-9a2.25 2.25 0 0 1-2.25-2.25v-9Z" />
                                        </svg>
                                        End Quiz
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Sidebar - Leaderboard */}
                    <div className="space-y-6">
                        {/* Live Leaderboard */}
                        <div className="glass-card p-5 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                            <h3 className="text-base font-bold text-dark-100 mb-4 flex items-center gap-2" style={{ fontFamily: 'var(--font-display)' }}>
                                <span>🏅</span> Live Leaderboard
                            </h3>
                            <div className="space-y-2">
                                {leaderboard.slice(0, 10).map((entry, i) => (
                                    <div
                                        key={entry.userId}
                                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm leaderboard-row ${i === 0 ? 'leaderboard-gold border' : i === 1 ? 'leaderboard-silver border' : i === 2 ? 'leaderboard-bronze border' : 'bg-dark-800/30'
                                            }`}
                                    >
                                        <span className="font-bold w-6 text-center text-dark-400" style={{ fontFamily: 'var(--font-display)' }}>
                                            {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}
                                        </span>
                                        <span className="flex-1 text-dark-200 truncate">{entry.username}</span>
                                        <span className="text-accent-400 font-bold">{entry.score}</span>
                                    </div>
                                ))}
                                {leaderboard.length === 0 && (
                                    <p className="text-dark-500 text-sm text-center py-4">No scores yet</p>
                                )}
                            </div>
                        </div>

                        {/* Players List */}
                        <div className="glass-card p-5 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                            <h3 className="text-base font-bold text-dark-100 mb-3 flex items-center gap-2" style={{ fontFamily: 'var(--font-display)' }}>
                                <span>👥</span> Players ({totalParticipants})
                            </h3>
                            <div className="space-y-1.5 max-h-40 overflow-y-auto">
                                {participants.map((name, i) => (
                                    <div key={i} className="flex items-center gap-2 text-sm text-dark-300">
                                        <div className="w-1.5 h-1.5 rounded-full bg-neon-green" />
                                        {name}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Question Overview */}
                        <div className="glass-card p-5 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
                            <h3 className="text-base font-bold text-dark-100 mb-3" style={{ fontFamily: 'var(--font-display)' }}>
                                📋 Questions
                            </h3>
                            <div className="space-y-1.5">
                                {questions.map((q, i) => (
                                    <div
                                        key={i}
                                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm ${i === currentQuestionIndex
                                                ? 'bg-accent-500/15 text-accent-400'
                                                : i < currentQuestionIndex
                                                    ? 'text-neon-green/60'
                                                    : 'text-dark-500'
                                            }`}
                                    >
                                        <span className="w-5 text-center text-xs font-bold">
                                            {i < currentQuestionIndex ? '✓' : i === currentQuestionIndex ? '▶' : `${i + 1}`}
                                        </span>
                                        <span className="flex-1 truncate">{q.questionText}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default AdminQuiz;
