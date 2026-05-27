import React, { useState, useEffect, useRef, use } from "react";
import { FaDownload, FaPlay, FaRegStar, FaStar, FaArrowLeft, FaCheckCircle, FaRegCircle, FaSpinner } from "react-icons/fa";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import Footer from "../General/Footer";
import "../../styles/Lesson.css";
import "../../styles/Course.css";

const Lesson = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const [lessonData, setLessonData] = useState({
        title: "",
        description: "",
        video: "",
        pdf: ""
    });
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isPlaying, setIsPlaying] = useState(false);
    const [previewImage, setPreviewImage] = useState(null);
    const [videoError, setVideoError] = useState(false);
    const [showFullDescription, setShowFullDescription] = useState(false);
    const [isDescriptionLong, setIsDescriptionLong] = useState(false);
    const [showDescriptionPopup, setShowDescriptionPopup] = useState(false);

    const [userRating, setUserRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [showReviews, setShowReviews] = useState(false);
    const [reviewText, setReviewText] = useState("");
    const [reviewSubmitted, setReviewSubmitted] = useState(false);

    const [reviews, setReviews] = useState([]);
    const [isLoadingReviews, setIsLoadingReviews] = useState(false);
    const [reviewError, setReviewError] = useState(null);


    const [isExpanded, setIsExpanded] = useState(false);
    const [averageRating, setAverageRating] = useState(0);

    const [courseLessons, setCourseLessons] = useState([]);
    const [currentLessonIndex, setCurrentLessonIndex] = useState(-1);
    const [courseId, setCourseId] = useState(null);
    const [userRole, setUserRole] = useState('');

    useEffect(() => {
        const checkLogin = async () => {
            try {
                const token = localStorage.getItem("token");
                if (!token) {
                    navigate("/login");
                    return;
                }
                const response = await axios.get("http://localhost:5000/api/users/is-logged-in", {
                    headers: { Authorization: `Bearer ${token}` }
                });

                if (response.data.isLoggedIn) {
                    setUserRole(response.data.role);

                    console.log("User Role:", response.data.role);
                }
                else {
                    navigate("/login");
                }
            } catch (error) {
                console.error("Error checking login status:", error);
                setError("Failed to check login status. Please try again.");
            }
        };
        checkLogin();
    }, [navigate]);

    const fetchCourseLessons = async () => {
        try {
            const token = localStorage.getItem("token");
            const lessonResponse = await axios.get(`http://localhost:5000/api/lessons/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            console.log("Lesson Response:", lessonResponse.data);

            const currentCourseId = lessonResponse.data.lesson.courseId;
            setCourseId(currentCourseId);

            console.log("Fetching lessons for course ID:", currentCourseId);

            const lessonsResponse = await axios.get(`http://localhost:5000/api/courses/${currentCourseId}/lessons`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setCourseLessons(lessonsResponse.data.lessons);

            const index = lessonsResponse.data.lessons.findIndex(lesson => lesson.id === id);
            setCurrentLessonIndex(index);
        } catch (err) {
            console.error("Error fetching course lessons:", err);
        }
    };

    const [isCompleted, setIsCompleted] = useState(false);
    const [isLoadingProgress, setIsLoadingProgress] = useState(false);

    useEffect(() => {
        const checkLessonCompletion = async () => {
            try {
                const token = localStorage.getItem("token");
                const response = await axios.get(
                    `http://localhost:5000/api/lesson-progress/${id}/status`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                setIsCompleted(response.data.completed || false);
            } catch (err) {
                console.error("Error checking lesson completion:", err);
            }
        };

        checkLessonCompletion();
    }, [id]);

    const toggleLessonCompletion = async () => {
        if (isCompleted) return;

        try {
            setIsLoadingProgress(true);
            const token = localStorage.getItem("token");
            const response = await axios.post(
                `http://localhost:5000/api/lesson-progress/${id}`,
                {}, // Empty body since we're just marking as completed
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setIsCompleted(response.data.completed);
        } catch (err) {
            console.error("Error updating lesson progress:", err);
        } finally {
            setIsLoadingProgress(false);
        }
    };


    useEffect(() => {
        if (showDescriptionPopup) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }

        return () => {
            document.body.style.overflow = '';
        };
    }, [showDescriptionPopup]);

    const handleVideoError = () => {
        setVideoError(true);
        setIsPlaying(false);
    };

    const handleDownloadPdf = () => {
        if (lessonData.pdf) {
            const link = document.createElement('a');
            link.href = lessonData.pdf;
            link.download = `${lessonData.title.replace(/\s+/g, '_')}_material.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const fetchReviews = async () => {
        try {
            setIsLoadingReviews(true);
            setReviewError(null);
            const response = await axios.get(`http://localhost:5000/api/lesson-reviews/${id}`);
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
            const response = await axios.get(`http://localhost:5000/api/lesson-reviews/${id}/my-avg`,
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );
            setAverageRating(response.data.averageRating || 0);
            console.log("Average Rating:", response.data.averageRating);
        } catch (err) {
            console.error("Error fetching average rating:", err);
        }
    };

    useEffect(() => {
        fetchReviews();
        fetchAverageRating();
        fetchCourseLessons();
    }, [id, courseId]);

    const handleReviewSubmit = async () => {
        try {
            if (userRating === 0) {
                setReviewError("Please provide a rating before submitting a review.");
                return;
            }

            const token = localStorage.getItem("token");
            await axios.post(
                `http://localhost:5000/api/lesson-reviews/create-review/${id}`,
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
            fetchReviews(); // Refresh the reviews list

            setTimeout(() => setReviewSubmitted(false), 3000);
        } catch (err) {
            console.error("Error submitting review:", err);
            setReviewError(err.response?.data?.message || "Failed to submit review");
        }
    };

    useEffect(() => {
        let imageUrl = null;
        let videoUrl = null;
        let pdfUrl = null;

        const fetchLesson = async () => {
            try {
                setIsLoading(true);
                const token = localStorage.getItem("token");
                const response = await axios.get(`http://localhost:5000/api/lessons/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                const { lesson } = response.data;

                if (lesson) {
                    if (lesson.image?.data) {
                        const uint8Array = new Uint8Array(lesson.image.data); // array octeti
                        const blob = new Blob([uint8Array], { type: lesson.image.contentType || "image/png" });
                        imageUrl = URL.createObjectURL(blob); // local URL
                        setPreviewImage(imageUrl);
                    }

                    if (lesson.video?.data) {
                        const uint8Array = new Uint8Array(lesson.video.data);
                        const blob = new Blob([uint8Array], { type: lesson.video.contentType || "video/mp4" });
                        videoUrl = URL.createObjectURL(blob);
                    }

                    if (lesson.pdf?.data) {
                        const uint8Array = new Uint8Array(lesson.pdf.data);
                        const blob = new Blob([uint8Array], { type: lesson.pdf.contentType || "application/pdf" });
                        pdfUrl = URL.createObjectURL(blob);
                    }

                    setLessonData({
                        title: lesson.title || "",
                        description: lesson.description || "",
                        video: videoUrl || "",
                        pdf: pdfUrl || ""
                    });

                    if (lesson.description && lesson.description.length > 100) {
                        setIsDescriptionLong(true);
                    }
                }
            } catch (err) {
                console.error("Error fetching lesson:", err);
                setError("Failed to load lesson. Please try again later.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchLesson();
        fetchReviews();
        fetchAverageRating();
        fetchCourseLessons();

        return () => {
            if (imageUrl) URL.revokeObjectURL(imageUrl);
            if (videoUrl) URL.revokeObjectURL(videoUrl);
            if (pdfUrl) URL.revokeObjectURL(pdfUrl);
        };
    }, [id]);

    if (isLoading) {
        return (
            <div className="lesson-container">
                <div className="loading-spinner">
                    <div className="spinner"></div>
                    <p>Loading lesson...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="lesson-container">
                <div className="error-message">
                    <p>{error}</p>
                    <button onClick={() => window.location.reload()}>Try Again</button>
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
        <div className="lesson-container">
            <motion.div
                className="lesson-header"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <motion.button
                    className="back-button"
                    onClick={() => navigate(`/course/${courseId}`)}
                    whileHover={{ x: -5 }}
                    whileTap={{ scale: 0.95 }}
                >
                    <FaArrowLeft /> Back to Course
                </motion.button>
                <h1 className="lesson-title">{lessonData.title}</h1>
            </motion.div>

            <div className="lesson-content-wrapper">
                <div className="lesson-media-section">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="video-container"
                        transition={{ type: "spring", stiffness: 300 }}
                    >
                        {videoError ? (
                            <div className="video-error-message"> //!!!!!!!!!!!!!!!!!!
                                <p>Failed to load video.</p>
                                <motion.button
                                    onClick={() => setVideoError(false)}
                                    className="retry-button"
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                >
                                    Try Again
                                </motion.button>
                            </div>
                        ) : lessonData.video ? (
                            !isPlaying ? (
                                <div
                                    className="video-preview"
                                    onClick={() => setIsPlaying(true)}
                                >
                                    <img
                                        src={previewImage}
                                        alt="Lesson preview"
                                    />
                                    <div className="play-overlay">
                                        <FaPlay className="play-icon" />
                                        <span>Play Video</span>
                                    </div>
                                </div>
                            ) : (
                                <div className="custom-video-player">
                                    <video
                                        controls // apar butoanele de control a unui video
                                        autoPlay
                                        onError={handleVideoError}
                                        className="lesson-video"
                                        key={lessonData.video}
                                    >
                                        <source src={lessonData.video} type="video/mp4" />
                                        Your browser does not support the video tag.
                                    </video>
                                </div>
                            )
                        ) : (
                            <div className="no-video">
                                <p>No video available for this lesson</p>
                            </div>
                        )}
                    </motion.div>

                    <motion.div
                        className="resources-section"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                    >
                        <h3>Lesson Resources</h3>
                        {lessonData.pdf ? (
                            <motion.button
                                className="download-button"
                                onClick={handleDownloadPdf}
                                disabled={!lessonData.pdf}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                            >
                                <FaDownload /> Download PDF
                            </motion.button>
                        ) : (
                            <p className="no-resources">No resources available</p>
                        )}
                    </motion.div>

              {(userRole !== 'admin' && userRole !== 'teacher' && lessonData.description) && (
                    <motion.div
                        className={`description-box ${showFullDescription ? 'expanded' : ''}`}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                    >
                        <h2>Lesson Description</h2>
                        <div
                            className="description-content"
                            style={{
                                maxWidth: '100%',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                display: '-webkit-box',
                                WebkitLineClamp: showFullDescription ? 'unset' : 3,
                                WebkitBoxOrient: 'vertical',
                                maskImage: 'linear-gradient(to bottom, black 70%, transparent 100%)',
                            }}
                            dangerouslySetInnerHTML={{
                                __html: lessonData.description.replace(/\n/g, "<br />")
                            }}
                        />
                        {isDescriptionLong && (
                            <motion.button
                                className="toggle-description-btn"
                                onClick={() => setShowDescriptionPopup(true)}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                            >
                                Show More
                            </motion.button>
                        )}
                    </motion.div>
                                        )}

                    <AnimatePresence>
                        {showDescriptionPopup && (
                            <motion.div
                                className="description-overlay"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setShowDescriptionPopup(false)}
                            >
                                <motion.div
                                    className="description-popup"
                                    initial={{ scale: 0.9, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.9, opacity: 0 }}
                                    onClick={(e) => e.stopPropagation()}
                                    style={{ maxWidth: '800px', width: '90%' }}
                                >
                                    <h2>{lessonData.title}</h2>
                                    <div
                                        className="popup-description-content"
                                        style={{
                                            maxWidth: '100%',
                                            wordWrap: 'break-word'
                                        }}
                                        dangerouslySetInnerHTML={{
                                            __html: lessonData.description.replace(/\n/g, "<br />")
                                        }}
                                    />
                                    <motion.button
                                        className="close-description-btn"
                                        onClick={() => setShowDescriptionPopup(false)}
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

                <div className="lesson-details-section">
                     {(userRole === 'admin' || userRole === 'teacher') && (
                    <motion.div
                        className={`description-box ${showFullDescription ? 'expanded' : ''}`}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                    >
                        <h2>Lesson Description</h2>
                        <div
                            className="description-content"
                            style={{
                                maxWidth: '100%',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                display: '-webkit-box',
                                WebkitLineClamp: showFullDescription ? 'unset' : 3,
                                WebkitBoxOrient: 'vertical',
                                maskImage: 'linear-gradient(to bottom, black 70%, transparent 100%)',
                            }}
                            dangerouslySetInnerHTML={{
                                __html: lessonData.description.replace(/\n/g, "<br />")
                            }}
                        />
                        {isDescriptionLong && (
                            <motion.button
                                className="toggle-description-btn"
                                onClick={() => setShowDescriptionPopup(true)}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                            >
                                Show More
                            </motion.button>
                        )}
                    </motion.div>
                                        )}

                    <AnimatePresence>
                        {showDescriptionPopup && (
                            <motion.div
                                className="description-overlay"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setShowDescriptionPopup(false)}
                            >
                                <motion.div
                                    className="description-popup"
                                    initial={{ scale: 0.9, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.9, opacity: 0 }}
                                    onClick={(e) => e.stopPropagation()}
                                    style={{ maxWidth: '800px', width: '90%' }}
                                >
                                    <h2>{lessonData.title}</h2>
                                    <div
                                        className="popup-description-content"
                                        style={{
                                            maxWidth: '100%',
                                            wordWrap: 'break-word'
                                        }}
                                        dangerouslySetInnerHTML={{
                                            __html: lessonData.description.replace(/\n/g, "<br />")
                                        }}
                                    />
                                    <motion.button
                                        className="close-description-btn"
                                        onClick={() => setShowDescriptionPopup(false)}
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                    >
                                        Close
                                    </motion.button>
                                </motion.div>
                            </motion.div>
                            
                        )}
                    </AnimatePresence>

                    {(userRole !== 'admin' && userRole !== 'teacher') && (
                        <motion.div
                            className="completion-toggle"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                        >
                            <div
                                className={`icon-toggle ${isCompleted ? 'completed' : ''}`}
                                onClick={!isCompleted ? toggleLessonCompletion : undefined}
                            >
                                {isLoadingProgress ? (
                                    <FaSpinner className="spin-animation" />
                                ) : isCompleted ? (
                                    <FaCheckCircle className="completed-icon" />
                                ) : (
                                    <FaRegCircle className="incomplete-icon" />
                                )}
                                <span className="toggle-label">
                                    {isCompleted ? 'Completed' : 'Mark as completed'}
                                </span>
                            </div>
                        </motion.div>
                    )}

                    <motion.div
                        className="rating-section"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                    >
                        {(userRole !== 'admin' && userRole !== 'teacher') && (
                            <h3>Review This Lesson</h3>)}
                        {(userRole !== 'admin' && userRole !== 'teacher') && (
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
                                <span className="rating-text">
                                    {averageRating > 0
                                        ? `My average rating: ${averageRating.toFixed(1)} (${reviews.length} review${reviews.length !== 1 ? 's' : ''})`
                                        : "No ratings yet"}
                                </span>

                            </div>
                        )}

                        {(userRole !== 'admin' && userRole !== 'teacher') && (
                            <div className="add-review-section">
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
                                    placeholder="Share your thoughts about this lesson..."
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
                                    className="reviews-container"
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
                                        <div className="reviews-list" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                            {reviews.map((review, index) => {
                                                const MAX_LENGTH = 100;
                                                const reviewText = review.comment || review.text || '';
                                                const shouldTruncate = reviewText.length > MAX_LENGTH;
                                                const displayText = isExpanded ? reviewText : reviewText.substring(0, MAX_LENGTH);

                                                // Create avatar URL (same as before)
                                                const avatarUrl = review.user?.image
                                                    ? getImageUrl(review.user.image)
                                                    : `https://ui-avatars.com/api/?name=${review.user?.name?.charAt(0) || 'A'}&background=3D77B5&color=fff`;

                                                return (
                                                    <motion.div
                                                        key={review.id || index}
                                                        className="review-card"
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
                                            <p>No reviews for this lesson yet</p>
                                        </div>
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>

                    <div className="navigation-buttons">
                        <motion.button
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`nav-button ${currentLessonIndex < 0 ? 'disabled' : ''}`}
                            whileHover={{ scale: currentLessonIndex > 0 ? 1.05 : 1 }}
                            whileTap={{ scale: currentLessonIndex > 0 ? 0.95 : 1 }}
                            onClick={() => {
                                if (currentLessonIndex > 0) {
                                    navigate(`/lesson/${courseLessons[currentLessonIndex - 1].id}`);
                                }
                            }}
                            disabled={currentLessonIndex <= 0}
                        >
                            Previous Lesson
                        </motion.button>
                        <motion.button
                            className={`nav-button ${currentLessonIndex >= courseLessons.length - 1 ? 'disabled' : ''}`}
                            whileHover={{ scale: currentLessonIndex < courseLessons.length - 1 ? 1.05 : 1 }}
                            whileTap={{ scale: currentLessonIndex < courseLessons.length - 1 ? 0.95 : 1 }}
                            onClick={() => {
                                if (currentLessonIndex < courseLessons.length - 1) {
                                    navigate(`/lesson/${courseLessons[currentLessonIndex + 1].id}`);
                                }
                            }}
                            disabled={currentLessonIndex >= courseLessons.length - 1}
                        >
                            Next Lesson
                        </motion.button>
                    </div>
                </div>
            </div>

            <Footer />
        </div>
    );
};

export default Lesson;