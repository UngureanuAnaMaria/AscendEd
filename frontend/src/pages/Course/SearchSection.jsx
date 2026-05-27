import React, { useState, useEffect, useRef } from "react";
import { FiSearch, FiX, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import '../../styles/SearchSection.css';
import '../../styles/NewestCourses.css';
import {
    FiCode, FiGlobe, FiSmartphone, FiDatabase, FiPenTool,
    FiDollarSign, FiTrendingUp, FiCamera, FiMusic, FiHeart,
    FiUser, FiBook, FiAward
} from "react-icons/fi";
import { FaStar, FaUsers, FaClock } from "react-icons/fa";

const SearchSection = ({ onSearchResults }) => {
    const navigate = useNavigate();
    const coursesRef = useRef(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [showResults, setShowResults] = useState(false);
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
                : Math.min(searchResults.length - 1, currentIndex + 1);
            setCurrentIndex(newIndex);
        } else if (coursesRef.current) {
            const scrollAmount = direction === 'left' ? -300 : 300;
            coursesRef.current.scrollBy({
                left: scrollAmount,
                behavior: 'smooth'
            });
        }
    };

    const formatCategoryName = (name) => {
        return name.split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    };

    const getTypeIcon = (typeName) => {
        const type = courseTypes.find(t => formatCategoryName(t.name) === typeName);
        return type ? type.icon : <FiAward />;
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;

        setIsSearching(true);
        try {
            const response = await axios.get(`http://localhost:5000/api/courses/search?query=${searchQuery}`);
            setSearchResults(response.data || []);

            console.log("Search results:", response.data);
            setShowResults(true);
            if (onSearchResults) {
                onSearchResults(response.data || []);
            }
        } catch (error) {
            console.error("Search error:", error);
            setSearchResults([]);
        } finally {
            setIsSearching(false);
        }
    };

    const clearSearch = () => {
        setSearchQuery("");
        setSearchResults([]);
        setShowResults(false);
        if (onSearchResults) {
            onSearchResults(null);
        }
    };

    const handleReadMore = (e, courseId) => {
        e.stopPropagation();
        setExpandedCourse(expandedCourse === courseId ? null : courseId);
    };

    const truncateText = (text, limit) => text && text.length > limit ? text.substring(0, limit) + "..." : text;

    return (
        <div className="search-section">
            <form onSubmit={handleSearch} className="search-form">
                <div className="search-input-container">
                    <FiSearch className="search-icon" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Find your perfect course..."
                        className="search-input"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={clearSearch}
                            className="clear-search-button"
                            aria-label="Clear search"
                        >
                            <FiX />
                        </button>
                    )}
                    <div className="search-input-highlight"></div>
                </div>
                <button
                    type="submit"
                    className="search-button"
                    disabled={isSearching || !searchQuery.trim()}
                >
                    <span className="search-button-text">
                        {isSearching ? (
                            <>
                                <span className="searching-dots">
                                    <span>.</span><span>.</span><span>.</span>
                                </span>
                            </>
                        ) : (
                            <>
                                <span>Search</span>
                                <FiChevronRight className="search-arrow" />
                            </>
                        )}
                    </span>
                    <span className="search-button-gradient"></span>
                </button>
            </form>

            {showResults && (
                <div className="search-results-container">
                    {searchResults.length === 0 ? (
                        <div className="no-results">No courses found matching your search</div>
                    ) : (
                        <>
                            <div className={isMobile ? "mobile-course-view" : "flex-popular-courses"} ref={coursesRef}>
                                {(isMobile ? [searchResults[currentIndex]] : searchResults).map(course => (
                                    <div
                                        className="popular-content-box"
                                        key={course.id}
                                        onClick={() => navigate(`/course/${course.id}`)}
                                    >
                                        <img
                                            src={course.image}
                                            alt={course.title}
                                            className="content-image-popular"
                                            onError={(e) => {
                                                e.target.src = 'https://via.placeholder.com/320x200/6366f1/ffffff?text=Course+Image';
                                            }}
                                        />

                                        <div className="type">
                                            <div className="type-icon">
                                                {getTypeIcon(course.type)}
                                            </div>
                                            <p>{course.type}</p>
                                        </div>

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

                                        <div className="teacherr">
                                            <div className="teacher-section">
                                                {course.owner?.profileImage ? (
                                                    <img
                                                        src={course.owner.profileImage}
                                                        alt={course.owner.name}
                                                        className="small-review-image"
                                                        onError={(e) => {
                                                            e.target.src = `https://ui-avatars.com/api/?name=${course.owner.name?.charAt(0) || 'U'}&background=6366f1&color=fff`;
                                                        }}
                                                    />
                                                ) : (
                                                    <div className="avatar-fallback">
                                                        {course.owner?.name?.charAt(0) || 'U'}
                                                    </div>
                                                )}
                                                <p>{course.owner?.name || 'Unknown'}</p>
                                            </div>
                                            {course.price && (
                                                <div className="course-price">
                                                    ${course.price}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {searchResults.length > (isMobile ? 1 : 4) && (
                                <div className="scroll-controls">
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
                                        disabled={isMobile && currentIndex === searchResults.length - 1}
                                    >
                                        <FiChevronRight />
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

export default SearchSection;