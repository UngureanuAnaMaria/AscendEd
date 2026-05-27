import React, { useState, useEffect } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import { FaImage, FaTimes, FaTrash, FaUsers, FaUserSlash, FaBookOpen, FaQuestionCircle, FaArrowLeft } from "react-icons/fa";
import { motion, AnimatePresence } from 'framer-motion';
import "../../styles/Register.css";
import "../../styles/CreateCourse.css";
import "../../styles/ModifyCourse.css";

const ModifyCourse = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [image, setImage] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const [type, setType] = useState("");
    const [students, setStudents] = useState([]);
    const [lessons, setLessons] = useState([]);
    const [quizzes, setQuizzes] = useState([]);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [titleError, setTitleError] = useState("");
    const [typeError, setTypeError] = useState("");
    const [showStudentsModal, setShowStudentsModal] = useState(false);
    const [showLessonsModal, setShowLessonsModal] = useState(false);
    const [showQuizzesModal, setShowQuizzesModal] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const courseTypes = [
        "Programming",
        "Web Development",
        "Mobile Development",
        "Data Science",
        "Design",
        "Graphic Design",
        "UI/UX Design",
        "Business",
        "Entrepreneurship",
        "Finance",
        "Marketing",
        "Digital Marketing",
        "Photography",
        "Video Production",
        "Music",
        "Health & Fitness",
        "Personal Development",
        "Language Learning",
        "Academic Subjects",
        "Other"
    ];

    useEffect(() => {

        let imageUrl = null;

        const fetchCourse = async () => {
            try {
                const token = localStorage.getItem("token");
                const response = await axios.get(`http://localhost:5000/api/courses/${id}`, {
                    headers: { Authorization: `Bearer ${token}` },
                });

                const { course } = response.data;

                if (course) {
                    setTitle(course.title || "");
                    setDescription(course.description || "");
                    setType(course.type || "");
                    setStudents(course.students || []);
                    setLessons(course.lessons || []);
                    setQuizzes(course.Tests || []);

                    if (course.image?.data) {
                        const uint8Array = new Uint8Array(course.image.data);
                        const blob = new Blob([uint8Array], { type: course.image.contentType || "image/png" });
                        imageUrl = URL.createObjectURL(blob);
                        setPreviewImage(imageUrl);
                    }
                }
            } catch (err) {
                setError("Failed to load course data");
            }
        };

        fetchCourse();

        return () => {
            if (imageUrl) {
                URL.revokeObjectURL(imageUrl);
            }
        };
    }, [id]);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith("image/")) {
            setImage(file);
            setError("");

            const imageUrl = URL.createObjectURL(file);
            setPreviewImage(imageUrl);
        } else {
            setImage(null);
            setPreviewImage(null);
            setError("Please upload a valid image file (JPEG, PNG)");
        }
    };

    const handleDeleteStudent = async (studentId) => {
        try {
            setIsLoading(true);
            const token = localStorage.getItem("token");
            await axios.delete(
                `http://localhost:5000/api/courses/${id}/remove-student/${studentId}`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            const updatedStudents = students.filter(student => student.Enrollment.userId !== studentId);
            setStudents(updatedStudents);
        } catch (err) {
            setError(err.response?.data?.error || "Failed to remove student");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeleteLesson = async (lessonId) => {
        try {
            console.log(lessons);
            setIsLoading(true);
            const token = localStorage.getItem("token");
            await axios.delete(
                `http://localhost:5000/api/courses/${id}/remove-lesson/${lessonId}`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            const updatedLessons = lessons.filter(lesson => lesson.id !== lessonId);
            setLessons(updatedLessons);
        } catch (err) {
            setError(err.response?.data?.error || "Failed to remove lesson");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeleteQuiz = async (quizId) => {
        try {
            setIsLoading(true);
            const token = localStorage.getItem("token");
            await axios.delete(
                `http://localhost:5000/api/courses/${id}/remove-quiz/${quizId}`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            const updatedQuizzes = quizzes.filter(quiz => quiz.id !== quizId);
            setQuizzes(updatedQuizzes);
        } catch (err) {
            setError(err.response?.data?.error || "Failed to remove quiz");
        } finally {
            setIsLoading(false);
        }
    };


    const handleSubmit = async (e) => {
        e.preventDefault();

        setTitleError("");
        setTypeError("");
        setError("");

        let isValid = true;

        if (!title.trim()) {
            setTitleError("Course title is required");
            isValid = false;
        }

        if (!type.trim()) {
            setTypeError("Course type is required");
            isValid = false;
        }

        if (!isValid) return;

        const token = localStorage.getItem("token");
        const formData = new FormData();
        formData.append("title", title);
        formData.append("description", description);
        formData.append("type", type);
        if (image) formData.append("image", image);

        try {
            const response = await axios.put(
                `http://localhost:5000/api/courses/modify-course/${id}`,
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                        Authorization: `Bearer ${token}`,
                    }
                }
            );

            setMessage(response.data.message || "Course updated successfully!");
            setError("");

            setTimeout(() => {
                navigate("/course/" + id);
            }, 2000);
        } catch (err) {
            setError(err.response?.data?.error || `Error updating course: ${title}`);
            setMessage("");
        }
    };

    return (
        <div className="course-page">
            <motion.div>
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="go-back-button"
                    onClick={() => navigate(-1)}
                >
                    <FaArrowLeft /> Go Back
                </motion.button>
            </motion.div>
            <div className="register-container">
                <div className="register-image">
                    <div className="image-overlay"></div>
                    <img
                        src={previewImage || "./images/createModifyCourse.jpg"}
                        alt="Modify Course"
                        className='register-img'
                    />
                    <div className="image-content">
                        <h2>Update Course</h2>
                        <p>Edit the course details and content</p>
                    </div>
                </div>

                <motion.div
                    className="register-form"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <div className="form-header">
                        <h2>Modify Course</h2>
                        <p>Update the course information</p>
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
                            <label htmlFor="title">Course Title</label>
                            <div className="input-container">
                                <input
                                    type="text"
                                    id="title"
                                    name="title"
                                    placeholder="Enter the course title"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    required
                                    className={titleError ? 'error' : ''}
                                />
                            </div>
                            {titleError && <div className="error-message">{titleError}</div>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="type">Course Type</label>
                            <div className="input-container">
                                <select
                                    id="type"
                                    name="type"
                                    value={type}
                                    onChange={(e) => setType(e.target.value)}
                                    required
                                    className={typeError ? 'error' : ''}
                                >
                                    <option value="">Select a course type</option>
                                    {courseTypes.map((courseType, index) => (
                                        <option key={index} value={courseType}>
                                            {courseType}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {typeError && <div className="error-message">{typeError}</div>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="image">Course Image</label>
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
                                    name="image"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                    className="image-input"
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label htmlFor="description">Course Description</label>
                            <textarea
                                id="description"
                                name="description"
                                placeholder="Enter the course description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows="5"
                            ></textarea>
                        </div>

                        <div className="form-buttons">
                            <motion.button
                                type="button"
                                className="action-btn students-btn"
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setShowStudentsModal(true)}
                            >
                                <FaUsers className="btn-icon" />
                                View Students ({students.length})
                            </motion.button>

                            <motion.button
                                type="button"
                                className="action-btn lessons-btn"
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setShowLessonsModal(true)}
                            >
                                <FaBookOpen className="btn-icon" />
                                View Lessons ({lessons.length})
                            </motion.button>

                            <motion.button
                                type="button"
                                className="action-btn quizzes-btn"
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setShowQuizzesModal(true)}
                            >
                                <FaQuestionCircle className="btn-icon" />
                                View Quizzes ({quizzes.length})
                            </motion.button>
                        </div>

                        {showStudentsModal && (
                            <AnimatePresence>
                                <motion.div
                                    className="notification-modal-overlay"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                >
                                    <motion.div
                                        className="notification-modal"
                                        initial={{ scale: 0.8, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        exit={{ scale: 0.8, opacity: 0 }}
                                        transition={{ type: "spring", damping: 20 }}
                                    >
                                        <div className="notification-header">
                                            <div className="notification-title">
                                                <FaUsers className="notification-icon" />
                                                <h3>Course Students ({students.length})</h3>
                                            </div>
                                            <button
                                                className="notification-close-btn"
                                                onClick={() => setShowStudentsModal(false)}
                                            >
                                                <FaTimes />
                                            </button>
                                        </div>

                                        <div className="notification-content">
                                            {students.length === 0 ? (
                                                <div className="notification-empty">
                                                    <FaUserSlash className="empty-icon" />
                                                    <p>No students enrolled yet</p>
                                                </div>
                                            ) : (
                                                <div className="notification-list">
                                                    {students.map(student => {
                                                        let avatarUrl = `https://ui-avatars.com/api/?name=${student.name?.charAt(0) || 'A'}&background=3D77B5&color=fff`;

                                                        console.log(student);
                                                        if (student.image) {
                                                            const uint8Array = new Uint8Array(student.image.data);
                                                            const blob = new Blob([uint8Array], { type: student.image.contentType || "image/png" })
                                                            avatarUrl = URL.createObjectURL(blob);
                                                        }

                                                        return (
                                                            <motion.div
                                                                key={student.Enrollment.userId}
                                                                className="notification-item"
                                                                whileHover={{ x: 5 }}
                                                            >
                                                                <div className="student-avatar">
                                                                    <img
                                                                        src={avatarUrl}
                                                                        alt={student.name || 'Student'}
                                                                        className="student-avatar-image"
                                                                        onError={(e) => {
                                                                            e.target.onerror = null;
                                                                            e.target.src = `https://ui-avatars.com/api/?name=${student.name?.charAt(0) || 'A'}&background=3D77B5&color=fff`;
                                                                        }}
                                                                    />
                                                                </div>
                                                                <div className="student-information">
                                                                    <span className="student-name">{student.name || "Anonymous"}</span>
                                                                    {student.email && (
                                                                        <span className="student-email">{student.email}</span>
                                                                    )}
                                                                </div>
                                                                <motion.button
                                                                    className="notification-delete-btn"
                                                                    onClick={() => handleDeleteStudent(student.Enrollment.userId)}
                                                                    disabled={isLoading}
                                                                    whileHover={{ scale: 1.1 }}
                                                                    whileTap={{ scale: 0.9 }}
                                                                >
                                                                    <FaTrash />
                                                                </motion.button>
                                                            </motion.div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                </motion.div>
                            </AnimatePresence>
                        )}

                        {showLessonsModal && (
                            <AnimatePresence>
                                <motion.div
                                    className="notification-modal-overlay"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                >
                                    <motion.div
                                        className="notification-modal"
                                        initial={{ scale: 0.8, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        exit={{ scale: 0.8, opacity: 0 }}
                                        transition={{ type: "spring", damping: 20 }}
                                    >
                                        <div className="notification-header">
                                            <div className="notification-title">
                                                <FaBookOpen className="notification-icon" />
                                                <h3>Course Lessons ({lessons.length})</h3>
                                            </div>
                                            <button
                                                className="notification-close-btn"
                                                onClick={() => setShowLessonsModal(false)}
                                            >
                                                <FaTimes />
                                            </button>
                                        </div>

                                        <div className="notification-content">
                                            {lessons.length === 0 ? (
                                                <div className="notification-empty">
                                                    <FaBookOpen className="empty-icon" />
                                                    <p>No lessons available yet</p>
                                                </div>
                                            ) : (
                                                <div className="notification-list">
                                                    {lessons.map(lesson => (
                                                        <motion.div
                                                            key={lesson.id}
                                                            className="notification-item"
                                                            whileHover={{ x: 5 }}
                                                        >
                                                            <div className="lesson-avatar">
                                                                {lesson.title.charAt(0).toUpperCase() || 'L'}
                                                            </div>
                                                            <div className="lesson-info">
                                                                <span className="lesson-name">{lesson.title || "Untitled Lesson"}</span>
                                                                {lesson.description && (
                                                                    <span className="lesson-description">{lesson.description}</span>
                                                                )}
                                                            </div>
                                                            <motion.button
                                                                className="notification-delete-btn"
                                                                onClick={() => handleDeleteLesson(lesson.id)}
                                                                disabled={isLoading}
                                                                whileHover={{ scale: 1.1 }}
                                                                whileTap={{ scale: 0.9 }}
                                                            >
                                                                <FaTrash />
                                                            </motion.button>
                                                        </motion.div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                </motion.div>
                            </AnimatePresence>
                        )}

                        {showQuizzesModal && (
                            <AnimatePresence>
                                <motion.div
                                    className="notification-modal-overlay"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                >
                                    <motion.div
                                        className="notification-modal"
                                        initial={{ scale: 0.8, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        exit={{ scale: 0.8, opacity: 0 }}
                                        transition={{ type: "spring", damping: 20 }}
                                    >
                                        <div className="notification-header">
                                            <div className="notification-title">
                                                <FaQuestionCircle className="notification-icon" />
                                                <h3>Course Quizzes ({quizzes.length})</h3>
                                            </div>
                                            <button
                                                className="notification-close-btn"
                                                onClick={() => setShowQuizzesModal(false)}
                                            >
                                                <FaTimes />
                                            </button>
                                        </div>

                                        <div className="notification-content">
                                            {quizzes.length === 0 ? (
                                                <div className="notification-empty">
                                                    <FaQuestionCircle className="empty-icon" />
                                                    <p>No quizzes available yet</p>
                                                </div>
                                            ) : (
                                                <div className="notification-list">
                                                    {quizzes.map(quiz => (
                                                        <motion.div
                                                            key={quiz._id}
                                                            className="notification-item"
                                                            whileHover={{ x: 5 }}
                                                        >
                                                            <div className="quiz-avatar">
                                                                {quiz.title.charAt(0).toUpperCase() || 'Q'}
                                                            </div>
                                                            <div className="quiz-info">
                                                                <span className="quiz-name">{quiz.title || "Untitled Quiz"}</span>
                                                            </div>
                                                            <motion.button
                                                                className="notification-delete-btn"
                                                                onClick={() => handleDeleteQuiz(quiz.id)}
                                                                disabled={isLoading}
                                                                whileHover={{ scale: 1.1 }}
                                                                whileTap={{ scale: 0.9 }}
                                                            >
                                                                <FaTrash />
                                                            </motion.button>
                                                        </motion.div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                </motion.div>
                            </AnimatePresence>
                        )}

                        <motion.button
                            type="submit"
                            className="register-btn"
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.98 }}
                        >
                            Update Course
                        </motion.button>
                    </form>
                </motion.div>
            </div>
        </div>
    );
};

export default ModifyCourse;