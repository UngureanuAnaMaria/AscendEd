import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { FaClock, FaCheckCircle, FaTimesCircle, FaSave, FaExclamationTriangle } from 'react-icons/fa';
import '../../styles/Course.css';
import '../../styles/TakeTest.css';
import '../../styles/CreateTest.css';

const TakeTest = () => {
    const { testId } = useParams();
    const navigate = useNavigate();
    const [userTestId, setUserTestId] = useState(null);
    const [test, setTest] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState({});
    const [timeLeft, setTimeLeft] = useState(0);
    const [isSubmitted, setIsSubmitted] = useState(false);

    const [score, setScore] = useState(0);
    const [detailedResults, setDetailedResults] = useState([]);
    const [status, setStatus] = useState('');
    const [maxScore, setMaxScore] = useState(0);
    const [requiresManualGrading, setRequiresManualGrading] = useState(false);

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [lastSaved, setLastSaved] = useState(null);
    const [showConfirmation, setShowConfirmation] = useState(false);

    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [resultsMessage, setResultsMessage] = useState('');

    const errorRef = useRef(null);
    const headerRef = useRef(null);
    const [isHeaderVisible, setIsHeaderVisible] = useState(true);
    const floatingTimerRef = useRef(null);

    useEffect(() => {
        const handleScroll = () => {
            if (headerRef.current) {
                const rect = headerRef.current.getBoundingClientRect();
                setIsHeaderVisible(rect.top >= 0 && rect.bottom <= window.innerHeight);
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);


    const scrollToError = () => {
        setTimeout(() => {
            errorRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest'
            });
        }, 100);
    };

    const scrollToHeader = () => {
        setTimeout(() => {
            headerRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest'
            });
        }, 100);
    };


    useEffect(() => {
        const fetchData = async () => {
            try {
                const token = localStorage.getItem('token');

                const response = await axios.get(`http://localhost:5000/api/tests/${testId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                const testData = response.data;
                setTest(testData);
                setQuestions(testData.Questions || []);
                setTimeLeft(testData.duration * 60);

                const progressResponse = await axios.get(`http://localhost:5000/api/tests/${testId}/progress`, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                if (progressResponse.data.inProgress) {
                    setAnswers(progressResponse.data.answers || {});
                    setTimeLeft(progressResponse.data.timeLeft || testData.duration * 60);
                    setLastSaved(new Date(progressResponse.data.lastSaved));
                } else {
                    const initialAnswers = {};
                    testData.Questions?.forEach((q, qIndex) => {
                        initialAnswers[qIndex] = q.type === 'text' ? '' : [];
                    });
                    setAnswers(initialAnswers);
                }

                setError('');
                // setMessage(response.data.message || 'Test loaded successfully!');
            } catch (err) {
                setError(err.response?.data?.error || 'Failed to load quiz');
                setMessage('');
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [testId]);

    useEffect(() => {
        if (timeLeft <= 0 || !test || isSubmitted) return;

        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    handleSubmit(true); // Auto-submit when time runs out
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [timeLeft, test, isSubmitted]);

    const saveProgress = useCallback(async () => {
        if (isSubmitted || !test) return;
        // !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
        try {
            setIsSaving(true);
            const token = localStorage.getItem('token');

            console.log('Saving progress...');
            const response = await axios.post(
                `http://localhost:5000/api/tests/${testId}/save-progress`,
                {
                    answers,
                    timeLeft
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            setUserTestId(response.data.userTestId);
            console.log(userTestId);
            setLastSaved(new Date());
        } catch (err) {
            console.error('Auto-save failed:', err);
        } finally {
            setIsSaving(false);
        }
    }, [answers, timeLeft, testId, isSubmitted, test, userTestId]);

    useEffect(() => {
        if (isSubmitted || !test) return;

        const autosave = setInterval(saveProgress, 1000);
        return () => clearInterval(autosave);
    }, [saveProgress, isSubmitted, test]);

    const handleAnswerChange = (questionIndex, answerIndex, value) => {
        setAnswers(prev => {
            const newAnswers = { ...prev };
            const question = questions[questionIndex];

            if (!question) return prev;

            if (question.type === 'text') {
                newAnswers[questionIndex] = value;
            } else if (question.type === 'single' || question.type === 'truefalse') {
                newAnswers[questionIndex] = [answerIndex];
            } else if (question.type === 'multiple') {
                const currentAnswers = newAnswers[questionIndex] || [];
                // !!!!!
                newAnswers[questionIndex] = currentAnswers.includes(answerIndex)
                    ? currentAnswers.filter(a => a !== answerIndex)
                    : [...currentAnswers, answerIndex];
            }

            return newAnswers;
        });
    };

    const handleSubmit = async (isAutoSubmit = false) => {
        if (isSubmitted) return;

        if (!isAutoSubmit && !showConfirmation) {
            setShowConfirmation(true);
            return;
        }

        try {
            const token = localStorage.getItem('token');

            const formattedAnswers = questions.map((q, qIndex) => {
                const answer = answers[qIndex];
                return {
                    questionId: q.id,
                    textAnswer: q.type === 'text' ? (answer || '') : null,
                    selectedAnswers: q.type !== 'text'
                        ? (Array.isArray(answer) ? answer : [answer])
                        : null
                };
            });

            const response = await axios.post(
                `http://localhost:5000/api/tests/${testId}/submit`,
                { answers: formattedAnswers },
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            setMessage('Quiz submitted successfully!');
            setResultsMessage(isAutoSubmit ? 'Quiz automatically submitted due to time expiration!' : '');
            scrollToHeader();
            setScore(response.data.score);
            setDetailedResults(response.data.detailedResults);
            setStatus(response.data.status);
            setMaxScore(response.data.maxScore);
            setRequiresManualGrading(response.data.requiresManualGrading);

            console.log('Submission response:', requiresManualGrading);
            setError('');
            setIsSubmitted(true);
            setShowConfirmation(false);
        } catch (err) {
            console.error('Submit error:', err);
            setError(err.response?.data?.error || 'Failed to submit quiz');
            setMessage('');
            scrollToError();
            setIsSubmitted(false);
        }
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    const createConfetti = () => {
        const colors = ['#3D77B5', '#38a169', '#e53e3e', '#d69e2e', '#805ad5'];

        for (let i = 0; i < 50; i++) {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = `${Math.random() * 100}%`;
            confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.animationDelay = `${Math.random() * 0.5}s`;
            confetti.style.width = `${Math.random() * 8 + 4}px`;
            confetti.style.height = confetti.style.width;

            const container = document.querySelector('.score-display');
            if (container) {
                container.appendChild(confetti);

                setTimeout(() => {
                    confetti.remove();
                }, 3000);
            }
        }
    };

    if (isLoading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading quiz...</p>
            </div>
        );
    }

    if (error && !test) {
        return (
            <div className="error-container">
                <p>{error}</p>
                <button onClick={() => navigate(`/courses`)}>Back to Courses</button>
            </div>
        );
    }

    if (!test) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Preparing quiz...</p>
            </div>
        );
    }

    return (
        <div className="test-container">
            <motion.div
                className="test-header"
                ref={headerRef}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <h1>{test.title}</h1>

                <motion.div
                    className={`timer ${timeLeft < 60 ? 'time-warning' : ''}`}
                    whileHover={{ scale: 1.05 }}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <FaClock /> Time remaining: {formatTime(timeLeft)}
                </motion.div>

                {lastSaved && !isSaving && !isSubmitted && (
                    <motion.div
                        className="save-status"
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 }}
                    >
                        Last saved: {lastSaved.toLocaleTimeString()}
                    </motion.div>
                )}
            </motion.div>

            {error && (
                <motion.div
                    ref={errorRef}
                    className="error-message"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                >
                    <FaExclamationTriangle /> {error}
                </motion.div>
            )}

            {/* {message && (
                <motion.div
                    ref={messageRef}
                    className="success-message"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                >
                    <FaCheckCircle /> {message}
                </motion.div>
            )} */}

            {!isSubmitted ? (
                <div className="questions-container">
                    {questions.map((question, qIndex) => (
                        <div
                            key={question.id}
                            className="question-card"
                            id={`question-${qIndex}`}
                        >
                            <div className="question-header">
                                <div className="question-points">
                                    <span>{question.points} pts</span>
                                </div>
                                <h3>{question.text}</h3>
                            </div>

                            {question.type === 'text' ? (
                                <div className="text-answer">
                                    <textarea
                                        value={answers[qIndex] || ''}
                                        onChange={(e) => handleAnswerChange(qIndex, null, e.target.value)}
                                        placeholder="Type your answer here..."
                                        rows={4}
                                    />
                                </div>
                            ) : question.type === 'truefalse' ? (
                                <div className="truefalse-answers">
                                    <label className="tf-option">
                                        <input
                                            type="radio"
                                            name={`q${qIndex}`}
                                            checked={answers[qIndex] && answers[qIndex][0] === 0}
                                            onChange={() => handleAnswerChange(qIndex, 0)}
                                        />
                                        <span>True</span>
                                    </label>
                                    <label className="tf-option">
                                        <input
                                            type="radio"
                                            name={`q${qIndex}`}
                                            checked={answers[qIndex] && answers[qIndex][0] === 1}
                                            onChange={() => handleAnswerChange(qIndex, 1)}
                                        />
                                        <span>False</span>
                                    </label>
                                </div>
                            ) : (
                                <div className="answer-options">
                                    {question.Answers ?
                                        question.Answers.map((answer, aIndex) => (
                                            <label key={answer.id} className="answer-option">
                                                <input
                                                    type={question.type === 'single' ? 'radio' : 'checkbox'}
                                                    name={`q${qIndex}`}
                                                    checked={answers[qIndex]?.includes(aIndex) || false} // daca include indexul atunci checked "checkbox"
                                                    onChange={() => handleAnswerChange(qIndex, aIndex)}
                                                />
                                                <span>{answer.text || `Answer ${aIndex + 1}`}</span>
                                            </label>
                                        ))
                                        :
                                        <p>No answers available for this question</p>
                                    }
                                </div>
                            )}
                        </div>
                    ))}

                    <div className="test-actions">
                        <motion.button
                            onClick={() => handleSubmit()}
                            className="register-btn"
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.98 }}
                            disabled={isSubmitted}
                        >
                            {isSubmitted ? 'Submitting...' : 'Submit Quiz'}
                        </motion.button>
                    </div>
                </div>
            ) : (
                <div className="results-container">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                    >
                        {resultsMessage !== '' && (
                            <div className="results-message">
                                {resultsMessage}
                            </div>
                        )}

                        <h2>Quiz <span>{status}</span></h2>

                        <div
                            className={`score-display ${score / maxScore >= 0.75 ? 'high-score' : ''}`}
                            ref={(el) => {
                                if (el && score / maxScore >= 0.75) {
                                    createConfetti();
                                }
                            }}
                        >
                            Your score: <span>{score.toFixed(1)}</span> out of <span>{maxScore}</span>
                            <span className="score-percentage">
                                ({(score / maxScore * 100).toFixed(1)}%)
                            </span>

                            <div className="score-progress">
                                <div
                                    className={`score-progress-fill ${score / maxScore >= 0.75 ? 'high-score' : ''}`}
                                    style={{ width: `${Math.min(100, (score / maxScore * 100))}%` }}
                                />
                            </div>

                            {score / maxScore >= 0.75 && (
                                <div className="celebration-message">
                                    Great job!
                                </div>
                            )}
                        </div>

                        <div className="answers-review">
                            {detailedResults.map((result, qIndex) => (
                                <div
                                    key={result.questionId}
                                    className={`question-review ${result.isPartial === true ? 'partial' :
                                        result.isCorrect === true ? 'correct' :
                                            result.isCorrect === false ? 'incorrect' : ''
                                        }`}
                                >
                                    <h4>
                                        Question {qIndex + 1}: {result.questionText}
                                        {result.isPartial === true && (
                                            <FaCheckCircle className="icon partial-icon" />
                                        )}
                                        {result.isCorrect === true && (
                                            <FaCheckCircle className="icon correct-icon" />
                                        )}
                                        {result.isCorrect === false && result.isPartial !== true && (
                                            <FaTimesCircle className="icon incorrect-icon" />
                                        )}

                                        <span className="points-awarded">
                                            ({result.pointsAwarded.toFixed(1)}/{result.points} points)
                                        </span>
                                    </h4>

                                    {result.questionType !== 'text' && result.correctAnswers && (
                                        <div className="correct-answers">
                                            Correct answer: {
                                                result.correctAnswers.length > 0 ?
                                                    result.correctAnswers.map(i =>
                                                        questions[qIndex].Answers[i]?.text || `Answer ${i + 1}`
                                                    ).join(', ')
                                                    : '(No correct answers defined)'
                                            }
                                        </div>
                                    )}

                                    <div className="user-answer">
                                        Your answer: {' '}
                                        {result.questionType === 'text' ? (
                                            <>
                                                <em>{result.userAnswer || '(No answer)'}</em>
                                                {result.questionType === 'text' && result.userAnswer && (
                                                    <div className="teacher-grading-notice">
                                                        (Teacher will grade this answer)
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            result.userAnswer?.length > 0 ? (
                                                result.userAnswer.map(i =>
                                                    questions[qIndex].Answers[i]?.text || `Answer ${i + 1}`
                                                ).join(', ')
                                            ) : '(No answer)'
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <motion.button
                            onClick={() => navigate('/course/' + test.courseId)}
                            className="back-btn"
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.98 }}
                        >
                            Back to Course
                        </motion.button>
                    </motion.div>
                </div>
            )}

            {showConfirmation && (
                <motion.div
                    className="confirmation-dialog"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                >
                    <div className="confirmation-content">
                        <h3>Are you sure you want to submit the quiz?</h3>
                        <p>You won't be able to make changes after submission.</p>
                        <div className="confirmation-buttons">
                            <motion.button
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setShowConfirmation(false)}
                                className="cancel-btn"
                            >
                                Cancel
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => {
                                    setShowConfirmation(false);
                                    handleSubmit();
                                }}
                                className="confirmation-btn"
                            >
                                Yes, Submit
                            </motion.button>
                        </div>
                    </div>
                </motion.div>
            )}

            {!isHeaderVisible && !isSubmitted && (
                <motion.div
                    ref={floatingTimerRef}
                    className={`floating-timer ${timeLeft < 60 ? 'time-warning' : ''}`}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.3 }}
                    onClick={() => {
                        window.scrollTo({
                            top: 0,
                            behavior: 'smooth'
                        });
                    }}
                >
                    <div className="floating-timer-icon">
                        <FaClock />
                    </div>
                    <div className="floating-timer-text">
                        {formatTime(timeLeft)}
                    </div>
                </motion.div>
            )}

        </div>
    );
};

export default TakeTest;