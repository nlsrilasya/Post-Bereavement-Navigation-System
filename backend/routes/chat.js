const express = require('express');
const router = express.Router();
const User = require('../db/models/User');
const ragService = require('../services/ragService');
const geminiService = require('../services/geminiService');
const guidanceService = require('../services/guidanceService');
const accountDetectionService = require('../services/accountDetectionService');
const chatWorkflowService = require('../services/chatWorkflowService');

const SERVICE_INTERRUPTION_MESSAGE = geminiService.SERVICE_INTERRUPTION_MESSAGE;
const mockChatSessions = new Map();

const GENERIC_FIRST_STEPS = [
    'Register the death and obtain multiple certified copies of the death certificate.',
    'Collect the claimant Aadhaar, PAN, bank details, and any passbooks, policy papers, or account statements.',
    'Identify whether each bank account, insurance policy, EPF/PF account, or utility account has a nominee.',
    'Notify the relevant institution one by one and ask for the deceased claim, transfer, or closure process.',
    'If there is no nominee, be ready for legal heir or succession paperwork for higher-value claims.'
];

const STOP_WORDS = new Set([
    'a', 'an', 'and', 'are', 'can', 'for', 'help', 'i', 'me', 'my', 'of', 'please',
    'steps', 'taken', 'take', 'the', 'to', 'what', 'with', 'would', 'you'
]);

const DOMAIN_KEYWORDS = [
    'bank', 'insurance', 'policy', 'epf', 'pf', 'pension', 'property', 'loan', 'tax',
    'utility', 'electricity', 'gas', 'water', 'mobile', 'sim', 'account', 'certificate',
    'nominee', 'legal heir', 'succession', 'locker', 'mutual fund', 'fd', 'rd', 'digital',
    'fir', 'accident', 'post-mortem', 'post mortem', 'mact', 'tribunal', 'vehicle'
];

const IRRELEVANT_LINK_RULES = [
    {
        pattern: 'tataplay.com',
        keywords: ['tata play', 'dth', 'set-top', 'cable', 'tv', 'television']
    },
    {
        pattern: 'airtel.in/digital-tv',
        keywords: ['airtel digital tv', 'dth', 'set-top', 'cable', 'tv', 'television']
    },
    {
        pattern: 'dishtv.in',
        keywords: ['dish tv', 'dth', 'set-top', 'cable', 'tv', 'television']
    },
    {
        pattern: 'sundirect.in',
        keywords: ['sun direct', 'dth', 'set-top', 'cable', 'tv', 'television']
    }
];

function normalizeAccounts(accounts = []) {
    return (accounts || [])
        .map(account => {
            if (typeof account === 'string') {
                return { type: account, name: '', note: '' };
            }

            if (!account) return null;

            return {
                type: account.type || '',
                name: account.name || '',
                note: account.note || '',
                accountCategory: account.accountCategory || '',
                detectedBy: account.detectedBy || ''
            };
        })
        .filter(account => account && account.type);
}

function getAccountTypes(accounts = []) {
    return [...new Set(normalizeAccounts(accounts).map(account => account.type).filter(Boolean))];
}

function dedupeAccounts(accounts = []) {
    const seen = new Set();
    return normalizeAccounts(accounts).filter(account => {
        const key = `${account.type.toLowerCase()}:${account.name.toLowerCase()}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

function inferAccountType(message = '', accounts = []) {
    const lower = message.toLowerCase();
    const normalizedAccounts = normalizeAccounts(accounts);
    const normalizedAccountLabels = normalizedAccounts
        .flatMap(account => [account.type, account.name, account.accountCategory])
        .map(value => String(value || '').toLowerCase());

    if (lower.includes('bank') || lower.includes('fd') || lower.includes('rd')) return 'Bank Account';
    if (lower.includes('insurance') || lower.includes('policy')) return 'Life Insurance';
    if (lower.includes('epf') || lower.includes('pf') || lower.includes('provident')) return 'EPF/PF';
    if (lower.includes('pension')) return 'Pension';
    if (lower.includes('mutual fund') || lower.includes('fund')) return 'Mutual Funds';
    if (lower.includes('vehicle') || lower.includes('motor')) return 'Vehicle Registration';

    if (normalizedAccountLabels.some(label => label.includes('bank'))) {
        return 'Bank Account';
    }
    if (normalizedAccountLabels.some(label => label.includes('insurance'))) {
        return 'Life Insurance';
    }
    if (normalizedAccountLabels.some(label => label.includes('pf'))) {
        return 'EPF/PF';
    }
    if (normalizedAccountLabels.some(label => label.includes('fund'))) {
        return 'Mutual Funds';
    }
    if (normalizedAccountLabels.some(label => label.includes('vehicle'))) {
        return 'Vehicle Registration';
    }

    return null;
}

function isGenericQuestion(message = '') {
    const lower = message.toLowerCase();
    const hasDomainKeyword = DOMAIN_KEYWORDS.some(keyword => lower.includes(keyword));
    if (hasDomainKeyword) return false;

    const meaningfulWords = lower
        .split(/[^a-z0-9]+/)
        .filter(word => word && !STOP_WORDS.has(word));

    return meaningfulWords.length <= 2;
}

function normalizeActionLine(line = '') {
    return line
        .replace(/^[-*]\s*/, '')
        .replace(/^STEP\s*\d+\s*:?\s*/i, '')
        .replace(/^\d+\.\s*/, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function extractActionLines(chunks = [], limit = 5) {
    const lines = [];
    const seen = new Set();

    for (const chunk of chunks) {
        const chunkLines = (chunk.text || '')
            .split('\n')
            .map(line => line.trim())
            .filter(Boolean);

        for (const rawLine of chunkLines) {
            const isActionLine =
                /^STEP\s*\d+/i.test(rawLine) ||
                /^[-*]/.test(rawLine) ||
                /^\d+\./.test(rawLine);

            if (!isActionLine) continue;

            const normalized = normalizeActionLine(rawLine);
            if (!normalized || normalized.length < 8 || seen.has(normalized.toLowerCase())) {
                continue;
            }

            seen.add(normalized.toLowerCase());
            lines.push(normalized);
            if (lines.length >= limit) {
                return lines;
            }
        }
    }

    return lines;
}

function formatGuidanceReply(guidance) {
    const steps = (guidance.steps || []).slice(0, 4);
    const documents = (guidance.requiredDocuments || []).slice(0, 4);

    return [
        `Here are the main steps for ${guidance.accountType}:`,
        ...steps.map((step, index) => `${index + 1}. ${step.title}: ${step.description}`),
        documents.length > 0 ? `Key documents: ${documents.join(', ')}.` : null,
        guidance.timelines ? `Typical timeline: ${guidance.timelines}` : null
    ].filter(Boolean).join('\n');
}

function prettySourceLabel(source = '') {
    return source
        .replace(/\.txt$/i, '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, char => char.toUpperCase());
}

function getMeaningfulTerms(text = '') {
    return [...new Set(
        String(text)
            .toLowerCase()
            .split(/[^a-z0-9]+/)
            .filter(word => word && word.length > 2 && !STOP_WORDS.has(word))
    )];
}

function buildLinkLabel(lines = [], lineIndex, url, source) {
    const currentLine = (lines[lineIndex] || '').replace(url, '').trim();
    const cleanedCurrent = currentLine.replace(/^(link|portal|website|download|status)\s*:\s*/i, '').trim();
    if (cleanedCurrent && cleanedCurrent.toLowerCase() !== 'link') {
        return cleanedCurrent;
    }

    for (let index = lineIndex - 1; index >= Math.max(0, lineIndex - 2); index -= 1) {
        const previousLine = (lines[index] || '').trim();
        if (!previousLine) continue;
        if (/^(step|overview|important|documents|timeline)/i.test(previousLine)) continue;
        return previousLine.replace(/^[-*]\s*/, '').trim();
    }

    return prettySourceLabel(source);
}

function isExcludedIrrelevantLink(url, contextText) {
    const lowerUrl = String(url).toLowerCase();
    const lowerContext = String(contextText).toLowerCase();

    return IRRELEVANT_LINK_RULES.some(rule =>
        lowerUrl.includes(rule.pattern) &&
        !rule.keywords.some(keyword => lowerContext.includes(keyword))
    );
}

function extractOfficialLinksFromChunks(chunks = [], query = '', reply = '', limit = 3) {
    const links = [];
    const seen = new Set();
    const urlRegex = /(https?:\/\/[^\s)]+)/g;
    const queryTerms = getMeaningfulTerms(query);
    const replyTerms = getMeaningfulTerms(reply).slice(0, 12);
    const contextText = `${query} ${reply}`.toLowerCase();
    const candidates = [];

    for (const chunk of chunks) {
        const lines = String(chunk.text || '').split('\n');

        lines.forEach((line, lineIndex) => {
            let match;
            while ((match = urlRegex.exec(line)) !== null) {
                const url = match[1].replace(/[.,]$/, '');
                if (seen.has(url)) continue;
                if (isExcludedIrrelevantLink(url, contextText)) continue;

                const label = buildLinkLabel(lines, lineIndex, url, chunk.source || '');
                const candidateText = `${label} ${line} ${chunk.source || ''}`.toLowerCase();
                const score =
                    queryTerms.reduce((acc, term) => acc + (candidateText.includes(term) ? 3 : 0), 0) +
                    replyTerms.reduce((acc, term) => acc + (candidateText.includes(term) ? 1 : 0), 0);

                if (score === 0) {
                    continue;
                }

                seen.add(url);
                candidates.push({
                    label,
                    url,
                    score
                });
            }
            urlRegex.lastIndex = 0;
        });
    }

    candidates
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .forEach(candidate => {
            links.push({
                label: candidate.label,
                url: candidate.url
            });
        });

    return links;
}

function sanitizeAssistantText(text = '') {
    return String(text)
        .replace(/\r/g, '')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/__(.*?)__/g, '$1')
        .replace(/\*([^*\n]+)\*/g, '$1')
        .replace(/_([^_\n]+)_/g, '$1')
        .replace(/^#{1,6}\s*/gm, '')
        .replace(/^>\s*/gm, '')
        .replace(/^\s*\*\s+/gm, '- ')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

function buildLinkActionInstruction(link = {}, query = '', reply = '') {
    const context = `${link.label || ''} ${link.url || ''} ${query} ${reply}`.toLowerCase();

    if (/pension|epf|epfo|provident|nps|gratuity/.test(context)) {
        return 'Open this page, find the death or family pension claim section, and note the exact forms, documents, and submission method.';
    }

    if (/insurance|claim|lic|hdfc life|icici pru|bajaj|sbilife|max life|irdai/.test(context)) {
        return 'Open this page, register claim intimation or download the claim form, and note the required documents before submitting.';
    }

    if (/bank|rbi|locker|deposit|fd|rd/.test(context)) {
        return 'Open this page, look for the deceased claim or nominee process, and note which form or branch step applies.';
    }

    if (/death certificate|death registration|municipal|registration/.test(context)) {
        return 'Open this page, look for death registration or certificate services, and note the application steps and required records.';
    }

    if (/mact|tribunal|motor accident|third-party|third party|offending vehicle/.test(context)) {
        return 'Open this page, review the MACT or third-party filing guidance, and note the document checklist and where the claim must be filed.';
    }

    if (/legal heir|succession|probate|property|mutation|certificate/.test(context)) {
        return 'Open this page, review the certificate or transfer requirements, and note the office, court, or documents needed.';
    }

    if (/utility|electricity|water|gas|mobile|telephone|internet/.test(context)) {
        return 'Open this page, look for transfer or closure services, and note the required documents and application method.';
    }

    return 'Open this page and follow the official steps or form process related to the next action I described above.';
}

function enrichOfficialLinks(officialLinks = [], query = '', reply = '') {
    return (officialLinks || []).map(link => ({
        ...link,
        instruction: link.instruction || buildLinkActionInstruction(link, query, reply)
    }));
}

function attachLinkInstruction(text = '', officialLinks = []) {
    if (!officialLinks.length) {
        return text;
    }

    const lowerText = String(text).toLowerCase();
    if (lowerText.includes('link below') || lowerText.includes('links below')) {
        return text;
    }

    const suffix = officialLinks.length === 1
        ? 'I have attached the most relevant official link below. The card below also tells you what to do after opening it.'
        : 'I have attached the most relevant official links below. Each card also tells you what to do after opening it.';

    return `${text}\n\n${suffix}`.trim();
}

async function buildFallbackReply(message, ragChunks = [], accounts = []) {
    if (isGenericQuestion(message)) {
        return [
            'Here are the first steps usually recommended after a death:',
            ...GENERIC_FIRST_STEPS.map((step, index) => `${index + 1}. ${step}`),
            'If you tell me whether you want help with a bank account, insurance, EPF/PF, pension, property, utilities, or an accident claim, I can narrow this down further.'
        ].join('\n');
    }

    const inferredAccountType = inferAccountType(message, accounts);
    if (inferredAccountType) {
        const guidance = await guidanceService.generateForAccount(inferredAccountType);
        return formatGuidanceReply(guidance);
    }

    const actionLines = extractActionLines(ragChunks);
    if (actionLines.length > 0) {
        return [
            'I am having trouble reaching the live AI service right now, but based on the local guidance library, these are the next steps:',
            ...actionLines.map((line, index) => `${index + 1}. ${line}`),
            'If you want, ask again with the exact account, document, or accident topic and I will make this more specific.'
        ].join('\n');
    }

    return [
        'I am having trouble reaching the live AI service right now, but here are the usual first steps:',
        ...GENERIC_FIRST_STEPS.map((step, index) => `${index + 1}. ${step}`),
        'You can also ask about a specific topic like death certificate, bank accounts, insurance, EPF/PF, pension, property, utilities, or accident claims.'
    ].join('\n');
}

function getMockSession(userId) {
    const sessionKey = userId || 'mock-user-id-123';
    return mockChatSessions.get(sessionKey) || {
        history: [],
        caseProfile: chatWorkflowService.getDefaultCaseProfile(),
        chatState: chatWorkflowService.getDefaultChatState()
    };
}

function saveMockSession(userId, session = {}) {
    const sessionKey = userId || 'mock-user-id-123';
    mockChatSessions.set(sessionKey, session);
}

function buildAccountLabel(account = {}) {
    return account.name ? `${account.type} (${account.name})` : account.type;
}

function sortDecisions(decisions = []) {
    const order = { urgent: 0, important: 1, normal: 2 };
    return [...decisions].sort((a, b) => {
        const urgencyDiff = (order[a.urgencyLevel] ?? 3) - (order[b.urgencyLevel] ?? 3);
        if (urgencyDiff !== 0) return urgencyDiff;
        return (a.accountLabel || '').localeCompare(b.accountLabel || '');
    });
}

async function buildAccountDecisionReply(accounts = [], userProfile = {}, caseProfile = {}) {
    const normalizedAccounts = normalizeAccounts(accounts);
    if (normalizedAccounts.length === 0) {
        return null;
    }

    const decisions = await accountDetectionService.generateDecisionSupport(normalizedAccounts, {
        ...userProfile,
        causeOfDeath: caseProfile.causeOfDeath,
        accidentDetails: caseProfile.accidentDetails || {}
    });

    if (!decisions.length) {
        return null;
    }

    const sorted = sortDecisions(decisions);
    const topItems = sorted.slice(0, 4);
    const lines = [
        'I reviewed the accounts we found. Start with the highest-value or time-sensitive items first.'
    ];

    topItems.forEach((decision, index) => {
        lines.push(
            `${index + 1}. ${decision.accountLabel}: ${decision.benefitSummary} Recommended: ${decision.recommendedAction}${decision.recommendedAction === 'Claim' ? ' immediately' : ''}. Urgency: ${decision.urgencyLevel}.`
        );
    });

    lines.push('If you want, I can walk you through the accident insurance path, the third-party claim path, or the bank and nominee steps next.');

    return {
        reply: lines.join('\n'),
        quickReplies: [
            { label: 'Insurance claim path', value: 'Help me file the accident insurance claim.' },
            { label: 'Third-party claim path', value: 'Help me with the third-party claim path.' },
            { label: 'Bank account steps', value: 'Help me with bank account steps.' }
        ],
        taskSuggestions: sorted
            .filter(decision => decision.taskSuggestion)
            .slice(0, 3)
            .map(decision => decision.taskSuggestion),
        officialLinks: caseProfile.causeOfDeath === 'accident'
            ? [
                {
                    label: 'ICICI Lombard third-party claim guide',
                    url: 'https://www.icicilombard.com/motor-insurance/car-insurance/third-party-car-insurance/blogs/how-to-claim-under-third-party-car-insurance'
                },
                {
                    label: 'Bajaj Allianz claim checklist',
                    url: 'https://www.bajajallianz.com/general-insurance-claims.html'
                }
            ]
            : [],
        hasRagData: true
    };
}

function shouldHandleAccountDecisionMessage(message = '') {
    const lower = message.toLowerCase();
    return (
        lower.includes('help me decide') ||
        lower.includes('detected accounts') ||
        lower.includes('multiple accounts') ||
        lower.includes('what should i do with the accounts')
    );
}

function buildPromptContext({ userProfile, caseProfile, chatState, ragChunks }) {
    return `You are Sahara, a compassionate post-bereavement navigation assistant for India. Help bereaved families navigate legal, financial, digital account closure, and accident-related claims after a loved one's death.

USER PROFILE:
Name: ${userProfile.name || 'User'}
Relationship: ${userProfile.relationship || 'Unknown'}
State: ${userProfile.state || 'Unknown'}
Employment: ${userProfile.employment || 'Unknown'}
Accounts: ${(userProfile.accounts || []).map(account => account.type).join(', ') || 'None identified'}

CASE CONTEXT:
Cause of death: ${caseProfile.causeOfDeath || 'unknown'}
Another vehicle involved: ${caseProfile.accidentDetails?.anotherVehicle || 'unknown'}
Active workflow: ${chatState.activeFlow || 'none'}
Current step index: ${chatState.currentStepIndex || 0}

RETRIEVED KNOWLEDGE BASE:
${ragChunks.map(chunk => chunk.text).join('\n\n')}

INSTRUCTIONS:
- Be warm, empathetic, and concise
- Keep responses under 180 words unless detailed steps are requested
- Use plain text only
- Never use markdown markers like *, **, _, or # headings
- Prefer one clear next step over long lists
- If the context is accident-related, preserve the step-by-step flow and do not skip essential evidence like FIR, post-mortem, medical records, vehicle details, insurance identification, or MACT where relevant
- If you suggest a specific action, you may add a task tag at the end in this exact format:
[TASK: Task Name | Category | Priority | Deadline]
Categories: bank, insurance, digital, investment, pension, property, tax, legal, utility, government, general
Priority: normal, important, urgent
Deadline examples: Within 24 hours, Within 3 days, Within 30 days`;
}

function parseTaskSuggestions(modelReply = '') {
    const taskSuggestions = [];
    const taskRegex = /\[TASK:\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*(?:\|\s*(.*?))?\]/g;
    let match;
    let cleanReply = modelReply;

    while ((match = taskRegex.exec(modelReply)) !== null) {
        taskSuggestions.push({
            name: match[1],
            category: (match[2] || 'general').toLowerCase(),
            priority: (match[3] || 'normal').toLowerCase(),
            deadline: (match[4] || '').trim()
        });
        cleanReply = cleanReply.replace(match[0], '').trim();
    }

    return { cleanReply, taskSuggestions };
}

function buildHistoryMessage(role, payload) {
    if (role === 'user') {
        return { role, content: payload.content };
    }

    return {
        role,
        content: payload.reply,
        sources: payload.sources || [],
        showDocCTA: payload.showDocCTA || false,
        taskSuggestions: payload.taskSuggestions || [],
        officialLinks: payload.officialLinks || [],
        quickReplies: payload.quickReplies || [],
        hasRagData: payload.hasRagData
    };
}

async function persistConversation({
    dbUser,
    historyOwnerId,
    history,
    caseProfile,
    chatState
}) {
    if (dbUser) {
        dbUser.chatHistory = history;
        dbUser.caseProfile = caseProfile;
        dbUser.chatState = chatState;
        await dbUser.save();
        return;
    }

    saveMockSession(historyOwnerId, {
        history,
        caseProfile,
        chatState
    });
}

router.get('/:userId', async (req, res, next) => {
    try {
        if (!global.USE_DB || req.params.userId === 'mock-user-id-123') {
            return res.json(getMockSession(req.params.userId).history);
        }

        const user = await User.findById(req.params.userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json(user.chatHistory || []);
    } catch (err) {
        next(err);
    }
});

router.post('/', async (req, res, next) => {
    try {
        const { message, history = [], userId, accounts = [], caseProfile: clientCaseProfile } = req.body;
        const historyOwnerId = userId || 'mock-user-id-123';
        const incomingMessage = String(message || '').trim();

        let userProfile = { name: 'User', relationship: '', state: '', employment: '', accounts: [] };
        let dbUser = null;
        let caseProfile = chatWorkflowService.getDefaultCaseProfile();
        let chatState = chatWorkflowService.getDefaultChatState();

        if (global.USE_DB && userId && userId !== 'mock-user-id-123') {
            dbUser = await User.findById(userId);
            if (dbUser) {
                userProfile = dbUser;
                caseProfile = chatWorkflowService.normalizeCaseProfile(dbUser.caseProfile);
                chatState = chatWorkflowService.normalizeChatState(dbUser.chatState);
            }
        } else {
            const session = getMockSession(historyOwnerId);
            caseProfile = chatWorkflowService.normalizeCaseProfile(clientCaseProfile || session.caseProfile);
            chatState = chatWorkflowService.normalizeChatState(session.chatState);
        }

        const mergedAccounts = dedupeAccounts([
            ...normalizeAccounts(accounts),
            ...normalizeAccounts(userProfile.accounts || [])
        ]);

        const structured = chatWorkflowService.processInput({
            message: incomingMessage,
            caseProfile,
            chatState
        });

        caseProfile = structured.caseProfile;
        chatState = structured.chatState;

        if (structured.handled) {
            const structuredLinks = enrichOfficialLinks(
                structured.response.officialLinks || [],
                incomingMessage,
                structured.response.reply
            );
            const structuredReply = attachLinkInstruction(
                sanitizeAssistantText(structured.response.reply),
                structuredLinks
            );
            const aiReply = {
                ...structured.response,
                reply: structuredReply,
                officialLinks: structuredLinks,
                sources: [],
                showDocCTA: structuredReply.toLowerCase().includes('document') || structuredReply.toLowerCase().includes('form')
            };

            const nextHistory = [
                ...history,
                buildHistoryMessage('user', { content: incomingMessage }),
                buildHistoryMessage('assistant', aiReply)
            ];

            await persistConversation({
                dbUser,
                historyOwnerId,
                history: nextHistory,
                caseProfile,
                chatState
            });

            return res.json({
                ...aiReply,
                caseProfile,
                chatState
            });
        }

        if (incomingMessage.toLowerCase() === 'not now.' || incomingMessage.toLowerCase() === 'not now') {
            const aiReply = {
                reply: sanitizeAssistantText('Of course. We can come back to the account decisions whenever you are ready.'),
                sources: [],
                showDocCTA: false,
                taskSuggestions: [],
                officialLinks: [],
                quickReplies: []
            };

            const nextHistory = [
                ...history,
                buildHistoryMessage('user', { content: incomingMessage }),
                buildHistoryMessage('assistant', aiReply)
            ];

            await persistConversation({
                dbUser,
                historyOwnerId,
                history: nextHistory,
                caseProfile,
                chatState
            });

            return res.json({
                ...aiReply,
                caseProfile,
                chatState
            });
        }

        if (shouldHandleAccountDecisionMessage(incomingMessage)) {
            const accountDecisionReply = await buildAccountDecisionReply(mergedAccounts, userProfile, caseProfile);
            if (accountDecisionReply) {
                const enrichedDecisionLinks = enrichOfficialLinks(
                    accountDecisionReply.officialLinks || [],
                    incomingMessage,
                    accountDecisionReply.reply
                );
                const decisionReplyText = attachLinkInstruction(
                    sanitizeAssistantText(accountDecisionReply.reply),
                    enrichedDecisionLinks
                );
                const nextHistory = [
                    ...history,
                    buildHistoryMessage('user', { content: incomingMessage }),
                    buildHistoryMessage('assistant', {
                        ...accountDecisionReply,
                        reply: decisionReplyText,
                        officialLinks: enrichedDecisionLinks,
                        sources: [],
                        showDocCTA: false
                    })
                ];

                await persistConversation({
                    dbUser,
                    historyOwnerId,
                    history: nextHistory,
                    caseProfile,
                    chatState
                });

                return res.json({
                    ...accountDecisionReply,
                    reply: decisionReplyText,
                    officialLinks: enrichedDecisionLinks,
                    sources: [],
                    showDocCTA: false,
                    caseProfile,
                    chatState
                });
            }
        }

        const ragHints = chatWorkflowService.getRagHints(caseProfile, chatState);
        const ragQuery = [incomingMessage, ...ragHints].filter(Boolean).join(' ');
        const ragChunks = await ragService.retrieve(ragQuery, getAccountTypes(mergedAccounts), 5);

        const promptContext = buildPromptContext({
            userProfile,
            caseProfile,
            chatState,
            ragChunks
        });

        const reply = await geminiService.chat(promptContext, history, incomingMessage);
        const usedFallbackReply = !reply || reply === SERVICE_INTERRUPTION_MESSAGE;
        const modelReply = usedFallbackReply
            ? await buildFallbackReply(incomingMessage, ragChunks, mergedAccounts)
            : reply;
        const { cleanReply, taskSuggestions } = parseTaskSuggestions(modelReply);
        const officialLinks = enrichOfficialLinks(
            extractOfficialLinksFromChunks(ragChunks, incomingMessage, cleanReply),
            incomingMessage,
            cleanReply
        );
        const sanitizedReply = attachLinkInstruction(
            sanitizeAssistantText(cleanReply),
            officialLinks
        );
        const showDocCTA = sanitizedReply.toLowerCase().includes('document') || sanitizedReply.toLowerCase().includes('form');
        const quickReplies = chatWorkflowService.getQuickRepliesForState(caseProfile, chatState);

        const aiReply = {
            reply: sanitizedReply,
            sources: ragChunks.map(chunk => chunk.source),
            showDocCTA,
            taskSuggestions,
            officialLinks,
            quickReplies,
            hasRagData: ragChunks.length > 0
        };

        const nextHistory = [
            ...history,
            buildHistoryMessage('user', { content: incomingMessage }),
            buildHistoryMessage('assistant', aiReply)
        ];

        await persistConversation({
            dbUser,
            historyOwnerId,
            history: nextHistory,
            caseProfile,
            chatState
        });

        res.json({
            ...aiReply,
            caseProfile,
            chatState
        });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
