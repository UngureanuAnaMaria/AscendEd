import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import { FaFilePdf, FaVideo, FaImage, FaTimes, FaArrowLeft } from "react-icons/fa";
import { motion } from 'framer-motion';
import "../../styles/Register.css";
import "../../styles/CreateLesson.css";

const ModifyLesson = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [pdf, setPdf] = useState(null);
    const [video, setVideo] = useState(null);
    const [courseId, setCourseId] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [previewImage, setPreviewImage] = useState(null);
    const [titleError, setTitleError] = useState("");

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
                    setDescription(lesson.description || "");
                    setPdf(lesson.pdf || "");
                    setVideo(lesson.video || "");
                    setCourseId(lesson.courseId || "");

                    console.log(lesson);

                    if (lesson.courseId) {
                        fetchCourse(lesson.courseId);
                    }
                }
            } catch (err) {
                setError("Failed to load lesson data");
            }
        };

        let imageUrl = null;

        const fetchCourse = async (courseId) => {
            try {
                const token = localStorage.getItem("token");
                const response = await axios.get(`http://localhost:5000/api/courses/${courseId}`, {
                    headers: { Authorization: `Bearer ${token}` },
                });

                const { course } = response.data;

                if (course?.image?.data) {
                    const uint8Array = new Uint8Array(course.image.data);
                    const blob = new Blob([uint8Array], { type: course.image.contentType || "image/png" });
                    imageUrl = URL.createObjectURL(blob);
                    setPreviewImage(imageUrl);
                }
            } catch (err) {
                setError("Failed to load course data");
            }
        };

        fetchLesson();

        return () => {
            if (imageUrl) {
                URL.revokeObjectURL(imageUrl);
            }
        };
    }, [id]);

    const handlePdfChange = (e) => {
        const file = e.target.files[0];
        if (file && file.type === "application/pdf") {
            setPdf(file);
            setError("");
        } else {
            setPdf(null);
            setError("Please upload a valid PDF file");
        }
    };

    const handleVideoChange = (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith("video/")) {
            setVideo(file);
            setError("");
        } else {
            setVideo(null);
            setError("Please upload a valid video file (MP4, MOV, etc.)");
        }
    };

    const removePdf = () => {
        setPdf(null);
    };

    const removeVideo = () => {
        setVideo(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setTitleError("");
        setError("");

        if (!title.trim()) {
            setTitleError("Lesson title is required");
            return;
        }

        const formData = new FormData();
        formData.append("title", title);
        formData.append("description", description);
        formData.append("courseId", courseId);
        if (pdf) formData.append("pdf", pdf);
        if (video) formData.append("video", video);

        try {
            const response = await axios.put(`http://localhost:5000/api/lessons/modify-lesson/${id}`,
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data"
                    }
                }
            );

            setMessage(response.data.message);
            setError("");

            setTimeout(() => {
                navigate("/course/" + courseId);
            }, 2000);
        } catch (err) {
            setError(err.response?.data?.error || `Error during modifying lesson: ${title}`);
            setMessage("");
        }
    };

    return (
        <div className="course-page ">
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
                        src={previewImage || "./images/register.jpg"}
                        alt="Course Preview"
                        className="register-img"
                    />
                    <div className="image-content">
                        <h2>Update Lesson</h2>
                        <p>Edit the lesson details and content</p>
                    </div>
                </div>

                <motion.div
                    className="register-form"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <div className="form-header">
                        <h2>Modify Lesson</h2>
                        <p>Update the lesson information</p>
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
                            <label htmlFor="title">Lesson Title</label>
                            <div className="input-container">
                                <input
                                    type="text"
                                    id="title"
                                    name="title"
                                    placeholder="Enter the lesson title"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    required
                                    className={titleError ? 'error' : ''}
                                />
                            </div>
                            {titleError && <div className="error-message">{titleError}</div>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="description">Lesson Description</label>
                            <textarea
                                id="description"
                                name="description"
                                placeholder="Enter the lesson description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows="5"
                            ></textarea>
                        </div>

                        <div className="form-group">
                            <label>PDF File</label>
                            <div className="file-upload-container">
                                <label htmlFor="pdf" className="file-upload-label">
                                    {pdf ? (
                                        <div className="file-preview">
                                            <div className="file-info">
                                                <FaFilePdf className="file-icon" />
                                                <span className="file-name">{pdf.name}</span>
                                                <span className="file-size">
                                                    {(pdf.size / (1024 * 1024)).toFixed(2)} MB
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                className="remove-file-btn"
                                                onClick={removePdf}
                                            >
                                                <FaTimes />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="upload-placeholder">
                                            <FaFilePdf className="upload-icon" />
                                            <span>Choose a PDF file</span>
                                        </div>
                                    )}
                                </label>
                                <input
                                    type="file"
                                    id="pdf"
                                    name="pdf"
                                    accept="application/pdf"
                                    onChange={handlePdfChange}
                                    className="file-input"
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label>Video File</label>
                            <div className="file-upload-container">
                                <label htmlFor="video" className="file-upload-label">
                                    {video ? (
                                        <div className="file-preview">
                                            <div className="file-info">
                                                <FaVideo className="file-icon" />
                                                <span className="file-name">{video.name}</span>
                                                <span className="file-size">
                                                    {(video.size / (1024 * 1024)).toFixed(2)} MB
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                className="remove-file-btn"
                                                onClick={removeVideo}
                                            >
                                                <FaTimes />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="upload-placeholder">
                                            <FaVideo className="upload-icon" />
                                            <span>Choose a video file</span>
                                        </div>
                                    )}
                                </label>
                                <input
                                    type="file"
                                    id="video"
                                    name="video"
                                    accept="video/*"
                                    onChange={handleVideoChange}
                                    className="file-input"
                                />
                            </div>
                        </div>

                        <motion.button
                            type="submit"
                            className="register-btn"
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.98 }}
                        >
                            Update Lesson
                        </motion.button>
                    </form>
                </motion.div>
            </div>
        </div>
    );
};

export default ModifyLesson;