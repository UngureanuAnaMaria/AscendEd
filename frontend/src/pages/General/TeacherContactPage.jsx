import React, { useState, useEffect } from 'react';
import { FaEnvelope, FaChalkboardTeacher } from 'react-icons/fa';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import '../../styles/TeacherContact.css';

const TeacherContactPage = () => {
    const [coursesWithStudents, setCoursesWithStudents] = useState([]);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchStudents = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await axios.get('http://localhost:5000/api/users/teacher/students', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setCoursesWithStudents(response.data.coursesWithStudents);
            } catch (error) {
                console.error('Error fetching students:', error);
                setError('Failed to load student data');
            } finally {
                setIsLoading(false);
            }
        };

        fetchStudents();
    }, []);

    const handleSendReply = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!selectedStudent || !message.trim()) {
            setError('Please select a student and enter your message');
            return;
        }

        try {
            const token = localStorage.getItem('token');
            await axios.post(
                'http://localhost:5000/api/users/send-reply',
                {
                    studentEmail: selectedStudent.email,
                    message,
                    courseTitle: coursesWithStudents.find(c => 
                        c.students.some(s => s.id === selectedStudent.id)
                    )?.courseTitle
                },
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            setSuccess('Reply sent successfully!');
            setMessage('');
            setSelectedStudent(null);
        } catch (error) {
            console.error('Error sending reply:', error);
            setError(error.response?.data?.error || 'Failed to send reply');
        }
    };

    if (isLoading) {
        return <div className="loading">Loading...</div>;
    }

    return (
        <div className="teacher-contact-page">
            <Header />
            <div className="teacher-contact-container">
                <main className="teacher-contact-content">
                    <h1 className="teacher-contact-title">Contact Students</h1>

                    {error && <div className="error-message">{error}</div>}
                    {success && <div className="success-message">{success}</div>}

                    <div className="teacher-contact-sections">
                        <section className="students-list-section">
                            <h2 className="section-title">
                                <FaChalkboardTeacher className="icon" /> Your Students
                            </h2>
                            
                            {coursesWithStudents.map(course => (
                                <div key={course.courseId} className="course-group">
                                    <h3>{course.courseTitle}</h3>
                                    <div className="students-container">
                                        {course.students.map(student => (
                                            <div 
                                                key={student.id}
                                                className={`student-cardd ${selectedStudent?.id === student.id ? 'selected' : ''}`}
                                                onClick={() => setSelectedStudent(student)}
                                            >
                                                <div className="student-infoo">
                                                    <span className="student-name">{student.name}</span>
                                                    <span className="student-email">{student.email}</span>
                                                </div>
                                            </div>
                                        ))}
                                        {course.students.length === 0 && (
                                            <div className="no-students">No students enrolled in this course</div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </section>

                        <section className="message-section">
                            <h2 className="section-title">
                                <FaEnvelope className="icon" /> Send Message
                            </h2>
                            
                            {selectedStudent ? (
                                <form onSubmit={handleSendReply}>
                                    <div className="form-group">
                                        <label>To: {selectedStudent.name} ({selectedStudent.email})</label>
                                        <textarea
                                            rows="10"
                                            placeholder="Type your message here..."
                                            value={message}
                                            onChange={(e) => setMessage(e.target.value)}
                                            required
                                        ></textarea>
                                    </div>
                                    <button type="submit" className="submit-btn">
                                        Send Reply
                                    </button>
                                </form>
                            ) : (
                                <div className="no-student-selected">
                                    <p>Please select a student to send a message</p>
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

export default TeacherContactPage;