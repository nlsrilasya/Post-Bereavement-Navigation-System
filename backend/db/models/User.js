const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String }, // Optional for Google Auth users
    authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
    googleId: { type: String },
    emailVerified: { type: Boolean, default: true },
    emailOtpHash: { type: String },
    emailOtpExpiresAt: { type: Date },
    emailOtpAttempts: { type: Number, default: 0 },
    relationship: { type: String },
    state: { type: String },
    employment: { type: String },
    caseProfile: {
        causeOfDeath: {
            type: String,
            enum: ['', 'natural', 'accident', 'medical', 'not_sure'],
            default: ''
        },
        accidentDetails: {
            anotherVehicle: {
                type: String,
                enum: ['', 'yes', 'no', 'not_sure'],
                default: ''
            },
            offendingVehicleKnown: {
                type: String,
                enum: ['', 'yes', 'no', 'not_sure'],
                default: ''
            },
            firFiled: {
                type: String,
                enum: ['', 'yes', 'no', 'not_sure'],
                default: ''
            }
        }
    },
    chatState: {
        pendingQuestion: { type: String, default: '' },
        activeFlow: { type: String, default: '' },
        currentStepIndex: { type: Number, default: 0 }
    },
    accounts: [{
        type: { type: String },
        name: { type: String },
        note: { type: String },
        confidence: { type: String },
        accountCategory: { type: String },
        detectedBy: { type: String, enum: ['manual', 'document', 'email', 'sms'], default: 'manual' }
    }],
    chatHistory: [{
        role: { type: String },
        content: { type: String },
        sources: [{ type: String }],
        showDocCTA: { type: Boolean },
        hasRagData: { type: Boolean },
        taskSuggestions: [{
            name: { type: String },
            category: { type: String },
            priority: { type: String },
            deadline: { type: String },
            sub: { type: String }
        }],
        officialLinks: [{
            label: { type: String },
            url: { type: String },
            instruction: { type: String }
        }],
        quickReplies: [{
            label: { type: String },
            value: { type: String }
        }]
    }],
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);
