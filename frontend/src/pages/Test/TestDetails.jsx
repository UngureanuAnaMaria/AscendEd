import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { FaCheck, FaTimes, FaClock, FaSpinner, FaArrowLeft } from 'react-icons/fa';
import '../../styles/TestGrader.css';
import '../../styles/TestDetails.css';


const TestDetails = () => {
    const { userTestId } = useParams();
    const navigate = useNavigate();
    const [test, setTest] = useState(null);
    const [results, setResults] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showFullAnswer, setShowFullAnswer] = useState(null);

    const openFullAnswer = (questionId) => {
        setShowFullAnswer(questionId);
    };

    const closeFullAnswer = () => {
        setShowFullAnswer(null);
    };

    useEffect(() => {
        if (showFullAnswer !== null) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }

        return () => {
            document.body.style.overflow = '';
        };
    }, [showFullAnswer]);

    useEffect(() => {
        const fetchResults = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await axios.get(`http://localhost:5000/api/user-tests/${userTestId}/results`, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                console.log("Fetched test results:", response.data);

                setTest(response.data.test);
                setResults(response.data.results);
            } catch (err) {
                setError(err.response?.data?.message || 'Failed to load quiz details');
            } finally {
                setLoading(false);
            }
        };

        fetchResults();
    }, [userTestId]);

    const getAnswerStatus = (question, userAnswer) => {
        if (!userAnswer) return 'no-answer';
        if (question.type === 'text') return null;

        const selected = userAnswer.selectedAnswers || [];
        const correct = question.Answers.filter(a => a.isCorrect).map(a => a.order);

        if (selected.length === 0) return 'no-answer';
        const allCorrect = selected.every(ans => correct.includes(ans));
        const complete = correct.every(ans => selected.includes(ans));

        if (allCorrect && complete) return 'correct';
        if (allCorrect && !complete) return 'partial';
        return 'incorrect';
    };

    const renderAnswerOptions = (question, answerIds) => {
        return answerIds.map(i => (
            <li key={`${question.id}-${i}`}>
                {question.Answers[i]?.text || `Option ${i + 1}`}
            </li>
        ));
    };

    const renderAnswerReview = () => {
        return test.Questions.map((question, qIndex) => {
            const userAnswer = results.answers.find(a => a.questionId === question.id);
            const answerStatus = getAnswerStatus(question, userAnswer);
            const correctAnswers = question.Answers.filter(a => a.isCorrect).map(a => a.order);
            const pointsAwarded = userAnswer?.pointsAwarded ?? 0;

            return (
                <div key={question.id} className={`question-grade ${question.type === 'text' ? 'text-question' : ''}`}>
                    <div className="question-header">
                        <div className='question-title-flex'>
                            <span className="question-title">
                                Question {qIndex + 1}
                                <span className="q-points">
                                    ({question.points} {question.points === 1 ? 'point' : 'points'})
                                </span>
                            </span>
                            {answerStatus && (
                                <span className="question-status">
                                    {answerStatus === 'correct' && <span className="correct-answer-student"><FaCheck /> Correct</span>}
                                    {answerStatus === 'incorrect' && <span className="incorrect-answer"><FaTimes /> Incorrect</span>}
                                    {answerStatus === 'partial' && <span className="partial-answer"><FaCheck /> Partial</span>}
                                    {answerStatus === 'no-answer' && <span className="no-answer">No answer</span>}
                                </span>
                            )}
                        </div>
                        <p>{question.text}</p>
                    </div>

                    {question.type !== 'text' && (
                        <div className="answers-review">
                            {userAnswer?.selectedAnswers?.length > 0 && (
                                <div className={`student-answer ${answerStatus}`}>
                                    <h4>Your answer:</h4>
                                    <ul>
                                        {renderAnswerOptions(question, userAnswer.selectedAnswers)}
                                    </ul>
                                </div>
                            )}

                            <div className="correct-answer">
                                <h4>Correct answer:</h4>
                                <ul>
                                    {renderAnswerOptions(question, correctAnswers)}
                                </ul>
                            </div>
                        </div>
                    )}

                    {question.type === 'text' && (
                        <div className="text-answer-review">
                            <div className="student-text-answer">
                                {userAnswer?.textAnswer ? (
                                    <div className="text-answer-content">
                                        <h4>Your answer:</h4>
                                        <div
                                            className="text-answer-text truncated"
                                            dangerouslySetInnerHTML={{
                                                __html: userAnswer.textAnswer.replace(/\n/g, "<br />")
                                            }}
                                        />
                                        {(userAnswer.textAnswer.split('\n').length > 3 ||
                                            userAnswer.textAnswer.length > 150) && (
                                                <button
                                                    className="see-more-btn"
                                                    onClick={() => openFullAnswer(question.id)}
                                                >
                                                    Show More
                                                </button>
                                            )}
                                    </div>
                                ) : (
                                    <h4>No answer provided</h4>
                                )}
                            </div>

                            {showFullAnswer === question.id && (
                                <motion.div
                                    className="description-overlay"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    onClick={closeFullAnswer}
                                >
                                    <motion.div
                                        className="description-popup"
                                        initial={{ scale: 0.9, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        exit={{ scale: 0.9, opacity: 0 }}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <h3>Your Answer</h3>
                                        <div
                                            className="popup-description-content"
                                            dangerouslySetInnerHTML={{
                                                __html: userAnswer.textAnswer.replace(/\n/g, "<br />")
                                            }}
                                        />
                                        <motion.button
                                            className="close-description-btn"
                                            onClick={closeFullAnswer}
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                        >
                                            Close
                                        </motion.button>
                                    </motion.div>
                                </motion.div>
                            )}

                            {userAnswer?.teacherComment && (
                                <div className="teacher-comment-box">
                                    <p>{userAnswer.teacherComment}</p>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="points-display-box">
                        <span className="points-label">Points Awarded</span>
                        <span className="points-value">
                            <span className="points-awarded">{pointsAwarded.toFixed(1)}</span>
                            <span className="points-separator">/</span>
                            <span className="points-total">{question.points}</span>
                        </span>
                    </div>
                </div>
            );
        });
    };

    if (loading) {
        return (
            <div className="loading-container">
                <FaSpinner className="spin-icon" />
                <p>Loading your quiz details...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="error-container">
                <p className="error-message">{error}</p>
                <button onClick={() => navigate('/dashboard')} className="btn back-btn">
                    <FaArrowLeft /> Back to Dashboard
                </button>
            </div>
        );
    }

    return (
        <div className="test-container" style={{ maxWidth: '1000px' }}>
            <div className="grading-flex">
                <div className="grading-header">
                    <h1>Quiz Results: {test.title}</h1>
                    <div className="student-info">
                        {results.completedAt && <p>Completed on: {new Date(results.completedAt).toLocaleString()}</p>}
                        {results.status === 'graded' && (
                            <div className="graded-status-badge">Your score has been graded</div>
                        )}
                        {results.status === 'completed' && (
                            <div className="completed-status-badge">
                                <FaClock /> Quiz submitted - awaiting grading
                            </div>
                        )}
                    </div>
                </div>
                <div className="score-summary">
                    <div className="score-card">
                        <h3>Total Score</h3>
                        <div className="score-display">
                            {results.score ?? 0} / {test.totalPoints}
                        </div>
                        <div className="score-percentage">
                            {test.totalPoints > 0 ? Math.round((results.score / test.totalPoints) * 100) : 0}%
                        </div>
                    </div>
                </div>
            </div>

            <div className="questions-list">
                {results.feedback && (
                    <div className="overall-comment">
                        <h3>Teacher's Overall Feedback:</h3>
                        <div className="overall-feedback-box">
                            <p>{results.feedback}</p>
                        </div>
                    </div>
                )}

                {renderAnswerReview()}

                <motion.button
                    onClick={() => navigate('/dashboard')}
                    className="return-to-list-btn"
                    style={{
                        marginLeft: 'auto',
                        marginRight: 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}>
                    <FaArrowLeft /> Back to Dashboard
                </motion.button>
            </div>
        </div>
    );
};

export default TestDetails;
