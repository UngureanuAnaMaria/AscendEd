import React from "react";
import '../../styles/Home.css';
import Footer from "../General/Footer";
import Header from "../General/Header";
import NewestCourses from "../Course/NewestCourses";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const Home = () => {
    const navigate = useNavigate();

    const features = [
        {
            title: "Native Video Conferencing",
            description: "Built-in classroom functionality without external dependencies, providing seamless virtual learning experiences.",
            image: "./images/UI.png",
            color: "green"
        },
        {
            title: "Interactive Assessment System",
            description: "Complete quiz and test creation tools with instant grading and performance analytics for educators.",
            image: "./images/Questions.png",
            color: "violet"
        },
        {
            title: "Class Management Tools for Educators",
            description: "Class provides tools to help run and manage the class such as Class Roster, Attendance, and more. With the Gradebook, teachers can review and grade tests and quizzes in real-time.",
            image: "./images/ui - Copie.png",
            color: "blue"
        },
        {
            title: "User-Centric Design",
            description: "Intuitive interface developed through continuous user testing and educator feedback sessions.",
            image: "./images/toolsHome.png",
            color: "blue"
        }
    ];

    return (
        <div className="home-container">
            <div className="first-container">
                <Header />
                <div className="flex-container">
                    <div className="hero-container">
                        <div className="text-content">
                            <h1>
                                <span className="text-blue">Discover. Learn. Succeed. </span>
                                <span className="text-violet">Your Journey Starts Here</span>
                            </h1>
                            <p className="hero-description">
                                AscendEd makes learning interactive and effective with our intuitive platform designed for modern education.
                            </p>
                            <div className="button-group">
                                <motion.button
                                    className="primary-button"
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    onClick={() => navigate("/register")}>
                                    Get Started
                                    <span className="button-icon">→</span>
                                </motion.button>
                                <motion.button
                                    className="secondary-button"
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    onClick={() => navigate("/about-us")}>
                                    Learn More
                                </motion.button>
                            </div>
                        </div>
                        <div className="hero-image-container">
                            <img
                                src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1471&q=80"
                                alt="Students learning together"
                                className="hero-image"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="second-container">
                <div className="section-intro">
                    <h1>
                        <span className="text-violet">All-In-One </span>
                        <span className="text-blue">Learning Platform</span>
                    </h1>
                    <p className="section-description">
                        Everything you need for effective teaching and learning in one integrated solution.
                    </p>
                </div>

                <div className="what-is-ascended">
                    <div className="section-intro">
                        <h1>
                            <span className="text-blue">What is </span>
                            <span className="text-violet">AscendEd</span>
                        </h1>
                        <p className="section-description">
                            Our platform provides personalized learning experiences through innovative tools and methods.
                        </p>
                    </div>

                    <div className="flex-what-is-ascended">
                        <div className="content-box">
                            <img src="./images/teacher.jpg" alt="Instructor" className="content-image" />
                            <div className="overlay-content">
                                <div className="overlay-text">FOR EDUCATORS</div>
                                <motion.button
                                    className="btn-what-is-ascended"
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    onClick={() => navigate("/about-us")}
                                >Explore Teaching Tools</motion.button>
                            </div>
                        </div>

                        <div className="content-box">
                            <img src="./images/students.avif" alt="Students" className="content-image" />
                            <div className="overlay-content">
                                <div className="overlay-text">FOR LEARNERS</div>
                                <motion.button className="btn-what-is-ascended"
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    onClick={() => navigate("/courses")}
                                >Browse Courses</motion.button>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="features-section">
                    <div className="section-intro">
                        <h1>
                            <span className="text-violet">Key </span>
                            <span className="text-blue">Features</span>
                        </h1>
                    </div>

                    {features.map((feature, index) => (
                        <div
                            className={`feature-container ${index % 2 === 0 ? '' : 'reverse'}`}
                            key={feature.title}
                        >
                            <div className="feature-text">
                                <h3 className={`feature-title ${feature.color}`}>
                                    {feature.title}
                                </h3>
                                <p className="feature-description">{feature.description}</p>
                                <div className="feature-badge">New</div>
                            </div>
                            <div className="feature-image-container">
                                <img src={feature.image} alt={feature.title} className="feature-image" />
                            </div>
                        </div>
                    ))}
                </div>

                <NewestCourses />
            </div>

            <Footer />
        </div>
    );
};

export default Home;