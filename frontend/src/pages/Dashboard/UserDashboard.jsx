import { useState, useEffect } from 'react';
import axios from 'axios';
import Header from '../General/Header';
import Footer from '../General/Footer';
import TestStatistics from './Student';
import MyCourses from './MyCourses';
import MyInfo from './MyInfo';
import '../../styles/UserDashboard.css';
import { motion } from 'framer-motion';

const UserDashboard = () => {
    const [activeTab, setActiveTab] = useState('MyInfo');
    const [userRole, setUserRole] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchUserRole = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await axios.get('http://localhost:5000/api/users/is-logged-in', {
                    headers: { Authorization: `Bearer ${token}` }
                });

                if (response.data) {
                    setUserRole(response.data.role);
                }

                console.log(userRole);
            } catch (err) {
                console.error('Error fetching user role:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchUserRole();
    }, []);

    if (loading || userRole === null) {
        return (
            <div className="loading-container">
                <div className="loading-spinner">
                    <div className="spinner"></div>
                    <p>Loading...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="user-dashboard">
            <Header />

            <div className="user-content-container">
                <div className="user-navbar">
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setActiveTab('MyInfo')}
                        className={activeTab === 'MyInfo' ? 'active' : ''}
                    >
                        My Info
                    </motion.button>

                    {userRole && userRole !== "admin" ? (
                        <>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setActiveTab('MyCourses')}
                                className={activeTab === 'MyCourses' ? 'active' : ''}
                            >
                                My Courses
                            </motion.button>

                            { userRole !== "teacher" && (
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setActiveTab('MyTests')}
                                className={activeTab === 'MyTests' ? 'active' : ''}
                            >
                                My Quizzes
                            </motion.button>
                            )}
                        </>
                    ) : null}
                </div>

                <div className="user-content">
                    {activeTab === 'MyInfo' && <MyInfo />}
                    {activeTab === 'MyCourses' && userRole && userRole !== "admin" && <MyCourses />}
                    {activeTab === 'MyTests' && userRole && (userRole !== "admin" || userRole !== "teacher") && <TestStatistics />}
                </div>
                <Footer />
            </div>
        </div>
    );
};

export default UserDashboard;