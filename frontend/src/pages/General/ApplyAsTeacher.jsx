import React, { useState, useEffect, useRef } from 'react';
import { FaUserGraduate, FaChalkboardTeacher, FaLightbulb, FaFilePdf, FaTimes, FaCheckCircle } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from './Header';
import Footer from './Footer';
import '../../styles/Header.css';
import '../../styles/ApplyAsTeacher.css';
import '../../styles/Register.css';

const ApplyAsTeacher = () => {
    const [motivation, setMotivation] = useState('');
    const [qualifications, setQualifications] = useState('');
    const [subjects, setSubjects] = useState('');
    const [cvFile, setCvFile] = useState(null);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [userRole, setUserRole] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [hasApplied, setHasApplied] = useState(false);
    const [applicationStatus, setApplicationStatus] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const navigate = useNavigate();

    const alreadyAppliedRef = useRef(null);

    useEffect(() => {
        const checkAuthStatus = async () => {
            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    navigate('/login');
                    return;
                }

                const response = await axios.get('http://localhost:5000/api/users/is-logged-in', {
                    headers: { Authorization: `Bearer ${token}` }
                });

                setIsLoggedIn(response.data.isLoggedIn);
                setUserRole(response.data.role);

                if (response.data.role === 'teacher' || response.data.role === 'admin') {
                    navigate('/dashboard');
                }

                // Check if user has already applied
                const applicationResponse = await axios.get(
                    'http://localhost:5000/api/teacher-applications/check-application',
                    { headers: { Authorization: `Bearer ${token}` } }
                );

                if (applicationResponse.data.hasApplication) {
                    setHasApplied(true);
                    setApplicationStatus(applicationResponse.data.status);
                }
            } catch (error) {
                console.error('Error checking auth status:', error);
                navigate('/login');
            } finally {
                setIsLoading(false);
            }
        };

        checkAuthStatus();
    }, [navigate, submitted]);

     useEffect(() => {
        if (submitted && alreadyAppliedRef.current) {
            alreadyAppliedRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [submitted]);


    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file && file.type === 'application/pdf') {
            setCvFile(file);
            setError('');
        } else {
            setCvFile(null);
            setError('Please upload a valid PDF file');
        }
    };

    const removeFile = () => {
        setCvFile(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');


        if (!motivation.trim() || !qualifications.trim() || !subjects.trim() || !cvFile) {
            setError('Please fill all fields and upload your CV');
            return;
        }

        try {
            const token = localStorage.getItem('token');
            const formData = new FormData();

            formData.append('motivation', motivation);
            formData.append('qualifications', qualifications);
            formData.append('subjects', subjects);
            formData.append('cv', cvFile);

            const response = await axios.post(
                'http://localhost:5000/api/teacher-applications/submit-application',
                formData,
                {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                        'Authorization': `Bearer ${token}`
                    }
                }
            );

            setMessage('Application submitted successfully!');

            setSubmitted(true);

            setTimeout(() => {
                setMotivation('');
                setQualifications('');
                setSubjects('');
                setCvFile(null);
            }, 3000);
        } catch (error) {
            console.error('Error submitting application:', error);
            setError(error.response?.data?.error || 'Failed to submit application');
        }
    };

    //!!!!!!!!!!!!!!!!!!!!!!!
    if (isLoading) {
        return <div className="loading">Loading...</div>;
    }

    if (!isLoggedIn) {
        return null;
    }


    if (hasApplied) {
        return (
            <div className="apply-page">
                <Header />
                <div className="apply-page-container">
                    <main className="apply-main-content">
                        <div className="already-applied-container" ref={alreadyAppliedRef}>
                            <FaCheckCircle className="status-icon" />
                            <h1>You've Already Applied</h1>
                            <p>
                                Your application is currently <span className={`status-${applicationStatus}`}>
                                    {applicationStatus}
                                </span>.
                            </p>
                            {applicationStatus === 'pending' && (
                                <p>We'll review your application and get back to you soon.</p>
                            )}
                            <button
                                className="submit-btn"
                                onClick={() => navigate('/dashboard')}
                            >
                                Back to Dashboard
                            </button>
                        </div>
                    </main>
                </div>
                <Footer />
            </div>
        );
    }

    return (
        <div className="apply-page">
            <Header />
            <div className="apply-page-container">
                <main className="apply-main-content">
                    <h1 className="apply-title">Apply to Become a Teacher</h1>

                    {error && (
                        <div className="error-messagee">
                            {error}
                        </div>
                    )}
                    {message && (
                        <div className="success-messagee">
                            {message}
                        </div>
                    )}

                    <div className="apply-sections-wrapper">
                        <section className="apply-form-section">
                            <h2 className="section-title">Application Form</h2>

                            <form className="apply-form" onSubmit={handleSubmit}>
                                <div className="form-group">
                                    <label htmlFor="motivation">Why do you want to become a teacher?</label>
                                    <textarea
                                        id="motivation"
                                        name="motivation"
                                        rows="3"
                                        placeholder="Please explain your motivation, relevant experience, and teaching approach..."
                                        value={motivation}
                                        onChange={(e) => setMotivation(e.target.value)}
                                        required
                                    ></textarea>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="qualifications">Your Qualifications</label>
                                    <textarea
                                        id="qualifications"
                                        name="qualifications"
                                        rows="3"
                                        placeholder="List your degrees, certifications, or relevant experience..."
                                        value={qualifications}
                                        onChange={(e) => setQualifications(e.target.value)}
                                        required
                                    ></textarea>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="subjects">What subjects would you like to teach?</label>
                                    <textarea
                                        rows="2"
                                        type="text"
                                        id="subjects"
                                        name="subjects"
                                        placeholder="e.g. Mathematics, Computer Science, Physics"
                                        value={subjects}
                                        onChange={(e) => setSubjects(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Upload Your CV (PDF only, max 5MB)</label>
                                    <div className="file-upload-container">
                                        <label htmlFor="cv" className="file-upload-label">
                                            {cvFile ? (
                                                <div className="file-preview">
                                                    <div className="file-info">
                                                        <FaFilePdf className="file-icon" />
                                                        <span className="file-name">{cvFile.name}</span>
                                                        <span className="file-size">
                                                            {(cvFile.size / (1024 * 1024)).toFixed(2)} MB
                                                        </span>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className="remove-file-btn"
                                                        onClick={removeFile}
                                                    >
                                                        <FaTimes />
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="upload-placeholder">
                                                    <FaFilePdf className="upload-icon" />
                                                    <span>Choose your CV file</span>
                                                </div>
                                            )}
                                        </label>
                                        <input
                                            type="file"
                                            id="cv"
                                            name="cv"
                                            accept="application/pdf"
                                            onChange={handleFileChange}
                                            className="file-input"
                                            required
                                        />
                                    </div>
                                </div>

                                <button type="submit" className="submit-btn" disabled = { userRole !== 'student'}>
                                    Submit Application
                                </button>
                            </form>
                        </section>

                        <section className="apply-info-section">
                            <div className="settings-icon-container">
                                <FaChalkboardTeacher className="settings-icon" />
                                <h2 className="section-title">Why Join as a Teacher?</h2>
                            </div>

                            <div className="apply-info-card">
                                <p className="apply-info-text">
                                    We're excited you're considering joining our teaching team! Here's what you can expect:
                                </p>

                                <div className="benefits-list">
                                    <div className="benefit-item">
                                        <FaLightbulb className="benefit-icon" />
                                        <div>
                                            <h3>Share Knowledge</h3>
                                            <p>Inspire students and share your expertise in your field.</p>
                                        </div>
                                    </div>

                                    <div className="benefit-item">
                                        <FaUserGraduate className="benefit-icon" />
                                        <div>
                                            <h3>Flexible Schedule</h3>
                                            <p>Teach on your own schedule that works for you.</p>
                                        </div>
                                    </div>

                                    <div className="benefit-item">
                                        <FaChalkboardTeacher className="benefit-icon" />
                                        <div>
                                            <h3>Supportive Community</h3>
                                            <p>Join a network of passionate educators.</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="application-process">
                                <h3>Application Process</h3>
                                <ol>
                                    <li>Submit this application form</li>
                                    <li>Our team will review your submission</li>
                                    <li>We may contact you for additional information</li>
                                    <li>Approval decision within 5-7 business days</li>
                                </ol>
                            </div>
                        </section>
                    </div>
                </main>
            </div>
            <Footer />
        </div>
    );
};

export default ApplyAsTeacher;