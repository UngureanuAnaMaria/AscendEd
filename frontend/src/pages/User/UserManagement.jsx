import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaTrash, FaUserGraduate, FaDownload, FaArrowLeft,FaSort, FaSortUp, FaSortDown, FaSearch, FaFileExport, FaExclamationTriangle, FaSpinner } from 'react-icons/fa';
import '../../styles/TestResultsDashboard.css';
import '../../styles/UserManagement.css';
import { motion } from 'framer-motion';

const UserManagement = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });
    const [selectedUsers, setSelectedUsers] = useState([]);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showPromoteConfirm, setShowPromoteConfirm] = useState(false);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [currentApplicationId, setCurrentApplicationId] = useState(null);
    const [actionMessage, setActionMessage] = useState('');
    const [actionError, setActionError] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await axios.get('http://localhost:5000/api/users/all-with-applications', {
                    headers: { Authorization: `Bearer ${token}` }
                });

                if (!response.data.success) {
                    throw new Error('Failed to fetch users');
                }

                setUsers(response.data.users);
            } catch (err) {
                console.error('Error fetching users:', err);
                setError(err.response?.data?.message || err.message || 'Failed to load users');
            } finally {
                setLoading(false);
            }
        };

        fetchUsers();
    }, []);

    const handleSort = (key) => {
        setSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
        }));
    };

    const sortedUsers = React.useMemo(() => {
        return [...users].sort((a, b) => {
            const aValue = a[sortConfig.key];
            const bValue = b[sortConfig.key];

            if (aValue === bValue) return 0;
            if (aValue === null || aValue === undefined) return 1;
            if (bValue === null || bValue === undefined) return -1;

            if (typeof aValue === 'string' && typeof bValue === 'string') {
                return sortConfig.direction === 'asc'
                    ? aValue.localeCompare(bValue)
                    : bValue.localeCompare(aValue);
            }

            return sortConfig.direction === 'asc'
                ? aValue < bValue ? -1 : 1
                : aValue > bValue ? -1 : 1;
        });
    }, [users, sortConfig]);

    const filteredUsers = React.useMemo(() => {
        const term = searchTerm.toLowerCase();
        return sortedUsers.filter(user =>
            user.name.toLowerCase().includes(term) ||
            user.email.toLowerCase().includes(term) ||
            user.role.toLowerCase().includes(term)
        );
    }, [sortedUsers, searchTerm]);

    const toggleSelectUser = (userId) => {
        setSelectedUsers(prev =>
            prev.includes(userId)
                ? prev.filter(id => id !== userId)
                : [...prev, userId]
        );
    };

    const toggleSelectAll = () => {
        setSelectedUsers(prev =>
            prev.length === filteredUsers.length
                ? []
                : filteredUsers.map(u => u.id)
        );
    };

    const prepareDeleteUser = (userId) => {
        setCurrentUserId(userId);
        setShowDeleteConfirm(true);
        setActionMessage('');
        setActionError('');
    };

    const prepareMakeTeacher = (userId, applicationId) => {
        setCurrentUserId(userId);
        setCurrentApplicationId(applicationId);
        setShowPromoteConfirm(true);
        setActionMessage('');
        setActionError('');
    };

    const handleDeleteUser = async () => {
        setIsProcessing(true);
        try {
            const token = localStorage.getItem('token');
            await axios.delete(`http://localhost:5000/api/users/${currentUserId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setUsers(users.filter(user => user.id !== currentUserId));
            setSelectedUsers(selectedUsers.filter(id => id !== currentUserId));
            setActionMessage('User deleted successfully!');
            setActionError('');

            setTimeout(() => {
                setShowDeleteConfirm(false);
            }, 1500);
        } catch (err) {
            console.error('Error deleting user:', err);
            setActionError(err.response?.data?.message || err.message || 'Failed to delete user');
            setActionMessage('');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleMakeTeacher = async () => {
        setIsProcessing(true);
        try {
            const token = localStorage.getItem('token');
            await axios.put(`http://localhost:5000/api/users/${currentUserId}/make-teacher`, {
                applicationId: currentApplicationId
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setUsers(users.map(user =>
                user.id === currentUserId ? { ...user, role: 'teacher' } : user
            ));
            setActionMessage('User promoted to teacher successfully!');
            setActionError('');

            setTimeout(() => {
                setShowPromoteConfirm(false);
            }, 1500);
        } catch (err) {
            console.error('Error promoting user:', err);
            setActionError(err.response?.data?.message || err.message || 'Failed to promote user');
            setActionMessage('');
        } finally {
            setIsProcessing(false);
        }
    };

    const downloadCV = async (userId) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(`http://localhost:5000/api/users/${userId}/cv`, {
                headers: { Authorization: `Bearer ${token}` },
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `CV_${userId}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error('Error downloading CV:', err);
            setError(err.response?.data?.message || err.message || 'Failed to download CV');
        }
    };

    const handleExport = () => {
        if (selectedUsers.length === 0) {
            setActionError('Please select at least one user to export');
            return;
        }

        const dataToExport = filteredUsers.filter(u => selectedUsers.includes(u.id));

        const headers = [
            'Name',
            'Email',
            'Role',
            'Application Status',
            'Motivation',
            'Qualifications',
            'Subjects'
        ].join(',');

        const rows = dataToExport.map(user => {
            return [
                `"${user.name}"`,
                `"${user.email}"`,
                `"${user.role}"`,
                `"${user.TeacherApplication?.status || 'N/A'}"`,
                `"${user.TeacherApplication?.motivation || 'N/A'}"`,
                `"${user.TeacherApplication?.qualifications || 'N/A'}"`,
                `"${user.TeacherApplication?.subjects || 'N/A'}"`
            ].join(',');
        });

        const csvContent = [headers, ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `users_export_${new Date().toISOString().slice(0, 10)}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (loading) {
        return (
            <div className="grade-container">
                <div className="loading-container">
                    <div className="spinner"></div>
                    <p>Loading users...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="grade-container">
                <div className="error-container">
                    <p className="error-message">{error}</p>
                    <button onClick={() => navigate(-1)} className="btn back-btn">
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="grade-container">
            <button onClick={() => navigate("/home")} className="back-button-user">
                <FaArrowLeft /> Back to Home
            </button>
            {showDeleteConfirm && (
                <div className="notification-overlay">
                    <motion.div
                        className="notification"
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                    >
                        <div className="notification-headerr">
                            <FaExclamationTriangle className="warning-icon" />
                            <h2>Confirm Deletion</h2>
                        </div>
                        <p>Are you sure you want to permanently delete this user?</p>
                        {actionError && (
                            <motion.div
                                className="error-message-delete"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                            >
                                {actionError}
                            </motion.div>
                        )}
                        {actionMessage && (
                            <motion.div
                                className="success-message-delete"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                            >
                                {actionMessage}
                            </motion.div>
                        )}
                        <div className="notification-buttons">
                            <motion.button
                                className="confirm-button"
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={handleDeleteUser}
                                disabled={isProcessing}
                            >
                                {isProcessing ? (
                                    <>
                                        <FaSpinner className="spinner" /> Deleting...
                                    </>
                                ) : (
                                    "Yes, Delete"
                                )}
                            </motion.button>
                            <motion.button
                                className="cancell-button"
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setShowDeleteConfirm(false)}
                                disabled={isProcessing}
                            >
                                Cancel
                            </motion.button>
                        </div>
                    </motion.div>
                </div>
            )}

            {showPromoteConfirm && (
                <div className="notification-overlay">
                    <motion.div
                        className="notification"
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                    >
                        <div className="notification-headerr">
                            <FaExclamationTriangle className="warning-icon" />
                            <h2>Confirm Promotion</h2>
                        </div>
                        <p>Are you sure you want to promote this user to teacher?</p>
                        {actionError && (
                            <motion.div
                                className="error-message-delete"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                            >
                                {actionError}
                            </motion.div>
                        )}
                        {actionMessage && (
                            <motion.div
                                className="success-message-delete"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                            >
                                {actionMessage}
                            </motion.div>
                        )}
                        <div className="notification-buttons">
                            <motion.button
                                className="confirm-button"
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={handleMakeTeacher}
                                disabled={isProcessing}
                            >
                                {isProcessing ? (
                                    <>
                                        <FaSpinner className="spinner" /> Promoting...
                                    </>
                                ) : (
                                    "Yes, Promote"
                                )}
                            </motion.button>
                            <motion.button
                                className="cancell-button"
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setShowPromoteConfirm(false)}
                                disabled={isProcessing}
                            >
                                Cancel
                            </motion.button>
                        </div>
                    </motion.div>
                </div>
            )}

            <div className="dashboard-header">
                <h1>User Management</h1>
            </div>

            <div className="controls">
                <div className="search-box">
                    <FaSearch className="search-icon" />
                    <input
                        type="text"
                        placeholder="Search users..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {selectedUsers.length > 0 && (
                    <button
                        className="export-btn"
                        onClick={handleExport}
                        disabled={selectedUsers.length === 0}
                    >
                        <FaFileExport /> Export Selected ({selectedUsers.length})
                    </button>
                )}
            </div>

            <div className="results-table-container">
                <table className="results-table">
                    <thead>
                        <tr>
                            <th>
                                <input
                                    type="checkbox"
                                    checked={selectedUsers.length > 0 &&
                                        selectedUsers.length === filteredUsers.length}
                                    onChange={toggleSelectAll}
                                />
                            </th>
                            <th onClick={() => handleSort('name')}>
                                <span>
                                    Name
                                    <span className="sort-icon">
                                        {sortConfig.key === 'name' ? (
                                            sortConfig.direction === 'asc' ? <FaSortUp /> : <FaSortDown />
                                        ) : (
                                            <FaSort />
                                        )}
                                    </span>
                                </span>
                            </th>
                            <th onClick={() => handleSort('email')}>
                                <span>
                                    Email
                                    <span className="sort-icon">
                                        {sortConfig.key === 'email' ? (
                                            sortConfig.direction === 'asc' ? <FaSortUp /> : <FaSortDown />
                                        ) : (
                                            <FaSort />
                                        )}
                                    </span>
                                </span>
                            </th>
                            <th onClick={() => handleSort('role')}>
                                <span>
                                    Role
                                    <span className="sort-icon">
                                        {sortConfig.key === 'role' ? (
                                            sortConfig.direction === 'asc' ? <FaSortUp /> : <FaSortDown />
                                        ) : (
                                            <FaSort />
                                        )}
                                    </span>
                                </span>
                            </th>
                            <th>Teacher Application</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers.length > 0 ? (
                            filteredUsers.map((user) => (
                                <tr key={user.id}>
                                    <td>
                                        <input
                                            type="checkbox"
                                            checked={selectedUsers.includes(user.id)}
                                            onChange={() => toggleSelectUser(user.id)}
                                        />
                                    </td>
                                    <td>
                                        <div className="student-information">
                                            <div className="student-name">{user.name}</div>
                                        </div>
                                    </td>
                                    <td>{user.email}</td>
                                    <td>
                                        <span className={`status-badge ${user.role}`}>
                                            {user.role}
                                        </span>
                                    </td>
                                    <td>
                                        {user.TeacherApplication ? (
                                            <div className="application-preview">
                                                <div className="preview-content">
                                                    <div className="preview-field">
                                                        <strong>Status:</strong> {user.TeacherApplication.status}
                                                    </div>
                                                    <button
                                                        className="view-details-btn"
                                                        onClick={() => navigate(`/teacher-application/${user.id}`)}
                                                    >
                                                        See Full Application
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <span className="no-application">No application</span>
                                        )}
                                    </td>
                                    <td>
                                        <div className="action-links">
                                            <button
                                                className="delete-btnn"
                                                onClick={() => prepareDeleteUser(user.id)}
                                            >
                                                <FaTrash /> Delete
                                            </button>
                                            {user.role !== 'teacher' && user.TeacherApplication?.status === 'approved' && (
                                                <button
                                                    className="grade-link"
                                                    onClick={() => prepareMakeTeacher(user.id, user.TeacherApplication.id)}
                                                >
                                                    <FaUserGraduate /> Make Teacher
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="6" className="no-results">
                                    No users found matching your search criteria.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="summary-stats">
                <div className="stat-card">
                    <h3>Total Users</h3>
                    <p>{users.length}</p>
                </div>
                <div className="stat-card">
                    <h3>Teachers</h3>
                    <p>{users.filter(u => u.role === 'teacher').length}</p>
                </div>
                <div className="stat-card">
                    <h3>Students</h3>
                    <p>{users.filter(u => u.role === 'student').length}</p>
                </div>
                <div className="stat-card">
                    <h3>Pending Applications</h3>
                    <p>{users.filter(u => u.TeacherApplication?.status === 'pending').length}</p>
                </div>
                <div className="stat-card">
                    <h3>Approved Applications</h3>
                    <p>{users.filter(u => u.TeacherApplication?.status === 'approved').length}</p>
                </div>
                <div className="stat-card">
                    <h3>Rejected Applications</h3>
                    <p>{users.filter(u => u.TeacherApplication?.status === 'rejected').length}</p>
                </div>
            </div>
        </div>
    );
};

export default UserManagement;