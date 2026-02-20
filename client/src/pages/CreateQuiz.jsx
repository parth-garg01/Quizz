import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api';

const emptyQuestion = () => ({
    questionText: '',
    options: ['', '', '', ''],
    correctOption: 0,
});

const CreateQuiz = () => {
    const navigate = useNavigate();
    const [quizName, setQuizName] = useState('');
    const [questionTime, setQuestionTime] = useState(30);
    const [questions, setQuestions] = useState([emptyQuestion()]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [activeQuestion, setActiveQuestion] = useState(0);

    const addQuestion = () => {
        setQuestions([...questions, emptyQuestion()]);
        setActiveQuestion(questions.length);
    };

    const removeQuestion = (index) => {
        if (questions.length <= 1) return;
        const updated = questions.filter((_, i) => i !== index);
        setQuestions(updated);
        if (activeQuestion >= updated.length) {
            setActiveQuestion(updated.length - 1);
        }
    };

    const updateQuestion = (index, field, value) => {
        const updated = [...questions];
        updated[index] = { ...updated[index], [field]: value };
        setQuestions(updated);
    };

    const updateOption = (qIndex, oIndex, value) => {
        const updated = [...questions];
        updated[qIndex].options[oIndex] = value;
        setQuestions(updated);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!quizName.trim()) {
            setError('Please enter a quiz name');
            return;
        }

        for (let i = 0; i < questions.length; i++) {
            const q = questions[i];
            if (!q.questionText.trim()) {
                setError(`Question ${i + 1} needs text`);
                setActiveQuestion(i);
                return;
            }
            const filledOptions = q.options.filter(o => o.trim());
            if (filledOptions.length < 2) {
                setError(`Question ${i + 1} needs at least 2 options`);
                setActiveQuestion(i);
                return;
            }
        }

        try {
            setLoading(true);
            setError('');
            const result = await api.createQuiz({
                quizName: quizName.trim(),
                questions,
                questionTime
            });
            navigate(`/quiz/${result.quizCode}/admin`);
        } catch (err) {
            setError(err.message);
            setLoading(false);
        }
    };

    const currentQ = questions[activeQuestion];
    const optionLabels = ['A', 'B', 'C', 'D'];

    return (
        <div className="min-h-screen bg-grid relative">
            <div className="bg-radial-glow" />

            {/* Header */}
            <header className="relative z-10 border-b border-dark-700/50">
                <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="flex items-center gap-2 text-dark-300 hover:text-dark-100 transition-colors"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
                        </svg>
                        Back
                    </button>
                    <h1 className="text-lg font-bold" style={{ fontFamily: 'var(--font-display)' }}>
                        <span className="gradient-text">Create Quiz</span>
                    </h1>
                    <div className="w-16" />
                </div>
            </header>

            <main className="relative z-10 max-w-5xl mx-auto px-6 py-8">
                <form onSubmit={handleSubmit}>
                    {/* Quiz Settings */}
                    <div className="glass-card p-6 mb-6 animate-fade-in-up">
                        <h2 className="text-lg font-semibold text-dark-100 mb-4" style={{ fontFamily: 'var(--font-display)' }}>Quiz Settings</h2>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-dark-300 text-sm mb-2">Quiz Name</label>
                                <input
                                    id="quiz-name-input"
                                    type="text"
                                    value={quizName}
                                    onChange={(e) => setQuizName(e.target.value)}
                                    placeholder="e.g. Workshop Quiz Round 1"
                                    className="input-field"
                                />
                            </div>
                            <div>
                                <label className="block text-dark-300 text-sm mb-2">Time per Question (seconds)</label>
                                <input
                                    id="question-time-input"
                                    type="number"
                                    value={questionTime}
                                    onChange={(e) => setQuestionTime(Math.max(5, Math.min(120, parseInt(e.target.value) || 30)))}
                                    min={5}
                                    max={120}
                                    className="input-field"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Question Navigator */}
                    <div className="glass-card p-4 mb-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                        <div className="flex items-center gap-3 overflow-x-auto pb-1">
                            <span className="text-dark-400 text-sm whitespace-nowrap">Questions:</span>
                            {questions.map((q, i) => (
                                <button
                                    key={i}
                                    type="button"
                                    onClick={() => setActiveQuestion(i)}
                                    className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold transition-all ${activeQuestion === i
                                            ? 'bg-accent-500 text-white shadow-lg shadow-accent-500/30'
                                            : q.questionText.trim()
                                                ? 'bg-neon-green/10 text-neon-green border border-neon-green/30'
                                                : 'bg-dark-700 text-dark-300 border border-dark-600 hover:border-dark-400'
                                        }`}
                                >
                                    {i + 1}
                                </button>
                            ))}
                            <button
                                type="button"
                                onClick={addQuestion}
                                className="flex-shrink-0 w-10 h-10 rounded-xl border-2 border-dashed border-dark-500 hover:border-accent-400 text-dark-400 hover:text-accent-400 flex items-center justify-center transition-colors"
                            >
                                +
                            </button>
                        </div>
                    </div>

                    {/* Active Question Editor */}
                    {currentQ && (
                        <div className="glass-card p-6 mb-6 animate-scale-in" key={activeQuestion}>
                            <div className="flex items-center justify-between mb-5">
                                <h3 className="text-lg font-semibold text-dark-100" style={{ fontFamily: 'var(--font-display)' }}>
                                    Question {activeQuestion + 1}
                                </h3>
                                {questions.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => removeQuestion(activeQuestion)}
                                        className="text-dark-400 hover:text-neon-red transition-colors text-sm flex items-center gap-1"
                                    >
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                        </svg>
                                        Remove
                                    </button>
                                )}
                            </div>

                            <div className="space-y-5">
                                {/* Question Text */}
                                <div>
                                    <label className="block text-dark-300 text-sm mb-2">Question Text</label>
                                    <textarea
                                        value={currentQ.questionText}
                                        onChange={(e) => updateQuestion(activeQuestion, 'questionText', e.target.value)}
                                        placeholder="Type your question here..."
                                        rows={3}
                                        className="input-field resize-none"
                                    />
                                </div>

                                {/* Options */}
                                <div>
                                    <label className="block text-dark-300 text-sm mb-3">Options (click to mark correct answer)</label>
                                    <div className="space-y-3">
                                        {currentQ.options.map((option, oIndex) => (
                                            <div key={oIndex} className="flex items-center gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => updateQuestion(activeQuestion, 'correctOption', oIndex)}
                                                    className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold transition-all ${currentQ.correctOption === oIndex
                                                            ? 'bg-neon-green text-dark-950 shadow-lg shadow-neon-green/30'
                                                            : 'bg-dark-700 text-dark-300 border border-dark-600 hover:border-neon-green/50'
                                                        }`}
                                                >
                                                    {optionLabels[oIndex]}
                                                </button>
                                                <input
                                                    type="text"
                                                    value={option}
                                                    onChange={(e) => updateOption(activeQuestion, oIndex, e.target.value)}
                                                    placeholder={`Option ${optionLabels[oIndex]}`}
                                                    className="input-field flex-1"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                    <p className="text-dark-500 text-xs mt-2">
                                        ✅ Green = Correct answer. Click a letter to change.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Error */}
                    {error && (
                        <div className="bg-neon-red/10 border border-neon-red/30 text-neon-red px-4 py-3 rounded-xl text-sm mb-6 animate-fade-in">
                            {error}
                        </div>
                    )}

                    {/* Submit */}
                    <div className="flex items-center gap-4">
                        <button
                            id="create-quiz-btn"
                            type="submit"
                            disabled={loading}
                            className="btn-primary flex-1 py-4 text-lg"
                        >
                            {loading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <span className="spinner !w-5 !h-5 !border-2" />
                                    Creating Quiz...
                                </span>
                            ) : (
                                <span className="flex items-center justify-center gap-2">
                                    🚀 Create Quiz ({questions.length} question{questions.length > 1 ? 's' : ''})
                                </span>
                            )}
                        </button>
                    </div>
                </form>
            </main>
        </div>
    );
};

export default CreateQuiz;
