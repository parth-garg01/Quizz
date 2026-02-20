const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const verifyToken = require('../middleware/authMiddleware');

// Generate a 6-digit quiz code
const generateQuizCode = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// POST /api/quiz/create - Create a new quiz
router.post('/create', verifyToken, async (req, res) => {
    try {
        const { uid } = req.user;
        const { quizName, questions, questionTime = 30, totalTime = 900 } = req.body;

        if (!quizName || !questions || !Array.isArray(questions) || questions.length === 0) {
            return res.status(400).json({ error: 'Quiz name and at least one question are required' });
        }

        // Validate each question
        for (let i = 0; i < questions.length; i++) {
            const q = questions[i];
            if (!q.questionText || !q.options || q.options.length < 2 || q.correctOption === undefined) {
                return res.status(400).json({
                    error: `Question ${i + 1} is incomplete. Each question needs text, options, and a correct answer.`
                });
            }
        }

        // Generate unique quiz code
        let quizCode = generateQuizCode();
        let codeExists = true;
        while (codeExists) {
            const existing = await db.collection('quizzes').doc(quizCode).get();
            if (!existing.exists) {
                codeExists = false;
            } else {
                quizCode = generateQuizCode();
            }
        }

        // Update user role to admin for this quiz
        const userDoc = await db.collection('users').doc(uid).get();
        const userData = userDoc.data();

        // Create the quiz document
        await db.collection('quizzes').doc(quizCode).set({
            quizCode,
            quizName,
            adminId: uid,
            adminName: userData?.username || 'Admin',
            status: 'waiting', // waiting | live | paused | ended
            currentQuestionIndex: -1,
            questionTime: parseInt(questionTime),
            totalTime: parseInt(totalTime),
            totalQuestions: questions.length,
            participants: [],
            createdAt: new Date().toISOString()
        });

        // Add questions as subcollection
        const batch = db.batch();
        questions.forEach((q, index) => {
            const questionRef = db.collection('quizzes').doc(quizCode)
                .collection('questions').doc(`q${index}`);
            batch.set(questionRef, {
                index,
                questionText: q.questionText,
                options: q.options,
                correctOption: parseInt(q.correctOption),
                timeLimit: q.timeLimit || parseInt(questionTime)
            });
        });
        await batch.commit();

        res.status(201).json({
            message: 'Quiz created successfully',
            quizCode,
            quizName,
            totalQuestions: questions.length
        });
    } catch (error) {
        console.error('Create quiz error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/quiz/join - Join a quiz
router.post('/join', verifyToken, async (req, res) => {
    try {
        const { uid } = req.user;
        const { quizCode } = req.body;

        if (!quizCode) {
            return res.status(400).json({ error: 'Quiz code is required' });
        }

        const quizDoc = await db.collection('quizzes').doc(quizCode).get();

        if (!quizDoc.exists) {
            return res.status(404).json({ error: 'Quiz not found. Check your code.' });
        }

        const quizData = quizDoc.data();

        if (quizData.status === 'ended') {
            return res.status(400).json({ error: 'This quiz has already ended.' });
        }

        // Get user info
        const userDoc = await db.collection('users').doc(uid).get();
        const userData = userDoc.data();

        // Add participant to quiz if not already  
        if (!quizData.participants.includes(uid)) {
            await db.collection('quizzes').doc(quizCode).update({
                participants: [...quizData.participants, uid]
            });
        }

        res.json({
            message: 'Joined quiz successfully',
            quiz: {
                quizCode: quizData.quizCode,
                quizName: quizData.quizName,
                status: quizData.status,
                totalQuestions: quizData.totalQuestions,
                adminName: quizData.adminName,
                participantCount: quizData.participants.length + 1
            }
        });
    } catch (error) {
        console.error('Join quiz error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/quiz/:quizCode - Get quiz info
router.get('/:quizCode', verifyToken, async (req, res) => {
    try {
        const { quizCode } = req.params;
        const quizDoc = await db.collection('quizzes').doc(quizCode).get();

        if (!quizDoc.exists) {
            return res.status(404).json({ error: 'Quiz not found' });
        }

        const quizData = quizDoc.data();
        res.json({ quiz: quizData });
    } catch (error) {
        console.error('Get quiz error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/quiz/:quizCode/questions - Get quiz questions (admin only, or after quiz ends)
router.get('/:quizCode/questions', verifyToken, async (req, res) => {
    try {
        const { quizCode } = req.params;
        const { uid } = req.user;

        const quizDoc = await db.collection('quizzes').doc(quizCode).get();
        if (!quizDoc.exists) {
            return res.status(404).json({ error: 'Quiz not found' });
        }

        const quizData = quizDoc.data();

        // Only admin can see all questions during quiz
        if (quizData.adminId !== uid && quizData.status !== 'ended') {
            return res.status(403).json({ error: 'Not authorized' });
        }

        const questionsSnapshot = await db.collection('quizzes').doc(quizCode)
            .collection('questions').orderBy('index').get();

        const questions = questionsSnapshot.docs.map(doc => doc.data());

        res.json({ questions });
    } catch (error) {
        console.error('Get questions error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
