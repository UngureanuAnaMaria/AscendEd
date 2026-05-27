import React from 'react';
import { FaChalkboardTeacher, FaUserGraduate, FaLaptopCode, FaLightbulb } from 'react-icons/fa';
import Header from './Header';
import Footer from './Footer';
import '../../styles/AboutUs.css';

const AboutUs = () => {
    return (
        <div className="about-us-page">
            <Header />
            <div className="about-us-container">
                <main className="about-us-content">
                    <h1 className="about-us-title">About AscendEd</h1>
                    <p className="about-us-subtitle">Redefining digital education through innovative technology</p>
                    
                    <div className="mission-section">
                        <h2>Our Vision</h2>
                        <p>
                            AscendEd bridges the gap between traditional and digital learning by providing an integrated platform 
                            that empowers both educators and students. Our solution combines comprehensive course tools with 
                            real-time interaction capabilities, all developed in-house for seamless user experience.
                        </p>
                    </div>

                    <div className="key-features">
                        <h2>Core Features</h2>
                        <div className="features-grid">
                            <div className="feature-card">
                                <FaLaptopCode className="feature-icon" />
                                <h3>Native Video Conferencing</h3>
                                <p>Built-in classroom functionality without external dependencies</p>
                            </div>
                            
                            <div className="feature-card">
                                <FaChalkboardTeacher className="feature-icon" />
                                <h3>Interactive Assessment System</h3>
                                <p>Complete quiz and test creation tools with instant grading</p>
                            </div>
                            
                            <div className="feature-card">
                                <FaUserGraduate className="feature-icon" />
                                <h3>Feedback Mechanism</h3>
                                <p>Structured review system to improve teaching materials</p>
                            </div>
                            
                            <div className="feature-card">
                                <FaLightbulb className="feature-icon" />
                                <h3>User-Centric Design</h3>
                                <p>Intuitive interface developed through continuous testing</p>
                            </div>
                        </div>
                    </div>

                    <div className="development-section">
                        <h2>Development Approach</h2>
                        <p>
                            Developed from scratch after analyzing pain points in existing platforms, AscendEd combines 
                            academic insights with robust technical implementation. The architecture was designed for 
                            scalability, allowing seamless addition of new features while maintaining system stability.
                        </p>
                    </div>
                </main>
            </div>
            <Footer />
        </div>
    );
};

export default AboutUs;