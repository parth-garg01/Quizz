const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const verifyToken = require('../middleware/authMiddleware');

// GET /api/leaderboard/:quizCode - Get leaderboard for a quiz
router.get('/:quizCode', verifyToken, async (req, res) => {
    try {
        const { quizCode } = req.params;

        const quizDoc = await db.collection('quizzes').doc(quizCode).get();
        if (!quizDoc.exists) {
            return res.status(404).json({ error: 'Quiz not found' });
        }

        // Get all leaderboard entries for this quiz, sorted by score desc
        const leaderboardSnapshot = await db.collection('leaderboard')
            .where('quizCode', '==', quizCode)
            .orderBy('score', 'desc')
            .get();

        const leaderboard = leaderboardSnapshot.docs.map((doc, index) => ({
            rank: index + 1,
            ...doc.data()
        }));

        res.json({ leaderboard });
    } catch (error) {
        console.error('Get leaderboard error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
