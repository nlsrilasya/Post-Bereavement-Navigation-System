const OTP_TTL_MINUTES = parseInt(process.env.EMAIL_OTP_TTL_MINUTES || '10', 10);

function buildOtpSubject() {
    return 'Verify your Sahara account';
}

function buildOtpText({ otp, ttlMinutes }) {
    return [
        'Your Sahara verification code is:',
        otp,
        '',
        `This code will expire in ${ttlMinutes} minutes.`,
        'If you did not request this code, you can ignore this email.'
    ].join('\n');
}

function buildOtpHtml({ otp, ttlMinutes }) {
    return `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1f2937;">
            <h2 style="margin-bottom: 12px;">Verify your Sahara account</h2>
            <p style="margin-bottom: 12px;">Use the verification code below to continue your registration.</p>
            <div style="font-size: 32px; font-weight: 700; letter-spacing: 6px; padding: 16px 20px; background: #f0f7f7; border-radius: 12px; display: inline-block; color: #0f766e;">
                ${otp}
            </div>
            <p style="margin-top: 16px;">This code will expire in ${ttlMinutes} minutes.</p>
            <p style="margin-top: 16px; color: #6b7280;">If you did not request this code, you can ignore this email.</p>
        </div>
    `;
}

async function sendViaResend({ toEmail, otp, ttlMinutes }) {
    const apiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.OTP_FROM_EMAIL;

    if (!apiKey || !fromEmail) {
        return null;
    }

    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            from: fromEmail,
            to: [toEmail],
            subject: buildOtpSubject(),
            text: buildOtpText({ otp, ttlMinutes }),
            html: buildOtpHtml({ otp, ttlMinutes })
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Resend OTP delivery failed: ${response.status} ${errorText}`);
    }

    return { provider: 'resend' };
}

async function sendEmailOtp({ toEmail, otp }) {
    const ttlMinutes = OTP_TTL_MINUTES;
    const deliveryResult = await sendViaResend({ toEmail, otp, ttlMinutes });

    if (deliveryResult) {
        return {
            delivered: true,
            provider: deliveryResult.provider,
            ttlMinutes
        };
    }

    if (process.env.NODE_ENV !== 'production') {
        console.log(`[DEV OTP] ${toEmail}: ${otp}`);
        return {
            delivered: false,
            provider: 'development',
            ttlMinutes,
            debugOtp: otp
        };
    }

    throw new Error('Email OTP service is not configured. Set RESEND_API_KEY and OTP_FROM_EMAIL.');
}

module.exports = {
    OTP_TTL_MINUTES,
    sendEmailOtp
};
