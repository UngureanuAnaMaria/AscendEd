const { Test, Question, Answer, Course, User, UserTest, UserAnswer } = require('../models/associations');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const sequelize = require('../config/database');

const createTest = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ message: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({ message: "Unauthorized: User not found" });
        }

        const { title, description, duration, courseId, questions } = req.body;

        if (!title) {
            return res.status(400).json({ message: "Title is required" });
        }

        if (!courseId) {
            return res.status(400).json({ message: "Course ID is required" });
        }

        const course = await Course.findOne({ where: { id: courseId, owner: user.id } });

        if (!course) {
            return res.status(404).json({ message: "Course not found or you don't have permission" });
        }

        const newTest = await Test.create({
            title,
            description,
            duration: duration || 30,
            courseId,
            createdBy: user.id
        });

        for (const questionData of questions) {
            const question = await Question.create({
                text: questionData.text,
                type: questionData.type,
                points: questionData.points || 1,
                order: questionData.order || 0,
                allowPartialScoring: questionData.allowPartialScoring || false,
                testId: newTest.id
            });

            if (questionData.answers && questionData.answers.length > 0) {
                await Answer.bulkCreate(
                    questionData.answers.map(answer => ({
                        text: answer.text,
                        isCorrect: answer.isCorrect,
                        order: answer.order || 0,
                        questionId: question.id
                    }))
                );
            }
        }

        res.status(201).json({ message: "Test created successfully" });
    } catch (error) {
        console.error("Error creating test:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};


const updateTest = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ message: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({ message: "Unauthorized: User not found" });
        }

        const { id } = req.params;
        const { title, description, duration, questions } = req.body;

        if (!title) {
            return res.status(400).json({ message: "Title is required" });
        }

        const test = await Test.findOne({ 
            where: { id },
            include: [{
                model: Course,
                where: { owner: user.id }
            }]
        });

        if (!test) {
            return res.status(404).json({ message: "Test not found or you don't have permission" });
        }

        await test.update({
            title,
            description,
            duration: duration || test.duration
        });

        const existingQuestions = await Question.findAll({
            where: { testId: test.id },
            include: [Answer]
        });

        const existingQuestionIds = existingQuestions.map(q => q.id);
        const incomingQuestionIds = questions.map(q => q.id).filter(Boolean);

        const questionsToDelete = existingQuestionIds.filter(id => !incomingQuestionIds.includes(id));
        if (questionsToDelete.length > 0) {
            await Question.destroy({ where: { id: questionsToDelete } });
        }

        for (const questionData of questions) {
            let question;
            
            if (questionData.id) {
                question = await Question.findOne({
                    where: {
                        id: questionData.id,
                        testId: test.id
                    }
                });

                if (question) {
                    await question.update({
                        text: questionData.text,
                        type: questionData.type,
                        points: questionData.points || question.points,
                        order: questionData.order || question.order,
                        allowPartialScoring: questionData.allowPartialScoring !== undefined 
                            ? questionData.allowPartialScoring 
                            : question.allowPartialScoring
                    });
                }
            } else {
                question = await Question.create({
                    text: questionData.text,
                    type: questionData.type,
                    points: questionData.points || 1,
                    order: questionData.order || 0,
                    allowPartialScoring: questionData.allowPartialScoring || false,
                    testId: test.id
                });
            }

            if (question && questionData.answers) {
                const existingAnswers = await Answer.findAll({
                    where: { questionId: question.id }
                });

                const existingAnswerIds = existingAnswers.map(a => a.id);
                const incomingAnswerIds = questionData.answers.map(a => a.id).filter(Boolean);

                const answersToDelete = existingAnswerIds.filter(id => !incomingAnswerIds.includes(id));
                if (answersToDelete.length > 0) {
                    await Answer.destroy({ where: { id: answersToDelete } });
                }

                for (const answerData of questionData.answers) {
                    if (answerData.id) {
                        await Answer.update(
                            {
                                text: answerData.text,
                                isCorrect: answerData.isCorrect,
                                order: answerData.order || 0
                            },
                            {
                                where: {
                                    id: answerData.id,
                                    questionId: question.id
                                }
                            }
                        );
                    } else {
                        await Answer.create({
                            text: answerData.text,
                            isCorrect: answerData.isCorrect,
                            order: answerData.order || 0,
                            questionId: question.id
                        });
                    }
                }
            }
        }

        res.status(200).json({ message: "Test updated successfully" });
    } catch (error) {
        console.error("Error updating test:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};


const deleteTest = async (req, res) => {
    try {
        const { id } = req.params;
        
        await sequelize.transaction(async (t) => {
            const userTests = await UserTest.findAll({
                where: { testId: id },
                transaction: t
            });

            const userTestIds = userTests.map(ut => ut.id);
            await UserAnswer.destroy({
                where: { userTestId: userTestIds },
                transaction: t
            });

            await UserTest.destroy({
                where: { testId: id },
                transaction: t
            });

            const questions = await Question.findAll({
                where: { testId: id },
                transaction: t
            });

            const questionIds = questions.map(q => q.id);
            await Answer.destroy({
                where: { questionId: questionIds },
                transaction: t
            });

            await Question.destroy({
                where: { testId: id },
                transaction: t
            });

            await Test.destroy({
                where: { id },
                transaction: t
            });
        });

        res.json({ message: "Quiz and all associated data deleted successfully" });
    } catch (error) {
        console.error("Error deleting test:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};


const getTestsForCourse = async (req, res) => {
    try {
        const { courseId } = req.params;
        const tests = await Test.findAll({
            where: { courseId },
            include: [{
                model: Question,
                include: [Answer]
            }],
            order: [['createdAt', 'DESC']]
        });

        res.json(tests);
    } catch (error) {
        console.error("Error fetching tests:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const getTestById = async (req, res) => {

    //add authentication and authorization
    try {
        const { id } = req.params;
        const test = await Test.findByPk(id, {
            include: [{
                model: Question,
                include: [Answer]
            }]
        });

        if (!test) {
            return res.status(404).json({ message: "Test not found" });
        }

        res.json(test);
    } catch (error) {
        console.error("Error fetching test:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};


const saveTestProgress = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ message: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        console.log("Decoded JWT:", decoded);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({ message: "Unauthorized: User not found" });
        }

        const { id } = req.params;
        const { answers, timeLeft } = req.body;

        console.log("Saving test progress for user:", user.id, "Test ID:", id, "Answers:", answers, "Time left:", timeLeft);

        const [userTest] = await UserTest.findOrCreate({
            where: { userId: user.id, testId: id, status: 'in_progress' },
            defaults: { userId: user.id, testId: id, status: 'in_progress', score: 0, updatedAt: new Date() }
        });

        await userTest.update({ updatedAt: new Date() });

        console.log("UserTest found or created:", userTest.id);

        if (timeLeft) {
            await userTest.update({ timeLeft });
        }

        const questions = await Question.findAll({
            where: { testId: id },
            order: [['order', 'ASC']]
        });

        const existingAnswers = await UserAnswer.findAll({
            where: { userTestId: userTest.id }
        });

        const existingAnswersMap = new Map();
        existingAnswers.forEach(answer => {
            existingAnswersMap.set(answer.questionId, answer);
        });

        // update/save each answer
        for (const [questionIndex, answerData] of Object.entries(answers)) {
            const question = questions[questionIndex];
            if (!question) continue;

            const existingAnswer = existingAnswersMap.get(question.id);

            if (existingAnswer) {
                await existingAnswer.update({
                    textAnswer: question.type === 'text' ? answerData : null,
                    selectedAnswers: question.type !== 'text' ? JSON.stringify(answerData) : null
                });
            } else {
                await UserAnswer.create({
                    questionId: question.id,
                    userTestId: userTest.id,
                    textAnswer: question.type === 'text' ? answerData : null,
                    selectedAnswers: question.type !== 'text' ? JSON.stringify(answerData) : null
                });
            }
        }

        console.log('UserTest found:', userTest.id);

        res.json({
            message: "Progress saved successfully",
            lastSaved: new Date(),
            userTestId: userTest.id
        });
    } catch (error) {
        console.error("Error saving test progress:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const getTestProgress = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ message: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({ message: "Unauthorized: User not found" });
        }

        const { id } = req.params;

        const userTest = await UserTest.findOne({
            where: { userId: user.id, testId: id, status: 'in_progress' },
            include: [{ model: UserAnswer, include: [Question] }]
        });

        if (!userTest) {
            return res.json({ inProgress: false });
        }

        const answers = {};
        const questions = await Question.findAll({
            where: { testId: id },
            order: [['order', 'ASC']],
            include: [Answer]
        });

        for (const question of questions) {
            const userAnswer = userTest.UserAnswers.find(a => a.questionId === question.id);

            if (userAnswer) {
                if (question.type === 'text') {
                    answers[question.order] = userAnswer.textAnswer;
                } else {
                    // json.parse return array
                    answers[question.order] = userAnswer.selectedAnswers
                        ? JSON.parse(userAnswer.selectedAnswers)
                        : [];
                }
            }
        }

        res.json({
            inProgress: true,
            answers,
            timeLeft: userTest.timeLeft,
            lastSaved: userTest.updatedAt,
        });
    } catch (error) {
        console.error("Error fetching test progress:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const submitTest = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ message: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({ message: "Unauthorized: User not found" });
        }

        const { id } = req.params;
        const { answers } = req.body;

        const test = await Test.findByPk(id, {
            include: [{
                model: Question,
                include: [Answer],
                order: [['order', 'ASC']]
            }]
        });

        if (!test) {
            return res.status(404).json({ message: "Test not found" });
        }

        const [userTest] = await UserTest.findOrCreate({
            where: { userId: user.id, testId: id, status: 'in_progress' },
            defaults: { userId: user.id, testId: id, status: 'in_progress', completedAt: new Date(), score: 0 }
        });

        const existingAnswers = await UserAnswer.findAll({
            where: { userTestId: userTest.id }
        });

        console.log(userTest.id);

        let totalScore = 0;
        const questions = test.Questions;
        let hasTextQuestions = false;
        let countTextQuestionsAnswered = 0;

        for (const answerData of answers) {
            const question = questions.find(q => q.id === answerData.questionId);
            if (!question) continue;

            let isCorrect = null;
            let pointsAwarded = 0;

            try {
                let userAnswer = existingAnswers.find(a => a.questionId === question.id);

                 if (question.type === 'text') {
                    const textAnswer = answerData.textAnswer || '';
                    
                    if (textAnswer.trim() === "") {
                        isCorrect = false;
                        pointsAwarded = 0;
                    } else {
                        isCorrect = null;
                        pointsAwarded = 0;
                        hasTextQuestions = true;
                        countTextQuestionsAnswered += 1;
                    }

                    if (userAnswer) {
                        await userAnswer.update({
                            textAnswer: textAnswer,
                            selectedAnswers: null,
                            isCorrect: isCorrect,
                            pointsAwarded: pointsAwarded
                        });
                    } else {
                        await UserAnswer.create({
                            questionId: question.id,
                            userTestId: userTest.id,
                            textAnswer: textAnswer,
                            selectedAnswers: null,
                            isCorrect: isCorrect,
                            pointsAwarded: pointsAwarded
                        });
                    }
                } else {
                    const selectedAnswers = answerData.selectedAnswers || [];

                    console.log(`Selected Answers for Question ID ${question.id}:`, selectedAnswers);

                    const correctAnswers = question.Answers
                        .filter(a => a.isCorrect)
                        .map(a => a.order);

                    console.log(`Correct Answers for Question ID ${question.id}:`, correctAnswers);

                    if (question.type === 'single' || question.type === 'truefalse') {
                        isCorrect = selectedAnswers.length === 1 &&
                            correctAnswers.includes(selectedAnswers[0]);
                        pointsAwarded = isCorrect ? question.points : 0;
                    } else if (question.type === 'multiple') {
                        if (question.allowPartialScoring) {
                            const correctSelected = selectedAnswers.filter(a =>
                                correctAnswers.includes(a)
                            ).length;
                            const incorrectSelected = selectedAnswers.length - correctSelected;

                            // (correct - incorrect) / total correct * question points
                            const correctPoints = (correctSelected / correctAnswers.length) * question.points;
                            const penalty = (incorrectSelected / correctAnswers.length) * question.points;
                            pointsAwarded = Math.max(0, correctPoints - penalty);
                            isCorrect = pointsAwarded > 0;
                        } else {
                            isCorrect = correctAnswers.length === selectedAnswers.length &&
                                selectedAnswers.every(a => correctAnswers.includes(a));
                            pointsAwarded = isCorrect ? question.points : 0;
                        }
                    }

                    totalScore += pointsAwarded;

                    if (userAnswer) {
                        await userAnswer.update({
                            textAnswer: null,
                            selectedAnswers: JSON.stringify(selectedAnswers),
                            isCorrect,
                            pointsAwarded
                        });
                    } else {
                        await UserAnswer.create({
                            questionId: question.id,
                            userTestId: userTest.id,
                            textAnswer: null,
                            selectedAnswers: JSON.stringify(selectedAnswers),
                            isCorrect,
                            pointsAwarded
                        });
                    }
                }
            } catch (error) {
                console.error(`Error processing question ${question.id}:`, error);
                continue;
            }
        }

        const allTextQuestionsAnswered = countTextQuestionsAnswered > 0;

        const testStatus = (hasTextQuestions ? (allTextQuestionsAnswered ? 'completed' : 'graded') : 'graded');
        await userTest.update({
            status: testStatus,
            score: totalScore,
            completedAt: new Date()
        });

        // Promise,all to handle async op not direct map!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
        const detailedResults = await Promise.all(questions.map(async (question) => {
            const userAnswer = existingAnswers.find(a => a.questionId === question.id) ||
                await UserAnswer.findOne({ where: { questionId: question.id, userTestId: userTest.id } });

            const correctAnswers = question.type === 'text'
                ? null
                : question.Answers.filter(a => a.isCorrect).map(a => a.order);

            const pointsAwarded = userAnswer?.pointsAwarded || 0;
            let isCorrect = null;
            let isPartial = false;

            if (question.type !== 'text') {
                if (question.allowPartialScoring) {
                    isPartial = pointsAwarded > 0 && pointsAwarded < question.points;
                    isCorrect = pointsAwarded === question.points;
                } else {
                    isCorrect = pointsAwarded === question.points;
                }
            }

            return {
                questionId: question.id,
                questionText: question.text,
                questionType: question.type,
                points: question.points,
                pointsAwarded,
                isCorrect,
                isPartial,
                correctAnswers: correctAnswers,
                userAnswer: question.type === 'text'
                    ? userAnswer?.textAnswer
                    : JSON.parse(userAnswer?.selectedAnswers || '[]'),
                allowPartialScoring: question.allowPartialScoring
            };
        }));

        console.log("Test submitted successfully:", userTest.id);

         res.json({
            message: "Test submitted successfully",
            score: totalScore,
            maxScore: questions.reduce((sum, q) => sum + q.points, 0),
            requiresManualGrading: (hasTextQuestions && allTextQuestionsAnswered),
            status: testStatus,
            detailedResults
        });
    } catch (error) {
        console.error("Error submitting test:", error);


        // !!!!!!!!!!!!!!!!!!!!
        if (error.name === 'SequelizeValidationError') {
            return res.status(400).json({
                message: "Validation error",
                errors: error.errors.map(e => e.message)
            });
        }

        res.status(500).json({
            message: "Internal Server Error",
            error: error.message
        });
    }
};

const cleanupInactiveTests = async () => {
    try {
        const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);

        const inactiveTests = await UserTest.findAll({
            where: {
                status: 'in_progress',
                updatedAt: {
                    [Op.lt]: twoMinutesAgo
                }
            }
        });

        for (const test of inactiveTests) {
            await UserAnswer.destroy({
                where: { userTestId: test.id }
            });
            await test.destroy();
        }

        console.log(`Cleaned up ${inactiveTests.length} inactive tests`);
    } catch (error) {
        console.error("Error cleaning up inactive tests:", error);
    }
};


const calculateAverageScore = (results, totalPoints) => {
    if (!results || !results.length || !totalPoints) return 0;

    const completedResults = results.filter(r =>
        r.status === 'completed' || r.status === 'graded'
    );

    if (!completedResults.length) return 0;

    const sum = completedResults.reduce((total, result) => {
        return total + (result.score || 0);
    }, 0);

    const average = sum / completedResults.length;
    return Math.round((average / totalPoints) * 100);
};

const calculateCompletionRate = (results) => {
    if (!results || !results.length) return 0;

    const completedCount = results.filter(r =>
        r.status === 'completed' || r.status === 'graded'
    ).length;

    return Math.round((completedCount / results.length) * 100);
};

const calculateAverageDuration = (results, test) => {
    if (!results || !results.length) return 'N/A';

    const completedResults = results.filter(r =>
        r.status === 'completed' || r.status === 'graded'
    );
    if (!completedResults.length) return 'N/A';

    const totalSeconds = completedResults.reduce((sum, result) => {
        return sum + (test.duration - Math.floor(result.timeLeft / 60));
    }, 0);

    const avgMinutes = totalSeconds / completedResults.length;

    return `${avgMinutes} ${avgMinutes === 1 ? 'minute' : 'minutes'}`;
};

const calculateScoreDistribution = (results, totalPoints) => {
    const distribution = {
        '0-49': 0,
        '50-79': 0,
        '80-100': 0
    };

    if (!results || !results.length || !totalPoints) return distribution;

    results.forEach(result => {
        if (result.score === null || result.score === undefined) return;

        const percentage = Math.round((result.score / totalPoints) * 100);

        if (percentage < 50) {
            distribution['0-49']++;
        } else if (percentage < 80) {
            distribution['50-79']++;
        } else {
            distribution['80-100']++;
        }
    });

    return distribution;
};

const getTestResults = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ message: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({ message: "Unauthorized: User not found" });
        }

        const { id } = req.params;

        // include for virtual totalPoints, attrib pt calc totalPoints
        const test = await Test.findByPk(id, {
            attributes: ['id', 'title', 'courseId', 'createdAt', 'duration'],
            include: [{
                model: Question,
                attributes: ['points']
            }]
        });
        
        if (!test) {
            return res.status(404).json({ message: "Test not found" });
        }

        const results = await UserTest.findAll({
            where: { testId: id },
            include: [
                {
                    model: User,
                    attributes: ['id', 'name', 'email']
                },
                {
                    model: Test,
                    include: [{
                        model: Question,
                        attributes: ['points']
                    }]
                }
            ],
            order: [['completedAt', 'DESC']]
        });


        res.json({
            success: true,
            test: test,
            results: results,
            totalPoints: test.totalPoints,
            averageScore: calculateAverageScore(results, test.totalPoints),
            completionRate: calculateCompletionRate(results),
            averageDuration: calculateAverageDuration(results, test),
            scoreDistribution: calculateScoreDistribution(results, test.totalPoints)
        });
    } catch (error) {
        console.error("Error fetching test results:", error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};


const getTestWithCourse = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ message: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({ message: "Unauthorized: User not found" });
        }

        const { id } = req.params;
        const test = await Test.findByPk(id, {
            include: [
                {
                    model: Course,
                    attributes: ['id', 'title', 'image']
                },
                {
                    model: Question,
                    include: [Answer]
                }
            ]
        });

        if (!test) {
            return res.status(404).json({ message: "Test not found" });
        }

        res.json({
            id: test.id,
            title: test.title,
            description: test.description,
            duration: test.duration,
            totalPoints: test.totalPoints,
            course: test.Course ? {
                id: test.Course.id,
                title: test.Course.title,
                image: test.Course.image
            } : null,
            questions: test.Questions.map(q => ({
                id: q.id,
                text: q.text,
                points: q.points,
                answers: q.Answers
            }))
        });

    } catch (error) {
        console.error("Error fetching test with course:", error);
        
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: "Unauthorized: Invalid token" });
        }
        
        res.status(500).json({ 
            message: "Internal Server Error",
            error: error.message 
        });
    }
};


module.exports = {
    createTest, updateTest, getTestsForCourse, getTestById, deleteTest, saveTestProgress,
    getTestProgress, submitTest, cleanupInactiveTests, getTestResults, getTestWithCourse };