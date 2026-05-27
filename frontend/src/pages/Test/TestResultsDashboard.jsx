import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { FaSort, FaSortUp, FaSortDown, FaSearch, FaFileExport, FaArrowLeft } from 'react-icons/fa';
import '../../styles/TestResultsDashboard.css';

const TestResultsDashboard = () => {
    const { testId } = useParams();
    const navigate = useNavigate();
    const [test, setTest] = useState(null);
    const [results, setResults] = useState([]);
    const [attemptsCount, setAttemptsCount] = useState(0);
    const [averageScore, setAverageScore] = useState(0);
    const [completionRate, setCompletionRate] = useState(0);
    const [averageDuration, setAverageDuration] = useState(0);
    const [scoreDistribution, setScoreDistribution] = useState({});
    const [totalPoints, setTotalPoints] = useState(0);
    // const [inProgressCount, setInProgressCount] = useState(0);
    const [loading, setLoading] = useState(true);

    const [error, setError] = useState('');

    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: 'completedAt', direction: 'desc' });
    const [selectedResults, setSelectedResults] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                setError('');
                const token = localStorage.getItem('token');

                const response = await axios.get(`http://localhost:5000/api/tests/${testId}/results`, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                if (!response.data.success || !response.data.test || !Array.isArray(response.data.results)) {
                    throw new Error('Invalid response structure');
                }

                const { test, results, totalPoints, averageScore, completionRate, averageDuration,
                    scoreDistribution } = response.data;

                console.log('Fetched data:', { test, results, attemptsCount, totalPoints, averageScore, completionRate, averageDuration, scoreDistribution });

                const processedResults = results.map(result => ({
                    id: result.id,
                    user: {
                        id: result.User.id,
                        name: result.User.name,
                        email: result.User.email
                    },
                    startedAt: result.createdAt,
                    completedAt: result.completedAt,
                    duration: result.timeLeft ? `${test.duration - Math.floor(result.timeLeft / 60)} ${(test.duration - Math.floor(result.timeLeft / 60)) === 1 ? 'minute' : 'minutes'}` : 'N/A',
                    score: result.score,
                    percentage: result.percentage,
                    status: result.status || 'in_progress'
                }));

                setTest(test);
                setResults(processedResults);
                setAttemptsCount(processedResults.length);
                setTotalPoints(totalPoints);
                setAverageScore(averageScore);
                setCompletionRate(completionRate);
                setAverageDuration(averageDuration);
                setScoreDistribution(scoreDistribution);
                setLoading(false);
            } catch (err) {
                console.error('Fetch error:', err);
                setError(err.response?.data?.message || err.message || 'Failed to load results');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [testId]);

    const handleSort = (key) => {
        setSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
        }));
    };

    const sortedResults = React.useMemo(() => {
        return [...results].sort((a, b) => {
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
    }, [results, sortConfig]);

    const filteredResults = React.useMemo(() => {
        const term = searchTerm.toLowerCase();
        return sortedResults.filter(result =>
            result.user.name.toLowerCase().includes(term) ||
            result.user.email.toLowerCase().includes(term)
        );
    }, [sortedResults, searchTerm]);

    const toggleSelectResult = (resultId) => {
        setSelectedResults(prev =>
            prev.includes(resultId)
                ? prev.filter(id => id !== resultId)
                : [...prev, resultId]
        );
    };

    const toggleSelectAll = () => {
        setSelectedResults(prev =>
            prev.length === filteredResults.length
                ? []
                : filteredResults.map(r => r.id)
        );
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'In progress';
        try {
            return new Date(dateString).toLocaleString();
        } catch {
            return 'Invalid date';
        }
    };

    const handleExport = () => {
        if (selectedResults.length === 0) {
            alert('Please select at least one result to export');
            return;
        }

        const dataToExport = filteredResults.filter(r => selectedResults.includes(r.id));

        const headers = [
            'Student Name',
            'Student Email',
            'Started At',
            'Completed At',
            'Duration',
            'Score',
            'Percentage',
            'Status'
        ].join(',');

        const rows = dataToExport.map(result => {
            return [
                `"${result.user.name}"`, 
                `"${result.user.email}"`,
                `"${formatDate(result.startedAt)}"`,
                `"${formatDate(result.completedAt)}"`,
                `"${result.duration}"`,
                `"${result.score !== null ? `${result.score}/${totalPoints}` : '-'}"`,
                `"${result.percentage !== null ? `${result.percentage}%` : '-'}"`,
                `"${result.status.replace('_', ' ')}"`
            ].join(',');
        });

        // combine headers and rows
        const csvContent = [headers, ...rows].join('\n');

        // download link
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `${test.title}_results_${new Date().toISOString().slice(0, 10)}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading quiz results...</p>
            </div>
        );
    }

    if (error && !test) {
        return (
            <div className="error-container">
                <p className="error-message">{error}</p>
                <button onClick={() => navigate(-1)} className="btn back-btn">
                    <FaArrowLeft /> Go Back
                </button>
            </div>
        );
    }

    if (!test) {
        return (
            <div className="error-container">
                <p>Quiz not found</p>
                <button onClick={() => navigate(-1)} className="btn back-btn">
                    <FaArrowLeft /> Go Back
                </button>
            </div>
        );
    }

    const completedResults = results.filter(r => r.status === 'completed');

    return (
        <div className="grade-container">
            <motion.div
                className="dashboard-header"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
            >
                <h1>Quiz Results: {test.title}</h1>
                <div className="test-meta">
                    <span>Total Points: {totalPoints || 0}</span>
                    <span>Duration: {test.duration} minutes</span>
                    <span>Created: {new Date(test.createdAt).toLocaleDateString()}</span>
                </div>
            </motion.div>

            <div className="controls">
                <div className="search-box">
                    <FaSearch className="search-icon" />
                    <input
                        type="text"
                        placeholder="Search students..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {selectedResults.length > 0 && (
                    <motion.button
                        className="export-btn"
                        onClick={handleExport}
                        disabled={selectedResults.length === 0}
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                    >
                        <FaFileExport /> Export Selected ({selectedResults.length})
                    </motion.button>
                )}

                
            </div>

            <div className="results-table-container">
                <table className="results-table" style={{ minWidth: '1000px' }}>
                    <thead>
                        <tr>
                            <th>
                                <input
                                    type="checkbox"
                                    checked={selectedResults.length > 0 &&
                                        selectedResults.length === filteredResults.length}
                                    onChange={toggleSelectAll}
                                />
                            </th>
                            <th onClick={() => handleSort('user.name')}>
                                <span>
                                    Student
                                    <span className="sort-icon">
                                        {sortConfig.key === 'user.name' ? (
                                            sortConfig.direction === 'asc' ? <FaSortUp /> : <FaSortDown />
                                        ) : (
                                            <FaSort />
                                        )}
                                    </span>
                                </span>
                            </th>

                            <th onClick={() => handleSort('startedAt')}>
                                <span>
                                    Started At
                                    <span className="sort-icon">
                                        {sortConfig.key === 'startedAt' ? (
                                            sortConfig.direction === 'asc' ? <FaSortUp /> : <FaSortDown />
                                        ) : (
                                            <FaSort />
                                        )}
                                    </span>
                                </span>
                            </th>

                            <th onClick={() => handleSort('completedAt')}>
                                <span>
                                    Completed At
                                    <span className="sort-icon">
                                        {sortConfig.key === 'completedAt' ? (
                                            sortConfig.direction === 'asc' ? <FaSortUp /> : <FaSortDown />
                                        ) : (
                                            <FaSort />
                                        )}
                                    </span>
                                </span>
                            </th>

                            <th onClick={() => handleSort('duration')}>
                                <span>
                                    Duration
                                    <span className="sort-icon">
                                        {sortConfig.key === 'duration' ? (
                                            sortConfig.direction === 'asc' ? <FaSortUp /> : <FaSortDown />
                                        ) : (
                                            <FaSort />
                                        )}
                                    </span>
                                </span>
                            </th>

                            <th onClick={() => handleSort('score')}>
                                <span>
                                    Score
                                    <span className="sort-icon">
                                        {sortConfig.key === 'score' ? (
                                            sortConfig.direction === 'asc' ? <FaSortUp /> : <FaSortDown />
                                        ) : (
                                            <FaSort />
                                        )}
                                    </span>
                                </span>
                            </th>

                            <th onClick={() => handleSort('percentage')}>
                                <span>
                                    Percentage
                                    <span className="sort-icon">
                                        {sortConfig.key === 'percentage' ? (
                                            sortConfig.direction === 'asc' ? <FaSortUp /> : <FaSortDown />
                                        ) : (
                                            <FaSort />
                                        )}
                                    </span>
                                </span>
                            </th>

                            <th onClick={() => handleSort('status')}>
                                <span>
                                    Status
                                    <span className="sort-icon">
                                        {sortConfig.key === 'status' ? (
                                            sortConfig.direction === 'asc' ? <FaSortUp /> : <FaSortDown />
                                        ) : (
                                            <FaSort />
                                        )}
                                    </span>
                                </span>
                            </th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredResults.length > 0 ? (
                            filteredResults.map((result) => (
                                <tr key={result.id}>
                                    <td>
                                        <input
                                            type="checkbox"
                                            checked={selectedResults.includes(result.id)}
                                            onChange={() => toggleSelectResult(result.id)}
                                        />
                                    </td>
                                    <td>
                                        <div className="student-information">
                                            <div className="student-name">{result.user.name}</div>
                                            <div className="student-email">{result.user.email}</div>
                                        </div>
                                    </td>
                                    <td>{formatDate(result.startedAt)}</td>
                                    <td>{formatDate(result.completedAt)}</td>
                                    <td>{result.duration}</td>
                                    <td>
                                        {result.score !== null ? `${result.score}/${totalPoints}` : '-'}
                                    </td>
                                    <td>
                                        {result.percentage !== null ? `${result.percentage}%` : '-'}
                                    </td>
                                    <td>
                                        <span className={`status-badge ${result.status}`}>
                                            {result.status.replace('_', ' ')}
                                        </span>
                                    </td>
                                    <td>
                                        {result.status === 'completed' && (
                                            <div className="action-links">
                                                <span
                                                    className="view-link"
                                                    onClick={() => navigate(`/test-grader/${result.id}`)}
                                                >
                                                    Grade
                                                </span>
                                            </div>
                                        )}

                                        {result.status === 'graded' && (
                                            <div className="action-links">
                                                <span
                                                    className="grade-link"
                                                    onClick={() => navigate(`/test-grader/${result.id}`)}
                                                >
                                                    Details
                                                </span>
                                            </div>
                                        )}

                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="8" className="no-results">
                                    No results found matching your search criteria.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="summary-stats">
                <div className="stat-card">
                    <h3>Total Attempts</h3>
                    <p>{attemptsCount}</p>
                </div>
                <div className="stat-card">
                    <h3>Average Score</h3>
                    <p>{averageScore}%</p>
                </div>
                <div className="stat-card">
                    <h3>Completion Rate</h3>
                    <p>{completionRate}%</p>
                </div>
                <div className="stat-card">
                    <h3>Average Duration</h3>
                    <p>{averageDuration}</p>
                </div>
                <div className="stat-card">
                    <h3>Completed</h3>
                    <p>{completedResults.length}</p>
                </div>
                <div className="stat-card">
                    <h3>In Progress</h3>
                    <p>
                        {results.filter(r => r.status === 'in_progress').length}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default TestResultsDashboard;