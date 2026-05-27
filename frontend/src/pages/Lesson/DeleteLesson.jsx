import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from 'framer-motion';
import "../../styles/DeleteCourse.css";

const DeleteLesson = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);
    const [title, setTitle] = useState("");
    const [courseId, setCourseId] = useState("");

    useEffect(() => {

         const fetchLesson = async () => {
            try {
                const token = localStorage.getItem("token");
                const response = await axios.get(`http://localhost:5000/api/lessons/${id}`, {
                    headers: { Authorization: `Bearer ${token}` },
                });

                const { lesson } = response.data;

                if (lesson) {
                    setTitle(lesson.title || "");
                    setCourseId(lesson.courseId || "");

                    console.log(title, courseId);

                }
            } catch (err) {
                setError("Failed to load lesson data");
            }
        };

        fetchLesson();
    }, []);


    const handleDeleteCourse = async () => {
        setIsDeleting(true);
        const token = localStorage.getItem("token");

        try {
            const response = await axios.delete(`http://localhost:5000/api/lessons/delete-lesson/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            setMessage(response.data.message || "Lesson deleted successfully!");
            setError("");
            setShowConfirmation(false);

            setTimeout(() => {
                navigate("/course/" + courseId);
            }, 2000);
        } catch (err) {
            setError(err.response?.data?.error || "Error deleting lesson");
            setMessage("");
        } finally {
            setIsDeleting(false); //!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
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
                <div className="form-header">
                    <h2>Delete Lesson</h2>
                    <p>You are about to delete <strong>{title}</strong>. This action cannot be undone.</p>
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
                    {isDeleting ? "Deleting..." : "Delete Lesson"}
                </motion.button>

                {showConfirmation && (
                    <div className="notification-overlay">
                        <motion.div
                            className="notification"
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                        >
                            <h2>Confirm Deletion</h2>
                             <p>Are you sure you want to permanently delete <strong>{title}</strong>? All lesson data will be lost.</p>
                            <div className="notification-buttons">
                                <motion.button
                                    className="confirm-button"
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => {
                                        handleDeleteCourse();
                                        setShowConfirmation(false);
                                    }}
                                    disabled={isDeleting}
                                >
                                    {isDeleting ? "Deleting..." : "Yes, Delete"}
                                </motion.button>
                                <motion.button
                                    className="cancell-button"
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

export default DeleteLesson;