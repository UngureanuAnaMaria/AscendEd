const nodemailer = require('nodemailer');
require('dotenv').config();
const bcrypt = require('bcrypt');


// transportor pentru Nodemailer
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
    },
});


const sendActivationEmail = async (email, activationToken) => {
    const encodedEmail = encodeURIComponent(email);
    const activationUrl = `${process.env.BASE_URL}/api/users/activate/${activationToken}?ee=${encodedEmail}`;

    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: 'Activate Your AscendEd Account',
        html: `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {
                    font-family: 'Poppins', sans-serif;
                    background-color: #f8f9fa;
                    margin: 0;
                    padding: 0;
                    color: #495057;
                }
                .email-container {
                    max-width: 600px;
                    margin: 0 auto;
                    background: white;
                    border-radius: 20px;
                    overflow: hidden;
                    box-shadow: 0 15px 30px rgba(0, 0, 0, 0.1);
                }
                .email-header {
                    background: linear-gradient(135deg, rgba(61, 119, 181, 0.85), rgba(43, 10, 97, 0.85));
                    padding: 40px;
                    text-align: center;
                    color: white;
                }
                .email-header h1 {
                    margin: 0;
                    font-size: 28px;
                    font-weight: 700;
                }
                .email-body {
                    padding: 40px;
                }
                .email-body p {
                    font-size: 16px;
                    line-height: 1.6;
                    margin-bottom: 25px;
                }
                .activation-btn {
                    display: inline-block;
                    width: 35%;
                    padding: 14px;
                    background: linear-gradient(135deg, #3D77B5, #2b0a61);
                    color: white !important;
                    border: none;
                    border-radius: 15px;
                    font-size: 1rem;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.3s ease;
                    margin: 20px auto;
                    text-align: center;
                    text-decoration: none !important;
                }
                .activation-btn:hover {
                    background: linear-gradient(135deg, #356aa1, #1f0770);
                    box-shadow: 0 5px 15px rgba(43, 10, 97, 0.2);
                }
                .email-footer {
                    text-align: center;
                    padding: 20px;
                    font-size: 14px;
                    color: #6c757d;
                    border-top: 1px solid #e9ecef;
                }
                .security-note {
                    background-color: #f8f9fa;
                    border-left: 4px solid #3D77B5;
                    padding: 12px;
                    margin: 20px 0;
                    font-size: 14px;
                }
                .activation-link {
                    word-break: break-all;
                    font-size: 14px;
                    color: #3D77B5;
                    margin: 15px 0;
                    padding: 10px;
                    background-color: #f8f9fa;
                    border-radius: 8px;
                }
            </style>
        </head>
        <body>
            <div class="email-container">
                <div class="email-header">
                    <h1>Account Activation</h1>
                </div>
                
                <div class="email-body">
                    <p>Hello,</p>
                    <p>Welcome to AscendEd! Please activate your account to get started:</p>
                    
                    <div style="text-align: center;">
                        <a href="${activationUrl}" class="activation-btn">Activate Account</a>
                    </div>
                    
                    <div class="security-note">
                        <p><strong>Note:</strong> This activation link will expire in 24 hours.</p>
                    </div>
                    
                    <p>Or copy this link to your browser:</p>
                    <div class="activation-link">${activationUrl}</div>
                    
                    <p>If you didn't request this account, please ignore this email.</p>
                </div>
                
                <div class="email-footer">
                    <p>© ${new Date().getFullYear()} AscendEd. All rights reserved.</p>
                </div>
            </div>
        </body>
        </html>
        `,
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log('Activation email sent successfully to:', email);
    } catch (error) {
        console.error('Error sending activation email:', error);
        throw new Error('Failed to send activation email');
    }
};


const sendResetPasswordEmail = async (email, resetCode) => {
    const encodedEmail = encodeURIComponent(email);
    const resetUrl = `${process.env.BASE_URL}/api/users/reset-password?code=${resetCode}?ee=${encodedEmail}`;
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: 'Your Password Reset Code - AscendEd',
        html: `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {
                    font-family: 'Poppins', sans-serif;
                    background-color: #f8f9fa;
                    margin: 0;
                    padding: 0;
                    color: #495057;
                }
                .email-container {
                    max-width: 600px;
                    margin: 0 auto;
                    background: white;
                    border-radius: 20px;
                    overflow: hidden;
                    box-shadow: 0 15px 30px rgba(0, 0, 0, 0.1);
                }
                .email-header {
                    background: linear-gradient(135deg, rgba(61, 119, 181, 0.85), rgba(43, 10, 97, 0.85));
                    padding: 40px;
                    text-align: center;
                    color: white;
                }
                .email-header h1 {
                    margin: 0;
                    font-size: 28px;
                    font-weight: 700;
                }
                .email-body {
                    padding: 40px;
                }
                .email-body p {
                    font-size: 16px;
                    line-height: 1.6;
                    margin-bottom: 25px;
                }
                .reset-code {
                    background: #f8f9fa;
                    border-radius: 15px;
                    padding: 25px;
                    text-align: center;
                    margin: 30px 0;
                    font-size: 32px;
                    font-weight: bold;
                    letter-spacing: 8px;
                    color: #2b0a61;
                    border: 2px dashed #e9ecef;
                }
                .action-btn {
                    display: inline-block;
                    background: linear-gradient(135deg, #3D77B5, #2b0a61);
                    color: white !important;
                    text-decoration: none !important;
                    padding: 14px 30px;
                    border-radius: 15px;
                    font-size: 16px;
                    font-weight: 600;
                    margin: 20px 0;
                    transition: all 0.3s ease;
                    text-align: center;
                }
                .action-btn:hover {
                    background: linear-gradient(135deg, #356aa1, #1f0770);
                    box-shadow: 0 5px 15px rgba(43, 10, 97, 0.2);
                }
                .email-footer {
                    text-align: center;
                    padding: 20px;
                    font-size: 14px;
                    color: #6c757d;
                    border-top: 1px solid #e9ecef;
                }
                .security-note {
                    background-color: #f8f9fa;
                    border-left: 4px solid #3D77B5;
                    padding: 12px;
                    margin: 20px 0;
                    font-size: 14px;
                }
            </style>
        </head>
        <body>
            <div class="email-container">
                <div class="email-header">
                    <h1>Password Reset</h1>
                </div>
                
                <div class="email-body">
                    <p>Hello,</p>
                    <p>You requested a password reset for your AscendEd account. Here is your verification code:</p>
                    
                    <div class="reset-code">${resetCode}</div>
                    
                    <div class="security-note">
                        <p><strong>Security note:</strong> This code will expire in 1 hour. Do not share it with anyone.</p>
                    </div>
                    
                    <div style="text-align: center;">
                        <a href="${resetUrl}" class="action-btn">
                            Reset Password
                        </a>
                    </div>
                    
                    <p>If you didn't request this password reset, please ignore this email.</p>
                </div>
                
                <div class="email-footer">
                    <p>© ${new Date().getFullYear()} AscendEd. All rights reserved.</p>
                </div>
            </div>
        </body>
        </html>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Reset password email sent to: ${email}`);
    } catch (error) {
        console.error('Error sending reset password email:', error);
        throw new Error('Failed to send reset password email');
    }
};


const sendSpecificEmail = async ({ 
    senderEmail, 
    senderName, 
    recipientEmail, 
    recipientName, 
    message, 
    courseTitle 
}) => {
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: recipientEmail,
        subject: courseTitle 
            ? `Message about your course: ${courseTitle}`
            : 'New message from AscendEd user',
        html: `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {
                    font-family: 'Poppins', sans-serif;
                    background-color: #f8f9fa;
                    margin: 0;
                    padding: 0;
                    color: #495057;
                }
                .email-container {
                    max-width: 600px;
                    margin: 0 auto;
                    background: white;
                    border-radius: 20px;
                    overflow: hidden;
                    box-shadow: 0 15px 30px rgba(0, 0, 0, 0.1);
                }
                .email-header {
                    background: linear-gradient(135deg, rgba(61, 119, 181, 0.85), rgba(43, 10, 97, 0.85));
                    padding: 40px;
                    text-align: center;
                    color: white;
                }
                .email-header h1 {
                    margin: 0;
                    font-size: 28px;
                    font-weight: 700;
                }
                .email-body {
                    padding: 40px;
                }
                .email-body p {
                    font-size: 16px;
                    line-height: 1.6;
                    margin-bottom: 25px;
                }
                .message-container {
                    background: #f8f9fa;
                    border-radius: 10px;
                    padding: 20px;
                    margin: 20px 0;
                    border-left: 4px solid #3D77B5;
                }
                .sender-info {
                    font-size: 14px;
                    color: #6c757d;
                    margin-bottom: 20px;
                }
                .course-info {
                    background-color: #e9ecef;
                    padding: 10px;
                    border-radius: 8px;
                    margin-bottom: 20px;
                    font-size: 14px;
                }
                .email-footer {
                    text-align: center;
                    padding: 20px;
                    font-size: 14px;
                    color: #6c757d;
                    border-top: 1px solid #e9ecef;
                }
            </style>
        </head>
        <body>
            <div class="email-container">
                <div class="email-header">
                    <h1>${courseTitle ? 'Course Message' : 'User Message'}</h1>
                </div>
                
                <div class="email-body">
                    <div class="sender-info">
                        <p>From: ${senderName} ${senderEmail ? `(${senderEmail})` : ''}</p>
                        ${courseTitle ? `<p>Regarding course: <strong>${courseTitle}</strong></p>` : ''}
                    </div>
                    
                    <div class="message-container">
                        <p>${message.replace(/\n/g, '<br>')}</p>
                    </div>
                </div>
                
                <div class="email-footer">
                    <p>© ${new Date().getFullYear()} AscendEd. All rights reserved.</p>
                </div>
            </div>
        </body>
        </html>
        `,
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Specific email sent from ${senderEmail} to ${recipientEmail}`);
    } catch (error) {
        console.error('Error sending specific email:', error);
        throw new Error('Failed to send specific email');
    }
};

module.exports = { sendActivationEmail, sendResetPasswordEmail, sendSpecificEmail };
