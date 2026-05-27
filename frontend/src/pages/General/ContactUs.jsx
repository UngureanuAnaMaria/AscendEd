import React, { useState, useEffect } from 'react';
import { FaCog, FaEnvelope, FaPhone, FaMapMarkerAlt, FaChalkboardTeacher } from 'react-icons/fa';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import '../../styles/Header.css';
import '../../styles/ContactUs.css';

const ContactPage = () => {
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [courses, setCourses] = useState([]);
    const [selectedCourse, setSelectedCourse] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const checkAuthStatus = async () => {
            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    setIsLoggedIn(false);
                    setIsLoading(false);
                    return;
                }

                const response = await axios.get('http://localhost:5000/api/users/is-logged-in', {
                    headers: { Authorization: `Bearer ${token}` }
                });

                setIsLoggedIn(response.data.isLoggedIn);

                console.log('User is logged in:', response.data.isLoggedIn);

                if (response.data.isLoggedIn) {
                    const coursesResponse = await axios.get('http://localhost:5000/api/courses/all-alphabetical', {
                        headers: { Authorization: `Bearer ${token}` }
                    });

                    console.log('Courses fetched:', coursesResponse);
                    setCourses(coursesResponse.data);
                }
            } catch (error) {
                console.error('Error checking auth status:', error);
            } finally {
                setIsLoading(false);
            }
        };

        checkAuthStatus();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!message.trim()) {
            setError('Please enter your message');
            return;
        }

        try {
            const token = localStorage.getItem('token');
            const response = await axios.post(
                'http://localhost:5000/api/users/send-email',
                {
                    message,
                    courseOwnerId: selectedCourse?.owner || null
                },
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            setSuccess('Message sent successfully!');
            setMessage('');
            setSelectedCourse(null);
        } catch (error) {
            console.error('Error sending message:', error);
            setError(error.response?.data?.error || 'Failed to send message');
        }
    };

    if (isLoading) {
        return <div className="loading">Loading...</div>;
    }

    return (
        <div className="contact-page">
            <Header />
            <div className="contact-page-container">
                <main className="contact-main-content">
                    <h1 className="contact-title">Contact Us</h1>

                    {error && (
                        <div className="error-messagee">
                            {error}
                        </div>
                    )}
                    {success && (
                        <div className="success-messagee">
                            {success}
                        </div>
                    )}

                    <div className="contact-sections-wrapper">
                        <section className="contact-form-section">
                            <h2 className="section-title">Send us a message</h2>

                            <form className="contact-form" onSubmit={handleSubmit}>
                                <div className="form-group">
                                    <label htmlFor="message">Your Message</label>
                                    <textarea
                                        id="message"
                                        name="message"
                                        rows="20"
                                        placeholder="Type your message here..."
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        required
                                    ></textarea>
                                </div>

                                <button type="submit" className="submit-btn">
                                    Send Message
                                </button>
                            </form>
                        </section>

                        <section className="contact-info-section">
                            <div className="settings-icon-container">
                                <FaCog className="settings-icon" />
                                <h2 className="section-title">Contact Information</h2>
                            </div>

                            <div className="contact-info-card">
                                <p className="contact-info-text">
                                    Our team is here to help you with any questions you might have.
                                    Feel free to reach out through any of the channels below.
                                </p>
                            </div>

                            {isLoggedIn && courses.length > 0 && (
                                <div className="teacher-selection-wrapper">
                                    <div className="teacher-selection-info">
                                        <p>
                                            If you'd like to send a message specifically to a teacher about their course,
                                            please select the relevant course below. This will direct your message to the
                                            instructor of that particular course.
                                        </p>
                                        <p className="small-note">
                                            (This option is only available for enrolled courses)
                                        </p>
                                    </div>

                                    <div className="form-group">
                                        <label>Select a course to message its teacher (optional)</label>
                                        <div className="teacher-selection-container">
                                            {courses.map(course => (
                                                <div
                                                    key={course.id}
                                                    className={`teacher-option ${selectedCourse?.id === course.id ? 'selected' : ''}`}
                                                    onClick={() => setSelectedCourse(selectedCourse?.id === course.id ? null : course)}
                                                >
                                                    <FaChalkboardTeacher className="teacher-icon" />
                                                    <span>{course.title}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </section>
                    </div>
                </main>
            </div>
            <Footer />
        </div>
    );
};

export default ContactPage;