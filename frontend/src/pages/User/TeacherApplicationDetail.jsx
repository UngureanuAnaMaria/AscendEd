import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaArrowLeft, FaUserGraduate, FaDownload, FaExclamationTriangle, FaSpinner } from 'react-icons/fa';
import { motion } from 'framer-motion';
import '../../styles/TeacherApplication.css';
import '../../styles/TestResultsDashboard.css';

const TeacherApplicationDetail = () => {
    const { userId } = useParams();
    const navigate = useNavigate();
    const [application, setApplication] = useState(null);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [relatedUsers, setRelatedUsers] = useState([]);
    const [showPromoteConfirm, setShowPromoteConfirm] = useState(false);
    const [isPromoting, setIsPromoting] = useState(false);
    const [promoteMessage, setPromoteMessage] = useState('');
    const [promoteError, setPromoteError] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            try {
                const token = localStorage.getItem('token');
                const appResponse = await axios.get(`http://localhost:5000/api/users/${userId}/application`, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                if (!appResponse.data.success) {
                    throw new Error('Failed to fetch application');
                }

                setApplication(appResponse.data.application);
                setUser(appResponse.data.application.User);

                const usersResponse = await axios.get('http://localhost:5000/api/users/all-with-applications', {
                    headers: { Authorization: `Bearer ${token}` }
                });

                if (usersResponse.data.success) {
                    setRelatedUsers(usersResponse.data.users.filter(u =>
                        u.id !== userId && u.TeacherApplication
                    ));
                }

            } catch (err) {
                console.error('Error fetching data:', err);
                setError(err.response?.data?.message || err.message || 'Failed to load data');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [userId]);

    const handleMakeTeacher = async () => {
        setIsPromoting(true);
        try {
            const token = localStorage.getItem('token');
            await axios.put(`http://localhost:5000/api/users/${userId}/make-teacher`, {
                applicationId: application.id
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setPromoteMessage('User promoted to teacher successfully!');
            setPromoteError('');
            setShowPromoteConfirm(false);

            setTimeout(() => {
                navigate('/manage-users');
            }, 2000);
        } catch (err) {
            console.error('Error promoting user:', err);
            setPromoteError(err.response?.data?.message || 'Failed to promote user');
            setPromoteMessage('');
        } finally {
            setIsPromoting(false);
        }
    };

    const downloadCV = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(`http://localhost:5000/api/users/${userId}/cv`, {
                headers: { Authorization: `Bearer ${token}` },
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `CV_${userId}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error('Error downloading CV:', err);
            setError(err.response?.data?.message || 'Failed to download CV');
        }
    };

    if (loading) {
        return (
            <div className="grade-container">
                <div className="loading-container">
                    <div className="spinner"></div>
                    <p>Loading application...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="grade-container">
                <div className="error-container">
                    <p className="error-message">{error}</p>
                    <button onClick={() => navigate(-1)} className="btn back-btn">
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    if (!application) return <div className="grade-container">Application not found</div>;

    return (
        <div className="grade-container" style={{ overflowY: "auto" }}>
            <div className="dashboard-header">
                <button onClick={() => navigate(-1)} className="back-button-user">
                    <FaArrowLeft /> Back to Users
                </button>
                <h1>Teacher Application</h1>
                <div className="test-meta">
                    <span>Applicant: {user.name}</span>
                    <span>Status: {application.status}</span>
                    <span>Role: {user.role}</span>
                </div>
            </div>

            <div className="application-detail-content">
                <div className="main-application-section">
                    <div className="application-section-card">
                        <h3>Motivation</h3>
                        <div className="section-content">
                            <p>{application.motivation}</p>
                        </div>
                    </div>

                    <div className="application-section-card">
                        <h3>Qualifications</h3>
                        <div className="section-content">
                            <p>{application.qualifications}</p>
                        </div>
                    </div>

                    <div className="application-section-card">
                        <h3>Subjects</h3>
                        <div className="section-content">
                            <p>{application.subjects}</p>
                        </div>
                    </div>

                    <div className="action-buttons-container">
                        <motion.button
                            onClick={downloadCV}
                            className="action-btn download-cv-btn"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                        >
                            <FaDownload /> Download CV
                        </motion.button>

                        {user.role !== 'teacher' && (
                            <motion.button
                                onClick={() => setShowPromoteConfirm(true)}
                                className="action-btn make-teacher-btn"
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                            >
                                <FaUserGraduate /> Make Teacher
                            </motion.button>
                        )}

                    </div>
                </div>
            </div>

            {showPromoteConfirm && (
                <div className="notification-overlay">
                    <motion.div
                        className="notification"
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                    >
                        <div className="notification-headerr">
                            <h2>Confirm Promotion</h2>
                        </div>
                        <p>Are you sure you want to promote <strong>{user.name}</strong> to teacher?</p>
                        {promoteError && (
                            <motion.div
                                className="error-message-delete"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                            >
                                {promoteError}
                            </motion.div>
                        )}
                        {promoteMessage && (
                            <motion.div
                                className="success-message-delete"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                            >
                                {promoteMessage}
                            </motion.div>
                        )}
                        <div className="notification-buttons">
                            <motion.button
                                className="confirm-button"
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={handleMakeTeacher}
                                disabled={isPromoting}
                            >
                                {isPromoting ? (
                                    <>
                                        <FaSpinner className="spinner" /> Promoting...
                                    </>
                                ) : (
                                    "Yes, Promote"
                                )}
                            </motion.button>
                            <motion.button
                                className="cancell-button"
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setShowPromoteConfirm(false)}
                                disabled={isPromoting}
                            >
                                Cancel
                            </motion.button>
                        </div>
                    </motion.div>
                </div>
            )}
        </div>
    );
};

export default TeacherApplicationDetail;