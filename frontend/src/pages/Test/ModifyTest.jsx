import React, { useState, useRef, useEffect } from "react";
import { FaPlus, FaTrash, FaCheck, FaQuestionCircle, FaEdit, FaMagic, FaSpinner, FaExclamationTriangle } from "react-icons/fa";
import { motion } from "framer-motion";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import "../../styles/CreateTest.css";
import "../../styles/Register.css";

const ModifyTest = () => {
    const navigate = useNavigate();
    const { testId } = useParams();
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [duration, setDuration] = useState(30);
    const [allowPartialScoring, setAllowPartialScoring] = useState(false);
    const [questions, setQuestions] = useState([]);
    const [currentQuestion, setCurrentQuestion] = useState("");
    const [currentQuestionType, setCurrentQuestionType] = useState("single");
    const [currentAnswers, setCurrentAnswers] = useState([{ text: "", isCorrect: false }]);
    const [currentPoints, setCurrentPoints] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [editingQuestionIndex, setEditingQuestionIndex] = useState(null);
    const [isEditing, setIsEditing] = useState(false);

    const [tempNewQuestion, setTempNewQuestion] = useState("");
    const [tempNewAnswers, setTempNewAnswers] = useState([{ text: "", isCorrect: false }]);
    const [tempNewPoints, setTempNewPoints] = useState(1);
    const [tempNewQuesrtionType, setTempNewQuestionType] = useState("single");

    const [isGenerating, setIsGenerating] = useState(false);
    const [generationPrompt, setGenerationPrompt] = useState("");
    const [numberOfQuestions, setNumberOfQuestions] = useState(4);
    const [showAIGeneration, setShowAIGeneration] = useState(false);

    const [error, setError] = useState("");
    const [questionError, setQuestionError] = useState("");
    const [aiError, setAiError] = useState("");
    const [message, setMessage] = useState("");
    const [aiMessage, setAiMessage] = useState("");

    const editQuestionRef = useRef(null);
    const questionsContainerRef = useRef(null);
    const [currentEditingIndex, setCurrentEditingIndex] = useState(null);
    const errorRef = useRef(null);

    const [showEditWarning, setShowEditWarning] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const apiKey = process.env.REACT_APP_OPENAI_API_KEY;

    const scrollToQuestion = (index) => {
        setTimeout(() => {
            const questionElements = questionsContainerRef.current?.querySelectorAll('.question-item');
            if (questionElements && questionElements[index]) {
                questionElements[index].scrollIntoView({
                    behavior: 'smooth',
                    block: 'nearest'
                });
            }
        }, 100);
    };

    const scrollToError = () => {
        setTimeout(() => {
            errorRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest'
            });
        }, 100);
    };

    useEffect(() => {
        const fetchTest = async () => {
            try {
                const token = localStorage.getItem("token");
                const response = await axios.get(`http://localhost:5000/api/tests/${testId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                const testData = response.data;

                if (!testData) {
                    setError("Test data not found");
                }

                setTitle(testData.title || "");
                setDescription(testData.description || "");
                setDuration(testData.duration || 30);

                const loadedQuestions = testData.Questions?.map(q => ({
                    ...q,
                    answers: q.Answers || []
                })) || [];


                const hasPartial = loadedQuestions.some(q => q.allowPartialScoring === true);
                setAllowPartialScoring(hasPartial);
                setQuestions(loadedQuestions);
                
                setMessage("Test loaded successfully");
                setError("");
            } catch (err) {
                setError(err.response?.data?.error || "Failed to load test");
                setMessage("");
            } finally {
                setIsLoading(false);
            }
        };

        fetchTest();
    }, [testId]);

    const generateQuizWithAI = async () => {
        setError("");
        if (!generationPrompt.trim()) {
            setAiError("Please enter a generation prompt");
            setAiMessage("");
            return;
        }

        const maxQuestionsToGenerate = 50 - questions.length;
        if (maxQuestionsToGenerate <= 0) {
            setAiError("You've reached the maximum of 50 questions");
            setAiMessage("");
            return;
        }

        const questionsToGenerate = Math.min(numberOfQuestions, maxQuestionsToGenerate);

        setIsGenerating(true);
        setAiError("");
        setAiMessage(`Generating ${questionsToGenerate} quiz questions...`);

        try {
            const fullPrompt = description.trim()
                ? `${generationPrompt}. ${description}`
                : generationPrompt;

            const response = await axios.post(
                'https://api.openai.com/v1/chat/completions',
                {
                    model: "gpt-3.5-turbo",
                    messages: [
                        {
                            role: "system",
                            content: `You are a helpful test generator. Generate a quiz with ${questionsToGenerate} questions based on the 
                        user's prompt. Follow these requirements:
                        - All questions must be unique
                        - Include diverse types (single choice, multiple choice, true/false, text)
                        - Must NOT repeat existing questions
                        - Points should be between 1-5 based on question difficulty
                        - For multiple choice, include 3-6 answers
                        - Return only valid JSON with this structure:
                        [{
                            "text": "question", 
                            "type": "single/multiple/truefalse/text", 
                            "points": number, 
                            "allowPartialScoring": ${allowPartialScoring}, 
                            "answers": [{"text": "answer", "isCorrect": boolean}]
                        }]`
                        },
                        {
                            role: "user",
                            content: `Generate a test about: ${fullPrompt}. 
                        Avoid these existing questions: ${questions.map(q => `"${q.text}"`).join(", ")}. 
                        Include ${questionsToGenerate} new questions with varied types. 
                        ${description.trim() ? "Additional requirements: " + description : ""}
                        Return only JSON.`
                        }
                    ],
                    temperature: 0.7
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${apiKey}`
                    }
                }
            );

            const content = response.data.choices[0].message.content;
            const generatedQuestions = JSON.parse(content);

            const uniqueNewQuestions = generatedQuestions.filter(newQ =>
                !questions.some(existingQ =>
                    existingQ.text.trim().toLowerCase() === newQ.text.trim().toLowerCase()
                )
            );

            if (Array.isArray(uniqueNewQuestions) && uniqueNewQuestions.length > 0) {
                setQuestions([...questions, ...uniqueNewQuestions]);
                const duplicatesCount = generatedQuestions.length - uniqueNewQuestions.length;

                setMessage(`Successfully generated ${uniqueNewQuestions.length} unique questions 
                (${questions.length + uniqueNewQuestions.length}/50 total). ${duplicatesCount} duplicates were ignored.`);
                setShowAIGeneration(false);
            } else {
                throw new Error("All generated questions were duplicates or invalid.");
            }

        } catch (err) {
            console.error("Error generating quiz:", err);
            setError(`Failed to generate quiz: ${err.message}`);
            scrollToError();
        } finally {
            setIsGenerating(false);
            setAiError("");
            setAiMessage("");
        }
    };

    const validateCurrentAnswers = () => {
        if (currentQuestionType === "text") return true;

        const hasEmptyAnswer = currentAnswers.some(answer => !answer.text.trim());
        if (hasEmptyAnswer) {
            setQuestionError("All answers must have text");
            return false;
        }

        const hasCorrectAnswer = currentAnswers.some(answer => answer.isCorrect);
        if (!hasCorrectAnswer) {
            setQuestionError("At least one correct answer is required");
            return false;
        }

        if (currentQuestionType === "single" || currentQuestionType === "multiple") {
            const hasDuplicateAnswers = currentAnswers.some((answer, index) =>
                currentAnswers.findIndex(a => a.text.trim().toLowerCase() === answer.text.trim().toLowerCase()) !== index
            );
            if (hasDuplicateAnswers) {
                setQuestionError("Answer texts must be unique");
                return false;
            }

            if (currentAnswers.length < 2) {
                setQuestionError("At least two answers are required for multiple-choice/single-choice questions");
                return false;
            }
        }

        return true;
    };

    const addQuestion = () => {
        if (!currentQuestion.trim()) {
            setQuestionError("Question text is required");
            return;
        }

        if (!validateCurrentAnswers()) return;

        const newQuestion = {
            text: currentQuestion,
            type: currentQuestionType,
            answers: [...currentAnswers],
            points: currentPoints,
            order: questions.length,
            allowPartialScoring: currentQuestionType === "multiple" ? allowPartialScoring : false
        };

        setQuestions([...questions, newQuestion]);
        setCurrentQuestion("");
        setCurrentAnswers([{ text: "", isCorrect: false }]);
        setCurrentPoints(1);
        setQuestionError("");

        setTempNewQuestion("");
        setTempNewAnswers([{ text: "", isCorrect: false }]);
        setTempNewPoints(1);
    };

    const addAnswer = () => {
        if (currentAnswers.length >= 6) {
            setQuestionError("You can add a maximum of 6 answers");
            return;
        }
        setCurrentAnswers([...currentAnswers, { text: "", isCorrect: false }]);
        setQuestionError("");
    };

    const updateAnswer = (index, field, value) => {
        const updatedAnswers = [...currentAnswers];
        updatedAnswers[index][field] = value;
        setCurrentAnswers(updatedAnswers);
        setQuestionError("");
    };

    const removeAnswer = (index) => {
        const updatedAnswers = [...currentAnswers];
        updatedAnswers.splice(index, 1);
        setCurrentAnswers(updatedAnswers);
    };

    const removeQuestion = (index) => {
        const updatedQuestions = [...questions];
        updatedQuestions.splice(index, 1);
        const questionsWithUpdatedOrder = updatedQuestions.map((q, i) => ({
            ...q,
            order: i
        }));
        setQuestions(questionsWithUpdatedOrder);
    };

    const toggleCorrectAnswer = (index) => {
        const updatedAnswers = [...currentAnswers];

        if (currentQuestionType === "single") {
            updatedAnswers.forEach((answer, i) => {
                answer.isCorrect = i === index;
            });
        } else {
            updatedAnswers[index].isCorrect = !updatedAnswers[index].isCorrect;
        }

        setCurrentAnswers(updatedAnswers);
        setQuestionError("");
    };

    const startEditingQuestion = (index) => {
        if (isEditing) {
            setShowEditWarning(true);
            return;
        }

        setTempNewQuestion(currentQuestion);
        setTempNewAnswers([...currentAnswers]);
        setTempNewPoints(currentPoints);
        setTempNewQuestionType(currentQuestionType);

        const question = questions[index];
        setCurrentQuestion(question.text);
        setCurrentQuestionType(question.type);
        setCurrentAnswers(question.answers);
        setCurrentPoints(question.points);
        setAllowPartialScoring(question.allowPartialScoring || false);
        setEditingQuestionIndex(index);
        setIsEditing(true);
        setQuestionError("");

        setCurrentEditingIndex(index);

        setTimeout(() => {
            editQuestionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 100);
    };

    const saveEditedQuestion = () => {
        if (!currentQuestion.trim()) {
            setQuestionError("Question text is required");
            return;
        }

        if (!validateCurrentAnswers()) return;

        const updatedQuestion = {
            ...questions[editingQuestionIndex],
            text: currentQuestion,
            type: currentQuestionType,
            answers: [...currentAnswers],
            points: currentPoints,
            order: editingQuestionIndex,
            allowPartialScoring: currentQuestionType === "multiple" ? allowPartialScoring : false
        };

        const updatedQuestions = [...questions];
        updatedQuestions[editingQuestionIndex] = updatedQuestion;

        setQuestions(updatedQuestions);
        cancelEditing();
    };

    const cancelEditing = () => {
        setCurrentQuestion(tempNewQuestion);
        setCurrentAnswers([...tempNewAnswers]);
        setCurrentPoints(tempNewPoints);
        setCurrentQuestionType(tempNewQuesrtionType);

        setEditingQuestionIndex(null);
        setIsEditing(false);
        setQuestionError("");

        setTempNewQuestion("");
        setTempNewAnswers([{ text: "", isCorrect: false }]);
        setTempNewPoints(1);
        setTempNewQuestionType("single");

        setTimeout(() => {
            if (currentEditingIndex !== null) {
                scrollToQuestion(currentEditingIndex);
            }
        }, 300);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError("");
        setQuestionError("");

        if (!title.trim()) {
            setError("Quiz title is required");
            scrollToError();
            setIsSubmitting(false);
            return;
        }

        if (questions.length === 0) {
            setError("At least one question is required");
            scrollToError();
            setIsSubmitting(false);
            return;
        }

        const totalPoints = questions.reduce((sum, q) => sum + q.points, 0);
        if (totalPoints > 100) {
            setError("Total points cannot exceed 100");
            scrollToError();
            setIsSubmitting(false);
            return;
        }

        const quizData = {
            title: title,
            description: description,
            duration,
            allowPartialScoring,
            questions: questions.map((q, index) => ({
                id: q.id,
                text: q.text,
                type: q.type,
                points: q.points,
                allowPartialScoring: q.allowPartialScoring,
                order: index,
                answers: q.answers.map((a, aIndex) => ({
                    id: a.id,
                    text: a.text,
                    isCorrect: a.isCorrect,
                    order: aIndex
                }))
            }))
        };

        try {
            const token = localStorage.getItem("token");
            const response = await axios.put(`http://localhost:5000/api/tests/update-quiz/${testId}`, quizData, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setMessage(response.data.message || "Quiz updated successfully");
            setError("");
            setQuestionError("");

            // setTimeout(() => {
            //     navigate(`/tests/${testId}`);
            // }, 2000);!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
        } catch (err) {
            setError(err.response?.data?.error || "Error updating quiz");
            scrollToError();
            setMessage("");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading) {
        return (
            <div className="loading-container">
                <FaSpinner className="spinner" />
                <p>Loading test...</p>
            </div>
        );
    }

    if (error && !title) {
        return (
            <div className="error-container">
                <p className="error-message">{error}</p>
                <button
                    className="back-button"
                    onClick={() => navigate(-1)}
                >
                    Go Back
                </button>
            </div>
        );
    }

    return (
        <div className="test-container">
            <motion.div
                className="register-form"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                style={
                    { paddingTop: "0px", paddingBottom: "0px", marginTop: "0px", marginBottom: "0px" }
                }
            >
                <div className="form-header">
                    <h2>Modify Quiz: {title}</h2>
                    <p>Edit the details below to modify the quiz.</p>
                </div>

                {error && (
                    <motion.div
                        ref={errorRef}
                        className="error-message-up"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        {error}
                    </motion.div>
                )}

                {message && (
                    <motion.div
                        className="success-message"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        {message}
                    </motion.div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="title">Quiz Title</label>
                        <div className="input-container">
                            <input
                                type="text"
                                id="title"
                                name="title"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Enter quiz title"
                                required
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="duration">Duration (minutes)</label>
                        <input
                            type="number"
                            id="duration"
                            name="duration"
                            min="1"
                            max="180"
                            value={duration}
                            onChange={(e) => setDuration(parseInt(e.target.value) || 30)}
                            className="form-points"
                        />
                    </div>

                    <div className="form-group-checkbox">
                        <label className="checkbox-label">
                            <input
                                type="checkbox"
                                checked={allowPartialScoring}
                                onChange={(e) => {
                                    const isChecked = e.target.checked;
                                    setAllowPartialScoring(isChecked);
                                    setQuestions(questions.map(q => ({ ...q, allowPartialScoring: isChecked })));
                                }}
                            />
                            Allow partial scoring for ALL multiple-choice questions
                        </label>
                    </div>

                    {!showAIGeneration && (
                        <motion.button
                            type="button"
                            className="generate-btn center-btn"
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setShowAIGeneration(true)}
                        >
                            <FaMagic /> Generate Questions with AI
                        </motion.button>
                    )}

                    {showAIGeneration && (
                        <div className="ai-generation-section">
                            <h3>Generate Questions with AI</h3>

                            {aiError && (
                                <motion.div
                                    className="error-message-up"
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                >
                                    {aiError}
                                </motion.div>
                            )}

                            {aiMessage && (
                                <motion.div
                                    className="success-message"
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                >
                                    {aiMessage}
                                </motion.div>
                            )}

                            <div className="form-group">
                                <label htmlFor="generationPrompt">Quiz Topic</label>
                                <div className="input-container">
                                    <input
                                        type="text"
                                        id="generationPrompt"
                                        value={generationPrompt}
                                        onChange={(e) => setGenerationPrompt(e.target.value)}
                                        placeholder="Enter the main topic or subject for your quiz"
                                        required
                                    />
                                </div>
                                <p className="input-hint">Be specific for better results (e.g., "World War 2 key battles" instead of just "History")</p>
                            </div>

                            <div className="form-group">
                                <label htmlFor="description">Additional Instructions</label>
                                <textarea
                                    id="description"
                                    name="description"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Add any special requirements or focus areas"
                                    rows="3"
                                ></textarea>
                                <p className="input-hint">Example: "Focus on dates and consequences, avoid trivial details"</p>
                            </div>

                            <div className="form-group">
                                <label htmlFor="numberOfQuestions">
                                    Number of Questions to Generate
                                    <span className="limit-info"> (Max: {Math.min(10, 50 - questions.length)} remaining of 50 total)</span>
                                </label>
                                <input
                                    type="number"
                                    id="numberOfQuestions"
                                    min="1"
                                    max={Math.min(10, 50 - questions.length)}
                                    value={numberOfQuestions}
                                    onChange={(e) => {
                                        const maxPerRequest = Math.min(10, 50 - questions.length);
                                        const value = Math.min(maxPerRequest, Math.max(1, parseInt(e.target.value) || 1));
                                        setNumberOfQuestions(value);
                                    }}
                                    className="form-points"
                                />
                                <p className="input-hint">
                                    You can generate up to 10 questions at once. Maximum 50 questions per quiz.
                                </p>
                            </div>

                            <div className="ai-generate-buttons">
                                <motion.button
                                    type="button"
                                    className="cancel-generate-btn"
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => setShowAIGeneration(false)}
                                >
                                    <FaTrash /> Cancel
                                </motion.button>

                                <motion.button
                                    type="button"
                                    className="generate-btn"
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={generateQuizWithAI}
                                    disabled={isGenerating}
                                >
                                    {isGenerating ? (
                                        <>
                                            <FaSpinner className="spinner" /> Generating...
                                        </>
                                    ) : (
                                        <>
                                            <FaMagic /> Generate Questions
                                        </>
                                    )}
                                </motion.button>
                            </div>
                        </div>
                    )}

                    <div className="questions-container" ref={questionsContainerRef}>
                        <h2>Questions</h2>

                        {questions.length === 0 ? (
                            <div className="no-questions">
                                <FaQuestionCircle className="empty-icon" />
                                <p>No questions added yet</p>
                            </div>
                        ) : (
                            <div className="questions-list">
                                {questions.map((question, qIndex) => (
                                    <div key={qIndex} className="question-item">
                                        <div className="question-header">
                                            <div className="question-points">
                                                <span>{question.points} pts</span>
                                            </div>

                                            <h3 className="question-text">{question.text}</h3>

                                            <div className="question-actions">
                                                <motion.button
                                                    type="button"
                                                    className="edit-question"
                                                    whileHover={{ scale: 1.03 }}
                                                    whileTap={{ scale: 0.98 }}
                                                    onClick={() => startEditingQuestion(qIndex)}
                                                >
                                                    <FaEdit />
                                                </motion.button>

                                                <motion.button
                                                    type="button"
                                                    className="delete-question"
                                                    whileHover={{ scale: 1.03 }}
                                                    whileTap={{ scale: 0.98 }}
                                                    onClick={() => removeQuestion(qIndex)}
                                                >
                                                    <FaTrash />
                                                </motion.button>
                                            </div>
                                        </div>

                                        <div className="answers-list">
                                            {question.answers.map((answer, aIndex) => (
                                                <div
                                                    key={aIndex}
                                                    className={`answer-item ${answer.isCorrect ? 'correct' : ''}`}
                                                >
                                                    <div className="answer-checkbox">
                                                        {question.type === "single" ? (
                                                            <div
                                                                className={`radio-button ${answer.isCorrect ? 'checked' : ''}`}
                                                            >
                                                                {answer.isCorrect && <div className="radio-dot"></div>}
                                                            </div>
                                                        ) : (
                                                            <div
                                                                className={`checkbox ${answer.isCorrect ? 'checked' : ''}`}
                                                            >
                                                                {answer.isCorrect && <FaCheck className="check-icon" />}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="answer-text">{answer.text}</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="add-question-form" ref={editQuestionRef}>
                        <h3>{isEditing ? "Edit Question" : "Add New Question"}</h3>

                        {(currentQuestionType === "single" || currentQuestionType === "multiple") && (
                            <div className="reminder-message">
                                <FaQuestionCircle className="reminder-icon" />
                                <span>
                                    {currentQuestionType === "single"
                                        ? "Don't forget to select the correct answer"
                                        : "Don't forget to mark all correct answers"}
                                </span>
                            </div>
                        )}

                        {questionError && (
                            <motion.div
                                className="error-message-up"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                            >
                                {questionError}
                            </motion.div>
                        )}

                        <div className="form-group">
                            <label htmlFor="questionText">Question Text</label>
                            <div className="input-container">
                                <input
                                    type="text"
                                    id="questionText"
                                    name="questionText"
                                    value={currentQuestion}
                                    onChange={(e) => {
                                        setCurrentQuestion(e.target.value);
                                        setQuestionError("");
                                    }}
                                    placeholder="Enter question text"
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label htmlFor="questionType">Question Type</label>
                            <select
                                id="questionType"
                                name="questionType"
                                value={currentQuestionType}
                                onChange={(e) => {
                                    const newType = e.target.value;
                                    setCurrentQuestionType(newType);

                                    if (newType === "truefalse") {
                                        setCurrentAnswers([
                                            { text: "True", isCorrect: true },
                                            { text: "False", isCorrect: false }
                                        ]);
                                    } else if (newType === "text") {
                                        setCurrentAnswers([{ text: "", isCorrect: false }]);
                                    } else {
                                        const updatedAnswers = [...currentAnswers];
                                        if (newType === "single" && currentQuestionType === "multiple") {
                                            const firstCorrectIndex = updatedAnswers.findIndex(a => a.isCorrect);
                                            if (firstCorrectIndex >= 0) {
                                                updatedAnswers.forEach((a, i) => {
                                                    a.isCorrect = i === firstCorrectIndex;
                                                });
                                            } else if (updatedAnswers.length > 0) {
                                                updatedAnswers[0].isCorrect = true;
                                            }
                                        }
                                        setCurrentAnswers(updatedAnswers);
                                    }
                                    setQuestionError("");
                                }}
                                className="form-select"
                            >
                                <option value="single">Single Choice</option>
                                <option value="multiple">Multiple Choice</option>
                                <option value="truefalse">True/False</option>
                                <option value="text">Text Answer</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="questionPoints">Points</label>
                            <input
                                type="number"
                                id="questionPoints"
                                name="questionPoints"
                                min="1"
                                max="100"
                                value={currentPoints}
                                onChange={(e) => {
                                    const value = Math.min(100, parseInt(e.target.value) || 1);
                                    setCurrentPoints(value);
                                }}
                                className="form-points"
                            />
                        </div>

                        {(currentQuestionType === "single" || currentQuestionType === "multiple") && (
                            <div className="answers-form">
                                <h4>Answers</h4>

                                {currentAnswers.map((answer, index) => (
                                    <div key={index} className="answer-input-group">
                                        <div
                                            className={`answer-toggle ${answer.isCorrect ? 'correct' : ''}`}
                                            onClick={() => toggleCorrectAnswer(index)}
                                        >
                                            {currentQuestionType === "single" ? (
                                                <div className={`radio-button ${answer.isCorrect ? 'checked' : ''}`}>
                                                    {answer.isCorrect && <div className="radio-dot"></div>}
                                                </div>
                                            ) : (
                                                <div className={`checkbox ${answer.isCorrect ? 'checked' : ''}`}>
                                                    {answer.isCorrect && <FaCheck className="check-icon" />}
                                                </div>
                                            )}
                                        </div>

                                        <input
                                            type="text"
                                            value={answer.text}
                                            onChange={(e) => updateAnswer(index, "text", e.target.value)}
                                            placeholder={`Answer ${index + 1}`}
                                            className="answer-input"
                                        />

                                        {currentAnswers.length > 1 && (
                                            <motion.button
                                                type="button"
                                                className="remove-answer"
                                                whileHover={{ scale: 1.03 }}
                                                whileTap={{ scale: 0.98 }}
                                                onClick={() => removeAnswer(index)}
                                            >
                                                <FaTrash />
                                            </motion.button>
                                        )}
                                    </div>
                                ))}

                                <motion.button
                                    type="button"
                                    className="add-answer-btn"
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={addAnswer}
                                >
                                    <FaPlus /> Add Answer
                                </motion.button>
                            </div>
                        )}

                        {currentQuestionType === "truefalse" && (
                            <div className="true-false-answers">
                                <div
                                    className={`tf-answer ${currentAnswers[0]?.isCorrect ? 'correct' : ''}`}
                                    onClick={() => {
                                        const updatedAnswers = [...currentAnswers];
                                        updatedAnswers[0] = { text: "True", isCorrect: true };
                                        updatedAnswers[1] = { text: "False", isCorrect: false };
                                        setCurrentAnswers(updatedAnswers);
                                        setQuestionError("");
                                    }}
                                >
                                    <div className="radio-button">
                                        {currentAnswers[0]?.isCorrect && <div className="radio-dot"></div>}
                                    </div>
                                    <span>True</span>
                                </div>

                                <div
                                    className={`tf-answer ${currentAnswers[1]?.isCorrect ? 'correct' : ''}`}
                                    onClick={() => {
                                        const updatedAnswers = [...currentAnswers];
                                        updatedAnswers[0] = { text: "True", isCorrect: false };
                                        updatedAnswers[1] = { text: "False", isCorrect: true };
                                        setCurrentAnswers(updatedAnswers);
                                        setQuestionError("");
                                    }}
                                >
                                    <div className="radio-button">
                                        {currentAnswers[1]?.isCorrect && <div className="radio-dot"></div>}
                                    </div>
                                    <span>False</span>
                                </div>
                            </div>
                        )}

                        {currentQuestionType === "text" && (
                            <div className="text-answer-info">
                                <p>Students will provide a text answer for this question.</p>
                            </div>
                        )}

                        {isEditing ? (
                            <div className="edit-buttons">
                                <motion.button
                                    type="button"
                                    className="cancel-edit-btn"
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={cancelEditing}
                                >
                                    <FaTrash /> Cancel
                                </motion.button>

                                <motion.button
                                    type="button"
                                    className="save-edit-btn"
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={saveEditedQuestion}
                                >
                                    <FaCheck /> Save Changes
                                </motion.button>
                            </div>
                        ) : (
                            <motion.button
                                type="button"
                                className="add-question-btn"
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={addQuestion}
                                disabled={!currentQuestion.trim()}
                            >
                                <FaPlus /> Add Question
                            </motion.button>
                        )}
                    </div>

                    <div className="form-footer">
                        <motion.button
                            type="submit"
                            className="register-btn"
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.98 }}
                        >
                            {isSubmitting ? "Updating..." : "Update Quiz"}
                        </motion.button>
                    </div>
                </form>

                {showEditWarning && (
                    <motion.div
                        className="edit-warning-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                    >
                        <motion.div
                            className="edit-warning-dialog"
                            initial={{ scale: 0.9 }}
                            animate={{ scale: 1 }}
                        >
                            <div className="warning-header">
                                <FaExclamationTriangle className="warning-icon" />
                                <h3>Editing in Progress</h3>
                            </div>

                            <p>There is already a question being edited. Please finish or cancel the current edit before starting another one.</p>

                            <motion.button
                                className="confirm-btn"
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setShowEditWarning(false)}
                            >
                                Understood
                            </motion.button>
                        </motion.div>
                    </motion.div>
                )}
            </motion.div>
        </div >
    );
};

export default ModifyTest;