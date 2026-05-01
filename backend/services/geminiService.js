require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { GoogleGenerativeAI } = require('@google/generative-ai');

const SERVICE_INTERRUPTION_MESSAGE = 'I apologize, but I am currently experiencing a service interruption. Please try again later.';
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY, { apiVersion: 'v1' });

/**
 * Chat with Gemini.
 * @param {string} systemPrompt  - Instructions injected as the system context
 * @param {Array}  history       - [{role:'user'|'assistant', content:'...'}]
 * @param {string} newMessage    - Latest user message
 */
exports.chat = async (systemPrompt, history, newMessage) => {
    // Convert OpenAI-style history to Gemini format
    const geminiHistory = history.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
    }));

    const tryModel = async (modelName) => {
        const model = genAI.getGenerativeModel({
            model: modelName,
            systemInstruction: systemPrompt,
        });
        const chat = model.startChat({ history: geminiHistory });
        const result = await chat.sendMessage(newMessage);
        return result.response.text();
    };

    try {
        // Try the default high-quality model
        return await tryModel('gemini-2.5-flash');
    } catch (err) {
        console.warn(`Primary model failed: ${err.message}. Retrying with lite model...`);
        try {
            // Fallback to lite model if experiencing 503 or 429
            return await tryModel('gemini-2.5-flash-lite');
        } catch (liteErr) {
            console.error('Gemini Chat Error Backup failed:', liteErr.message || liteErr);
            return SERVICE_INTERRUPTION_MESSAGE;
        }
    }
};

exports.SERVICE_INTERRUPTION_MESSAGE = SERVICE_INTERRUPTION_MESSAGE;
