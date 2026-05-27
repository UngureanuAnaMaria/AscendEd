import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import '../../styles/ForgotPassword.css';
import { motion } from 'framer-motion';

const ResetPassword = () => {
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [confirmPasswordError, setConfirmPasswordError] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();
    const { email } = location.state || {};

    const handleSubmit = async (e) => {
        e.preventDefault();

        setPasswordError('');
        setConfirmPasswordError('');
        setError('');

        let isValid = true;
        const passwordRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;

        if (!password) {
            setPasswordError('Password is required');
            isValid = false;
        } else if (!passwordRegex.test(password)) {
            setPasswordError('Password must be at least 8 characters with uppercase, lowercase, number, and special character');
            isValid = false;
        }

        if (password !== confirmPassword) {
            setConfirmPasswordError('Passwords do not match');
            isValid = false;
        }

        if (!isValid) return;

        try {
            const response = await axios.post('http://localhost:5000/api/users/reset-password', {
                email,
                newPassword: password
            });

            setMessage(response.data.message);
            setError('');

            setTimeout(() => {
                navigate('/login');
            }, 1500);
        } catch (err) {
            setError(err.response ? err.response.data.message : 'Error resetting password');
            setMessage('');
        }
    };

    return (
        <div className="register-container">
            <div className="register-image">
                <div className="image-overlay"></div>
                <img src="./images/forgotPassword.jpg" alt="Reset Password" className='register-img' />
                <div className="image-content">
                    <h2>Set New Password</h2>
                    <p>Create a strong and secure password</p>
                </div>
            </div>

            <motion.div
                className="register-form"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <div className="form-header">
                    <h2>Reset Password</h2>
                    <p>Enter your new password below</p>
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
                        <label htmlFor="password">New Password</label>
                        <div className="input-container">
                            <input
                                type={showPassword ? "text" : "password"}
                                id="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                placeholder="Enter new password"
                                className={passwordError ? 'error' : ''}
                            />
                            <button
                                type="button"
                                className="toggle-password"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {!showPassword ? <FaEyeSlash /> : <FaEye />}
                            </button>
                        </div>
                        {passwordError && <div className="error-messagee">{passwordError}</div>}
                    </div>

                    <div className="form-group">
                        <label htmlFor="confirmPassword">Confirm Password</label>
                        <div className="input-container">
                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                id="confirmPassword"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                                placeholder="Confirm new password"
                                className={confirmPasswordError ? 'error' : ''}
                            />
                            <button
                                type="button"
                                className="toggle-password"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                            >
                                {!showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                            </button>
                        </div>
                        {confirmPasswordError && <div className="error-messagee">{confirmPasswordError}</div>}
                    </div>

                    <motion.button
                        type="submit"
                        className="register-btn"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        Reset Password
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

export default ResetPassword;