const { db, admin } = require('../config/firebase');

// Store active quiz timers
const activeTimers = {};
// Store quiz participants' socket IDs
const quizRooms = {};

const initializeSocket = (io) => {
    io.on('connection', (socket) => {
        console.log('User connected:', socket.id);

        // === JOIN QUIZ ROOM ===
        socket.on('quiz:join', async ({ quizCode, userId, username }) => {
            try {
                socket.join(quizCode);
                socket.userId = userId;
                socket.username = username;
                socket.quizCode = quizCode;

                // Track participants in room
                if (!quizRooms[quizCode]) {
                    quizRooms[quizCode] = {};
                }
                quizRooms[quizCode][userId] = { socketId: socket.id, username };

                const participantCount = Object.keys(quizRooms[quizCode]).length;

                // Notify everyone in the room
                io.to(quizCode).emit('quiz:participantJoined', {
                    username,
                    userId,
                    participantCount,
                    participants: Object.values(quizRooms[quizCode]).map(p => p.username)
                });

                console.log(`${username} joined quiz ${quizCode} (${participantCount} participants)`);
            } catch (error) {
                console.error('Join room error:', error);
                socket.emit('error', { message: 'Failed to join quiz room' });
            }
        });

        // === ADMIN: START QUIZ ===
        socket.on('quiz:start', async ({ quizCode }) => {
            try {
                const quizDoc = await db.collection('quizzes').doc(quizCode).get();
                if (!quizDoc.exists) return socket.emit('error', { message: 'Quiz not found' });

                const quizData = quizDoc.data();
                if (quizData.adminId !== socket.userId) {
                    return socket.emit('error', { message: 'Only admin can start the quiz' });
                }

                // Update quiz status
                await db.collection('quizzes').doc(quizCode).update({
                    status: 'live',
                    currentQuestionIndex: 0,
                    startedAt: new Date().toISOString()
                });

                // Get first question
                const questionDoc = await db.collection('quizzes').doc(quizCode)
                    .collection('questions').doc('q0').get();

                if (!questionDoc.exists) {
                    return socket.emit('error', { message: 'No questions found' });
                }

                const questionData = questionDoc.data();
                const timeLimit = questionData.timeLimit || quizData.questionTime;

                // Send question to all (without correct answer)
                io.to(quizCode).emit('quiz:started', {
                    status: 'live',
                    totalQuestions: quizData.totalQuestions
                });

                io.to(quizCode).emit('question:receive', {
                    index: 0,
                    questionText: questionData.questionText,
                    options: questionData.options,
                    timeLimit,
                    totalQuestions: quizData.totalQuestions
                });

                // Start question timer
                startQuestionTimer(io, quizCode, timeLimit, 0, quizData.totalQuestions);

                console.log(`Quiz ${quizCode} started!`);
            } catch (error) {
                console.error('Start quiz error:', error);
                socket.emit('error', { message: 'Failed to start quiz' });
            }
        });

        // === ADMIN: NEXT QUESTION ===
        socket.on('quiz:nextQuestion', async ({ quizCode }) => {
            try {
                const quizDoc = await db.collection('quizzes').doc(quizCode).get();
                if (!quizDoc.exists) return;

                const quizData = quizDoc.data();
                if (quizData.adminId !== socket.userId) {
                    return socket.emit('error', { message: 'Only admin can control the quiz' });
                }

                const nextIndex = quizData.currentQuestionIndex + 1;

                // Check if there are more questions
                if (nextIndex >= quizData.totalQuestions) {
                    // End the quiz
                    return endQuiz(io, socket, quizCode);
                }

                // Clear current timer
                if (activeTimers[quizCode]) {
                    clearInterval(activeTimers[quizCode]);
                }

                // Update current question index
                await db.collection('quizzes').doc(quizCode).update({
                    currentQuestionIndex: nextIndex
                });

                // Get next question
                const questionDoc = await db.collection('quizzes').doc(quizCode)
                    .collection('questions').doc(`q${nextIndex}`).get();

                if (!questionDoc.exists) {
                    return endQuiz(io, socket, quizCode);
                }

                const questionData = questionDoc.data();
                const timeLimit = questionData.timeLimit || quizData.questionTime;

                // Get correct answer for previous question and send results
                const prevQuestionDoc = await db.collection('quizzes').doc(quizCode)
                    .collection('questions').doc(`q${nextIndex - 1}`).get();

                if (prevQuestionDoc.exists) {
                    io.to(quizCode).emit('question:result', {
                        questionIndex: nextIndex - 1,
                        correctOption: prevQuestionDoc.data().correctOption
                    });
                }

                // Small delay before sending next question
                setTimeout(() => {
                    io.to(quizCode).emit('question:receive', {
                        index: nextIndex,
                        questionText: questionData.questionText,
                        options: questionData.options,
                        timeLimit,
                        totalQuestions: quizData.totalQuestions
                    });

                    // Start timer for new question
                    startQuestionTimer(io, quizCode, timeLimit, nextIndex, quizData.totalQuestions);
                }, 2000);

                console.log(`Quiz ${quizCode}: Moving to question ${nextIndex + 1}`);
            } catch (error) {
                console.error('Next question error:', error);
                socket.emit('error', { message: 'Failed to load next question' });
            }
        });

        // === ADMIN: PAUSE QUIZ ===
        socket.on('quiz:pause', async ({ quizCode }) => {
            try {
                const quizDoc = await db.collection('quizzes').doc(quizCode).get();
                if (!quizDoc.exists) return;

                const quizData = quizDoc.data();
                if (quizData.adminId !== socket.userId) return;

                if (activeTimers[quizCode]) {
                    clearInterval(activeTimers[quizCode]);
                }

                await db.collection('quizzes').doc(quizCode).update({ status: 'paused' });
                io.to(quizCode).emit('quiz:paused', { message: 'Quiz has been paused' });
            } catch (error) {
                console.error('Pause quiz error:', error);
            }
        });

        // === ADMIN: RESUME QUIZ ===
        socket.on('quiz:resume', async ({ quizCode }) => {
            try {
                const quizDoc = await db.collection('quizzes').doc(quizCode).get();
                if (!quizDoc.exists) return;

                const quizData = quizDoc.data();
                if (quizData.adminId !== socket.userId) return;

                await db.collection('quizzes').doc(quizCode).update({ status: 'live' });
                io.to(quizCode).emit('quiz:resumed', { message: 'Quiz has resumed' });
            } catch (error) {
                console.error('Resume quiz error:', error);
            }
        });

        // === ADMIN: END QUIZ ===
        socket.on('quiz:end', async ({ quizCode }) => {
            try {
                const quizDoc = await db.collection('quizzes').doc(quizCode).get();
                if (!quizDoc.exists) return;

                const quizData = quizDoc.data();
                if (quizData.adminId !== socket.userId) return;

                await endQuiz(io, socket, quizCode);
            } catch (error) {
                console.error('End quiz error:', error);
            }
        });

        // === PARTICIPANT: SUBMIT ANSWER ===
        socket.on('answer:submit', async ({ quizCode, questionIndex, selectedOption, timeTaken }) => {
            try {
                const userId = socket.userId;
                const username = socket.username;

                if (!userId || !quizCode) return;

                // Get the question to check answer
                const questionDoc = await db.collection('quizzes').doc(quizCode)
                    .collection('questions').doc(`q${questionIndex}`).get();

                if (!questionDoc.exists) return;

                const questionData = questionDoc.data();
                const isCorrect = selectedOption === questionData.correctOption;

                // Calculate score: base points + time bonus
                const basePoints = isCorrect ? 100 : 0;
                const timeBonus = isCorrect ? Math.max(0, Math.round((questionData.timeLimit - timeTaken) * 2)) : 0;
                const score = basePoints + timeBonus;

                // Save response
                const responseId = `${quizCode}_${userId}_q${questionIndex}`;
                await db.collection('responses').doc(responseId).set({
                    quizCode,
                    userId,
                    username,
                    questionIndex,
                    selectedOption,
                    timeTaken: parseFloat(timeTaken),
                    isCorrect,
                    score,
                    submittedAt: new Date().toISOString()
                });

                // Update leaderboard
                const leaderboardRef = db.collection('leaderboard').doc(`${quizCode}_${userId}`);
                const leaderboardDoc = await leaderboardRef.get();

                if (leaderboardDoc.exists) {
                    const current = leaderboardDoc.data();
                    const newTotalScore = current.score + score;
                    const questionsAnswered = current.questionsAnswered + 1;
                    const newAvgTime = ((current.avgTime * current.questionsAnswered) + timeTaken) / questionsAnswered;
                    const correctAnswers = current.correctAnswers + (isCorrect ? 1 : 0);

                    await leaderboardRef.update({
                        score: newTotalScore,
                        questionsAnswered,
                        avgTime: parseFloat(newAvgTime.toFixed(2)),
                        correctAnswers
                    });
                } else {
                    await leaderboardRef.set({
                        quizCode,
                        userId,
                        username,
                        score,
                        questionsAnswered: 1,
                        avgTime: parseFloat(timeTaken),
                        correctAnswers: isCorrect ? 1 : 0
                    });
                }

                // Acknowledge submission to participant
                socket.emit('answer:acknowledged', {
                    questionIndex,
                    received: true
                });

                // Get updated leaderboard and broadcast to admin
                const leaderboardSnapshot = await db.collection('leaderboard')
                    .where('quizCode', '==', quizCode)
                    .orderBy('score', 'desc')
                    .limit(20)
                    .get();

                const leaderboard = leaderboardSnapshot.docs.map((doc, i) => ({
                    rank: i + 1,
                    ...doc.data()
                }));

                // Notify admin room about response count
                io.to(quizCode).emit('leaderboard:update', { leaderboard });

                // Count responses for this question
                const responsesSnapshot = await db.collection('responses')
                    .where('quizCode', '==', quizCode)
                    .where('questionIndex', '==', questionIndex)
                    .get();

                io.to(quizCode).emit('quiz:responseCount', {
                    questionIndex,
                    count: responsesSnapshot.size,
                    totalParticipants: quizRooms[quizCode] ? Object.keys(quizRooms[quizCode]).length : 0
                });

            } catch (error) {
                console.error('Submit answer error:', error);
                socket.emit('error', { message: 'Failed to submit answer' });
            }
        });

        // === DISCONNECT ===
        socket.on('disconnect', () => {
            console.log('User disconnected:', socket.id);

            // Remove from quiz room
            if (socket.quizCode && quizRooms[socket.quizCode]) {
                delete quizRooms[socket.quizCode][socket.userId];

                const participantCount = Object.keys(quizRooms[socket.quizCode]).length;
                io.to(socket.quizCode).emit('quiz:participantLeft', {
                    username: socket.username,
                    participantCount,
                    participants: Object.values(quizRooms[socket.quizCode]).map(p => p.username)
                });

                // Clean up empty rooms
                if (participantCount === 0) {
                    delete quizRooms[socket.quizCode];
                }
            }
        });
    });
};

// === TIMER MANAGEMENT ===
function startQuestionTimer(io, quizCode, timeLimit, questionIndex, totalQuestions) {
    let timeRemaining = timeLimit;

    // Clear any existing timer
    if (activeTimers[quizCode]) {
        clearInterval(activeTimers[quizCode]);
    }

    activeTimers[quizCode] = setInterval(async () => {
        timeRemaining--;

        io.to(quizCode).emit('timer:tick', {
            timeRemaining,
            questionIndex,
            totalTime: timeLimit
        });

        if (timeRemaining <= 0) {
            clearInterval(activeTimers[quizCode]);

            // Time's up - notify everyone
            io.to(quizCode).emit('timer:expired', { questionIndex });

            // Get correct answer
            try {
                const questionDoc = await db.collection('quizzes').doc(quizCode)
                    .collection('questions').doc(`q${questionIndex}`).get();

                if (questionDoc.exists) {
                    io.to(quizCode).emit('question:result', {
                        questionIndex,
                        correctOption: questionDoc.data().correctOption
                    });
                }
            } catch (error) {
                console.error('Timer expiry error:', error);
            }
        }
    }, 1000);
}

// === END QUIZ ===
async function endQuiz(io, socket, quizCode) {
    try {
        // Clear timer
        if (activeTimers[quizCode]) {
            clearInterval(activeTimers[quizCode]);
            delete activeTimers[quizCode];
        }

        // Update quiz status
        await db.collection('quizzes').doc(quizCode).update({
            status: 'ended',
            endedAt: new Date().toISOString()
        });

        // Get final leaderboard
        const leaderboardSnapshot = await db.collection('leaderboard')
            .where('quizCode', '==', quizCode)
            .orderBy('score', 'desc')
            .get();

        const finalLeaderboard = leaderboardSnapshot.docs.map((doc, i) => ({
            rank: i + 1,
            ...doc.data()
        }));

        io.to(quizCode).emit('quiz:ended', {
            message: 'Quiz has ended!',
            leaderboard: finalLeaderboard
        });

        console.log(`Quiz ${quizCode} ended. Final results sent.`);
    } catch (error) {
        console.error('End quiz error:', error);
    }
}

module.exports = { initializeSocket };
