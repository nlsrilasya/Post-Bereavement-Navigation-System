const gemini = require('./geminiService');

const DETECTION_PROMPT = `You are a strict financial account detection assistant. Analyze the given text and identify ONLY the financial, insurance, vehicle, government, loan, or digital accounts explicitly mentioned. Do NOT guess, assume, or hallucinate accounts. If an account is not clearly stated, do not include it.

For each account found, extract:
- type: The account category (examples: "Bank Account", "Life Insurance", "Motor Insurance", "Personal Accident Cover", "Health Insurance", "EPF/PF", "Demat/Stocks", "UPI Wallet", "Mutual Funds", "PPF", "NPS", "Fixed Deposit", "Credit Card", "Vehicle Registration", "Vehicle Loan", "Home Loan", "Personal Loan", "Loan Protection", "Real Estate", "Social Media Account", "Subscription Service", "Digital Wallet", "Pension")
- name: Specific institution or service name if mentioned (for example "SBI", "LIC", "HDFC ERGO", "ICICI Lombard")
- note: Any extra detail such as account number last 4 digits, policy number, vehicle number, premium reference, or claim reference
- confidence: "low" | "medium" | "high"
- accountCategory: Classify into one of: "Bank" | "Insurance" | "Loan" | "Government" | "Digital" | "Investment" | "Property"

Return ONLY a valid JSON array.

Example:
[
  { "type": "Bank Account", "name": "SBI", "note": "XXXX1234", "confidence": "high", "accountCategory": "Bank" },
  { "type": "Motor Insurance", "name": "ICICI Lombard", "note": "Policy no. 12345678", "confidence": "medium", "accountCategory": "Insurance" }
]

If no accounts are found, return an empty array [].
Do NOT include any explanation or text outside the JSON array.`;

function normalizeAccount(account = {}) {
    return {
        type: account.type || 'Unknown',
        name: account.name || '',
        note: account.note || '',
        confidence: account.confidence || 'low',
        accountCategory: account.accountCategory || 'Digital',
        detectedBy: account.detectedBy || 'manual'
    };
}

function buildAccountLabel(account = {}) {
    return account.name ? `${account.type} (${account.name})` : account.type;
}

function includesAny(value = '', patterns = []) {
    const lower = value.toLowerCase();
    return patterns.some(pattern => lower.includes(pattern));
}

function buildTaskSuggestion(name, category, priority, deadline, sub) {
    return { name, category, priority, deadline, sub };
}

exports.detectFromDocument = async (text) => {
    return _detect(text, 'document');
};

exports.detectFromText = async (text, source = 'email') => {
    return _detect(text, source);
};

exports.generateDecisionSupport = async (accounts, userProfile = {}) => {
    if (!accounts || accounts.length === 0) return [];

    const causeOfDeath = String(userProfile.causeOfDeath || '').toLowerCase();
    const isAccidentCase = causeOfDeath === 'accident';

    return accounts.map((rawAccount, index) => {
        const account = normalizeAccount(rawAccount);
        const type = `${account.type} ${account.name} ${account.note}`.toLowerCase();
        const accountLabel = buildAccountLabel(account);

        let whatItIs = 'A financial, insurance, or digital relationship connected to the deceased.';
        let whatToGain = 'Potential funds, benefits, or evidence linked to this account.';
        let benefitSummary = 'This item may hold value or evidence, so it should be reviewed.';
        let risksOfIgnoring = 'Important funds or records may be delayed, missed, or become harder to recover.';
        let recommendedAction = 'Investigate';
        let recommendationReason = 'There may be value or evidence here, but more details are needed first.';
        let urgencyLevel = 'normal';
        let suggestedDeadline = 'Within 30 days';
        let keySteps = ['Confirm the account details', 'Check nominee or claimant status', 'Ask the institution for the death-claim or closure process'];
        let taskSuggestion = buildTaskSuggestion(
            `Investigate - ${accountLabel}`,
            'general',
            'normal',
            'Within 30 days',
            'Confirm what this account is and whether there is any balance, benefit, or liability.'
        );

        if (includesAny(type, ['bank account', 'fixed deposit', 'fd', 'post office savings'])) {
            whatItIs = 'A banking relationship that may hold balances, deposits, or maturity proceeds.';
            whatToGain = 'Remaining balance, FD maturity, refunds, and control over auto-debits.';
            benefitSummary = 'This may contain claimable balance and should usually be claimed or frozen soon.';
            risksOfIgnoring = 'Auto-debits can continue, the account can become dormant, and funds may move into unclaimed deposit processes later.';
            recommendedAction = 'Claim';
            recommendationReason = 'Bank balances and deposits are usually recoverable by the nominee or legal claimant and should be secured early.';
            urgencyLevel = isAccidentCase ? 'important' : 'normal';
            suggestedDeadline = 'Within 7 days';
            keySteps = ['Notify the bank', 'Stop risky auto-debits', 'Submit death certificate and claimant KYC'];
            taskSuggestion = buildTaskSuggestion(
                `Claim - ${accountLabel}`,
                'bank',
                urgencyLevel,
                suggestedDeadline,
                'Notify the bank, stop auto-debits if needed, and begin the nominee or claimant process.'
            );
        } else if (includesAny(type, ['life insurance', 'personal accident', 'accident cover', 'group cover', 'health insurance', 'motor insurance', 'vehicle insurance', 'insurance'])) {
            whatItIs = 'An insurance policy or cover that may respond to death, treatment costs, or accident liability.';
            whatToGain = isAccidentCase
                ? 'Potential death benefit, accidental rider payout, treatment reimbursement, or policy evidence for the accident claim.'
                : 'Potential death benefit, medical reimbursement, or related settlement.';
            benefitSummary = isAccidentCase
                ? 'This policy may provide compensation or key claim evidence. Recommended: claim immediately.'
                : 'This policy may provide a payable benefit and should be claimed promptly.';
            risksOfIgnoring = 'Claim notification can be delayed, evidence requests become harder to satisfy, and the family may miss payable benefits.';
            recommendedAction = 'Claim';
            recommendationReason = isAccidentCase
                ? 'Accident-related insurance often needs FIR, post-mortem, hospital, and policy records quickly.'
                : 'Insurance claims are often time-sensitive and usually need the death certificate and claimant documents early.';
            urgencyLevel = 'urgent';
            suggestedDeadline = isAccidentCase ? 'Within 48 hours' : 'Within 7 days';
            keySteps = isAccidentCase
                ? ['Find the policy number', 'Start claim intimation', 'Keep FIR, post-mortem, and hospital papers ready']
                : ['Find the policy number', 'Start claim intimation', 'Keep death certificate and claimant KYC ready'];
            taskSuggestion = buildTaskSuggestion(
                `Claim - ${accountLabel}`,
                'insurance',
                'urgent',
                suggestedDeadline,
                isAccidentCase
                    ? 'Start claim intimation and keep FIR, post-mortem, and medical records ready.'
                    : 'Start claim intimation and gather the death certificate, policy document, and claimant KYC.'
            );
        } else if (includesAny(type, ['epf', 'pf', 'nps', 'pension', 'gratuity'])) {
            whatItIs = 'A government or employer-linked benefit account.';
            whatToGain = 'PF balance, pension, gratuity, EDLI, or other statutory benefits.';
            benefitSummary = 'This may provide a material family benefit and should be claimed soon.';
            risksOfIgnoring = 'Benefit access is delayed and key employer or portal updates may take longer later.';
            recommendedAction = 'Claim';
            recommendationReason = 'Statutory and employer benefits can be substantial and often require follow-up with the employer or portal.';
            urgencyLevel = 'important';
            suggestedDeadline = 'Within 14 days';
            keySteps = ['Inform the employer or office', 'Collect the required forms', 'Submit claimant KYC and death documents'];
            taskSuggestion = buildTaskSuggestion(
                `Claim - ${accountLabel}`,
                'government',
                'important',
                suggestedDeadline,
                'Inform the employer or office and collect the PF, pension, or gratuity claim forms.'
            );
        } else if (includesAny(type, ['vehicle registration', 'vehicle rc', 'rc', 'vehicle'])) {
            whatItIs = 'A vehicle record that can be important evidence in accident and insurance matters.';
            whatToGain = isAccidentCase
                ? 'Vehicle identity, insurer details, and evidence needed for police, insurer, or MACT filings.'
                : 'Proof needed for transfer, closure, or future sale of the vehicle.';
            benefitSummary = isAccidentCase
                ? 'This is likely evidence, not just an asset. Preserve it immediately.'
                : 'This record may be needed for transfer or sale and should be preserved.';
            risksOfIgnoring = 'Vehicle and insurer details may be harder to trace, weakening the accident record or delaying transfer.';
            recommendedAction = isAccidentCase ? 'Investigate' : 'Transfer';
            recommendationReason = isAccidentCase
                ? 'Vehicle records are often central to accident claims and third-party compensation cases.'
                : 'Ownership and liability records should be regularized when the family is ready.';
            urgencyLevel = isAccidentCase ? 'urgent' : 'normal';
            suggestedDeadline = isAccidentCase ? 'Within 48 hours' : 'Within 30 days';
            keySteps = isAccidentCase
                ? ['Preserve RC and insurer details', 'Match the vehicle number to the FIR', 'Keep copies for insurer and tribunal use']
                : ['Locate the RC', 'Check outstanding loan or insurance status', 'Plan transfer with the RTO when ready'];
            taskSuggestion = buildTaskSuggestion(
                `${recommendedAction} - ${accountLabel}`,
                'legal',
                urgencyLevel,
                suggestedDeadline,
                isAccidentCase
                    ? 'Preserve the RC, insurer details, and vehicle number for insurer and MACT use.'
                    : 'Keep the RC and ownership documents ready for transfer when the family is prepared.'
            );
        } else if (includesAny(type, ['loan', 'credit card'])) {
            whatItIs = 'A liability account that may still need active follow-up.';
            whatToGain = 'Possible loan protection cover, insurance-backed closure, or clarity on remaining liability.';
            benefitSummary = 'This may reduce liability if there is loan insurance or a settlement route. Investigate immediately.';
            risksOfIgnoring = 'Penal interest, recovery calls, and avoidable stress can build up quickly.';
            recommendedAction = 'Investigate';
            recommendationReason = 'Outstanding liabilities should be reviewed early so the family can identify any loan insurance or required notices.';
            urgencyLevel = 'urgent';
            suggestedDeadline = 'Within 3 days';
            keySteps = ['Confirm the balance', 'Check for loan protection insurance', 'Notify the lender about the death'];
            taskSuggestion = buildTaskSuggestion(
                `Investigate - ${accountLabel}`,
                'bank',
                'urgent',
                suggestedDeadline,
                'Check for loan insurance, confirm the outstanding balance, and notify the lender.'
            );
        } else if (includesAny(type, ['social media', 'subscription service', 'digital wallet', 'upi wallet'])) {
            whatItIs = 'A digital account or low-value service relationship.';
            whatToGain = 'Limited value unless it holds money, linked logins, or evidence.';
            benefitSummary = 'Usually lower priority unless it stores money, evidence, or important access.';
            risksOfIgnoring = 'Recurring charges or lingering account access may continue.';
            recommendedAction = includesAny(type, ['digital wallet', 'upi wallet']) ? 'Close' : 'Ignore';
            recommendationReason = includesAny(type, ['digital wallet', 'upi wallet'])
                ? 'Wallets can hold funds or linked payment methods that should be closed cleanly.'
                : 'These accounts are usually lower-priority after the core financial and legal steps are secured.';
            urgencyLevel = 'normal';
            suggestedDeadline = 'Within 30 days';
            keySteps = includesAny(type, ['digital wallet', 'upi wallet'])
                ? ['Check for stored balance', 'Move or close funds if possible', 'Close the wallet or unlink payment methods']
                : ['Review for recurring charges', 'Close later if needed'];
            taskSuggestion = recommendedAction === 'Ignore'
                ? null
                : buildTaskSuggestion(
                    `Close - ${accountLabel}`,
                    'digital',
                    'normal',
                    suggestedDeadline,
                    'Check for stored funds or recurring payments, then close or unlink the account.'
                );
        }

        return {
            accountIndex: index,
            accountLabel,
            whatItIs,
            whatToGain,
            benefitSummary,
            benefitExists: recommendedAction !== 'Ignore',
            risksOfIgnoring,
            recommendedAction,
            recommendationReason,
            urgencyLevel,
            suggestedDeadline,
            keySteps,
            taskSuggestion
        };
    });
};

async function _detect(text, source) {
    if (!text || text.trim().length < 10) return [];

    const userMessage = `Source type: ${source}\n\nText to analyze:\n\n${text.substring(0, 8000)}`;

    try {
        const reply = await gemini.chat(DETECTION_PROMPT, [], userMessage);

        const firstBracket = reply.indexOf('[');
        const lastBracket = reply.lastIndexOf(']');
        if (firstBracket === -1 || lastBracket === -1) return [];

        const jsonText = reply.slice(firstBracket, lastBracket + 1);
        const parsed = JSON.parse(jsonText);

        if (!Array.isArray(parsed)) return [];

        return parsed.map(item => normalizeAccount({
            type: item.type || 'Unknown',
            name: item.name || '',
            note: item.note || '',
            confidence: item.confidence || 'low',
            accountCategory: item.accountCategory || 'Digital',
            detectedBy: source
        }));
    } catch (e) {
        console.error('[accountDetectionService] Error:', e.message);
        return [];
    }
}
