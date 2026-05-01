const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../db/models/User');

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || 'placeholder_client_id';
const isPlaceholderGoogleClientId = !process.env.GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID === 'placeholder_client_id';
const client = new OAuth2Client(GOOGLE_CLIENT_ID);
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_key_change_me_in_prod';
const MOCK_USER_ID = 'mock-user-id-123';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const mockUsers = [];

const normalizeEmail = (email = '') => email.trim().toLowerCase();
const isValidEmailFormat = (email = '') => EMAIL_REGEX.test(normalizeEmail(email));
const extractAccountTypes = (accounts = []) => accounts
    .map(account => {
        if (typeof account === 'string') return account;
        return account?.type || '';
    })
    .filter(Boolean);
const isSetupComplete = (user = {}) =>
    Boolean((user?.name || '').trim() && (user?.relationship || '').trim());
const signToken = (id) => jwt.sign({ id }, JWT_SECRET, { expiresIn: '7d' });
const buildUserResponse = (user, fallbackId = MOCK_USER_ID) => ({
    id: user?._id || user?.id || fallbackId,
    name: user?.name,
    email: user?.email,
    relationship: user?.relationship || '',
    state: user?.state || '',
    employment: user?.employment || '',
    accounts: extractAccountTypes(user?.accounts),
    emailVerified: user?.emailVerified !== false,
    caseProfile: {
        causeOfDeath: user?.caseProfile?.causeOfDeath || '',
        accidentDetails: {
            anotherVehicle: user?.caseProfile?.accidentDetails?.anotherVehicle || '',
            offendingVehicleKnown: user?.caseProfile?.accidentDetails?.offendingVehicleKnown || '',
            firFiled: user?.caseProfile?.accidentDetails?.firFiled || ''
        }
    },
    setupComplete: isSetupComplete(user)
});
const findMockUser = (email) => mockUsers.find(user => user.email === normalizeEmail(email));
const upsertMockUser = (userData) => {
    const normalizedEmail = normalizeEmail(userData.email);
    const existingIndex = mockUsers.findIndex(user => user.email === normalizedEmail);
    const nextUser = {
        id: MOCK_USER_ID,
        email: normalizedEmail,
        emailVerified: true,
        ...userData
    };

    if (existingIndex >= 0) {
        mockUsers[existingIndex] = { ...mockUsers[existingIndex], ...nextUser };
        return mockUsers[existingIndex];
    }

    mockUsers.push(nextUser);
    return nextUser;
};

function clearOtpState(target) {
    target.emailOtpHash = undefined;
    target.emailOtpExpiresAt = undefined;
    target.emailOtpAttempts = 0;
}

// Register Local User
router.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const normalizedEmail = normalizeEmail(email);

        if (!name || !normalizedEmail || !password) {
            return res.status(400).json({ error: 'Please enter all fields' });
        }

        if (!isValidEmailFormat(normalizedEmail)) {
            return res.status(400).json({ error: 'Please enter a valid email address.' });
        }

        if (password.length < 8) {
            return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
        }

        if (!global.USE_DB) {
            const existingMockUser = findMockUser(normalizedEmail);
            if (existingMockUser?.authProvider === 'google') {
                return res.status(400).json({ error: 'This email is already linked to Google sign-in.' });
            }
            if (existingMockUser?.emailVerified) {
                return res.status(400).json({ error: 'User already exists' });
            }

            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);
            const mockUser = upsertMockUser({
                name,
                email: normalizedEmail,
                password: hashedPassword,
                authProvider: 'local',
                emailVerified: true,
                emailOtpAttempts: 0
            });

            const token = signToken(mockUser.id);
            return res.json({ token, user: buildUserResponse(mockUser) });
        }

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser?.authProvider === 'google') {
            return res.status(400).json({ error: 'This email is already linked to Google sign-in.' });
        }
        if (existingUser && existingUser.emailVerified !== false) {
            return res.status(400).json({ error: 'User already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const user = existingUser || new User({ email: normalizedEmail });
        user.name = name;
        user.password = hashedPassword;
        user.authProvider = 'local';
        user.emailVerified = true;
        clearOtpState(user);
        await user.save();

        const token = signToken(user._id);
        return res.json({ token, user: buildUserResponse(user) });
    } catch (err) {
        console.error('[POST /auth/register] ERROR:', err);
        res.status(500).json({ error: 'Server error during registration' });
    }
});

// Login Local User
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = normalizeEmail(email);

        if (!normalizedEmail || !password) {
            return res.status(400).json({ error: 'Please enter all fields' });
        }

        if (!isValidEmailFormat(normalizedEmail)) {
            return res.status(400).json({ error: 'Please enter a valid email address.' });
        }

        if (!global.USE_DB) {
            const mockUser = findMockUser(normalizedEmail);
            if (!mockUser || mockUser.authProvider !== 'local' || !mockUser.password) {
                return res.status(400).json({ error: 'Invalid credentials' });
            }
            const isMatch = await bcrypt.compare(password, mockUser.password);
            if (!isMatch) {
                return res.status(400).json({ error: 'Invalid credentials' });
            }

            mockUser.emailVerified = true;
            const token = signToken(mockUser.id);
            return res.json({
                token,
                user: buildUserResponse(mockUser)
            });
        }

        const user = await User.findOne({ email: normalizedEmail });
        if (!user) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        if (user.authProvider !== 'local' || !user.password) {
            return res.status(400).json({ error: 'Please sign in with Google' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        if (user.emailVerified === false) {
            user.emailVerified = true;
            clearOtpState(user);
            await user.save();
        }

        const token = signToken(user._id);
        res.json({
            token,
            user: buildUserResponse(user)
        });
    } catch (err) {
        console.error('[POST /auth/login] ERROR:', err);
        res.status(500).json({ error: 'Server error during login' });
    }
});

// Google Login
router.post('/google', async (req, res) => {
    try {
        const { credential } = req.body;
        if (!credential) {
            return res.status(400).json({ error: 'Google credential missing' });
        }

        let payload;
        if (isPlaceholderGoogleClientId) {
            console.warn('Using placeholder Google Client ID - decoding credential without verification for local dev.');
            payload = jwt.decode(credential);
        } else {
            try {
                const ticket = await client.verifyIdToken({
                    idToken: credential,
                    audience: GOOGLE_CLIENT_ID
                });
                payload = ticket.getPayload();
            } catch (err) {
                console.error('[POST /auth/google] Google token verification failed:', err.message);
                return res.status(401).json({ error: 'Invalid Google credential' });
            }
        }

        if (!payload) {
            return res.status(400).json({ error: 'Invalid Google credential' });
        }

        const { sub, email, name } = payload;
        const normalizedEmail = normalizeEmail(email);

        if (!sub || !normalizedEmail) {
            return res.status(400).json({ error: 'Google account payload is incomplete' });
        }

        if (!global.USE_DB) {
            const mockUser = upsertMockUser({
                name: name || 'Google User',
                email: normalizedEmail,
                authProvider: 'google',
                googleId: sub,
                emailVerified: true
            });
            const token = signToken(mockUser.id);

            return res.json({
                token,
                user: buildUserResponse(mockUser)
            });
        }

        let user = await User.findOne({ email: normalizedEmail });

        if (user) {
            if (user.authProvider !== 'google') {
                user.googleId = sub;
                user.emailVerified = true;
                await user.save();
            }
        } else {
            user = new User({
                name: name || 'Google User',
                email: normalizedEmail,
                authProvider: 'google',
                googleId: sub,
                emailVerified: true
            });
            await user.save();
        }

        const token = signToken(user._id);

        res.json({
            token,
            user: buildUserResponse(user)
        });

    } catch (err) {
        console.error('[POST /auth/google] ERROR:', err);
        res.status(500).json({ error: 'Server error during Google authentication' });
    }
});

module.exports = router;
