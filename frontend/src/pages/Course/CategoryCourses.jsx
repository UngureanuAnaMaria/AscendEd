import React, { useRef, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import '../../styles/NewestCourses.css';
import axios from "axios";
import { FaGem, FaStar, FaUsers, FaClock } from "react-icons/fa";
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import {
    FiCode, FiGlobe, FiSmartphone, FiDatabase, FiPenTool,
    FiDollarSign, FiTrendingUp, FiCamera, FiMusic, FiHeart,
    FiUser, FiBook, FiAward
} from "react-icons/fi";

const CategoryCourses = ({ selectedType, onTypeChange }) => {
    const navigate = useNavigate();
    const categoriesRef = useRef(null);
    const coursesRef = useRef(null);
    const [filteredCourses, setFilteredCourses] = useState([]);
    const [loading, setLoading] = useState(false);
    const [expandedCourse, setExpandedCourse] = useState(null);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    const courseTypes = [
        {
            name: "Programming", icon: <FiCode />,
            desc: "Learn coding languages and software development fundamentals"
        },
        {
            name: "Web Development", icon: <FiGlobe />,
            desc: "Build websites and web applications with modern technologies"
        },
        {
            name: "Mobile Development", icon: <FiSmartphone />,
            desc: "Create apps for iOS and Android platforms"
        },
        {
            name: "Data Science", icon: <FiDatabase />,
            desc: "Master data analysis, machine learning, and visualization"
        },
        {
            name: "Design", icon: <FiPenTool />,
            desc: "Explore principles of visual communication and aesthetics"
        },
        {
            name: "Graphic Design", icon: <FiPenTool />,
            desc: "Create visual content using digital tools and techniques"
        },
        {
            name: "UI/UX Design", icon: <FiPenTool />,
            desc: "Design intuitive user interfaces and experiences"
        },
        {
            name: "Business", icon: <FiDollarSign />,
            desc: "Develop essential skills for managing organizations"
        },
        {
            name: "Entrepreneurship", icon: <FiTrendingUp />,
            desc: "Learn to start and grow your own business venture"
        },
        {
            name: "Finance", icon: <FiDollarSign />,
            desc: "Understand money management and investment strategies"
        },
        {
            name: "Marketing", icon: <FiTrendingUp />,
            desc: "Discover strategies to promote products and services"
        },
        {
            name: "Digital Marketing", icon: <FiTrendingUp />,
            desc: "Leverage online channels for brand growth and engagement"
        },
        {
            name: "Photography", icon: <FiCamera />,
            desc: "Capture stunning images and master camera techniques"
        },
        {
            name: "Video Production", icon: <FiCamera />,
            desc: "Create professional videos from filming to editing"
        },
        {
            name: "Music", icon: <FiMusic />,
            desc: "Learn composition, production, and musical theory"
        },
        {
            name: "Health & Fitness", icon: <FiHeart />,
            desc: "Improve physical wellbeing through exercise and nutrition"
        },
        {
            name: "Personal Development", icon: <FiUser />,
            desc: "Enhance life skills and personal growth"
        },
        {
            name: "Language Learning", icon: <FiBook />,
            desc: "Acquire new languages and communication skills"
        },
        {
            name: "Academic Subjects", icon: <FiAward />,
            desc: "Study traditional academic disciplines and theories"
        },
        {
            name: "Other", icon: <FiAward />,
            desc: "Explore diverse topics and niche subjects"
        }
    ];

    const formatCategoryName = (name) => {
        return name.split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    };

    const getTypeIcon = (typeName) => {
        const type = courseTypes.find(t => formatCategoryName(t.name) === typeName);
        return type ? type.icon : <FiAward />;
    };

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const scrollCourses = (direction) => {
        if (isMobile) {
            const newIndex = direction === 'left'
                ? Math.max(0, currentIndex - 1)
                : Math.min(filteredCourses.length - 1, currentIndex + 1);
            setCurrentIndex(newIndex);
        } else if (coursesRef.current) {
            const scrollAmount = direction === 'left' ? -300 : 300;
            coursesRef.current.scrollBy({
                left: scrollAmount,
                behavior: 'smooth'
            });
        }
    };

    const scrollCategories = (direction) => {
        if (categoriesRef.current) {
            const scrollAmount = direction === 'left' ? -300 : 300;
            categoriesRef.current.scrollBy({
                left: scrollAmount,
                behavior: 'smooth'
            });
        }
    };

    const fetchCoursesByType = async (type) => {
        try {
            setLoading(true);
            const response = await axios.get(`http://localhost:5000/api/courses/type/${type}`);
            setFilteredCourses(response.data || []);
        } catch (error) {
            console.error("Error fetching courses by type:", error);
            setFilteredCourses([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (selectedType) {
            fetchCoursesByType(selectedType);
        }
    }, [selectedType]);

    const truncateText = (text, limit) => text && text.length > limit ? text.substring(0, limit) + "..." : text;

    const handleReadMore = (e, courseId) => {
        e.stopPropagation();
        setExpandedCourse(expandedCourse === courseId ? null : courseId);
    };

    if (loading) {
        return (
            <div className="categories-showcase">
                <div className="categories-header">
                    <h2>Browse All Categories</h2>
                    <div className="category-scroll-controls">
                        <button className="scroll-button" onClick={() => scrollCategories('left')}>
                            <FiChevronLeft />
                        </button>
                        <button className="scroll-button" onClick={() => scrollCategories('right')}>
                            <FiChevronRight />
                        </button>
                    </div>
                </div>

                <div className="categories-scroll-wrapper">
                    <div className="categories-scroll-container" ref={categoriesRef}>
                        {courseTypes.map((category, index) => (
                            <div
                                key={index}
                                className={`category-card ${selectedType === category.name ? 'active' : ''}`}
                                onClick={() => {
                                    fetchCoursesByType(category.name);
                                }}
                            >
                                <div className="category-icon">{category.icon}</div>
                                <div className="category-content">
                                    <span className="category-name">{category.name}</span>
                                    <p className="category-desc">{category.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="filtered-courses-section">
                    <div className={isMobile ? "mobile-course-view" : "flex-popular-courses"}>
                        {[1, 2, 3, 4].map(i => (
                            <div key={i} className="popular-content-box course-loading">
                                <div style={{ height: '200px', background: '#f0f0f0' }}></div>
                                <div style={{ padding: '20px' }}>
                                    <div style={{ height: '20px', background: '#e0e0e0', marginBottom: '10px' }}></div>
                                    <div style={{ height: '60px', background: '#e0e0e0' }}></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="categories-showcase">
            <div className="categories-header">
                <h2>Browse All Categories</h2>
                <div className="category-scroll-controls">
                    <button className="scroll-button" onClick={() => scrollCategories('left')}>
                        <FiChevronLeft />
                    </button>
                    <button className="scroll-button" onClick={() => scrollCategories('right')}>
                        <FiChevronRight />
                    </button>
                </div>
            </div>
            <div className="categories-scroll-wrapper">
                <div className="categories-scroll-container" ref={categoriesRef}>
                    {courseTypes.map((category, index) => (
                        <div
                            key={index}
                            className={`category-card ${selectedType === category.name ? 'active' : ''}`}
                            onClick={() => {
                                onTypeChange(category.name);
                                fetchCoursesByType(category.name);
                            }}
                        >
                            <div className="category-icon">{category.icon}</div>
                            <div className="category-content">
                                <span className="category-name">{category.name}</span>
                                <p className="category-desc">{category.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="category-courses">
                <div className="filtered-courses-section">
                    {filteredCourses.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px', color: '#696984' }}>
                            No courses available for this category
                        </div>
                    ) : isMobile ? (
                        <div className="mobile-course-view">
                            {filteredCourses.length > 0 && (
                                <div
                                    className="popular-content-box"
                                    key={filteredCourses[currentIndex].id}
                                    onClick={() => navigate(`/course/${filteredCourses[currentIndex].id}`)}
                                    style={{ cursor: "pointer" }}
                                >
                                    <img
                                        src={filteredCourses[currentIndex].image}
                                        alt={filteredCourses[currentIndex].title}
                                        className="content-image-popular"
                                        onError={(e) => {
                                            e.target.src = 'https://via.placeholder.com/320x200/6366f1/ffffff?text=Course+Image';
                                        }}
                                    />

                                    {filteredCourses[currentIndex].type && (
                                        <div className="type">
                                            {getTypeIcon(filteredCourses[currentIndex].type)}
                                            <p>{filteredCourses[currentIndex].type}</p>
                                        </div>
                                    )}

                                    <h3 className="course-titlee">{filteredCourses[currentIndex].title}</h3>

                                    <p className="course-description">
                                        {expandedCourse === filteredCourses[currentIndex].id
                                            ? filteredCourses[currentIndex].description
                                            : truncateText(filteredCourses[currentIndex].description, 80)}
                                        {filteredCourses[currentIndex].description &&
                                            filteredCourses[currentIndex].description.length > 80 && (
                                                <span
                                                    className="read-more"
                                                    onClick={(e) => handleReadMore(e, filteredCourses[currentIndex].id)}
                                                >
                                                    {expandedCourse === filteredCourses[currentIndex].id ? " Show less" : " Read more"}
                                                </span>
                                            )}
                                    </p>


                                    <div className="teacher-section">
                                        <div className="teacherr">
                                            {filteredCourses[currentIndex].owner && (
                                                <>
                                                    {filteredCourses[currentIndex].owner.profileImage ? (
                                                        <img
                                                            src={filteredCourses[currentIndex].owner.profileImage}
                                                            alt={filteredCourses[currentIndex].owner.name}
                                                            className="small-review-image"
                                                            onError={(e) => {
                                                                e.target.src = `https://ui-avatars.com/api/?name=${filteredCourses[currentIndex].owner.name.charAt(0)}&background=6366f1&color=fff`;
                                                            }}
                                                        />
                                                    ) : (
                                                        <div className="avatar-fallback">
                                                            {filteredCourses[currentIndex].owner.name?.charAt(0) || 'U'}
                                                        </div>
                                                    )}
                                                    <p>{filteredCourses[currentIndex].owner.name}</p>
                                                </>
                                            )}
                                            {filteredCourses[currentIndex].price && (
                                                <div className="course-price">
                                                    ${filteredCourses[currentIndex].price}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex-popular-courses" ref={coursesRef}>
                            {filteredCourses.map(course => (
                                <div
                                    className="popular-content-box"
                                    key={course.id}
                                    onClick={() => navigate(`/course/${course.id}`)}
                                    style={{ cursor: "pointer" }}
                                >
                                    <img
                                        src={course.image}
                                        alt={course.title}
                                        className="content-image-popular"
                                        onError={(e) => {
                                            e.target.src = 'https://via.placeholder.com/320x200/6366f1/ffffff?text=Course+Image';
                                        }}
                                    />

                                    {course.type && (
                                        <div className="type">
                                            <div className="type-icon">
                                                {getTypeIcon(course.type)}
                                            </div>
                                            <p>{course.type}</p>
                                        </div>
                                    )}

                                    <h3 className="course-titlee">{course.title}</h3>

                                    <p className="course-description">
                                        {expandedCourse === course.id ? course.description : truncateText(course.description, 80)}
                                        {course.description && course.description.length > 80 && (
                                            <span
                                                className="read-more"
                                                onClick={(e) => handleReadMore(e, course.id)}
                                            >
                                                {expandedCourse === course.id ? " Show less" : " Read more"}
                                            </span>
                                        )}
                                    </p>

                                    <div className="teacher">
                                        {course.owner && (
                                            <>
                                                {course.owner.profileImage ? (
                                                    <img
                                                        src={course.owner.profileImage}
                                                        alt={course.owner.name}
                                                        className="small-review-image"
                                                        onError={(e) => {
                                                            e.target.src = `https://ui-avatars.com/api/?name=${course.owner.name.charAt(0)}&background=6366f1&color=fff`;
                                                        }}
                                                    />
                                                ) : (
                                                    <div className="avatar-fallback">
                                                        {course.owner.name?.charAt(0) || 'U'}
                                                    </div>
                                                )}
                                                <p>{course.owner.name}</p>
                                            </>
                                        )}
                                        {course.price && (
                                            <div className="course-price">
                                                ${course.price}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="scroll-controls">
                        {(filteredCourses.length > (isMobile ? 1 : 4)) && (
                            <>
                                <button
                                    className="scroll-button"
                                    onClick={() => scrollCourses('left')}
                                    disabled={isMobile && currentIndex === 0}
                                >
                                    <FiChevronLeft />
                                </button>
                                <button
                                    className="scroll-button"
                                    onClick={() => scrollCourses('right')}
                                    disabled={isMobile && currentIndex === filteredCourses.length - 1}
                                >
                                    <FiChevronRight />
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CategoryCourses;