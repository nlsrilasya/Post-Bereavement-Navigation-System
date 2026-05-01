import React, { createContext, useState, useEffect, useCallback } from 'react';
import {
    createTask as apiCreateTask,
    updateTask as apiUpdateTask,
    deleteTask as apiDeleteTask
} from '../services/api';

export const AppContext = createContext();
const getChatHistoryStorageKey = (userId) => `chatHistory:${userId}`;
const getCaseProfileStorageKey = (userId) => `caseProfile:${userId}`;
const DEFAULT_CASE_PROFILE = {
    causeOfDeath: '',
    accidentDetails: {
        anotherVehicle: '',
        offendingVehicleKnown: '',
        firFiled: ''
    }
};

const readStoredJson = (key, fallback) => {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
        return fallback;
    }
};

const normalizeAccounts = (accounts = []) => accounts
    .map(account => {
        if (typeof account === 'string') return account;
        return account?.type || '';
    })
    .filter(Boolean);

const mergeCaseProfile = (profile = {}) => ({
    ...DEFAULT_CASE_PROFILE,
    ...profile,
    accidentDetails: {
        ...DEFAULT_CASE_PROFILE.accidentDetails,
        ...(profile.accidentDetails || {})
    }
});

export const AppProvider = ({ children }) => {
    const [currentScreen, setCurrentScreen] = useState('onboarding');
    const [userName, setUserName] = useState('');
    const [userEmail, setUserEmail] = useState(() => localStorage.getItem('userEmail') || '');
    const [relationship, setRelationship] = useState(() => localStorage.getItem('relationship') || '');
    const [state, setState] = useState(() => localStorage.getItem('state') || '');
    const [employment, setEmployment] = useState(() => localStorage.getItem('employment') || '');
    const [accounts, setAccounts] = useState(() => readStoredJson('accounts', []));
    const [selectedTask, setSelectedTask] = useState(null);
    const [history, setHistory] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [caseProfile, setCaseProfile] = useState(DEFAULT_CASE_PROFILE);
    const [userId, setUserId] = useState(null);
    const [token, setToken] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [busy, setBusy] = useState(false);
    const [toast, setToast] = useState(null);
    const [docFields, setDocFields] = useState(() => {
        try {
            const raw = localStorage.getItem('docFields');
            return raw ? JSON.parse(raw) : {};
        } catch (e) {
            return {};
        }
    });

    // Persist docFields to localStorage so users don't re-enter values each session
    useEffect(() => {
        try {
            localStorage.setItem('docFields', JSON.stringify(docFields));
        } catch (e) {
            // ignore storage errors
        }
    }, [docFields]);

    // Initial load: check localStorage for session
    useEffect(() => {
        const storedToken = localStorage.getItem('token');
        const storedUserId = localStorage.getItem('userId');
        const storedName = localStorage.getItem('userName');
        const storedEmail = localStorage.getItem('userEmail');
        if (storedToken && storedUserId) {
            setToken(storedToken);
            setUserId(storedUserId);
            if (storedName) setUserName(storedName);
            if (storedEmail) setUserEmail(storedEmail);
            setIsAuthenticated(true);
            setCurrentScreen('dashboard');
        }
    }, []);

    useEffect(() => {
        if (!userId) {
            setHistory([]);
            setCaseProfile(DEFAULT_CASE_PROFILE);
            return;
        }

        setHistory(readStoredJson(getChatHistoryStorageKey(userId), []));
        setCaseProfile(mergeCaseProfile(readStoredJson(getCaseProfileStorageKey(userId), DEFAULT_CASE_PROFILE)));
    }, [userId]);

    useEffect(() => {
        if (!userId) return;

        localStorage.setItem('userName', userName || '');
        localStorage.setItem('userEmail', userEmail || '');
        localStorage.setItem('relationship', relationship || '');
        localStorage.setItem('state', state || '');
        localStorage.setItem('employment', employment || '');
        localStorage.setItem('accounts', JSON.stringify(normalizeAccounts(accounts)));
    }, [userId, userName, userEmail, relationship, state, employment, accounts]);

    useEffect(() => {
        if (!userId) return;

        localStorage.setItem(getChatHistoryStorageKey(userId), JSON.stringify(history));
    }, [userId, history]);

    useEffect(() => {
        if (!userId) return;

        localStorage.setItem(getCaseProfileStorageKey(userId), JSON.stringify(caseProfile));
    }, [userId, caseProfile]);

    const navigate = (screen) => setCurrentScreen(screen);

    const login = (token, user) => {
        const normalizedAccounts = normalizeAccounts(user.accounts);
        const normalizedCaseProfile = mergeCaseProfile(user.caseProfile || {});

        localStorage.setItem('token', token);
        localStorage.setItem('userId', user.id);
        localStorage.setItem('userName', user.name);
        localStorage.setItem('userEmail', user.email || '');
        localStorage.setItem('relationship', user.relationship || '');
        localStorage.setItem('state', user.state || '');
        localStorage.setItem('employment', user.employment || '');
        localStorage.setItem('accounts', JSON.stringify(normalizedAccounts));
        localStorage.setItem(getCaseProfileStorageKey(user.id), JSON.stringify(normalizedCaseProfile));
        setToken(token);
        setUserId(user.id);
        setUserName(user.name);
        setUserEmail(user.email);
        setRelationship(user.relationship || '');
        setState(user.state || '');
        setEmployment(user.employment || '');
        setAccounts(normalizedAccounts);
        setCaseProfile(normalizedCaseProfile);
        setIsAuthenticated(true);
    };

    const logout = () => {
        localStorage.clear();
        setToken(null);
        setUserId(null);
        setUserName('');
        setUserEmail('');
        setIsAuthenticated(false);
        setHistory([]);
        setTasks([]);
        setCaseProfile(DEFAULT_CASE_PROFILE);
        navigate('onboarding');
    };

    // Show a toast notification
    const showToast = useCallback((message, type = 'success', duration = 3000) => {
        setToast({ message, type });
        setTimeout(() => setToast(null), duration);
    }, []);

    const updateCaseProfile = useCallback((nextProfile) => {
        setCaseProfile(prev => mergeCaseProfile(
            typeof nextProfile === 'function' ? nextProfile(prev) : { ...prev, ...nextProfile }
        ));
    }, []);

    const appendAssistantMessage = useCallback((message, dedupeKey = '') => {
        if (!message?.content) return;

        setHistory(prev => {
            if (dedupeKey && prev.some(entry => entry.dedupeKey === dedupeKey)) {
                return prev;
            }

            return [
                ...prev,
                {
                    role: 'assistant',
                    content: message.content,
                    officialLinks: message.officialLinks || [],
                    taskSuggestions: message.taskSuggestions || [],
                    quickReplies: message.quickReplies || [],
                    showDocCTA: !!message.showDocCTA,
                    hasRagData: message.hasRagData,
                    dedupeKey
                }
            ];
        });
    }, []);

    const enqueueAccountDecisionPrompt = useCallback((accountCount) => {
        appendAssistantMessage({
            content: `We found ${accountCount} account${accountCount === 1 ? '' : 's'}. Would you like help deciding what to do?`,
            quickReplies: [
                { label: 'Help me decide', value: 'Help me decide what to do with the detected accounts.' },
                { label: 'Not now', value: 'Not now.' }
            ],
            hasRagData: true
        }, 'account-decision-prompt');
    }, [appendAssistantMessage]);

    // Create a task
    const addTask = useCallback(async (taskData) => {
        if (!userId) return;
        try {
            const res = await apiCreateTask(userId, taskData);
            if (res.data && res.data.tasks) {
                setTasks(res.data.tasks);
            }
            showToast(`✅ "${taskData.name}" added`);
            return res.data;
        } catch (err) {
            console.error('Failed to add task:', err);
            showToast('❌ Failed to add task', 'error');
            return null;
        }
    }, [userId, showToast]);

    // Update a task
    const updateTask = useCallback(async (taskIndex, taskData) => {
        if (!userId) return;
        try {
            const res = await apiUpdateTask(userId, taskIndex, taskData);
            setTasks(res.data);
            showToast('✅ Task updated');
            return res.data;
        } catch (err) {
            console.error('Failed to update task:', err);
            showToast('❌ Failed to update task', 'error');
            return null;
        }
    }, [userId, showToast]);

    // Delete a task
    const deleteTask = useCallback(async (taskIndex) => {
        if (!userId) return;
        try {
            const res = await apiDeleteTask(userId, taskIndex);
            if (res.data && res.data.tasks) {
                setTasks(res.data.tasks);
            }
            showToast('🗑️ Task removed');
            return res.data;
        } catch (err) {
            console.error('Failed to delete task:', err);
            showToast('❌ Failed to delete task', 'error');
            return null;
        }
    }, [userId, showToast]);

    return (
        <AppContext.Provider
            value={{
                currentScreen,
                userName, setUserName,
                userEmail, setUserEmail,
                relationship, setRelationship,
                state, setState,
                employment, setEmployment,
                accounts, setAccounts,
                selectedTask, setSelectedTask,
                history, setHistory,
                tasks, setTasks,
                caseProfile, setCaseProfile, updateCaseProfile,
                userId, setUserId,
                token, isAuthenticated,
                docFields, setDocFields,
                login, logout,
                busy, setBusy,
                navigate,
                toast, showToast,
                appendAssistantMessage,
                enqueueAccountDecisionPrompt,
                addTask,
                updateTask,
                deleteTask,
            }}
        >
            {children}
        </AppContext.Provider>
    );
};
