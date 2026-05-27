import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import '../../styles/MyInfo.css';

const MyInfo = () => {
    const [user, setUser] = useState({
        name: '',
        email: '',
        password: '',
        role: '',
        image: null
    });
    const [editMode, setEditMode] = useState({
        name: false,
        email: false,
        password: false,
        image: false
    });
    const [tempImage, setTempImage] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await axios.get("http://localhost:5000/api/users/me", {
                    headers: { Authorization: `Bearer ${token}` },
                });

                if (response.data && response.data.user) {
                    const userData = response.data.user;
                    let imageUrl = null;

                    if (userData.image) {
                        imageUrl = `http://localhost:5000/api/users/image/${userData.id}`;
                    }

                    setUser({
                        ...userData,
                        image: imageUrl,
                        password: ''
                    });
                }
                setLoading(false);
            } catch (err) {
                setError(err.response?.data?.message || 'Error fetching user data');
                setLoading(false);
            }
        };

        fetchUserData();
    }, []);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setUser(prev => ({ ...prev, [name]: value }));
    };

    const handleImageChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = (event) => {
                setTempImage(event.target.result);
                setEditMode(prev => ({ ...prev, image: true }));

                console.log(editMode)
            };
            reader.readAsDataURL(e.target.files[0]);
        }
    };

    const toggleEditMode = (field) => {
        setEditMode(prev => ({ ...prev, [field]: !prev[field] }));
    };

    const handleSubmit = async (field) => {
        try {
            const token = localStorage.getItem('token');
            const formData = new FormData();

            if (field === 'image' && tempImage) {
                const response = await fetch(tempImage);
                const blob = await response.blob();
                formData.append('image', blob);
            } else {
                formData.append(field, user[field]);
            }

            await axios.patch("http://localhost:5000/api/users/update-profile", formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                },
            });

            setSuccessMessage(`${field} updated successfully!`);
            setTimeout(() => setSuccessMessage(null), 3000);

            if (field === 'image') {
                setUser(prev => ({ ...prev, image: tempImage }));
                setTempImage(null);
            }

            setEditMode(prev => ({ ...prev, [field]: false }));
        } catch (err) {
            setError(err.response?.data?.message || `Error updating ${field}`);
        }
    };

    const getRoleDisplay = (role) => {
        switch (role) {
            case 'admin': return 'Administrator';
            case 'teacher': return 'Teacher';
            default: return 'Student';
        }
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading user information...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="error-container">
                <p className="error-message">{error}</p>
                <button
                    onClick={() => window.location.reload()}
                    className="retry-button"
                >
                    Try Again
                </button>
            </div>
        );
    }

    return (
        <div className="my-info-container">
            {successMessage && (
                <motion.div
                    className="success-message"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                >
                    {successMessage}
                </motion.div>
            )}

            <motion.div
                className="info-card"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
            >
                <div className="profile-section">
                    <div className="profile-image-wrapper">
                        <div className="profile-image-container">
                            <img
                                src={tempImage || user.image || '/default-profile.png'}
                                alt="Profile"
                                className="profile-image"
                            />

                            <label className="edit-image-button" htmlFor="profile-image-upload">
                                <input
                                    id="profile-image-upload"
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    style={{ display: 'none' }}
                                />
                                <motion.div
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    className="edit-icon"
                                >
                                    ✏️
                                </motion.div>
                            </label>
                        </div>

                        {editMode.image && tempImage && (
                            <div className="image-edit-actions">
                                <button
                                    onClick={() => handleSubmit('image')}
                                    className="save-button"
                                >
                                    Save
                                </button>
                                <button
                                    onClick={() => {
                                        setTempImage(null);
                                        setEditMode(prev => ({ ...prev, image: false }));
                                    }}
                                    className="cancel-button"
                                >
                                    Cancel
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="role-display">
                        <div className={`role-badge ${user.role}`}>
                            {getRoleDisplay(user.role)}
                        </div>
                    </div>
                </div>

                <div className="info-fields-section">
                    <div className="info-field">
                        <h3>Username</h3>
                        {editMode.name ? (
                            <div className="edit-field">
                                <input
                                    type="text"
                                    name="name"
                                    value={user.name}
                                    onChange={handleInputChange}
                                    className="edit-input"
                                />
                                <div className="edit-actions">
                                    <button
                                        onClick={() => handleSubmit('name')}
                                        className="save-button"
                                    >
                                        Save
                                    </button>
                                    <button
                                        onClick={() => toggleEditMode('name')}
                                        className="cancel-button"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="display-field">
                                <p>{user.name}</p>
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => toggleEditMode('name')}
                                    className="edit-button"
                                >
                                    Edit
                                </motion.button>
                            </div>
                        )}
                    </div>

                    <div className="info-field">
                        <h3>Email</h3>
                        {editMode.email ? (
                            <div className="edit-field">
                                <input
                                    type="email"
                                    name="email"
                                    value={user.email}
                                    onChange={handleInputChange}
                                    className="edit-input"
                                />
                                <div className="edit-actions">
                                    <button
                                        onClick={() => handleSubmit('email')}
                                        className="save-button"
                                    >
                                        Save
                                    </button>
                                    <button
                                        onClick={() => toggleEditMode('email')}
                                        className="cancel-button"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="display-field">
                                <p>{user.email}</p>
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => toggleEditMode('email')}
                                    className="edit-button"
                                >
                                    Edit
                                </motion.button>
                            </div>
                        )}
                    </div>

                    <div className="info-field">
                        <h3>Password</h3>
                        {editMode.password ? (
                            <div className="edit-field">
                                <input
                                    type="password"
                                    name="password"
                                    value={user.password}
                                    onChange={handleInputChange}
                                    placeholder="Enter new password"
                                    className="edit-input"
                                />
                                <div className="edit-actions">
                                    <button
                                        onClick={() => handleSubmit('password')}
                                        className="save-button"
                                    >
                                        Save
                                    </button>
                                    <button
                                        onClick={() => toggleEditMode('password')}
                                        className="cancel-button"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="display-field">
                                <p>••••••••</p>
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => toggleEditMode('password')}
                                    className="edit-button"
                                >
                                    Change
                                </motion.button>
                            </div>
                        )}
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default MyInfo;