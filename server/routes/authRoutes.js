const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const verifyToken = require('../middleware/authMiddleware');

// POST /api/auth/verify - Verify user token
router.post('/verify', verifyToken, async (req, res) => {
    try {
        const { uid, email, name } = req.user;

        // Check if user exists in Firestore
        const userDoc = await db.collection('users').doc(uid).get();

        if (userDoc.exists) {
            const userData = userDoc.data();
            return res.json({
                message: 'User verified',
                user: { uid, email, username: userData.username, role: userData.role },
                hasUsername: !!userData.username
            });
        }

        // New user - create record without username
        await db.collection('users').doc(uid).set({
            uid,
            email,
            displayName: name || email.split('@')[0],
            username: null,
            role: 'participant',
            createdAt: new Date().toISOString()
        });

        res.json({
            message: 'New user created',
            user: { uid, email, username: null, role: 'participant' },
            hasUsername: false
        });
    } catch (error) {
        console.error('Auth verify error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/auth/set-username - Set username for first-time users
router.post('/set-username', verifyToken, async (req, res) => {
    try {
        const { uid } = req.user;
        const { username } = req.body;

        if (!username) {
            return res.status(400).json({ error: 'Username is required' });
        }

        // Validate username format: 3-20 chars, alphanumeric + underscore
        const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
        if (!usernameRegex.test(username)) {
            return res.status(400).json({
                error: 'Username must be 3-20 characters, alphanumeric and underscores only'
            });
        }

        // Check uniqueness
        const existingUser = await db.collection('users')
            .where('username', '==', username.toLowerCase())
            .get();

        if (!existingUser.empty) {
            return res.status(409).json({ error: 'Username already taken' });
        }

        // Update user record
        await db.collection('users').doc(uid).update({
            username: username.toLowerCase()
        });

        res.json({
            message: 'Username set successfully',
            username: username.toLowerCase()
        });
    } catch (error) {
        console.error('Set username error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/auth/me - Get current user info
router.get('/me', verifyToken, async (req, res) => {
    try {
        const { uid } = req.user;
        const userDoc = await db.collection('users').doc(uid).get();

        if (!userDoc.exists) {
            return res.status(404).json({ error: 'User not found' });
        }

        const userData = userDoc.data();
        res.json({ user: userData });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
