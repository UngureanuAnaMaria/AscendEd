import React, { useEffect, useState } from "react";
import '../../styles/Footer.css';
import { Link } from "react-router-dom";
import axios from "axios";

const Footer = () => {
    const [userRole, setUserRole] = useState(null);
    const [loggedIn, setLoggedIn] = useState(false);
    const token = localStorage.getItem('token');
    useEffect(() => {
        const fetchUserData = async () => {
            try {
                if (token) {
                    setLoggedIn(true);
                } else {
                    setLoggedIn(false);
                    return;
                }

                const response = await axios.get("http://localhost:5000/api/users/me", {
                    headers: { Authorization: `Bearer ${token}` },
                });

                if (response.data && response.data.user) {
                    setUserRole(response.data.user.role);
                }
                console.log("User role fetched:", response.data.user.role);
            } catch (err) {
                console.log(err.response?.data?.message || 'Error fetching user data');
            }
        };
        fetchUserData();
    }, []);
    return (
        <footer className="footer">
            <div className="footer-logo">
                <img src="../../images/logo_transparent.png" alt="Logo" />
                <p>Your trusted e-learning platform.</p>
            </div>

            <ul className="footer-links">
                <li><Link to="/home">Home</Link></li>
                <li><Link to="/about-us">About Us</Link></li>
                <li><Link to="/contact-us">Contact Us</Link></li>
                {userRole === 'teacher' && (
                    <li><Link to="/teacher-contact">Contact Students</Link></li>
                )}
                {userRole !== 'teacher' && token && <li><Link to="/apply-as-teacher">Teacher Application</Link></li>}
            </ul>

            <p className="footer-text">&copy; 2025 AscendEd. All Rights Reserved.</p>
        </footer>
    );
}

export default Footer;