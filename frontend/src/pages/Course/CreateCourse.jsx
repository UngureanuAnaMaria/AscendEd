import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { FaImage, FaArrowLeft } from "react-icons/fa";
import { motion } from 'framer-motion';
import "../../styles/Register.css";
import "../../styles/CreateCourse.css";

const CreateCourse = () => {
    const navigate = useNavigate();
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [image, setImage] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const [type, setType] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [titleError, setTitleError] = useState("");
    const [typeError, setTypeError] = useState("");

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
        return () => {
            if (previewImage) {
                URL.revokeObjectURL(previewImage);
            }
        };
    }, [previewImage]);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith("image/")) {
            setImage(file);
            setError("");

            //preview URL
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreviewImage(reader.result);
            };
            reader.readAsDataURL(file);
        } else {
            setImage(null);
            setPreviewImage(null);
            setError("Please upload a valid image file (JPEG, PNG)");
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
            const response = await axios.post(
                "http://localhost:5000/api/courses/create-course",
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                        Authorization: `Bearer ${token}`,
                    }
                }
            );

            setMessage(response.data.message || "Course created successfully!");
            setError("");

            setTimeout(() => {
                navigate("/courses");
            }, 2000);
        } catch (err) {
            setError(err.response?.data?.error || `Error creating course: ${title}`);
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
                        src="./images/createModifyCourse.jpg"
                        alt="Create Course"
                        className='register-img'
                    />
                    <div className="image-content">
                        <h2>Create New Course</h2>
                        <p>Share your knowledge with our community</p>
                    </div>
                </div>

                <motion.div
                    className="register-form"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <div className="form-header">
                        <h2>Create Course</h2>
                        <p>Fill in the details to create a new course</p>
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

                        <motion.button
                            type="submit"
                            className="register-btn"
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.98 }}
                        >
                            Create Course
                        </motion.button>
                    </form>
                </motion.div>
            </div>
        </div>
    );
};

export default CreateCourse;