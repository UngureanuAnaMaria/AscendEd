import axios from "axios";
import React, { useEffect, useState } from "react";
import { FaBars, FaPlus, FaTimes } from 'react-icons/fa';
import { Link, useNavigate, useLocation } from "react-router-dom";
import '../../styles/Header.css';

const Header = () => {
    const [showMenu, setShowMenu] = useState(false);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [userRole, setUserRole] = useState(null);
    const [userData, setUserData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const location = useLocation();
    const navigate = useNavigate();

    const getImageUrl = (imageData) => {
        try {
            const uint8Array = new Uint8Array(imageData.data);
            const blob = new Blob([uint8Array], { type: imageData.contentType || "image/png" });
            return URL.createObjectURL(blob);
        } catch (error) {
            console.error("Error creating image URL:", error);
            return `https://ui-avatars.com/api/?name=U&background=3D77B5&color=fff`;
        }
    };

    const checkLoginStatus = async () => {
        try {
            setIsLoading(true);
            const token = localStorage.getItem('token');
            if (!token) {
                setIsLoggedIn(false);
                setIsLoading(false);
                return;
            }

            const [loginResponse, userResponse] = await Promise.all([
                axios.get('http://localhost:5000/api/users/is-logged-in', {
                    headers: { Authorization: `Bearer ${token}` }
                }),
                axios.get("http://localhost:5000/api/users/me", {
                    headers: { Authorization: `Bearer ${token}` }
                })
            ]);

            setIsLoggedIn(loginResponse.data.isLoggedIn);
            setUserRole(loginResponse.data.role);
            setUserData(userResponse.data.user);
        } catch (error) {
            console.error('Error checking login status:', error);
            setIsLoggedIn(false);
            setIsLoading(false);
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogout = async () => {
        try {
            const token = localStorage.getItem('token');
            if (token) {
                await axios.delete('http://localhost:5000/api/users/logout', {
                    headers: { Authorization: `Bearer ${token}` }
                });
            }
            localStorage.removeItem('token');
            setIsLoggedIn(false);
            setUserData(null);
            setShowMenu(false);
            navigate('/');
        } catch (error) {
            console.error('Error during logout:', error);
            setIsLoggedIn(false);
        }
    };

    useEffect(() => {
        const html = document.documentElement;
        const body = document.body;

        if (showMenu) {
            console.log("Menu is open, disabling scroll");
            html.style.overflow = 'hidden';
            body.style.overflow = 'hidden';
        } else {
            console.log("Menu is closed, enabling scroll");
            html.style.overflow = '';
            body.style.overflow = '';
        }

        return () => {
            html.style.overflow = '';
            body.style.overflow = '';
        };
    }, [showMenu]);

    useEffect(() => {
        checkLoginStatus();

        return () => {
            setIsLoggedIn(false);
            setUserRole(null);
            setUserData(null);
            setIsLoading(false);
        };
    }, []);

    const closeMenu = () => setShowMenu(false);

    return (
        <header className="header-primary">
            {!isLoading && (
                <div className="header-container">
                    <div className="logo">
                        <Link to="/">
                            <img src="../../images/logo_transparent.png" alt="Logo" />
                        </Link>
                    </div>

                    <button
                        className={`hamburger ${showMenu ? 'active' : ''}`}
                        onClick={() => setShowMenu(!showMenu)}
                        aria-label="Menu"
                    >
                        <span className="hamburger-line"></span>
                        <span className="hamburger-line"></span>
                        <span className="hamburger-line"></span>
                    </button>

                    <div className={`nav-overlay ${showMenu ? 'active' : ''}`} onClick={closeMenu}></div>

                    <nav className={`nav-container ${showMenu ? "active" : ""}`}>
                        <ul className="nav-links">
                            {location.pathname !== "/home" && (
                                <li><Link to="/home" onClick={closeMenu}>Home</Link></li>
                            )}
                            {location.pathname !== "/courses" && (
                                <li><Link to="/courses" onClick={closeMenu}>Courses</Link></li>
                            )}
                        </ul>

                        <div className="header-actions">
                            {isLoggedIn && (userRole === "teacher") && (
                                <Link to="/create-course" className="create-course-btn" onClick={closeMenu}>
                                    <FaPlus className="plus-icon" />
                                    <span>Create Course</span>
                                </Link>
                            )}

                            <div className="auth-section">
                                {isLoggedIn ? (
                                    <div className="user-dropdown">
                                        {!showMenu && (
                                            <button className="user-btn">

                                                {userData?.image ? (
                                                    <img
                                                        src={getImageUrl(userData.image)}
                                                        alt="Profile"
                                                        className="user-avatar"
                                                    />
                                                ) : (
                                                    <div className="avatar-fallback">
                                                        {userData?.name?.charAt(0) || 'U'}
                                                    </div>
                                                )}
                                            </button>
                                        )}

                                        <div className="dropdown-menu">
                                            <Link to="/dashboard" className="dropdown-item" onClick={closeMenu}>
                                                My Profile
                                            </Link>
                                            { userRole === "admin" && (
                                                <Link to="/manage-users" className="dropdown-item" onClick={closeMenu}>
                                                    Manage Users
                                                </Link>
                                            )}
                                            <button onClick={handleLogout} className="dropdown-item logout">
                                                Logout
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <Link to="/login" className="login-btn" onClick={closeMenu}>Login</Link>
                                        <Link to="/register" className="signup-btn" onClick={closeMenu}>Sign Up</Link>
                                    </>
                                )}
                            </div>
                        </div>
                    </nav>
                </div>
            )}
        </header>
    );
};

export default Header;