const CAUSE_OPTIONS = [
    { label: 'Natural', value: 'Natural' },
    { label: 'Accident', value: 'Accident' },
    { label: 'Medical', value: 'Medical' },
    { label: 'Not sure', value: 'Not sure' }
];

const TOPIC_OPTIONS = [
    { label: 'Death certificate', value: 'Help me with the death certificate.' },
    { label: 'Insurance claims', value: 'Help me with insurance claims.' },
    { label: 'Bank accounts', value: 'Help me with bank account steps.' },
    { label: 'Nominee vs legal heir', value: 'Explain nominee vs legal heir.' }
];

const OFFICIAL_LINKS = {
    fir: [
        {
            label: 'HDFC ERGO motor claim steps',
            url: 'https://www.hdfcergo.com/claim/register-car-insurance-claim'
        },
        {
            label: 'Bajaj Allianz claim checklist',
            url: 'https://www.bajajallianz.com/general-insurance-claims.html'
        }
    ],
    accidentDocuments: [
        {
            label: 'HDFC Life accidental death documents',
            url: 'https://www.hdfclife.com/claims'
        },
        {
            label: 'HDFC ERGO accident claim process',
            url: 'https://www.hdfcergo.com/claim/register-group-personal-insurance-claim'
        }
    ],
    thirdParty: [
        {
            label: 'ICICI Lombard third-party claim guide',
            url: 'https://www.icicilombard.com/motor-insurance/car-insurance/third-party-car-insurance/blogs/how-to-claim-under-third-party-car-insurance'
        },
        {
            label: 'Delhi MACT filing documents',
            url: 'https://session.delhi.gov.in/session/motor-accident-claims-tribunals'
        }
    ]
};

const buildQuickReply = (label, value = label) => ({ label, value });

const buildTask = (name, category, priority, deadline, sub) => ({
    name,
    category,
    priority,
    deadline,
    sub
});

const withFlowControls = (quickReplies = []) => ([
    ...quickReplies,
    buildQuickReply('Next step'),
    buildQuickReply('Explain'),
    buildQuickReply('Go back')
]);

const ACCIDENT_GENERAL_STEPS = [
    {
        title: 'File the FIR first',
        body: [
            'Register the FIR at the nearest police station and keep the FIR number, station name, and a copy of the complaint.',
            'In fatal accident cases, the FIR is usually the first legal record insurers and investigators rely on.'
        ].join('\n'),
        explain: 'This step matters because insurance teams, police investigators, and courts often ask for the FIR before they treat the accident as a formally recorded event.',
        taskSuggestions: [
            buildTask(
                'File FIR',
                'legal',
                'urgent',
                'Within 24 hours',
                'Register the accident and keep the FIR copy, station details, and complaint number.'
            )
        ],
        officialLinks: OFFICIAL_LINKS.fir
    },
    {
        title: 'Collect the post-mortem report',
        body: [
            'Ask the investigating officer or hospital where the post-mortem report will be issued and keep any acknowledgment if it is still pending.',
            'For accidental death claims, insurers often ask for the post-mortem report together with the police inquest or panchnama.'
        ].join('\n'),
        explain: 'The post-mortem report helps connect the death to the accident and is commonly requested in accidental death, rider benefit, and legal compensation matters.',
        taskSuggestions: [
            buildTask(
                'Collect post-mortem report',
                'legal',
                'important',
                'Within 3 days',
                'Track the issuing hospital or police contact and collect the final report or acknowledgment.'
            )
        ],
        officialLinks: OFFICIAL_LINKS.accidentDocuments
    },
    {
        title: 'Gather hospital and medical records',
        body: [
            'Collect the MLC, admission papers, discharge summary, emergency notes, prescriptions, scans, bills, and payment receipts.',
            'If there was treatment before death, keep the hospital timeline in one folder so you can reuse it across insurers and legal filings.'
        ].join('\n'),
        explain: 'Medical records show what treatment happened, how severe the injuries were, and what costs were incurred before death.',
        taskSuggestions: [
            buildTask(
                'Collect hospital and medical records',
                'government',
                'important',
                'Within 7 days',
                'Gather MLC, discharge summary, bills, scans, prescriptions, and emergency notes.'
            )
        ],
        officialLinks: OFFICIAL_LINKS.accidentDocuments
    },
    {
        title: 'Preserve vehicle and accident details',
        body: [
            'Save the vehicle number, owner details, driver name, driving licence copy, RC copy, insurance details, witness contacts, photos, and garage or towing receipts.',
            'Even partial details are useful, so write them down now before evidence becomes harder to trace.'
        ].join('\n'),
        explain: 'Accident evidence becomes weaker over time. Preserving the vehicle trail early helps both insurance handling and any later compensation claim.',
        taskSuggestions: [
            buildTask(
                'Compile vehicle and accident evidence',
                'legal',
                'important',
                'Within 48 hours',
                'Preserve photos, witness contacts, RC, DL, insurance details, and towing or garage records.'
            )
        ],
        officialLinks: OFFICIAL_LINKS.fir
    },
    {
        title: 'Identify every insurance path',
        body: [
            'Check for life insurance with accidental benefit riders, personal accident cover, employer group cover, motor insurance, and health insurance for treatment expenses.',
            'Search SMS and email for policy number, insurance premium, claim intimation, policy bond, or transaction alert.'
        ].join('\n'),
        explain: 'Families often miss compensation because they only look for one policy. Accident cases can involve more than one insurer or benefit.',
        taskSuggestions: [
            buildTask(
                'File insurance claim',
                'insurance',
                'urgent',
                'Within 48 hours',
                'Identify applicable policies and start claim intimation with the insurer or employer.'
            )
        ],
        officialLinks: OFFICIAL_LINKS.accidentDocuments
    },
    {
        title: 'Review the legal claim path',
        body: [
            'Once the FIR, post-mortem, medical file, and vehicle evidence are ready, review whether there is a third-party compensation claim, a personal accident claim, or only insurer-specific submissions.',
            'If another vehicle caused the accident, I can switch you into the MACT compensation path next.'
        ].join('\n'),
        explain: 'This step helps you decide whether to stop at insurer submissions or also pursue a compensation case for financial loss caused by another party.',
        taskSuggestions: [],
        officialLinks: OFFICIAL_LINKS.thirdParty
    }
];

const THIRD_PARTY_STEPS = [
    {
        title: 'File the FIR first',
        body: [
            'Because another vehicle was involved, the FIR anchors the police record, insurer communication, and MACT claim.',
            'Without an FIR, proving the accident, the offending vehicle, and the sequence of events becomes much harder.'
        ].join('\n'),
        explain: 'This is the legal starting point for a third-party claim because it creates the first formal record of the accident and the vehicles involved.',
        taskSuggestions: [
            buildTask(
                'File FIR',
                'legal',
                'urgent',
                'Within 24 hours',
                'Register the accident and keep the FIR copy, complaint number, and police station details.'
            )
        ],
        officialLinks: OFFICIAL_LINKS.fir
    },
    {
        title: 'Collect evidence, post-mortem, and medical records',
        body: [
            'Keep photos, witness names, hospital records, MLC, bills, the post-mortem report, and any police panchnama or inquest papers together.',
            'These records support both the death claim and the compensation case.'
        ].join('\n'),
        explain: 'Third-party claims are document heavy. If the evidence trail is incomplete, the insurer or tribunal may challenge the claim later.',
        taskSuggestions: [
            buildTask(
                'Collect post-mortem report',
                'legal',
                'important',
                'Within 3 days',
                'Combine post-mortem papers with hospital records, witness contacts, and scene evidence.'
            )
        ],
        officialLinks: OFFICIAL_LINKS.accidentDocuments
    },
    {
        title: 'Identify the offending vehicle and insurer',
        body: [
            'Record the other vehicle number, owner details, driver details, RC, driving licence, and insurance company if known.',
            'If the number is incomplete, keep whatever partial details, CCTV leads, or witness descriptions you have and follow up with the police.'
        ].join('\n'),
        explain: 'The MACT claim is much easier to file and defend when the offending vehicle and its insurer are clearly identified.',
        taskSuggestions: [
            buildTask(
                'Identify offending vehicle details',
                'legal',
                'urgent',
                'Within 7 days',
                'Collect vehicle number, RC, licence, owner details, insurer name, and any witness or CCTV leads.'
            )
        ],
        officialLinks: OFFICIAL_LINKS.thirdParty
    },
    {
        title: 'Prepare the MACT compensation filing',
        body: [
            'If another vehicle caused the death, the family may be eligible to seek compensation through the Motor Accident Claims Tribunal.',
            'This claim can cover financial dependency loss, medical expenses, funeral expenses, and other heads the tribunal allows.'
        ].join('\n'),
        explain: 'The MACT route is the formal legal path for motor accident compensation against the offending vehicle and its insurer.',
        taskSuggestions: [
            buildTask(
                'Submit MACT application',
                'legal',
                'urgent',
                'Within 30 days',
                'Prepare the MACT filing packet and submit it with the available police, medical, and identity records.'
            )
        ],
        officialLinks: OFFICIAL_LINKS.thirdParty
    },
    {
        title: 'Submit the document set and track the claim',
        body: [
            'Keep the FIR, post-mortem report, death certificate, claimant identity proof, relationship proof, income proof, hospital papers, driving licence copy, RC copy, and insurance details ready.',
            'If you do not file, compensation may be delayed or lost and key evidence can weaken over time.'
        ].join('\n'),
        explain: 'The final filing packet is what turns the accident record into a compensation case that the tribunal and insurer can process.',
        taskSuggestions: [
            buildTask(
                'File insurance claim',
                'insurance',
                'urgent',
                'Within 48 hours',
                'Notify the insurer and preserve every acknowledgment while the MACT claim is prepared.'
            )
        ],
        officialLinks: OFFICIAL_LINKS.thirdParty
    }
];

function getDefaultCaseProfile() {
    return {
        causeOfDeath: '',
        accidentDetails: {
            anotherVehicle: '',
            offendingVehicleKnown: '',
            firFiled: ''
        }
    };
}

function getDefaultChatState() {
    return {
        pendingQuestion: '',
        activeFlow: '',
        currentStepIndex: 0
    };
}

function normalizeCaseProfile(profile = {}) {
    const defaults = getDefaultCaseProfile();
    return {
        ...defaults,
        ...profile,
        accidentDetails: {
            ...defaults.accidentDetails,
            ...(profile.accidentDetails || {})
        }
    };
}

function normalizeChatState(state = {}) {
    const defaults = getDefaultChatState();
    return {
        ...defaults,
        ...state
    };
}

function normalizeMessage(message = '') {
    return message.toLowerCase().replace(/\s+/g, ' ').trim();
}

function parseCauseOfDeath(message = '') {
    const normalized = normalizeMessage(message);

    if (!normalized) return '';
    if (normalized === 'natural' || /\bnatural\b/.test(normalized)) return 'natural';
    if (normalized === 'medical' || /\bmedical\b/.test(normalized)) return 'medical';
    if (normalized === 'not sure' || /\bnot sure\b|\bunsure\b|\bdon'?t know\b|\bdo not know\b/.test(normalized)) return 'not_sure';
    if (normalized === 'accident' || /\baccident\b|\bcrash\b|\bcollision\b|\bhit and run\b|\broad accident\b|\bvehicle accident\b/.test(normalized)) return 'accident';

    return '';
}

function parseVehicleInvolvement(message = '') {
    const normalized = normalizeMessage(message);

    if (
        normalized === 'another vehicle involved' ||
        /\banother vehicle\b|\bother vehicle\b|\bthird party\b|\bhit by\b|\bcaused by another vehicle\b/.test(normalized)
    ) {
        return 'yes';
    }

    if (
        normalized === 'single-vehicle / unsure' ||
        /\bsingle vehicle\b|\bsingle-vehicle\b|\bno other vehicle\b|\bnot another vehicle\b|\bself accident\b/.test(normalized)
    ) {
        return 'no';
    }

    if (/\bnot sure\b|\bunsure\b|\bunknown\b/.test(normalized)) {
        return 'not_sure';
    }

    return '';
}

function isNextStep(message = '') {
    const normalized = normalizeMessage(message);
    return normalized === 'next' || normalized === 'next step' || normalized === 'continue';
}

function isExplain(message = '') {
    const normalized = normalizeMessage(message);
    return normalized === 'explain' || normalized === 'can you explain that more simply?' || normalized === 'explain more';
}

function isGoBack(message = '') {
    const normalized = normalizeMessage(message);
    return normalized === 'go back' || normalized === 'go back to the previous step' || normalized === 'previous step';
}

function mentionsDeath(message = '') {
    return /\bdeath\b|\bdied\b|\bdeceased\b|\bpassed away\b|\bexpired\b|\bloss of\b|\blost my\b/.test(normalizeMessage(message));
}

function buildCausePrompt(prefix = '') {
    const parts = [];
    if (prefix) {
        parts.push(prefix);
    }
    parts.push('Could you please let me know the cause of death? This helps me guide you correctly.');

    return {
        reply: parts.join('\n\n'),
        quickReplies: CAUSE_OPTIONS,
        taskSuggestions: [],
        officialLinks: []
    };
}

function buildAccidentIntro() {
    return {
        reply: [
            'I am sorry this happened. We will take this one step at a time.',
            `Step 1 of ${ACCIDENT_GENERAL_STEPS.length}: ${ACCIDENT_GENERAL_STEPS[0].title}.`,
            ACCIDENT_GENERAL_STEPS[0].body,
            'If another vehicle caused the accident, tell me now so I can switch you to the third-party compensation path as well.'
        ].join('\n'),
        quickReplies: [
            buildQuickReply('Another vehicle involved'),
            buildQuickReply('Single-vehicle / unsure'),
            buildQuickReply('Explain'),
            buildQuickReply('Go back')
        ],
        taskSuggestions: ACCIDENT_GENERAL_STEPS[0].taskSuggestions,
        officialLinks: ACCIDENT_GENERAL_STEPS[0].officialLinks,
        hasRagData: true
    };
}

function buildNonAccidentReply(causeOfDeath) {
    const labelMap = {
        natural: 'natural causes',
        medical: 'a medical issue',
        not_sure: 'an uncertain cause'
    };

    return {
        reply: `Thank you. I will keep the guidance tailored to ${labelMap[causeOfDeath] || 'the situation'} and keep it step by step. Tell me the first process you want help with, or choose a topic below.`,
        quickReplies: TOPIC_OPTIONS,
        taskSuggestions: [],
        officialLinks: []
    };
}

function getFlowSteps(flow) {
    return flow === 'third_party_claim' ? THIRD_PARTY_STEPS : ACCIDENT_GENERAL_STEPS;
}

function buildFlowStepReply(flow, stepIndex, extraIntro = '') {
    const steps = getFlowSteps(flow);
    const boundedIndex = Math.max(0, Math.min(stepIndex, steps.length - 1));
    const step = steps[boundedIndex];
    const parts = [];

    if (extraIntro) {
        parts.push(extraIntro);
    }

    if (flow === 'third_party_claim' && boundedIndex === 1) {
        parts.push('Because another vehicle was involved, the family may be eligible to seek compensation through MACT in addition to insurance submissions.');
        parts.push('What you can gain: compensation for dependency loss, funeral expenses, medical expenses, and other heads the tribunal allows.');
        parts.push('Risk of not filing: the accident record, vehicle trail, and witness evidence become harder to prove later.');
        parts.push('Expected process: FIR -> evidence and reports -> identify the offending vehicle and insurer -> file the MACT claim -> submit documents and track the case.');
    }

    parts.push(`Step ${boundedIndex + 1} of ${steps.length}: ${step.title}.`);
    parts.push(step.body);

    return {
        reply: parts.join('\n'),
        quickReplies: withFlowControls(),
        taskSuggestions: step.taskSuggestions,
        officialLinks: step.officialLinks,
        hasRagData: true
    };
}

function buildEndOfFlowReply(flow, caseProfile) {
    const canSwitchToThirdParty = flow !== 'third_party_claim' && caseProfile.accidentDetails.anotherVehicle === 'yes';
    const quickReplies = canSwitchToThirdParty
        ? [
            buildQuickReply('Third-party claim path', 'Help me with the third-party claim path.'),
            buildQuickReply('Insurance claim path', 'Help me file the accident insurance claim.'),
            buildQuickReply('Go back')
        ]
        : [
            buildQuickReply('Insurance claim path', 'Help me file the accident insurance claim.'),
            buildQuickReply('Account decisions', 'Help me decide what to do with the detected accounts.'),
            buildQuickReply('Go back')
        ];

    return {
        reply: 'We have covered the core accident checklist. I can now help you with insurance claims, account decisions, or the third-party compensation path.',
        quickReplies,
        taskSuggestions: [],
        officialLinks: OFFICIAL_LINKS.thirdParty,
        hasRagData: true
    };
}

function buildExplainReply(flow, stepIndex) {
    const steps = getFlowSteps(flow);
    const step = steps[Math.max(0, Math.min(stepIndex, steps.length - 1))];

    return {
        reply: `Here is why this step matters: ${step.explain}`,
        quickReplies: withFlowControls(),
        taskSuggestions: step.taskSuggestions,
        officialLinks: step.officialLinks,
        hasRagData: true
    };
}

function getQuickRepliesForState(caseProfile, chatState) {
    if (chatState.pendingQuestion === 'cause_of_death') {
        return CAUSE_OPTIONS;
    }

    if (chatState.pendingQuestion === 'accident_vehicle_involvement') {
        return [
            buildQuickReply('Another vehicle involved'),
            buildQuickReply('Single-vehicle / unsure'),
            buildQuickReply('Explain'),
            buildQuickReply('Go back')
        ];
    }

    if (chatState.activeFlow) {
        return withFlowControls();
    }

    if (caseProfile.causeOfDeath && caseProfile.causeOfDeath !== 'accident') {
        return TOPIC_OPTIONS;
    }

    return [];
}

function getRagHints(caseProfile, chatState) {
    const hints = [];

    if (caseProfile.causeOfDeath) {
        hints.push(`cause of death ${caseProfile.causeOfDeath}`);
    }

    if (chatState.activeFlow === 'third_party_claim') {
        hints.push('third party motor accident compensation MACT FIR post mortem offending vehicle');
    } else if (caseProfile.causeOfDeath === 'accident') {
        hints.push('accident FIR post mortem hospital records vehicle details insurance claim');
    }

    return hints;
}

function processInput({ message, caseProfile, chatState }) {
    const normalizedCaseProfile = normalizeCaseProfile(caseProfile);
    const normalizedChatState = normalizeChatState(chatState);
    const causeSelection = parseCauseOfDeath(message);
    const vehicleSelection = parseVehicleInvolvement(message);

    if (normalizedChatState.pendingQuestion === 'cause_of_death') {
        if (isGoBack(message)) {
            return {
                handled: true,
                caseProfile: normalizedCaseProfile,
                chatState: normalizedChatState,
                response: buildCausePrompt()
            };
        }

        if (isExplain(message)) {
            return {
                handled: true,
                caseProfile: normalizedCaseProfile,
                chatState: normalizedChatState,
                response: buildCausePrompt('I ask because accident cases usually need FIR, post-mortem, medical, insurance, and sometimes MACT steps that are different from natural or medical death cases.')
            };
        }

        if (!causeSelection) {
            return {
                handled: true,
                caseProfile: normalizedCaseProfile,
                chatState: normalizedChatState,
                response: buildCausePrompt('Please choose one of the cause options so I can guide you correctly.')
            };
        }

        normalizedCaseProfile.causeOfDeath = causeSelection;
        normalizedChatState.pendingQuestion = '';
        normalizedChatState.currentStepIndex = 0;
        normalizedChatState.activeFlow = '';

        if (causeSelection === 'accident') {
            normalizedChatState.pendingQuestion = 'accident_vehicle_involvement';
            return {
                handled: true,
                caseProfile: normalizedCaseProfile,
                chatState: normalizedChatState,
                response: buildAccidentIntro()
            };
        }

        return {
            handled: true,
            caseProfile: normalizedCaseProfile,
            chatState: normalizedChatState,
            response: buildNonAccidentReply(causeSelection)
        };
    }

    if (!normalizedCaseProfile.causeOfDeath && mentionsDeath(message)) {
        normalizedChatState.pendingQuestion = 'cause_of_death';
        return {
            handled: true,
            caseProfile: normalizedCaseProfile,
            chatState: normalizedChatState,
            response: buildCausePrompt()
        };
    }

    if (normalizedChatState.pendingQuestion === 'accident_vehicle_involvement') {
        if (isGoBack(message)) {
            normalizedChatState.pendingQuestion = 'cause_of_death';
            normalizedCaseProfile.causeOfDeath = '';
            return {
                handled: true,
                caseProfile: normalizedCaseProfile,
                chatState: normalizedChatState,
                response: buildCausePrompt()
            };
        }

        if (isExplain(message)) {
            return {
                handled: true,
                caseProfile: normalizedCaseProfile,
                chatState: normalizedChatState,
                response: {
                    ...buildAccidentIntro(),
                    reply: 'I ask about another vehicle because that changes whether the family may pursue compensation through the Motor Accident Claims Tribunal in addition to insurance claims.'
                }
            };
        }

        if (isNextStep(message) || !vehicleSelection) {
            return {
                handled: true,
                caseProfile: normalizedCaseProfile,
                chatState: normalizedChatState,
                response: {
                    ...buildAccidentIntro(),
                    reply: 'Before I move on, please tell me whether another vehicle was involved. That changes the claim path.'
                }
            };
        }

        normalizedCaseProfile.accidentDetails.anotherVehicle = vehicleSelection;
        normalizedChatState.pendingQuestion = '';

        if (vehicleSelection === 'yes') {
            normalizedChatState.activeFlow = 'third_party_claim';
            normalizedChatState.currentStepIndex = 1;
            return {
                handled: true,
                caseProfile: normalizedCaseProfile,
                chatState: normalizedChatState,
                response: buildFlowStepReply('third_party_claim', 1)
            };
        }

        normalizedChatState.activeFlow = 'accident_general';
        normalizedChatState.currentStepIndex = 1;
        return {
            handled: true,
            caseProfile: normalizedCaseProfile,
            chatState: normalizedChatState,
            response: buildFlowStepReply('accident_general', 1)
        };
    }

    if (normalizedChatState.activeFlow) {
        const steps = getFlowSteps(normalizedChatState.activeFlow);

        if (isExplain(message)) {
            return {
                handled: true,
                caseProfile: normalizedCaseProfile,
                chatState: normalizedChatState,
                response: buildExplainReply(normalizedChatState.activeFlow, normalizedChatState.currentStepIndex)
            };
        }

        if (isGoBack(message)) {
            if (normalizedChatState.currentStepIndex <= 1) {
                normalizedChatState.pendingQuestion = 'accident_vehicle_involvement';
                normalizedChatState.activeFlow = '';
                normalizedChatState.currentStepIndex = 0;
                return {
                    handled: true,
                    caseProfile: normalizedCaseProfile,
                    chatState: normalizedChatState,
                    response: buildAccidentIntro()
                };
            }

            normalizedChatState.currentStepIndex -= 1;
            return {
                handled: true,
                caseProfile: normalizedCaseProfile,
                chatState: normalizedChatState,
                response: buildFlowStepReply(normalizedChatState.activeFlow, normalizedChatState.currentStepIndex)
            };
        }

        if (isNextStep(message)) {
            if (normalizedChatState.currentStepIndex >= steps.length - 1) {
                return {
                    handled: true,
                    caseProfile: normalizedCaseProfile,
                    chatState: normalizedChatState,
                    response: buildEndOfFlowReply(normalizedChatState.activeFlow, normalizedCaseProfile)
                };
            }

            normalizedChatState.currentStepIndex += 1;
            return {
                handled: true,
                caseProfile: normalizedCaseProfile,
                chatState: normalizedChatState,
                response: buildFlowStepReply(normalizedChatState.activeFlow, normalizedChatState.currentStepIndex)
            };
        }
    }

    if (
        normalizedCaseProfile.causeOfDeath === 'accident' &&
        /third-party claim path|third party claim path|mact/i.test(message)
    ) {
        normalizedChatState.activeFlow = 'third_party_claim';
        normalizedChatState.pendingQuestion = '';
        normalizedChatState.currentStepIndex = 1;
        normalizedCaseProfile.accidentDetails.anotherVehicle = normalizedCaseProfile.accidentDetails.anotherVehicle || 'yes';

        return {
            handled: true,
            caseProfile: normalizedCaseProfile,
            chatState: normalizedChatState,
            response: buildFlowStepReply('third_party_claim', 1)
        };
    }

    return {
        handled: false,
        caseProfile: normalizedCaseProfile,
        chatState: normalizedChatState
    };
}

module.exports = {
    processInput,
    normalizeCaseProfile,
    normalizeChatState,
    getDefaultCaseProfile,
    getDefaultChatState,
    getQuickRepliesForState,
    getRagHints
};
