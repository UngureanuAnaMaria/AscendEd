import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { FaCheck, FaTimes, FaEdit, FaSave, FaArrowLeft, FaInfoCircle } from 'react-icons/fa';
import '../../styles/Course.css';
import '../../styles/TestGrader.css';

const TestGrader = () => {
    const { userTestId } = useParams();
    const navigate = useNavigate();
    const [test, setTest] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [editingComments, setEditingComments] = useState({});
    const [tempComments, setTempComments] = useState({});
    const [overallComment, setOverallComment] = useState('');
    const [saving, setSaving] = useState(false);
    const [status, setStatus] = useState('completed');

    const [expandedAnswers, setExpandedAnswers] = useState({});
    const [showFullAnswer, setShowFullAnswer] = useState(null);

    const toggleAnswerExpansion = (questionId) => {
        setExpandedAnswers(prev => ({
            ...prev,
            [questionId]: !prev[questionId]
        }));
    };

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


    const errorRef = useRef(null);

    const scrollToError = () => {
        setTimeout(() => {
            errorRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest'
            });
        }, 100);
    };


    useEffect(() => {
        const fetchTestSubmission = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await axios.get(
                    `http://localhost:5000/api/user-tests/${userTestId}/submission`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );

                console.log('API response:', response.data);

                const formattedData = formatSubmissionData(response.data);
                setStatus(response.data.userTest.status);
                setOverallComment(response.data.userTest.feedback || '');
                setTest(formattedData);
            } catch (err) {
                setError(err.response?.data?.message || 'Failed to load quiz submission');
            } finally {
                setLoading(false);
            }
        };

        fetchTestSubmission();
    }, [userTestId]);

    const formatSubmissionData = (apiData) => {
        return {
            id: apiData.userTest.id,
            title: apiData.userTest.Test.title,
            student: apiData.userTest.User.name,
            submittedAt: apiData.userTest.completedAt,
            questions: apiData.userTest.Test.Questions.map(question => {
                const userAnswer = apiData.userTest.UserAnswers.find(a => a.questionId === question.id);

                if (question.type === 'text') {
                    return {
                        id: question.id,
                        text: question.text,
                        type: question.type,
                        points: question.points,
                        studentAnswer: userAnswer?.textAnswer || '',
                        correctAnswer: [],
                        answers: [],
                        teacherComment: userAnswer?.teacherComment || '',
                        awardedPoints: userAnswer?.pointsAwarded || null
                    };
                }

                let studentAnswer = [];
                if (userAnswer?.selectedAnswers) {
                    try {
                        studentAnswer = JSON.parse(userAnswer.selectedAnswers);
                        if (!Array.isArray(studentAnswer)) {
                            studentAnswer = [studentAnswer];
                        }
                    } catch (e) {
                        studentAnswer = [];
                    }
                }

                return {
                    id: question.id,
                    text: question.text,
                    type: question.type,
                    points: question.points,
                    studentAnswer: studentAnswer,
                    correctAnswer: question.Answers
                        .filter(a => a.isCorrect)
                        .map(a => a.order),
                    answers: question.Answers.map(a => ({
                        id: a.order,
                        text: a.text
                    })),
                    teacherComment: userAnswer?.teacherComment || '',
                    awardedPoints: userAnswer?.pointsAwarded || null
                };
            })
        };
    };

    const calculateTotalScore = () => {
        if (!test) return 0;

        return test.questions.reduce((sum, q) => {
            if (q.type === 'text') {
                return sum + (typeof q.awardedPoints === 'number' ? q.awardedPoints : 0);
            }

            const studentAnswers = Array.isArray(q.studentAnswer) ? q.studentAnswer : [];
            const correctAnswers = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];

            if (studentAnswers.length === 0 || correctAnswers.length === 0) {
                return sum;
            }

            const correctSelected = studentAnswers.filter(ans =>
                correctAnswers.includes(ans)).length;
            const incorrectSelected = studentAnswers.filter(ans =>
                !correctAnswers.includes(ans)).length;
            const totalCorrect = correctAnswers.length;

            const rawScore = (correctSelected / totalCorrect) - (incorrectSelected / totalCorrect);
            const partialScore = Math.max(0, rawScore) * q.points;

            return sum + partialScore;
        }, 0);
    };

    const handleStartEditing = (qId) => {
        const question = test.questions.find(q => q.id === qId);
        if (!question) return;

        setEditingComments({ ...editingComments, [qId]: true });
        setTempComments({ ...tempComments, [qId]: question.teacherComment || '' });
    };

    const handleSaveComment = (qId) => {
        const updatedQuestions = test.questions.map(q => {
            if (q.id === qId) {
                return {
                    ...q,
                    teacherComment: tempComments[qId] || ''
                };
            }
            return q;
        });

        setTest({ ...test, questions: updatedQuestions });
        setEditingComments({ ...editingComments, [qId]: false });
    };

    const handlePointsChange = (qId, points) => {
        const parsedPoints = parseInt(points) || 0;
        const updatedQuestions = test.questions.map(q => {
            if (q.id === qId) {
                return {
                    ...q,
                    awardedPoints: Math.min(Math.max(0, parsedPoints), q.points)
                };
            }
            return q;
        });

        setTest({ ...test, questions: updatedQuestions });
    };

    const saveGrades = async () => {
        try {
            setError('');

            const hasUnscoredTextQuestions = test.questions.some(
                q => q.type === 'text' &&
                    (q.awardedPoints === null || q.awardedPoints === undefined) && (q.studentAnswer && q.studentAnswer.trim() !== '')
            );

            if (hasUnscoredTextQuestions) {
                setError('Please score all text questions before saving');
                scrollToError();
                return;
            }

            setSaving(true);
            const token = localStorage.getItem('token');

            const grades = {};
            const comments = {};

            test.questions.forEach(q => {
                if (q.type === 'text' && q.awardedPoints !== null) {
                    grades[q.id] = q.awardedPoints;
                }
                if (q.teacherComment) {
                    comments[q.id] = q.teacherComment;
                }
            });

            await axios.put(
                `http://localhost:5000/api/user-tests/${userTestId}/grade`,
                {
                    grades,
                    comments,
                    feedback: overallComment
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            navigate(-1);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save grades');
        } finally {
            setSaving(false);
        }
    };

    const renderAnswerStatus = (question) => {
        if (question.type === 'text') {
            console.log('Student answer:', question.studentAnswer);
            if (!question.studentAnswer || question.studentAnswer.trim() === '') {
                return <span className="no-answer">No answer</span>;
            }
            return null;
        }

        const studentAnswers = Array.isArray(question.studentAnswer)
            ? question.studentAnswer
            : (question.studentAnswer !== null && question.studentAnswer !== undefined)
                ? [question.studentAnswer]
                : [];

        const correctAnswers = Array.isArray(question.correctAnswer)
            ? question.correctAnswer
            : [];

        if (studentAnswers.length === 0) {
            return <span className="no-answer">No answer</span>;
        }

        const allCorrect = studentAnswers.every(ans =>
            correctAnswers.includes(ans));
        const complete = correctAnswers.every(ans =>
            studentAnswers.includes(ans));
        const isPartial = allCorrect && !complete;

        if (isPartial) {
            return <span className="partial-answer"><FaCheck /> Partial</span>;
        }

        return allCorrect && complete ? (
            <span className="correct-answer-student"><FaCheck /> Correct</span>
        ) : (
            <span className="incorrect-answer"><FaTimes /> Incorrect</span>
        );
    };

    const renderAnswerOptions = (question, answerIds) => {
        if (!answerIds || !Array.isArray(answerIds)) return null;

        return answerIds.map(ansIdx => {
            const answer = question.answers.find(a => a.id === ansIdx);

            return (
                <li key={`${question.id}-${ansIdx}`}>
                    {answer?.text || `Answer ${ansIdx}`}
                </li>
            );
        });
    };

    const getAnswerStatus = (question) => {
        if (question.type === 'text') return null;

        const studentAnswers = Array.isArray(question.studentAnswer)
            ? question.studentAnswer
            : [];
        const correctAnswers = Array.isArray(question.correctAnswer)
            ? question.correctAnswer
            : [];

        if (studentAnswers.length === 0) return 'no-answer';

        const allCorrect = studentAnswers.every(ans => correctAnswers.includes(ans));
        const complete = correctAnswers.every(ans => studentAnswers.includes(ans));

        if (allCorrect && complete) return 'correct';
        if (allCorrect && !complete) return 'partial';
        return 'incorrect';
    };

    if (loading) {
        return (
            <div className="loading-container">
                <p>Loading quiz submission...</p>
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
                <p>No quiz submission found</p>
                <button onClick={() => navigate(-1)} className="btn back-btn">
                    <FaArrowLeft /> Go Back
                </button>
            </div>
        );
    }

    const totalScore = calculateTotalScore();
    const maxScore = test.questions.reduce((sum, q) => sum + q.points, 0);

    return (
        <div className="test-container" style={{ maxWidth: '1000px' }}>
            <div className="grading-flex">
                <div className="grading-header">
                    <h1>Grade Quiz: {test.title}</h1>
                    <div className="student-info">
                        <h2>Student: {test.student}</h2>
                        <p>Submitted at: {new Date(test.submittedAt).toLocaleString()}</p>
                        {status === 'graded' && (
                            <div className="graded-status-badge">
                                <FaCheck /> Already graded (can still modify)
                            </div>
                        )}
                        {status === 'completed' && (
                            <div className="completed-status-badge">
                                <FaInfoCircle /> Quiz completed - awaiting grading
                            </div>
                        )}
                    </div>
                </div>

                <div className="score-summary">
                    <div className="score-card">
                        <h3>Total Score</h3>
                        <div className="score-display">
                            {totalScore} / {maxScore}
                        </div>
                        <div className="score-percentage">
                            {maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0}%
                        </div>
                    </div>
                </div>
            </div>

            {error && (
                <motion.div
                    ref={errorRef}
                    className="error-message"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                >
                    {error}
                </motion.div>
            )}

            <div className="questions-list">
                {test.questions.map((question, qIndex) => (
                    <div key={question.id} className={`question-grade ${question.type === 'text' ? 'text-question' : ''}`}>
                        <div className="question-header">
                            <div className='question-title-flex'>
                                <span className="question-title">
                                    Question {qIndex + 1}
                                    <span className="q-points">
                                        ({question.points} {question.points === 1 ? 'point' : 'points'})
                                    </span>
                                </span>
                                {question.type !== 'text' && (
                                    <span className="question-status">
                                        {renderAnswerStatus(question)}
                                    </span>
                                )}
                            </div>
                            <p>{question.text}</p>
                        </div>


                        {question.type !== 'text' && (
                            <div className="answers-review">
                                {question.studentAnswer && question.studentAnswer.length > 0 && (
                                    <div
                                        className={`student-answer ${getAnswerStatus(question) === 'correct' ? 'correct' :
                                            getAnswerStatus(question) === 'partial' ? 'partial' :
                                                'incorrect'}`}
                                    >
                                        <h4>Student answer:</h4>
                                        <ul>
                                            {renderAnswerOptions(question, question.studentAnswer)}
                                        </ul>
                                    </div>
                                )}

                                {getAnswerStatus(question) !== 'correct' && (
                                    <div className="correct-answer">
                                        <h4>Correct answer:</h4>
                                        <ul>
                                            {renderAnswerOptions(question, question.correctAnswer)}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}

                        {question.type === 'text' && (
                            <div className="text-answer-review">
                                <div className="student-text-answer">
                                    {question.studentAnswer && question.studentAnswer.length > 0 ? (
                                        <div className="text-answer-content">
                                            <h4>Student answer:</h4>
                                            <div
                                                className={`text-answer-text ${expandedAnswers[question.id] ? '' : 'truncated'}`}
                                                dangerouslySetInnerHTML={{
                                                    __html: question.studentAnswer.replace(/\n/g, "<br />")
                                                }}
                                            />
                                            {question.studentAnswer.split('\n').length > 2 ||
                                                question.studentAnswer.length > 100 ? (
                                                <button
                                                    className="see-more-btn"
                                                    onClick={() => expandedAnswers[question.id]
                                                        ? toggleAnswerExpansion(question.id)
                                                        : openFullAnswer(question.id)}
                                                >
                                                    {expandedAnswers[question.id] ? 'Show Less' : 'Show More'}
                                                </button>
                                            ) : null}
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
                                            <h3>Student Answer</h3>
                                            <div
                                                className="popup-description-content"
                                                dangerouslySetInnerHTML={{
                                                    __html: question.studentAnswer.replace(/\n/g, "<br />")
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

                                {question.studentAnswer && question.studentAnswer.length > 0 && (
                                    <div className="grading-section">
                                        <div className="points-selector">
                                            <label>Awarded points:</label>
                                            <input
                                                type="number"
                                                min="0"
                                                max={question.points}
                                                value={question.awardedPoints ?? ''}
                                                onChange={(e) =>
                                                    handlePointsChange(question.id, e.target.value)
                                                }
                                            />
                                            <span> / {question.points}</span>
                                        </div>

                                        <div className="comment-section">
                                            {editingComments[question.id] ? (
                                                <div className="comment-edit">
                                                    <textarea
                                                        value={tempComments[question.id] || ''}
                                                        onChange={(e) =>
                                                            setTempComments({ ...tempComments, [question.id]: e.target.value })
                                                        }
                                                        rows="3"
                                                    />

                                                    <motion.button
                                                        whileHover={{ scale: 1.1 }}
                                                        whileTap={{ scale: 0.9 }}
                                                        className="save-comment-btn center-btn"
                                                        onClick={() => handleSaveComment(question.id)}
                                                    >
                                                        <FaSave /> Save
                                                    </motion.button>
                                                </div>
                                            ) : (
                                                <div className="comment-display">
                                                    <p>{question.teacherComment || 'No comments'}</p>
                                                    <motion.button
                                                        whileHover={{ scale: 1.1 }}
                                                        whileTap={{ scale: 0.9 }}
                                                        className="edit-comment-btn"
                                                        onClick={() => handleStartEditing(question.id)}
                                                    >
                                                        <FaEdit /> Edit
                                                    </motion.button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            <div className="overall-comment">
                <h3>Overall feedback:</h3>
                <textarea
                    value={overallComment}
                    onChange={(e) => setOverallComment(e.target.value)}
                    placeholder="Write general feedback for the student..."
                    rows="3"
                />
            </div>

            <div className="grading-actions">
                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="save-grade-btn"
                    onClick={saveGrades}
                    disabled={saving}
                >
                    {saving ? 'Saving...' : 'Save grading'}
                </motion.button>
                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="return-to-list-btn"
                    onClick={() => navigate(-1)}
                >
                    <FaArrowLeft /> Back to submissions
                </motion.button>
            </div>
        </div>
    );
};

export default TestGrader;