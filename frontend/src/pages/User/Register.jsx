import axios from 'axios';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUser, FaEnvelope, FaEye, FaEyeSlash, FaCheckCircle, FaImage } from 'react-icons/fa';
import { motion } from 'framer-motion';
import '../../styles/Register.css';

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmationPassword, setConfirmationPassword] = useState('');
    const [image, setImage] = useState(null);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmationPassword, setShowConfirmationPassword] = useState(false);
    const [nameError, setNameError] = useState('');
    const [emailError, setEmailError] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [confirmationPasswordError, setConfirmationPasswordError] = useState('');
    const [imageError, setImageError] = useState('');
    const [previewImage, setPreviewImage] = useState(null);
    const navigate = useNavigate();

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith("image/")) {
            setImage(file);
            setImageError('');

            //preview URL!!!!!!!!!!!!!!!!!!!!!!!!
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreviewImage(reader.result);
            };
            reader.readAsDataURL(file);
        } else {
            setImage(null);
            setPreviewImage(null);
            setImageError("Please upload a valid image file (JPEG, PNG)");//!!!!!!!!!!!!!!!!
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setNameError('');
        setEmailError('');
        setPasswordError('');
        setConfirmationPasswordError('');
        setImageError('');

        let isValid = true;
        const passwordRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!name.trim()) {
            setNameError('Username is required');
            isValid = false;
        } else if (name.length < 3) {
            setNameError('Username must be at least 3 characters');
            isValid = false;
        }

        if (!email.trim()) {
            setEmailError('Email is required');
            isValid = false;
        } else if (!emailRegex.test(email)) {
            setEmailError('Please enter a valid email address');
            isValid = false;
        }

        if (!password) {
            setPasswordError('Password is required');
            isValid = false;
        } else if (!passwordRegex.test(password)) {
            setPasswordError('Password must be at least 8 characters with uppercase, lowercase, number, and special character');
            isValid = false;
        }

        if (password !== confirmationPassword) {
            setConfirmationPasswordError("Passwords don't match");
            isValid = false;
        }

        if (!isValid) return;

        const formData = new FormData();
        formData.append('name', name);
        formData.append('email', email);
        formData.append('password', password);
        formData.append('confirmationPassword', confirmationPassword);
        if (image) formData.append('image', image);

        try {
            const response = await axios.post('http://localhost:5000/api/users/register', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            setMessage(response.data.message || 'Registration successful! Please verify your email for activation.');
            setError('');

            setTimeout(() => {
                navigate('/login');
            }, 2000);
        } catch (err) {
            setError(err.response?.data?.error || 'Registration failed. Please try again.');
            setMessage('');
        }
    };

    return (
        <div className="register-container">
            <div className="register-image">
                <div className="image-overlay"></div>
                <img src="./images/register.jpg" alt="Register" className='register-img' />
                <div className="image-content">
                    <h2>Join Our Community</h2>
                    <p>Create an account to access exclusive content and features</p>
                    {/* buton login */}
                </div>
            </div>

            {/* div cu animatii */}
            <motion.div
                className="register-form"
                initial={{ opacity: 0, y: 20 }} // invizibil, mai jos
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <div className="form-header">
                    <h2>Create Account</h2>
                    <p>Fill in your details to get started</p>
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
                        <label htmlFor="name">Username</label>
                        <div className="input-container">
                            <input
                                type="text"
                                id="name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                placeholder="Enter your name"
                                className={nameError ? 'error' : ''}
                            />
                            <FaUser className="input-icon" />
                        </div>
                        {nameError && <div className="error-messagee">{nameError}</div>}
                    </div>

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

                    <div className="form-group">
                        <label htmlFor="password">Password</label>
                        <div className="input-container">
                            <input
                                type={showPassword ? "text" : "password"}
                                id="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                placeholder="Enter your password"
                                className={passwordError ? 'error' : ''}
                            />
                            <button
                                type="button"
                                className="toggle-password"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {!showPassword ? <FaEye /> : <FaEyeSlash />}
                            </button>
                        </div>
                        {passwordError && <div className="error-messagee">{passwordError}</div>}
                    </div>

                    <div className="form-group">
                        <label htmlFor="confirmationPassword">Confirm Password</label>
                        <div className="input-container">
                            <input
                                type={showConfirmationPassword ? "text" : "password"}
                                id="confirmationPassword"
                                value={confirmationPassword}
                                onChange={(e) => setConfirmationPassword(e.target.value)}
                                required
                                placeholder="Confirm your password"
                                className={confirmationPasswordError ? 'error' : ''}
                            />
                            <button
                                type="button"
                                className="toggle-password"
                                onClick={() => setShowConfirmationPassword(!showConfirmationPassword)}
                                aria-label={showConfirmationPassword ? "Hide password" : "Show password"}
                            >
                                {!showConfirmationPassword ? <FaEye /> : <FaEyeSlash />}
                            </button>
                        </div>
                        {confirmationPasswordError && <div className="error-messagee">{confirmationPasswordError}</div>}
                    </div>

                    <div className="form-group">
                        <label htmlFor="image">Profile Image (Optional)</label>
                        <div className="image-upload-container">
                            <label htmlFor="image" className="image-upload-label">
                                {previewImage ? (
                                    <div className="image-preview">
                                        <img src={previewImage} alt="Preview" className="preview-image" />
                                        <div className="change-image">Change Image</div>
                                    </div>
                                ) : (
                                    <div className="upload-placeholder">
                                        <FaImage className="upload-icon" />
                                        <span>Choose an image</span>
                                    </div>
                                )}
                            </label>
                            <input
                                type="file"
                                id="image"
                                accept="image/*"
                                onChange={handleFileChange}
                                className="image-input"
                            />
                            {previewImage && <FaCheckCircle className="upload-success" />}
                        </div>
                        {imageError && <div className="error-messagee">{imageError}</div>}
                    </div>

                    <motion.button
                        type="submit"
                        className="register-btn"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        Register
                    </motion.button>
                </form>

                <div className="switch-to-login">
                    <p>Already have an account?</p>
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

export default Register;