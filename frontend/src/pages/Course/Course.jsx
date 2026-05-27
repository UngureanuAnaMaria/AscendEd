import React, { useState, useEffect, use } from "react";
import {
    FaEnvelope, FaFacebook, FaInstagram, FaTwitter, FaStar, FaRegStar,
    FaBookOpen, FaQuestionCircle, FaEllipsisV, FaEdit, FaTrash, FaExclamationTriangle, FaPlus, FaSignOutAlt, FaSpinner, FaVideo, FaArrowLeft
} from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { useParams, useNavigate, Link } from "react-router-dom";
import Footer from "../General/Footer";
import "../../styles/Courses.css";
import "../../styles/Course.css";

const Course = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const [course, setCourse] = useState(null);
    const [enrolled, setEnrolled] = useState(false);
    const [teaching, setTeaching] = useState(false);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [lessons, setLessons] = useState([]);
    const [quizzes, setQuizzes] = useState([]);
    const [previewImage, setPreviewImage] = useState(null);
    const [error, setError] = useState("");
    const [activeTab, setActiveTab] = useState("lessons");
    const [isLoading, setIsLoading] = useState(true);
    const [showLessonOptions, setShowLessonOptions] = useState(null);
    const [isExpanded, setIsExpanded] = useState(false);
    const [showDescription, setShowDescription] = useState(false);
    const [message, setMessage] = useState("");

    const [userRating, setUserRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [showReviews, setShowReviews] = useState(false);
    const [reviewText, setReviewText] = useState("");
    const [reviewSubmitted, setReviewSubmitted] = useState(false);
    const [reviews, setReviews] = useState([]);
    const [isLoadingReviews, setIsLoadingReviews] = useState(false);
    const [reviewError, setReviewError] = useState(null);
    const [averageRating, setAverageRating] = useState(0);


    const [announcements, setAnnouncements] = useState([]);
    const [newAnnouncement, setNewAnnouncement] = useState("");
    const [showAnnouncementForm, setShowAnnouncementForm] = useState(false);
    const [isExpandedAnnouncement, setIsExpandedAnnouncement] = useState(false);

    const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
    const [isLeaving, setIsLeaving] = useState(false);
    const [userRole, setUserRole] = useState("student");

    const [isLogedIn, setIsLogedIn] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem("token");
        if (token) {
            setIsLogedIn(true);
        } else {
            setIsLogedIn(false);
        }
    }, []);

    useEffect(() => {
        const fetchAnnouncements = async () => {
            try {
                const token = localStorage.getItem("token");
                const response = await axios.get(
                    `http://localhost:5000/api/announcements/${id}`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );

                console.log("Announcements fetched:", response.data);
                setAnnouncements(response.data);
            } catch (err) {
                console.error("Error fetching announcements:", err);
            }
        };

        console.log("User Role:", userRole, enrolled);

        if (userRole === 'admin' || userRole === 'teacher' || enrolled) {
            fetchAnnouncements();
        }
    }, [enrolled, userRole, id]);

    const handleAnnouncementSubmit = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.post(
                `http://localhost:5000/api/announcements/create/${id}`,
                { content: newAnnouncement },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setAnnouncements([response.data, ...announcements]);
            setNewAnnouncement("");
            setShowAnnouncementForm(false);
        } catch (err) {
            console.error("Error creating announcement:", err);
        }
    };

    const handleDeleteAnnouncement = async (announcementId) => {
        try {
            const token = localStorage.getItem("token");
            await axios.delete(
                `http://localhost:5000/api/announcements/delete/${announcementId}`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setAnnouncements(announcements.filter(a => a.id !== announcementId));
        } catch (err) {
            console.error("Error deleting announcement:", err);
        }
    };

    const [editingAnnouncementId, setEditingAnnouncementId] = useState(null);
    const [editAnnouncementText, setEditAnnouncementText] = useState("");

    const handleEditAnnouncement = async (announcementId, newContent) => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.put(
                `http://localhost:5000/api/announcements/edit/${announcementId}`,
                { content: newContent },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            setAnnouncements(announcements.map(ann =>
                ann.id === announcementId ? response.data : ann
            ));
            setEditingAnnouncementId(null);
        } catch (err) {
            console.error("Error editing announcement:", err);
        }
    };

    const toggleEditAnnouncement = (announcement) => {
        setEditingAnnouncementId(announcement.id);
        setEditAnnouncementText(announcement.content);
    };


    const [completedLessons, setCompletedLessons] = useState([]);
    const [completedTests, setCompletedTests] = useState([]);
    const [progress, setProgress] = useState(0);


    useEffect(() => {
        const fetchProgressData = async () => {
            try {
                const token = localStorage.getItem("token");

                const lessonsResponse = await axios.get(
                    `http://localhost:5000/api/lesson-progress/my-completed`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                const allCompletedLessons = lessonsResponse.data.completedLessons || [];

                const courseLessonIds = lessons.map(l => l.id);
                const courseCompletedLessons = allCompletedLessons.filter(cl =>
                    courseLessonIds.includes(cl.lessonId)
                );
                setCompletedLessons(courseCompletedLessons);

                const testsResponse = await axios.get(
                    `http://localhost:5000/api/user-tests/completed`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                const allCompletedTests = testsResponse.data.completedTests || [];

                const courseTestIds = quizzes.map(q => q.id);
                const courseCompletedTests = allCompletedTests.filter(ct =>
                    courseTestIds.includes(ct.testId)
                );
                setCompletedTests(courseCompletedTests);

                console.log("Completed Lessons:", courseCompletedLessons);
                console.log("Completed Tests:", courseCompletedTests);

                const totalItems = lessons.length + quizzes.length;
                if (totalItems > 0) {
                    const progressValue = Math.round(
                        ((courseCompletedLessons.length + courseCompletedTests.length) / totalItems) * 100
                    );
                    setProgress(progressValue);
                }
            } catch (error) {
                console.error("Error fetching progress data:", error);
            }
        };

        if (enrolled) {
            fetchProgressData();
        }
    }, [id, enrolled, lessons, quizzes]);

    useEffect(() => {
        let imageUrl = null;

        const fetchCourse = async () => {
            try {
                setIsLoading(true);
                const token = localStorage.getItem("token");


                const response = await axios.get(`http://localhost:5000/api/courses/${id}`);

                if (!response.data) {
                    throw new Error("Course not found");
                }

                const { course } = response.data;

                console.log(course);

                if (course) {
                    setCourse(course);
                    setTitle(course.title || "");
                    setDescription(course.description || "");
                    setLessons(course.lessons || []);
                    setQuizzes(course.Tests || []);

                    if (course.image?.data) {
                        const uint8Array = new Uint8Array(course.image.data);
                        const blob = new Blob([uint8Array], { type: course.image.contentType || "image/png" });
                        imageUrl = URL.createObjectURL(blob);
                        setPreviewImage(imageUrl);
                    }

                    if (token) {
                        const userResponse = await axios.get("http://localhost:5000/api/users/me", {
                            headers: { Authorization: `Bearer ${token}` },
                        });

                        if (!userResponse.data) {
                            throw new Error("User not found");
                        }

                        const user = userResponse.data.user;

                        setUserRole(user.role || "student");

                        if (user.role === "admin" || user.role === "teacher") {
                            const isTeaching = user.teachingCourses && user.teachingCourses.some(course => course.id === id);
                            setTeaching(isTeaching);
                        } else {
                            const isEnrolledResponse = await axios.get(`http://localhost:5000/api/enrollments/check`, {
                                headers: { Authorization: `Bearer ${token}` },
                                params: { userId: user.id, courseId: course.id }
                            });

                            setEnrolled(isEnrolledResponse.data.isEnrolled);
                        }
                    }
                }

                await fetchReviews();
                await fetchAverageRating();
            } catch (err) {
                setError("Failed to load course data");
            } finally {
                setIsLoading(false);
            }
        };

        fetchCourse();

        return () => {
            if (imageUrl) {
                URL.revokeObjectURL(imageUrl);
            }
        };
    }, [id]);

    const fetchReviews = async () => {
        try {
            setIsLoadingReviews(true);
            setReviewError(null);
            const response = await axios.get(`http://localhost:5000/api/course-reviews/${id}`);
            setReviews(response.data.reviews || []);
        } catch (err) {
            console.error("Error fetching reviews:", err);
            setReviewError("Failed to load reviews. Please try again.");
        } finally {
            setIsLoadingReviews(false);
        }
    };

    const fetchAverageRating = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(`http://localhost:5000/api/course-reviews/${id}/avg`);
            setAverageRating(response.data.averageRating || 0);
        } catch (err) {
            console.error("Error fetching average rating:", err);
        }
    };

    useEffect(() => {
        fetchAverageRating();
        fetchReviews();
    }, [id, enrolled]);

    const handleEnroll = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.post(
                `http://localhost:5000/api/enrollments/enroll`,
                { courseId: id },
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );

            if (response.data.success) {
                setEnrolled(true);
                setMessage("Enrollment successful!");
                setError("");
            }
        } catch (err) {
            setError(err.response?.data?.error || "Error enrolling in course");
            setMessage("");
        }
    };

    const handleLeaveCourse = async () => {
        setIsLeaving(true);
        try {
            const token = localStorage.getItem("token");
            const response = await axios.delete(
                `http://localhost:5000/api/enrollments/leave-course`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                    data: { courseId: id }
                }
            );

            if (response.data.success) {
                setEnrolled(false);
                setMessage("Successfully left the course");
                setError("");
                setShowLeaveConfirm(false);
            }
        } catch (err) {
            setError(err.response?.data?.error || "Error leaving course");
            setMessage("");
        } finally {
            setIsLeaving(false);
        }
    };

    const showLeaveConfirmation = () => {
        setShowLeaveConfirm(true);
    };

    const cancelLeave = () => {
        setShowLeaveConfirm(false);
    };

    const handleReviewSubmit = async () => {
        try {
            if (userRating === 0) {
                setReviewError("Please provide a rating before submitting a review.");
                return;
            }

            const token = localStorage.getItem("token");
            await axios.post(
                `http://localhost:5000/api/course-reviews/create-review/${id}`,
                {
                    rating: userRating,
                    comment: reviewText || null
                },
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            setReviewText("");
            setReviewSubmitted(true);
            setReviewError(null);
            fetchReviews();
            fetchAverageRating();

            setTimeout(() => setReviewSubmitted(false), 3000);
        } catch (err) {
            console.error("Error submitting review:", err);
            setReviewError(err.response?.data?.message || "Failed to submit review");
        }
    };

    const toggleLessonOptions = (lessonId) => {
        setShowLessonOptions(showLessonOptions === lessonId ? null : lessonId);
    };

    const toggleDescription = () => {
        setIsExpanded(!isExpanded);
    };

    const openDescription = () => {
        setShowDescription(true);
    };

    const closeDescription = () => {
        setShowDescription(false);
    };

    useEffect(() => {
        if (showDescription) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }

        return () => {
            document.body.style.overflow = '';
        };
    }, [showDescription]);

    if (isLoading) {
        return (
            <div className="course-container">
                <div className="loading-spinner">
                    <div className="spinner"></div>
                    <p>Loading course...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="course-container">
                <div className="error-message">
                    <p>{error}</p>
                    <button onClick={() => window.location.reload()}>Try Again</button>
                </div>
            </div>
        );
    }

    if (!course) {
        return (
            <div className="course-container">
                <div className="error-message">
                    <p>Course not found</p>
                    <button onClick={() => navigate("/courses")}>Go to Courses</button>
                </div>
            </div>
        );
    }

    function getImageUrl(imageData) {
        try {
            const uint8Array = new Uint8Array(imageData.data);
            const blob = new Blob([uint8Array], { type: imageData.contentType || "image/png" });
            return URL.createObjectURL(blob);
        } catch (error) {
            console.error("Error creating image URL:", error);
            return `https://ui-avatars.com/api/?name=U&background=3D77B5&color=fff`;
        }
    }

    return (
        <div className="course-container">
            <div className="course-flex">
                {(teaching || enrolled || userRole === 'admin') && (
                    <div className="course-sidebar">
                        <div className="sidebar-tabs">
                            <div className="tabs-container">
                                <motion.div
                                    className="active-indicator"
                                    layout
                                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                    style={{
                                        width: "50%",
                                        left: activeTab === "lessons" ? "0%" : "50%",
                                    }}
                                />

                                <motion.button
                                    className={`tab-button ${activeTab === "lessons" ? "active" : ""}`}
                                    onClick={() => setActiveTab("lessons")}
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                >
                                    <FaBookOpen className="tab-icon" /> Lessons
                                </motion.button>

                                <motion.button
                                    className={`tab-button ${activeTab === "quizzes" ? "active" : ""}`}
                                    onClick={() => setActiveTab("quizzes")}
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                >
                                    <FaQuestionCircle className="tab-icon" /> Quizzes
                                </motion.button>
                            </div>
                        </div>

                        <div className="sidebar-content">
                            {activeTab === "lessons" ? (
                                <>
                                    {teaching ? (
                                        <div className="sidebar-title-flex">
                                            <h2 className="sidebar-title">Lessons</h2>
                                            <motion.button
                                                className="sidebar-icon"
                                                onClick={() => navigate(`/create-lesson/${id}`)}
                                                whileHover={{ scale: 1.05 }}
                                                whileTap={{ scale: 0.95 }}
                                            >
                                                <FaPlus className="add-icon" />
                                            </motion.button>
                                        </div>
                                    ) : (
                                        <div className="sidebar-title-flex">
                                            <h2 className="sidebar-title">Lessons</h2>
                                        </div>
                                    )}
                                    <ul className="lesson-list">
                                        {lessons.length > 0 ? (
                                            lessons.map((lesson, index) => (
                                                <motion.li
                                                    key={lesson.id}
                                                    className={`lesson-item lesson-${index % 3 + 1}`}
                                                    transition={{ duration: 0.3 }}
                                                    whileHover={{ scale: 1.02 }}
                                                    whileTap={{ scale: 0.98 }}
                                                >
                                                    <div className="lesson-item-container">
                                                        <Link to={`/lesson/${lesson.id}`} className="lesson-link">
                                                            <span className="lesson-number">{index + 1}</span>
                                                            {lesson.title}
                                                        </Link>
                                                        {teaching && (
                                                            <div className="lesson-options">
                                                                <motion.button
                                                                    className="options-button"
                                                                    onClick={(e) => {
                                                                        e.preventDefault();
                                                                        toggleLessonOptions(lesson.id);
                                                                    }}
                                                                    whileHover={{ scale: 1.05 }}
                                                                    whileTap={{ scale: 0.95 }}
                                                                >
                                                                    <FaEllipsisV />
                                                                </motion.button>

                                                                {showLessonOptions === lesson.id && (
                                                                    <motion.div
                                                                        className="options-dropdown"
                                                                        initial={{ opacity: 0, y: -20 }}
                                                                        animate={{ opacity: 1, y: 0 }}
                                                                        exit={{ opacity: 0, y: -20 }}
                                                                        transition={{ duration: 0.5 }}
                                                                        onMouseLeave={() => setShowLessonOptions(null)}
                                                                    >
                                                                        <Link
                                                                            to={`/modify-lesson/${lesson.id}`}
                                                                            className="dropdown-item"
                                                                        >
                                                                            <FaEdit /> Edit
                                                                        </Link>
                                                                        <Link
                                                                            to={`/delete-lesson/${lesson.id}`}
                                                                            className="dropdown-item"
                                                                        >
                                                                            <FaTrash /> Delete
                                                                        </Link>
                                                                    </motion.div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </motion.li>
                                            ))
                                        ) : (
                                            <li className="no-items">No lessons available</li>
                                        )}
                                    </ul>
                                </>
                            ) : (
                                <>
                                    {teaching ? (
                                        <div className="sidebar-title-flex">
                                            <h2 className="sidebar-title">Quizzes</h2>
                                            <motion.button
                                                className="sidebar-icon"
                                                onClick={() => navigate(`/create-test/${id}`)}
                                                whileHover={{ scale: 1.05 }}
                                                whileTap={{ scale: 0.95 }}
                                            >
                                                <FaPlus className="add-icon" />
                                            </motion.button>
                                        </div>
                                    ) : (
                                        <div className="sidebar-title-flex">
                                            <h2 className="sidebar-title">Quizzes</h2>
                                        </div>
                                    )}
                                    <ul className="lesson-list">
                                        {quizzes.length > 0 ? (
                                            quizzes.map((quiz, index) => (
                                                <motion.li
                                                    key={quiz.id}
                                                    className={`lesson-item lesson-${index % 3 + 1}`}
                                                    transition={{ duration: 0.3 }}
                                                    whileHover={{ scale: 1.02 }}
                                                    whileTap={{ scale: 0.98 }}
                                                >
                                                    <div className="lesson-item-container">
                                                        {!teaching ? (
                                                            <Link to={`/take-test/${quiz.id}`} className="lesson-link">
                                                                <span className="lesson-number">{index + 1}</span>
                                                                {quiz.title}
                                                            </Link>
                                                        ) : (
                                                            <Link to={`/test-results-dashboard/${quiz.id}`} className="lesson-link">
                                                                <span className="lesson-number">{index + 1}</span>
                                                                {quiz.title}
                                                            </Link>
                                                        )}

                                                        {teaching && (
                                                            <div className="lesson-options">
                                                                <motion.button
                                                                    className="options-button"
                                                                    onClick={(e) => {
                                                                        e.preventDefault();
                                                                        toggleLessonOptions(quiz.id);
                                                                    }}
                                                                    whileHover={{ scale: 1.05 }}
                                                                    whileTap={{ scale: 0.95 }}
                                                                >
                                                                    <FaEllipsisV />
                                                                </motion.button>

                                                                {showLessonOptions === quiz.id && (
                                                                    <motion.div
                                                                        className="options-dropdown"
                                                                        initial={{ opacity: 0, y: -20 }}
                                                                        animate={{ opacity: 1, y: 0 }}
                                                                        exit={{ opacity: 0, y: -20 }}
                                                                        transition={{ duration: 0.5 }}
                                                                        onMouseLeave={() => setShowLessonOptions(null)}
                                                                    >
                                                                        <Link
                                                                            to={`/modify-test/${quiz.id}`}
                                                                            className="dropdown-item"
                                                                        >
                                                                            <FaEdit /> Edit
                                                                        </Link>
                                                                        <Link
                                                                            to={`/delete-test/${quiz.id}`}
                                                                            className="dropdown-item"
                                                                        >
                                                                            <FaTrash /> Delete
                                                                        </Link>
                                                                    </motion.div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </motion.li>
                                            ))
                                        ) : (
                                            <li className="no-items">No quizzes available</li>
                                        )}
                                    </ul>
                                </>
                            )}
                        </div>
                    </div>
                )}

                <div className="course-main">
                    <div className="course-header">
                        <motion.div>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="go-back-button"
                                onClick={() => navigate("/courses")}
                            >
                                <FaArrowLeft /> Back to Courses
                            </motion.button>
                        </motion.div>
                        <div className="course-image-container">
                            <img src={previewImage || "./images/default-course.jpg"} alt="Course" className="course-imagee" />
                            <div className="course-overlay">
                                <div className="course-title-container">
                                    <div className="course-header-flex">
                                        <h1 className="course-title">{title}</h1>

                                        {enrolled && <span className="enrollment-badge">Enrolled</span>}
                                        {teaching && <span className="teaching-badge">Teaching</span>}
                                    </div>

                                    {teaching ? (
                                        <div className="course-actions-header">
                                            <Link to={`/modify-course/${id}`} className="edit-course-button">
                                                <FaEdit />
                                            </Link>
                                            <Link to={`/delete-course/${id}`} className="delete-course-button">
                                                <FaTrash />
                                            </Link>
                                        </div>
                                    ) : enrolled ? (
                                        <div className="course-actions-header">
                                            <Link to={`/test`} className="course-meet-btn">
                                                <FaVideo style={{ marginRight: '5px', verticalAlign: 'middle' }} /> Join meet
                                            </Link>
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="course-contentt">
                        {(enrolled || teaching || userRole === 'admin') && (
                            <div className="course-announcements">
                                <div className="announcements-header">
                                    <h2>
                                        <FaExclamationTriangle className="warning-icon" /> Announcements
                                    </h2>
                                    {teaching && (
                                        <motion.button
                                            className="add-announcement-btn"
                                            onClick={() => setShowAnnouncementForm(!showAnnouncementForm)}
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                        >
                                            {showAnnouncementForm ? 'Cancel' : <FaPlus />}
                                        </motion.button>
                                    )}
                                </div>

                                {showAnnouncementForm && (
                                    <motion.div
                                        className="announcement-form"
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                    >
                                        <textarea
                                            value={newAnnouncement}
                                            onChange={(e) => setNewAnnouncement(e.target.value)}
                                            placeholder="Write your announcement here..."
                                            rows="3"
                                        />
                                        <div className="announcement-actions">
                                            <motion.button
                                                className="cancel-announcement-btn"
                                                onClick={() => {
                                                    setShowAnnouncementForm(false);
                                                    setNewAnnouncement("");
                                                }}
                                                whileHover={{ scale: 1.05 }}
                                                whileTap={{ scale: 0.95 }}
                                            >
                                                Cancel
                                            </motion.button>
                                            <motion.button
                                                className="submit-announcement-btn"
                                                onClick={handleAnnouncementSubmit}
                                                disabled={!newAnnouncement.trim()}
                                                whileHover={{ scale: 1.05 }}
                                                whileTap={{ scale: 0.95 }}
                                            >
                                                Post Announcement
                                            </motion.button>
                                        </div>
                                    </motion.div>
                                )}

                                {announcements.length > 0 ? (
                                    <div className="announcements-list">
                                        {announcements.map((announcement) => {
                                            const MAX_LENGTH = 100;
                                            const shouldTruncate = announcement.content.length > MAX_LENGTH;
                                            const displayText = isExpandedAnnouncement
                                                ? announcement.content
                                                : announcement.content.substring(0, MAX_LENGTH);

                                            return (
                                                <motion.div
                                                    key={announcement.id}
                                                    className="announcement-card"
                                                    initial={{ opacity: 0, y: 20 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{ duration: 0.3 }}
                                                >
                                                    {editingAnnouncementId === announcement.id ? (
                                                        <div className="announcement-edit-form">
                                                            <textarea
                                                                value={editAnnouncementText}
                                                                onChange={(e) => setEditAnnouncementText(e.target.value)}
                                                                rows="3"
                                                            />
                                                            <div className="announcement-edit-actions">
                                                                <motion.button
                                                                    className="save-edit-btn"
                                                                    onClick={() => handleEditAnnouncement(announcement.id, editAnnouncementText)}
                                                                    whileHover={{ scale: 1.05 }}
                                                                    whileTap={{ scale: 0.95 }}
                                                                >
                                                                    Save
                                                                </motion.button>
                                                                <motion.button
                                                                    className="cancel-edit-btn"
                                                                    onClick={() => setEditingAnnouncementId(null)}
                                                                    whileHover={{ scale: 1.05 }}
                                                                    whileTap={{ scale: 0.95 }}
                                                                >
                                                                    Cancel
                                                                </motion.button>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <div className="announcement-content">
                                                                <p style={{ wordBreak: 'break-word' }}>
                                                                    {displayText}
                                                                    {shouldTruncate && !isExpandedAnnouncement && '...'}
                                                                </p>
                                                                {shouldTruncate && (
                                                                    <button
                                                                        className="show-more-less-btn"
                                                                        onClick={() => setIsExpandedAnnouncement(!isExpandedAnnouncement)}
                                                                    >
                                                                        {isExpandedAnnouncement ? 'Show Less' : 'Show More'}
                                                                    </button>
                                                                )}
                                                            </div>
                                                            <div className="announcement-meta">
                                                                <span className="announcement-date">
                                                                    Posted on: {new Date(announcement.createdAt).toLocaleString()}
                                                                </span>
                                                                <div className="announcement-settings">
                                                                    {teaching && (
                                                                        <>
                                                                            <motion.button
                                                                                className="edit-announcement-btn"
                                                                                onClick={() => toggleEditAnnouncement(announcement)}
                                                                                whileHover={{ scale: 1.10 }}
                                                                                whileTap={{ scale: 0.95 }}
                                                                            >
                                                                                <FaEdit />
                                                                            </motion.button>
                                                                            <motion.button
                                                                                className="delete-announcement-btn"
                                                                                onClick={() => handleDeleteAnnouncement(announcement.id)}
                                                                                whileHover={{ scale: 1.10 }}
                                                                                whileTap={{ scale: 0.95 }}
                                                                            >
                                                                                <FaTrash />
                                                                            </motion.button>
                                                                        </>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </>
                                                    )}
                                                </motion.div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="no-announcements">
                                        <p>No announcements yet</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {enrolled && (
                            <div className="course-progress-container">
                                <div className="circular-progress">
                                    <svg className="progress-ring" width="120" height="120">
                                        <circle
                                            className="progress-ring-circle"
                                            strokeWidth="10"
                                            fill="transparent"
                                            r="50"
                                            cx="60"
                                            cy="60"
                                        />
                                        <circle
                                            className="progress-ring-circle progress-ring-circle--fill"
                                            strokeWidth="10"
                                            strokeDasharray={`${progress * 3.14} 314`}
                                            fill="transparent"
                                            r="50"
                                            cx="60"
                                            cy="60"
                                        />
                                        <text x="60" y="65" textAnchor="middle" className="progress-text">
                                            {progress}%
                                        </text>
                                    </svg>
                                </div>
                                <div className="progress-details">
                                    <h3>Your Progress</h3>
                                    <p>
                                        {completedLessons.length} of {lessons.length} lessons completed
                                    </p>
                                    <p>
                                        {completedTests.length} of {quizzes.length} quizzes completed
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="course-description">
                            {description && (
                                <>
                                    <h2>About This Course</h2>
                                    <div
                                        className={`description-text ${isExpanded ? '' : 'truncated'}`}
                                        dangerouslySetInnerHTML={{ __html: description.replace(/\n/g, "<br />") }}
                                    />
                                    {description.length > 200 && (
                                        <motion.button
                                            className="see-more-btn"
                                            onClick={isExpanded ? toggleDescription : openDescription}
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                        >
                                            {isExpanded ? 'See Less' : 'See More'}
                                        </motion.button>
                                    )}
                                </>
                            )}

                            <AnimatePresence>
                                {showDescription && (
                                    <motion.div
                                        className="description-overlay"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        onClick={closeDescription}
                                    >
                                        <motion.div
                                            className="description-popup"
                                            initial={{ scale: 0.9, opacity: 0 }}
                                            animate={{ scale: 1, opacity: 1 }}
                                            exit={{ scale: 0.9, opacity: 0 }}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <h2>Course Description</h2>
                                            <div
                                                className="popup-description-content"
                                                dangerouslySetInnerHTML={{ __html: description.replace(/\n/g, "<br />") }}
                                            />

                                            <motion.button
                                                className="close-description-btn"
                                                onClick={closeDescription}
                                                whileHover={{ scale: 1.05 }}
                                                whileTap={{ scale: 0.95 }}
                                            >
                                                Close
                                            </motion.button>
                                        </motion.div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        <div className="course-actions">
                            <div className="share-section">
                                <h3>Share This Course</h3>
                                <div className="social-icons">
                                    <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                                        <FaFacebook className="icon facebook" />
                                    </a>
                                    <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                                        <FaInstagram className="icon instagram" />
                                    </a>
                                    <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" aria-label="Twitter">
                                        <FaTwitter className="icon twitter" />
                                    </a>
                                    <a href="mailto:someone@example.com" aria-label="Email">
                                        <FaEnvelope className="icon email" />
                                    </a>
                                </div>
                            </div>

                            {teaching && (
                                <div className="course-actions-header">
                                    <Link to={`/test`} className="course-meet-btn" target="_blank" rel="noopener noreferrer">
                                        <FaVideo style={{ marginRight: '5px', verticalAlign: 'middle' }} /> Create meet
                                    </Link>
                                </div>
                            )}

                            {(!enrolled && !teaching && userRole === 'student') && (
                                <motion.button
                                    className="close-description-btn enroll-button"
                                    onClick={handleEnroll}
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                >
                                    Enroll Now
                                </motion.button>
                            )}

                            {enrolled && (
                                <>
                                    <motion.button
                                        className="leave-button"
                                        onClick={() => setShowLeaveConfirm(true)}
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        disabled={isLeaving}
                                    >
                                        {isLeaving ? (
                                            <>
                                                <FaSpinner className="spinner" /> Leaving...
                                            </>
                                        ) : (
                                            <>
                                                <FaSignOutAlt style={{ marginRight: '8px' }} />
                                                Leave Course
                                            </>
                                        )}
                                    </motion.button>

                                    {showLeaveConfirm && (
                                        <div className="notification-overlay">
                                            <motion.div
                                                className="notification"
                                                initial={{ scale: 0.9, opacity: 0 }}
                                                animate={{ scale: 1, opacity: 1 }}
                                            >
                                                <div className="notification-header-course">
                                                    <FaExclamationTriangle className="warning-icon" />
                                                    <h2>Confirm Leave Course</h2>
                                                </div>
                                                <p>Are you sure you want to leave <strong>{title}</strong>? All your progress will be lost.</p>
                                                <div className="notification-buttons">
                                                    <motion.button
                                                        className="confirm-button"
                                                        whileHover={{ scale: 1.03 }}
                                                        whileTap={{ scale: 0.98 }}
                                                        onClick={handleLeaveCourse}
                                                        disabled={isLeaving}
                                                    >
                                                        {isLeaving ? (
                                                            "Leaving..."
                                                        ) : (
                                                            "Yes, Leave"
                                                        )}
                                                    </motion.button>
                                                    <motion.button
                                                        className="cancel-button"
                                                        whileHover={{ scale: 1.03 }}
                                                        whileTap={{ scale: 0.98 }}
                                                        onClick={() => setShowLeaveConfirm(false)}
                                                        disabled={isLeaving}
                                                    >
                                                        Cancel
                                                    </motion.button>
                                                </div>
                                            </motion.div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        <div className="course-reviews">
                            <h2>Course Reviews</h2>
                            <div className="rating-summary">
                                <div className="average-rating">
                                    <div className="rating-value">{averageRating.toFixed(1)}</div>
                                    <div className="rating-stars">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <FaStar
                                                key={star}
                                                className={`star ${star <= Math.round(averageRating) ? 'filled' : ''}`}
                                            />
                                        ))}
                                    </div>
                                    <div className="rating-count">Based on {reviews.length} reviews</div>
                                </div>
                                <div className="rating-distribution">
                                    {[5, 4, 3, 2, 1].map((star) => {
                                        const count = reviews.filter(r => r.rating === star).length;
                                        const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
                                        return (
                                            <div key={star} className="rating-bar">
                                                <span className="star-label">{star} star</span>
                                                <div className="bar-container">
                                                    <div
                                                        className="bar-fill"
                                                        style={{ width: `${percentage}%` }}
                                                    ></div>
                                                </div>
                                                <span className="percentage">
                                                    {Math.round(percentage)}%
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {(enrolled) && (
                                <div className="add-review-section">
                                    <h3>Add Your Review</h3>
                                    <div className="stars-rating">
                                        <div className="stars-container">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <FaStar
                                                    key={star}
                                                    className={`star ${star <= (hoverRating || userRating) ? 'filled' : ''}`}
                                                    onMouseEnter={() => setHoverRating(star)}
                                                    onMouseLeave={() => setHoverRating(0)}
                                                    onClick={() => setUserRating(star)}
                                                    style={{
                                                        transform: star <= (hoverRating || userRating) ? 'scale(1.2)' : 'scale(1)',
                                                        transition: 'all 0.2s ease'
                                                    }}
                                                />
                                            ))}
                                        </div>
                                    </div>

                                    {reviewError && (
                                        <div className="review-error-message">
                                            {reviewError}
                                        </div>
                                    )}

                                    <AnimatePresence>
                                        {reviewSubmitted && (
                                            <motion.div
                                                className="review-success"
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: 10 }}
                                            >
                                                Review submitted successfully!
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                    <textarea
                                        value={reviewText}
                                        onChange={(e) => setReviewText(e.target.value)}
                                        placeholder="Share your thoughts about this course..."
                                        rows="3"
                                    />
                                    <motion.button
                                        className="submit-review-btn"
                                        onClick={handleReviewSubmit}
                                        disabled={userRating === 0 && !reviewText.trim()}
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                    >
                                        Submit Review
                                    </motion.button>
                                </div>
                            )}

                            <motion.button
                                className="toggle-reviews-btn"
                                onClick={() => setShowReviews(!showReviews)}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                            >
                                {showReviews ? 'Hide Reviews' : 'Show Reviews'} ({reviews.length})
                            </motion.button>

                            <AnimatePresence>
                                {showReviews && (
                                    <motion.div
                                        className="reviewss-container"
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        transition={{ duration: 0.3 }}
                                    >
                                        {isLoadingReviews ? (
                                            <div className="loading-reviews">
                                                <p>Loading reviews...</p>
                                            </div>
                                        ) : reviewError ? (
                                            <div className="review-error">
                                                <p>{reviewError}</p>
                                                <motion.button
                                                    onClick={fetchReviews}
                                                    whileTap={{ scale: 0.95 }}
                                                    whileHover={{ scale: 1.05 }}
                                                >Retry</motion.button>
                                            </div>
                                        ) : reviews.length > 0 ? (
                                            <div className="review-list" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                                {reviews.map((review, index) => {
                                                    const MAX_LENGTH = 100;
                                                    const reviewText = review.comment || review.text || '';
                                                    const shouldTruncate = reviewText.length > MAX_LENGTH;
                                                    const displayText = isExpanded ? reviewText : reviewText.substring(0, MAX_LENGTH);

                                                    const avatarUrl = review.user?.image
                                                        ? getImageUrl(review.user.image)
                                                        : `https://ui-avatars.com/api/?name=${review.user?.name?.charAt(0) || 'A'}&background=3D77B5&color=fff`;

                                                    return (
                                                        <motion.div
                                                            key={review.id || index}
                                                            className="review-cardd"
                                                            initial={{ opacity: 0, y: 20 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            transition={{ delay: index * 0.1 }}
                                                        >
                                                            <div className="review-header">
                                                                <div className="reviewer-avatar">
                                                                    <div className="user-image-container">
                                                                        <img
                                                                            src={avatarUrl}
                                                                            alt={review.user?.name || 'Reviewer'}
                                                                            onError={(e) => {
                                                                                e.target.onerror = null;
                                                                                e.target.src = `https://ui-avatars.com/api/?name=${review.user?.name?.charAt(0) || 'A'}&background=3D77B5&color=fff`;
                                                                            }}
                                                                        />
                                                                    </div>
                                                                </div>
                                                                <div className="reviewer-info">
                                                                    <h4>{review.user?.name || 'Anonymous User'}</h4>
                                                                    <div className="review-rating">
                                                                        {[1, 2, 3, 4, 5].map((star) => (
                                                                            star <= review.rating ? (
                                                                                <FaStar key={star} className="star filled" />
                                                                            ) : (
                                                                                <FaRegStar key={star} className="star" />
                                                                            )
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <p className="review-text">
                                                                {displayText}
                                                                {shouldTruncate && !isExpanded && '...'}
                                                            </p>

                                                            {shouldTruncate && (
                                                                <button
                                                                    className="show-more-less-btn"
                                                                    onClick={() => setIsExpanded(!isExpanded)}
                                                                >
                                                                    {isExpanded ? 'Show Less' : 'Show More'}
                                                                </button>
                                                            )}

                                                            <div className="review-date">
                                                                {new Date(review.createdAt).toLocaleDateString()}
                                                            </div>
                                                        </motion.div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="no-reviews">
                                                <p>No reviews for this course yet</p>
                                            </div>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </div>

            <Footer />
        </div>
    );
}

export default Course;