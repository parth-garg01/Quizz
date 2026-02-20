import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';

const QuizPlay = () => {
    const { quizCode } = useParams();
    const { socket } = useSocket();
    const navigate = useNavigate();

    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [selectedOption, setSelectedOption] = useState(null);
    const [submitted, setSubmitted] = useState(false);
    const [timeRemaining, setTimeRemaining] = useState(0);
    const [totalTime, setTotalTime] = useState(0);
    const [questionStartTime, setQuestionStartTime] = useState(null);
    const [result, setResult] = useState(null);
    const [paused, setPaused] = useState(false);
    const [showResult, setShowResult] = useState(false);
    const [leaderboard, setLeaderboard] = useState([]);
    const [quizEnded, setQuizEnded] = useState(false);
    const [finalLeaderboard, setFinalLeaderboard] = useState([]);
    const [acknowledged, setAcknowledged] = useState(false);

    const optionLabels = ['A', 'B', 'C', 'D'];

    const submitAnswer = useCallback(() => {
        if (!socket || submitted || !currentQuestion) return;

        const timeTaken = questionStartTime
            ? ((Date.now() - questionStartTime) / 1000).toFixed(1)
            : totalTime;

        socket.emit('answer:submit', {
            quizCode,
            questionIndex: currentQuestion.index,
            selectedOption: selectedOption ?? -1,
            timeTaken: parseFloat(timeTaken)
        });

        setSubmitted(true);
    }, [socket, submitted, currentQuestion, selectedOption, questionStartTime, totalTime, quizCode]);

    useEffect(() => {
        if (!socket) return;

        // Receive question
        socket.on('question:receive', (data) => {
            setCurrentQuestion(data);
            setSelectedOption(null);
            setSubmitted(false);
            setResult(null);
            setShowResult(false);
            setAcknowledged(false);
            setTimeRemaining(data.timeLimit);
            setTotalTime(data.timeLimit);
            setQuestionStartTime(Date.now());
            setPaused(false);
        });

        // Timer tick
        socket.on('timer:tick', ({ timeRemaining: remaining }) => {
            setTimeRemaining(remaining);
        });

        // Timer expired
        socket.on('timer:expired', () => {
            if (!submitted) {
                submitAnswer();
            }
        });

        // Question result
        socket.on('question:result', ({ correctOption }) => {
            setResult({ correctOption });
            setShowResult(true);
        });

        // Answer acknowledged
        socket.on('answer:acknowledged', () => {
            setAcknowledged(true);
        });

        // Quiz paused
        socket.on('quiz:paused', () => {
            setPaused(true);
        });

        // Quiz resumed
        socket.on('quiz:resumed', () => {
            setPaused(false);
        });

        // Leaderboard update
        socket.on('leaderboard:update', ({ leaderboard: lb }) => {
            setLeaderboard(lb);
        });

        // Quiz ended
        socket.on('quiz:ended', ({ leaderboard: lb }) => {
            setQuizEnded(true);
            setFinalLeaderboard(lb);
        });

        return () => {
            socket.off('question:receive');
            socket.off('timer:tick');
            socket.off('timer:expired');
            socket.off('question:result');
            socket.off('answer:acknowledged');
            socket.off('quiz:paused');
            socket.off('quiz:resumed');
            socket.off('leaderboard:update');
            socket.off('quiz:ended');
        };
    }, [socket, submitted, submitAnswer]);

    const handleSelectOption = (index) => {
        if (submitted || showResult) return;
        setSelectedOption(index);
    };

    const handleSubmit = () => {
        if (selectedOption === null || submitted) return;
        submitAnswer();
    };

    // Timer color logic
    const timerPercent = totalTime > 0 ? (timeRemaining / totalTime) * 100 : 0;
    const timerColor = timeRemaining <= 5 ? 'text-neon-red' : timeRemaining <= 10 ? 'text-neon-orange' : 'text-neon-green';
    const timerBg = timeRemaining <= 5 ? 'bg-neon-red' : timeRemaining <= 10 ? 'bg-neon-orange' : 'bg-neon-green';

    // Quiz Ended - Show Final Leaderboard
    if (quizEnded) {
        return (
            <div className="min-h-screen bg-grid relative flex flex-col items-center justify-center px-6">
                <div className="bg-radial-glow" />
                <div className="relative z-10 w-full max-w-lg">
                    <div className="text-center mb-8 animate-scale-in">
                        <div className="text-6xl mb-4">🏆</div>
                        <h1 className="text-3xl font-black gradient-text mb-2" style={{ fontFamily: 'var(--font-display)' }}>
                            Quiz Complete!
                        </h1>
                        <p className="text-dark-400">Here are the final results</p>
                    </div>

                    <div className="glass-card p-6 mb-6 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                        <h2 className="text-lg font-bold text-dark-100 mb-4" style={{ fontFamily: 'var(--font-display)' }}>
                            🏅 Final Leaderboard
                        </h2>
                        <div className="space-y-2 stagger-children">
                            {finalLeaderboard.map((entry, i) => (
                                <div
                                    key={entry.userId}
                                    className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${i === 0 ? 'leaderboard-gold' : i === 1 ? 'leaderboard-silver' : i === 2 ? 'leaderboard-bronze' : 'bg-dark-800/30 border-dark-700/30'
                                        }`}
                                >
                                    <span className="text-lg font-bold w-8 text-center" style={{ fontFamily: 'var(--font-display)' }}>
                                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                                    </span>
                                    <span className="flex-1 text-dark-100 font-medium">{entry.username}</span>
                                    <div className="text-right">
                                        <span className="text-accent-400 font-bold">{entry.score}</span>
                                        <span className="text-dark-500 text-xs block">{entry.correctAnswers}/{entry.questionsAnswered} correct</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <button
                        onClick={() => navigate('/dashboard')}
                        className="btn-primary w-full py-3 animate-fade-in-up"
                        style={{ animationDelay: '0.4s' }}
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    // Paused State
    if (paused) {
        return (
            <div className="min-h-screen bg-grid relative flex items-center justify-center">
                <div className="bg-radial-glow" />
                <div className="relative z-10 text-center animate-scale-in">
                    <div className="text-6xl mb-4 animate-float">⏸️</div>
                    <h2 className="text-2xl font-bold text-dark-100 mb-2" style={{ fontFamily: 'var(--font-display)' }}>
                        Quiz Paused
                    </h2>
                    <p className="text-dark-400">The host has paused the quiz. Please wait...</p>
                </div>
            </div>
        );
    }

    // Loading / Waiting for question
    if (!currentQuestion) {
        return (
            <div className="min-h-screen bg-grid relative flex items-center justify-center">
                <div className="bg-radial-glow" />
                <div className="relative z-10 text-center">
                    <div className="spinner mx-auto mb-4" />
                    <p className="text-dark-400">Waiting for the next question...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-grid relative flex flex-col">
            <div className="bg-radial-glow" />

            {/* Timer Bar */}
            <div className="relative z-10 h-1.5 bg-dark-800">
                <div
                    className={`h-full ${timerBg} transition-all duration-1000 ease-linear`}
                    style={{ width: `${timerPercent}%` }}
                />
            </div>

            {/* Header */}
            <header className="relative z-10 px-6 py-4 flex items-center justify-between">
                <div className="text-dark-400 text-sm">
                    Question {currentQuestion.index + 1} / {currentQuestion.totalQuestions}
                </div>

                <div className={`flex items-center gap-2 text-lg font-bold ${timerColor} ${timeRemaining <= 5 ? 'animate-countdown' : ''}`} style={{ fontFamily: 'var(--font-display)' }}>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                    </svg>
                    {timeRemaining}s
                </div>
            </header>

            {/* Question */}
            <main className="relative z-10 flex-1 flex flex-col max-w-2xl mx-auto w-full px-6 py-4">
                <div className="glass-card p-6 mb-6 animate-fade-in-up">
                    <h2 className="text-xl md:text-2xl font-bold text-dark-100 leading-relaxed" style={{ fontFamily: 'var(--font-display)' }}>
                        {currentQuestion.questionText}
                    </h2>
                </div>

                {/* Options */}
                <div className="space-y-3 mb-6 stagger-children flex-1">
                    {currentQuestion.options.map((option, index) => {
                        let optionClass = 'quiz-option';
                        if (showResult) {
                            if (index === result?.correctOption) {
                                optionClass += ' correct';
                            } else if (index === selectedOption && index !== result?.correctOption) {
                                optionClass += ' incorrect';
                            }
                        } else if (index === selectedOption) {
                            optionClass += ' selected';
                        }

                        return (
                            <button
                                key={index}
                                onClick={() => handleSelectOption(index)}
                                disabled={submitted || showResult}
                                className={optionClass}
                            >
                                <span className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 ${showResult && index === result?.correctOption
                                        ? 'bg-neon-green text-dark-950'
                                        : showResult && index === selectedOption && index !== result?.correctOption
                                            ? 'bg-neon-red text-white'
                                            : index === selectedOption
                                                ? 'bg-accent-500 text-white'
                                                : 'bg-dark-700 text-dark-300'
                                    }`}>
                                    {optionLabels[index]}
                                </span>
                                <span className="flex-1 text-left">{option}</span>
                                {showResult && index === result?.correctOption && (
                                    <svg className="w-6 h-6 text-neon-green flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                )}
                                {showResult && index === selectedOption && index !== result?.correctOption && (
                                    <svg className="w-6 h-6 text-neon-red flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                    </svg>
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Submit / Status */}
                <div className="pb-6">
                    {!submitted && !showResult ? (
                        <button
                            id="submit-answer-btn"
                            onClick={handleSubmit}
                            disabled={selectedOption === null}
                            className="btn-primary w-full py-4 text-lg"
                        >
                            {selectedOption === null ? 'Select an answer' : 'Submit Answer'}
                        </button>
                    ) : submitted && !showResult ? (
                        <div className="glass-card p-4 text-center animate-fade-in">
                            <div className="flex items-center justify-center gap-2 text-neon-green">
                                {acknowledged ? (
                                    <>
                                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                        </svg>
                                        <span className="font-medium">Answer submitted! Waiting for results...</span>
                                    </>
                                ) : (
                                    <>
                                        <span className="spinner !w-4 !h-4 !border-2" />
                                        <span className="font-medium">Submitting...</span>
                                    </>
                                )}
                            </div>
                        </div>
                    ) : showResult ? (
                        <div className="glass-card p-4 text-center animate-fade-in">
                            {selectedOption === result?.correctOption ? (
                                <div className="text-neon-green font-bold text-lg">✅ Correct!</div>
                            ) : (
                                <div className="text-neon-red font-bold text-lg">❌ Incorrect</div>
                            )}
                            <p className="text-dark-400 text-sm mt-1">Waiting for next question...</p>
                        </div>
                    ) : null}
                </div>
            </main>
        </div>
    );
};

export default QuizPlay;
