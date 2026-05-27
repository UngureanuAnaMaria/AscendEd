import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from 'framer-motion';
import { FaTrash, FaExclamationTriangle, FaSpinner, FaArrowLeft } from "react-icons/fa";
import "../../styles/DeleteCourse.css";

const DeleteTest = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);
    const [testTitle, setTestTitle] = useState("");


    useEffect(() => {
        const fetchTestTitle = async () => {
            try {
                const token = localStorage.getItem("token");
                const response = await axios.get(`http://localhost:5000/api/tests/${id}`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                setTestTitle(response.data.title || "this quiz");
            } catch (err) {
                console.error("Failed to fetch quiz title:", err);
                setTestTitle("this quiz");
            }
        };
        fetchTestTitle();
    }, [id]);

    const handleDeleteTest = async () => {
        setIsDeleting(true);
        const token = localStorage.getItem("token");

        try {
            const response = await axios.delete(`http://localhost:5000/api/tests/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            setMessage(response.data.message || "Quiz deleted successfully!");
            setError("");
            setShowConfirmation(false);

            setTimeout(() => {
                navigate("/courses");
            }, 2000);
        } catch (err) {
            setError(err.response?.data?.error || "Error deleting quiz");
            setMessage("");
            setShowConfirmation(false);
        } finally {
            setIsDeleting(false);
        } 
    };

    return (
        <div className="delete-course-form">
            <motion.div
                className="register-form"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <button className="back-button" onClick={() => navigate(-1)}>
                    <FaArrowLeft /> Back to Quiz
                </button>

                <div className="form-header">
                    <FaExclamationTriangle className="warning-icon-lg" />
                    <h2>Delete Quiz</h2>
                    <p>You are about to delete <strong>{testTitle}</strong>. This action cannot be undone.</p>
                </div>

                {error && (
                    <motion.div
                        className="error-message-delete"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        {error}
                    </motion.div>
                )}
                {message && (
                    <motion.div
                        className="success-message-delete"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        {message}
                    </motion.div>
                )}

                <motion.button
                    type="button"
                    className="delete-button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowConfirmation(true)}
                    disabled={isDeleting}
                >
                    {isDeleting ? (
                        <>
                            <FaSpinner className="spinner" /> Deleting...
                        </>
                    ) : (
                        <>
                            <FaTrash /> Delete Quiz
                        </>
                    )}
                </motion.button>

                {showConfirmation && (
                    <div className="notification-overlay">
                        <motion.div 
                            className="notification"
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                        >
                            <div className="notification-header">
                                <FaExclamationTriangle className="warning-icon" />
                                <h2>Confirm Deletion</h2>
                            </div>
                            <p>Are you sure you want to permanently delete <strong>{testTitle}</strong>? All quiz data will be lost.</p>
                            <div className="notification-buttons">
                                <motion.button
                                    className="confirm-button"
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={handleDeleteTest}
                                    disabled={isDeleting}
                                >
                                    {isDeleting ? (
                                         "Deleting..."
                                    ) : (
                                        "Yes, Delete"
                                    )}
                                </motion.button>
                                <motion.button
                                    className="cancel-button"
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => setShowConfirmation(false)}
                                    disabled={isDeleting}
                                >
                                    Cancel
                                </motion.button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </motion.div>
        </div>
    );
};

export default DeleteTest;