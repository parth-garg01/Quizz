import { auth } from '../firebase';

const API_URL = 'http://localhost:5000/api';

const getAuthHeaders = async () => {
    const user = auth.currentUser;
    if (!user) throw new Error('Not authenticated');
    const token = await user.getIdToken();
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
};

export const api = {
    // Auth
    verifyUser: async () => {
        const headers = await getAuthHeaders();
        const res = await fetch(`${API_URL}/auth/verify`, { method: 'POST', headers });
        if (!res.ok) throw new Error((await res.json()).error);
        return res.json();
    },

    setUsername: async (username) => {
        const headers = await getAuthHeaders();
        const res = await fetch(`${API_URL}/auth/set-username`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ username })
        });
        if (!res.ok) throw new Error((await res.json()).error);
        return res.json();
    },

    getMe: async () => {
        const headers = await getAuthHeaders();
        const res = await fetch(`${API_URL}/auth/me`, { headers });
        if (!res.ok) throw new Error((await res.json()).error);
        return res.json();
    },

    // Quiz
    createQuiz: async (quizData) => {
        const headers = await getAuthHeaders();
        const res = await fetch(`${API_URL}/quiz/create`, {
            method: 'POST',
            headers,
            body: JSON.stringify(quizData)
        });
        if (!res.ok) throw new Error((await res.json()).error);
        return res.json();
    },

    joinQuiz: async (quizCode) => {
        const headers = await getAuthHeaders();
        const res = await fetch(`${API_URL}/quiz/join`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ quizCode })
        });
        if (!res.ok) throw new Error((await res.json()).error);
        return res.json();
    },

    getQuiz: async (quizCode) => {
        const headers = await getAuthHeaders();
        const res = await fetch(`${API_URL}/quiz/${quizCode}`, { headers });
        if (!res.ok) throw new Error((await res.json()).error);
        return res.json();
    },

    getQuizQuestions: async (quizCode) => {
        const headers = await getAuthHeaders();
        const res = await fetch(`${API_URL}/quiz/${quizCode}/questions`, { headers });
        if (!res.ok) throw new Error((await res.json()).error);
        return res.json();
    },

    // Leaderboard
    getLeaderboard: async (quizCode) => {
        const headers = await getAuthHeaders();
        const res = await fetch(`${API_URL}/leaderboard/${quizCode}`, { headers });
        if (!res.ok) throw new Error((await res.json()).error);
        return res.json();
    }
};
