import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { FaEnvelope } from 'react-icons/fa';
import '../../styles/ForgotPassword.css';
import { motion } from 'framer-motion';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [emailError, setEmailError] = useState('');
    const [message, setMessage] = useState('');

    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();

        setEmailError('');
        setError('');

        let isValid = true;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!email.trim()) {
            setEmailError('Email is required');
            isValid = false;
        } else if (!emailRegex.test(email)) {
            setEmailError('Please enter a valid email address');
            isValid = false;
        }

        if (!isValid) return;

        try {
            const response = await axios.post('http://localhost:5000/api/users/forgot-password', { email });
            setMessage(response.data.message);
            setError('');

            setTimeout(() => {
                navigate('/reset-code', { state: { email } }); // !!!
            }, 1000);
        } catch (err) {
            setError(err.response ? err.response.data.message : 'Error during password reset');
            setMessage('');
        }
    };

    return (
        <div className="register-container">
            <div className="register-image">
                <div className="image-overlay"></div>
                <img src="./images/forgotPassword.jpg" alt="Login" className='register-img' />
                <div className="image-content">
                    <h2>Reset Your Password</h2>
                    <p>Enter your email to receive a reset code</p>
                </div>
            </div>

            <motion.div
                className="register-form"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <div className="form-header">
                    <h2>Forgot Password</h2>
                    <p>We'll send you a code to reset your password</p>
                </div>

                {error && (
                    <motion.div
                        className="error-message-up"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        {error}
                    </motion.div>
                )}
                {message && (
                    <motion.div
                        className="success-message"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        {message}
                    </motion.div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="email">Email</label>
                        <div className="input-container">
                            <input
                                type="email"
                                id="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                placeholder="Enter your email"
                                className={emailError ? 'error' : ''}
                            />
                            <FaEnvelope className="input-icon" />
                        </div>
                        {emailError && <div className="error-messagee">{emailError}</div>}
                    </div>

                    <motion.button
                        type="submit"
                        className="register-btn"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        Send Reset Code
                    </motion.button>
                </form>

                <div className="switch-to-login">
                    <p>Remembered your password?</p>
                    <motion.button
                        onClick={() => navigate('/login')}
                        className="switch-btn"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                    >
                        Sign In
                    </motion.button>
                </div>
            </motion.div>
        </div>
    );
};

export default ForgotPassword;
