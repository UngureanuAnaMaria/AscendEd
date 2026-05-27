import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import '../../styles/MyCourses.css';
import { useNavigate } from 'react-router-dom';

const MyCourses = () => {
    const [enrolledCourses, setEnrolledCourses] = useState([]);
    const [teachingCourses, setTeachingCourses] = useState([]);
    const [loadingEnrolled, setLoadingEnrolled] = useState(true);
    const [loadingTeaching, setLoadingTeaching] = useState(true);
    const [error, setError] = useState(null);
    const [isTeacher, setIsTeacher] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchUserInfo = async () => {
            try {
                const token = localStorage.getItem('token');
                const userResponse = await axios.get("http://localhost:5000/api/users/me", {
                    headers: { Authorization: `Bearer ${token}` },
                });

                if (!userResponse.data) {
                    throw new Error("User not found");
                }

                const user = userResponse.data.user;
                setIsTeacher(user.role === "admin" || user.role === "teacher");
                return user;
            } catch (err) {
                setError(err.response?.data?.message || 'Error fetching user info');
                setLoadingEnrolled(false);
                setLoadingTeaching(false);
                throw err;
            }
        };

        const fetchEnrolledCourses = async () => {
            try {
                const token = localStorage.getItem('token');
                const enrolledResponse = await axios.get("http://localhost:5000/api/enrollments/my-courses", {
                    headers: { Authorization: `Bearer ${token}` },
                });

                const enrolledCoursesWithDetails = await Promise.all(
                    enrolledResponse.data.courses.map(async (course) => {
                        try {
                            const [detailsResponse, lessonsResponse, testsResponse] = await Promise.all([
                                axios.get(`http://localhost:5000/api/courses/${course.id}`, 
                                    { headers: { Authorization: `Bearer ${token}` }}
                                ),
                                axios.get(`http://localhost:5000/api/courses/${course.id}/lessons`, 
                                    { headers: { Authorization: `Bearer ${token}` }}
                                ),
                                axios.get(`http://localhost:5000/api/courses/${course.id}/tests`, 
                                    { headers: { Authorization: `Bearer ${token}` }}
                                )
                            ]);

                            let imageUrl = null;
                            if (detailsResponse.data.course.image) {
                                const uint8Array = new Uint8Array(detailsResponse.data.course.image.data);
                                const blob = new Blob([uint8Array], { type: "image/png" });
                                imageUrl = URL.createObjectURL(blob);
                            }

                            const lessons = lessonsResponse.data.lessons || [];
                            const quizzes = testsResponse.data.tests || [];
                            let progress = 0;

                            if (lessons.length + quizzes.length > 0) {
                                const [completedLessonsResponse, completedTestsResponse] = await Promise.all([
                                    axios.get(`http://localhost:5000/api/lesson-progress/my-completed`, 
                                        { headers: { Authorization: `Bearer ${token}` }}
                                    ),
                                    axios.get(`http://localhost:5000/api/user-tests/completed`, 
                                        { headers: { Authorization: `Bearer ${token}` }}
                                    )
                                ]);

                                const completedLessons = completedLessonsResponse.data.completedLessons || [];
                                const completedTests = completedTestsResponse.data.completedTests || [];
                                const courseLessonIds = lessons.map(l => l.id);
                                const courseTestIds = quizzes.map(q => q.id);

                                const courseCompletedLessons = completedLessons.filter(cl => 
                                    courseLessonIds.includes(cl.lessonId)
                                );
                                const courseCompletedTests = completedTests.filter(ct => 
                                    courseTestIds.includes(ct.testId)
                                );

                                progress = Math.round(
                                    ((courseCompletedLessons.length + courseCompletedTests.length) / 
                                    (lessons.length + quizzes.length)) * 100);
                            }

                            return {
                                ...course,
                                ...detailsResponse.data,
                                courseImage: imageUrl,
                                progress,
                                lessonsCount: lessons.length,
                                testsCount: quizzes.length
                            };
                        } catch (error) {
                            console.error("Error fetching course details:", error);
                            return {
                                ...course,
                                lessonsCount: 0,
                                testsCount: 0,
                                progress: 0,
                                courseImage: null
                            };
                        }
                    })
                );

                console.log("Enrolled Courses with Details:", enrolledCoursesWithDetails);

                setEnrolledCourses(enrolledCoursesWithDetails);
                setLoadingEnrolled(false);
            } catch (err) {
                setError(err.response?.data?.message || 'Error fetching enrolled courses');
                setLoadingEnrolled(false);
            }
        };

        const fetchTeachingCourses = async () => {
            try {
                const token = localStorage.getItem('token');
                const teachingResponse = await axios.get("http://localhost:5000/api/enrollments/teaching", {
                    headers: { Authorization: `Bearer ${token}` },
                });

                const teachingCoursesWithDetails = await Promise.all(
                    teachingResponse.data.courses.map(async (course) => {
                        try {
                            const [detailsResponse, lessonsResponse, testsResponse] = await Promise.all([
                                axios.get(`http://localhost:5000/api/courses/${course.id}`, 
                                    { headers: { Authorization: `Bearer ${token}` }}
                                ),
                                axios.get(`http://localhost:5000/api/courses/${course.id}/lessons`, 
                                    { headers: { Authorization: `Bearer ${token}` }}
                                ),
                                axios.get(`http://localhost:5000/api/courses/${course.id}/tests`, 
                                    { headers: { Authorization: `Bearer ${token}` }}
                                )
                            ]);

                            let imageUrl = null;
                            if (detailsResponse.data.course.image) {
                                const uint8Array = new Uint8Array(detailsResponse.data.course.image.data);
                                const blob = new Blob([uint8Array], { type: "image/png" });
                                imageUrl = URL.createObjectURL(blob);
                            }

                            return {
                                ...course,
                                ...detailsResponse.data,
                                courseImage: imageUrl,
                                lessonsCount: lessonsResponse.data.lessons?.length || 0,
                                testsCount: testsResponse.data.tests?.length || 0
                            };
                        } catch (error) {
                            console.error("Error fetching course details:", error);
                            return {
                                ...course,
                                lessonsCount: 0,
                                testsCount: 0,
                                courseImage: null
                            };
                        }
                    })
                );

                setTeachingCourses(teachingCoursesWithDetails);
                setLoadingTeaching(false);
            } catch (err) {
                setError(err.response?.data?.message || 'Error fetching teaching courses');
                setLoadingTeaching(false);
            }
        };

        const fetchData = async () => {
            try {
                const user = await fetchUserInfo();
                await fetchEnrolledCourses();
                if (user.role === "admin" || user.role === "teacher") {
                    await fetchTeachingCourses();
                } else {
                    setLoadingTeaching(false);
                }
            } catch (err) {
                console.error("Error in fetchData:", err);
            }
        };

        fetchData();
    }, []);

    if (error) {
        return (
            <div className="loading-container">
                <div className="error-message">
                    <p>{error}</p>
                    <button onClick={() => window.location.reload()}>Try Again</button>
                </div>
            </div>
        );
    }

    return (
        <div className="my-courses-container">
            {!isTeacher && (
            <div className="courses-section">
                <h2>My Enrolled Courses</h2>
                {loadingEnrolled ? (
                    <div className="loading-spinner">
                        <div className="spinner"></div>
                        <p>Loading enrolled courses...</p>
                    </div>
                ) : enrolledCourses.length > 0 ? (
                    <div className="courses-grid">
                        {enrolledCourses.map(course => (
                            <CourseCard
                                key={course.id}
                                course={course}
                                isTeacher={false}
                                navigate={navigate}
                                initialProgress={course.progress || 0}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="empty-state">You haven't enrolled in any courses yet</div>
                )}
            </div>
            )}

            {isTeacher && (
                <div className="courses-section">
                    <h2>My Teaching Courses</h2>
                    {loadingTeaching ? (
                        <div className="loading-spinner">
                            <div className="spinner"></div>
                            <p>Loading teaching courses...</p>
                        </div>
                    ) : teachingCourses.length > 0 ? (
                        <div className="courses-grid">
                            {teachingCourses.map(course => (
                                <CourseCard
                                    key={course.id}
                                    course={course}
                                    isTeacher={true}
                                    navigate={navigate}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="empty-state-my-course">You're not teaching any courses yet</div>
                    )}
                </div>
            )}
        </div>
    );
};

const CourseCard = ({ course, isTeacher, navigate, initialProgress = 0 }) => {
    if (!course || !course.id) {
        return null;
    }

    return (
        <motion.div
            className="course-card"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate(`/course/${course.id}`)}
        >
            <div className="course-image">
                {course.courseImage ? (
                    <img src={course.courseImage} alt={course.title} />
                ) : (
                    <div className="course-image-placeholder">
                        {course.title?.charAt(0) || 'C'}
                    </div>
                )}
            </div>
            <div className="course-content">
                <h3>{course.title || 'Untitled Course'}</h3>
                <p className="course-description">{course.description || 'No description available'}</p>

                {!isTeacher && (
                    <div className="progress-container">
                        <div className="progress-bar">
                            <div
                                className="progress-fill"
                                style={{ width: `${initialProgress}%` }}
                            ></div>
                        </div>
                        <span className="progress-text">{initialProgress}% Complete</span>
                    </div>
                )}

                {isTeacher && (
                    <div className="teacher-stats">
                        <span>{course.lessonsCount || 0} Lessons</span>
                        <span>{course.testsCount || 0} Quizzes</span>
                    </div>
                )}
            </div>
        </motion.div>
    );
};

export default MyCourses;