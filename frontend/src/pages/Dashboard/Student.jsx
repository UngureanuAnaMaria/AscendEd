import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Chart } from 'react-chartjs-2';
import * as tf from '@tensorflow/tfjs';
import 'chart.js/auto';
import '../../styles/Student.css';
import { motion } from 'framer-motion';

const TestStatistics = () => {
    const [tests, setTests] = useState([]);
    const [selectedTest, setSelectedTest] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [aiFeedback, setAiFeedback] = useState(null);
    const [loadingAI, setLoadingAI] = useState(false);

    useEffect(() => {
        const fetchTests = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await axios.get('http://localhost:5000/api/user-tests/completed/all', {
                    headers: { Authorization: `Bearer ${token}` }
                });

                const testsWithCourseInfo = await Promise.all(
                    response.data.completedTests.map(async (test) => {
                        try {
                            const courseResponse = await axios.get(
                                `http://localhost:5000/api/tests/${test.testId}/course`,
                                { headers: { Authorization: `Bearer ${token}` } }
                            );

                            console.log("fsdfcsd");

                            let imageUrl = null;
                            if (courseResponse.data.course.image) {
                                const uint8Array = new Uint8Array(courseResponse.data.course.image.data);
                                const blob = new Blob([uint8Array], { type: "image/png" });
                                imageUrl = URL.createObjectURL(blob);
                            }

                            console.log("Fetched course info:", courseResponse.data);

                            console.log(courseResponse.data.totalPoints);

                            return {
                                ...test,
                                courseName: courseResponse.data.course.title,
                                courseImage: imageUrl,
                                totalPoints: courseResponse.data.totalPoints || 0,
                            };
                        } catch (error) {
                            console.error("Error fetching course info:", error);
                            return {
                                ...test,
                                courseName: "Unknown Course",
                                courseImage: null
                            };
                        }
                    })
                );

                setTests(testsWithCourseInfo);

                console.log("Fetched tests with course info:", testsWithCourseInfo);
                setSelectedTest(testsWithCourseInfo.length > 0 ? testsWithCourseInfo[0].testId : null);
                setLoading(false);
            } catch (err) {
                setError(err.response?.data?.message || 'Error fetching tests');
                setLoading(false);
            }
        };

        fetchTests();
    }, []);

    const groupedTests = tests.reduce((acc, test) => {
        if (!acc[test.testId]) {
            acc[test.testId] = {
                title: test.title,
                attempts: []
            };
        }
        acc[test.testId].attempts.push(test);
        return acc;
    }, {});

    const getAiFeedback = async (userTestId) => {
        const apiKey = process.env.REACT_APP_OPENAI_API_KEY;
        setLoadingAI(true);

        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(`http://localhost:5000/api/user-tests/${userTestId}/submission`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            const userAnswers = response.data?.userTest?.UserAnswers || [];
            const weakAreas = userAnswers
                .filter(ua => {
                    const pointsAwarded = ua.pointsAwarded || 0;
                    const questionPoints = ua.Question?.points || 1;
                    // Only include incorrect or partially correct answers (score < 80%)
                    return !ua.isCorrect || (pointsAwarded < (questionPoints * 0.8));
                })
                .map(ua => ({
                    topic: ua.Question?.topic || "general",
                    question: ua.Question?.text || "Unknown question",
                    difficulty: ua.Question?.difficulty || "medium",
                    points: `${ua.pointsAwarded || 0}/${ua.Question?.points || 1}`
                }));

            if (weakAreas.length > 0) {
                const prompt = `The student struggled with these topics:
            
            ${weakAreas.map(area =>
                    `- ${area.topic} (${area.difficulty}): ${area.question} (score: ${area.points})`
                ).join('\n')}

            Requirements:
            1. Learning resources (3 per topic) in strict JSON format:
               {
                 "resources": [
                   {
                     "topic": "topic name",
                     "links": [
                       {
                         "url": "https://...",
                         "title": "Resource title",
                         "type": "video/article/exercise"
                       }
                     ]
                   }
                 ]
               }
            2. General study tips (max 5 bullet points) under "studyTips" key`;

                const aiResponse = await axios.post(
                    'https://api.openai.com/v1/chat/completions',
                    {
                        model: "gpt-4-turbo",
                        messages: [
                            {
                                role: "system",
                                content: "Return ONLY structured JSON with resources and tips. No additional text."
                            },
                            {
                                role: "user",
                                content: prompt
                            }
                        ],
                        temperature: 0.3,
                        response_format: { type: "json_object" }
                    },
                    {
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${apiKey}`
                        }
                    }
                );

                const result = JSON.parse(aiResponse.data.choices[0].message.content);
                setAiFeedback({
                    resources: result.resources || [],
                    studyTips: result.studyTips || []
                });

            } else {
                setAiFeedback({
                    resources: [],
                    studyTips: ["Great job! No significant weak areas identified."]
                });
            }
        } catch (err) {
            console.error("AI error:", err);
            setAiFeedback({
                resources: [],
                studyTips: ["Error generating feedback. Please try again later."]
            });
        }
        setLoadingAI(false);
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loading-spinner">
                    <div className="spinner"></div>
                    <p>Loading...</p>
                </div>
            </div>
        );
    }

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
        <div className="student-dashboard">
            <TestSummaryCards
                tests={tests}
            />
            {tests.length > 0 && (
                <div className="dashboard-container">
                    <div className="test-navigation">
                        <h3>My Quizes</h3>
                        {Object.entries(groupedTests).map(([testId, testData]) => (
                            <motion.button
                                key={testId}
                                onClick={() => { setSelectedTest(testId); setAiFeedback(null); }}
                                className={`test-button ${selectedTest === testId ? 'active' : ''}`}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                            >
                                {testData.title} <span>({testData.attempts.length} attempts)</span>
                            </motion.button>
                        ))}
                    </div>


                    <div className="test-content">
                        {selectedTest ? (
                            <TestProgress
                                testData={groupedTests[selectedTest]}
                                onRequestFeedback={getAiFeedback}
                                aiFeedback={aiFeedback}
                                loadingAI={loadingAI}
                            />
                        ) : (
                            <div className="no-selection">Select a quiz to view progress</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};


const TestSummaryCards = ({ tests }) => {
    const navigate = useNavigate();
    return (
        <div className="test-summary-container">
            <h3>My Completed Quizzes</h3>
            {tests.length === 0 ? (
                <div className="no-tests-message">
                    <p>No completed quizzes found.</p>
                    <p>Take a quiz to see your progress!</p>
                </div>
            ) : (
                <div className="test-summary-scroll">
                    {tests.map((test, index) => (
                        <div
                            key={index}
                            className="test-summary-card"
                            onClick={() => navigate(`/test-details/${test.id}`)}
                        >
                            <div className="test-summary-image">
                                {test.courseImage ? (
                                    <img src={test.courseImage} alt={test.courseName} />
                                ) : (
                                    <div className="test-summary-image-placeholder">
                                        {test.courseName?.charAt(0) || 'T'}
                                    </div>
                                )}
                            </div>
                            <div className="test-summary-content">
                                <div className="test-summary-header">
                                    <h4>{test.title}</h4>
                                    <p className="test-summary-course">{test.courseName || 'General Test'}</p>
                                </div>
                                <div className="test-summary-score">
                                    <strong>{test.score}/{test.totalPoints}</strong>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const TestProgress = ({ testData, onRequestFeedback, aiFeedback, loadingAI }) => {
    const { attempts } = testData;
    const latestAttempt = attempts.length > 0 ? attempts[attempts.length - 1] : null;
    const [loadingML, setLoadingML] = useState(false);
    const [mlAnalysis, setMlAnalysis] = useState(null);

    const analyzeTrend = (scores) => {
        if (scores.length < 2) return { trend: 'stable', strength: 0 };

        // Calculate linear regression coefficients
        const n = scores.length;
        const sumX = scores.reduce((sum, _, index) => sum + index, 0);
        const sumY = scores.reduce((sum, score) => sum + score, 0);
        const sumXY = scores.reduce((sum, score, index) => sum + index * score, 0);
        const sumXX = scores.reduce((sum, _, index) => sum + index * index, 0);

        // Slope (m) of the regression line x-index, y-score
        const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);

        // Strength based on slope magnitude (normalized to 0-1 scale)
        const strength = Math.min(1, Math.abs(slope) * 10); // Amplify small slopes

        // Dynamic threshold based on attempt count
        const dynamicThreshold = 0.1 * (1 + (n - 2) * 0.2); // More attempts = higher threshold

        // Determine trend
        if (strength < dynamicThreshold) {
            return { trend: 'stable', strength };
        }

        return {
            trend: slope > 0 ? 'improving' : 'declining',
            strength: Math.round(strength * 100) / 100
        };
    };

    const analyzePerformance = async () => {
        setLoadingML(true);
        try {
            const validAttempts = attempts.filter(a => typeof a.score === 'number');
            const scores = validAttempts.map(a => a.score);

            // Basic trend analysis
            const { trend, strength } = analyzeTrend(scores);

            // Simple prediction (average of last 2 scores if <5 attempts)
            let predictedScore = null;
            if (scores.length >= 2) {
                if (scores.length < 5) {
                    predictedScore = scores.slice(-2).reduce((a, b) => a + b, 0) / 2;
                } else {
                    // Use linear regression for >=5 attempts
                    const lastScore = scores[scores.length - 1];
                    const avgImprovement = (lastScore - scores[0]) / (scores.length - 1);
                    predictedScore = lastScore + avgImprovement;
                }
                predictedScore = Math.max(0, Math.min(100, Math.round(predictedScore)));
            }

            setMlAnalysis({
                trend,
                strength,
                predictedScore,
                confidence: Math.min(100, Math.round(strength * 100))
            });
        } catch (err) {
            console.error("Analysis error:", err);
            setMlAnalysis({
                trend: 'stable',
                strength: 0,
                predictedScore: null,
                error: "Analysis failed"
            });
        } finally {
            setLoadingML(false);
        }
    };

    useEffect(() => {
        analyzePerformance();
    }, [attempts]);

    const chartData = {
        labels: attempts.map((_, index) => `Attempt ${index + 1}`),
        datasets: [{
            label: 'Score',
            data: attempts.map(test => test.score),
            backgroundColor: 'rgba(61, 119, 181, 0.2)',
            borderColor: 'rgba(61, 119, 181, 1)',
            borderWidth: 2,
            tension: 0.1,
            pointBackgroundColor: 'rgba(61, 119, 181, 1)',
            pointRadius: 4,
            pointHoverRadius: 6
        }]
    };

    return (
        <div className="test-progress-container">
            <h2>Progress for {testData.title}</h2>

            <div className="chart-container">
                <Chart
                    type='line'
                    data={chartData}
                    options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: {
                                position: 'top',
                            },
                            tooltip: {
                                mode: 'index',
                                intersect: false,
                            }
                        },
                        scales: {
                            y: {
                                beginAtZero: true,
                                title: { display: true, text: 'Score' }
                            }
                        }
                    }}
                />
            </div>

            <div className="stats-grid">
                <div className="attempt-history">
                    <h3>Attempt History</h3>
                    <table>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Status</th>
                                <th>Score</th>
                            </tr>
                        </thead>
                        <tbody>
                            {attempts.map((attempt, index) => (
                                <tr key={index}>
                                    <td>{new Date(attempt.completedAt).toLocaleDateString()}</td>
                                    <td>{attempt.status}</td>
                                    <td>{attempt.score}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="performance-analysis">
                    <h3>Performance Analysis</h3>
                    {loadingML ? (
                        <div className="loading">Analyzing...</div>
                    ) : mlAnalysis ? (
                        <div className="analysis-results">
                            <div className="analysis-item">
                                <span>Trend:</span>
                                <span
                                    className={`trend-${mlAnalysis.trend}`}
                                    title={`Confidence: ${mlAnalysis.confidence}%`}
                                >
                                    {mlAnalysis.trend === 'improving' ? '↑ Improving' :
                                        mlAnalysis.trend === 'declining' ? '↓ Declining' : '→ Stable'}
                                    {mlAnalysis.strength > 0.3 && (
                                        <span className="trend-strength">
                                            ({mlAnalysis.confidence}%)
                                        </span>
                                    )}
                                </span>
                            </div>
                            {mlAnalysis.predictedScore && (
                                <div className="analysis-item">
                                    <span>Next predicted score:</span>
                                    <span>{mlAnalysis.predictedScore}</span>
                                </div>
                            )}
                            {mlAnalysis.error && (
                                <div className="analysis-error">
                                    <small>{mlAnalysis.error}</small>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div>At least 2 attempts needed for analysis</div>
                    )}
                </div>
            </div>

            <div className="feedback-section">
                <h3>Personalized Feedback</h3>
                <button
                    onClick={() => onRequestFeedback(latestAttempt.id)}
                    disabled={loadingAI || !latestAttempt}
                    className="feedback-button"
                >
                    {loadingAI ? 'Generating...' : 'Get AI Recommendations'}
                </button>

                {aiFeedback && (
                    <div className="feedback-content">
                        {aiFeedback.resources?.length > 0 && (
                            <div className="resources-section">
                                <h4>Recommended Resources</h4>
                                <div className="resources-grid">
                                    {aiFeedback.resources.map((topicGroup, index) => (
                                        <div key={index} className="resource-group">
                                            <h5>{topicGroup.topic}</h5>
                                            <ul>
                                                {topicGroup.links.map((link, i) => (
                                                    <li key={i}>
                                                        <a href={link.url} target="_blank" rel="noopener noreferrer">
                                                            <span className={`resource-icon ${link.type}`}>
                                                                {link.type === 'video' ? '▶' :
                                                                    link.type === 'article' ? '📄' : '🔢'}
                                                            </span>
                                                            <div className="resource">
                                                                <span className="resource-title">{link.title}</span>
                                                                <span className="resource-url">{link.url.replace(/^https?:\/\//, '')}</span>
                                                            </div>
                                                        </a>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {aiFeedback.studyTips?.length > 0 && (
                            <div className="study-tips-section">
                                <h4>Study Tips</h4>
                                <ul>
                                    {aiFeedback.studyTips.map((tip, i) => (
                                        <li key={i}>{tip}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default TestStatistics;