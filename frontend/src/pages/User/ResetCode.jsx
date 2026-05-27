import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import '../../styles/ForgotPassword.css';
import '../../styles/ResetCode.css';

const ResetCode = () => {
    const [digits, setDigits] = useState(['', '', '', '', '', '']);
    const [activeInput, setActiveInput] = useState(0);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const inputRefs = useRef([]);
    const navigate = useNavigate();
    const location = useLocation(); // !!! react-router-dom
    const email = location.state?.email || '';

    useEffect(() => {
        if (inputRefs.current[0]) {
            inputRefs.current[0].focus();
        }
    }, []);

    const handleChange = (index, value) => {
        // doar cifre
        if (!/^\d?$/.test(value)) return;

        const newDigits = [...digits];
        newDigits[index] = value;
        setDigits(newDigits);

        // focus pe urmatorul input daca a fost introdusa o cifra
        if (value !== '' && index < 5) {
            setActiveInput(index + 1);
            if (inputRefs.current[index + 1]) {
                inputRefs.current[index + 1].focus();
            }
        }
    };

    const handleKeyDown = (index, e) => {
        // mutare focus la input ul anterior daca se apasa backspace si inputul curent este gol
        if (e.key === 'Backspace' && digits[index] === '' && index > 0) {
            setActiveInput(index - 1);
            if (inputRefs.current[index - 1]) {
                inputRefs.current[index - 1].focus();
            }
        }
    };

    const handlePaste = (e) => {
        e.preventDefault();

        const newDigits = [...digits];

        const pasteData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
        if (pasteData.length === 6) {
            const newDigits = pasteData.split('');
            setDigits(newDigits);
            setActiveInput(5);
            if (inputRefs.current[5]) {
                inputRefs.current[5].focus();
            }
        } else {
            for (let i = 0; i < pasteData.length; i++) {
                newDigits[i] = pasteData[i];
            }

            setDigits(newDigits);
            const lastFilledIndex = Math.max(0, pasteData.length - 1);
            setActiveInput(lastFilledIndex);
            inputRefs.current[lastFilledIndex]?.focus();
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        console.log('Email:', email);

        const code = digits.join('');
        if (code.length !== 6) {
            setError('Please enter a complete 6-digit code');
            return;
        }

        setIsLoading(true);

        try {
            const response = await axios.post('http://localhost:5000/api/users/verify-reset-code', {
                email,
                code
            });

            setMessage(response.data.message);
            setError('');

            setTimeout(() => {
                navigate('/reset-password', { state: { email, code } });
            }, 1500);

        } catch (err) {
            setError(err.response ? err.response.data.message : 'Error verifying code');
            setMessage('');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="register-container">
            <div className="register-image">
                <div className="image-overlay"></div>
                <img src="./images/forgotPassword.jpg" alt="Reset Code" className='register-img' />
                <div className="image-content">
                    <h2>Enter Verification Code</h2>
                    <p>Check your email for the 6-digit code</p>
                </div>
            </div>

            <motion.div
                className="register-form"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <div className="form-header">
                    <h2>Reset Code</h2>
                    <p>Enter the 6-digit code sent to your email</p>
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
                    <div className="form-group" style={{ textAlign: 'center' }}>
                        <label htmlFor="code">Verification Code</label>
                        <div className="code-input-container">
                            {digits.map((digit, index) => (
                                <input
                                    key={index}
                                    ref={el => inputRefs.current[index] = el}
                                    type="text"
                                    value={digit}
                                    onChange={(e) => handleChange(index, e.target.value)}
                                    onKeyDown={(e) => handleKeyDown(index, e)}
                                    onPaste={handlePaste}
                                    onFocus={() => setActiveInput(index)}
                                    maxLength={1}
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    className={`code-input ${activeInput === index ? 'active' : ''} ${error ? 'error' : ''}`}
                                />
                            ))}
                        </div>
                    </div>

                    <motion.button
                        type="submit"
                        className="register-btn"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.98 }}
                        disabled={isLoading}
                        style={{ marginTop: '30px' }}
                    >
                        {isLoading ? 'Verifying...' : 'Verify Code'}
                    </motion.button>
                </form>

                <div className="switch-to-login">
                    <p>Didn't receive a code?</p>
                    <motion.button
                        onClick={() => navigate('/forgot-password')}
                        className="switch-btn"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                    >
                        Resend Code
                    </motion.button>
                </div>
            </motion.div>
        </div>
    );
};

export default ResetCode;