const { Test, Question, Answer, User, UserTest, UserAnswer } = require('../models/associations');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');


const getMyTestResults = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            console.log("No token provided");
            return res.status(401).json({ message: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({ message: "Unauthorized: User not found" });
        }

        const userId = user.id;
        const { userTestId } = req.params;


        const userTest = await UserTest.findOne({
            where: {
                id: userTestId,
                userId: userId
            },
            include: [
                {
                    model: Test,
                    include: [{
                        model: Question,
                        include: [Answer]
                    }]
                },
                {
                    model: UserAnswer,
                    include: [Question]
                }
            ]
        });

        if (!userTest) {
            return res.status(404).json({ message: "Test results not found" });
        }

        const response = {
            test: {
                id: userTest.Test.id,
                title: userTest.Test.title,
                totalPoints: userTest.Test.Questions.reduce((sum, q) => sum + q.points, 0),
                Questions: userTest.Test.Questions.map(q => ({
                    id: q.id,
                    text: q.text,
                    type: q.type,
                    points: q.points,
                    allowPartialScoring: q.allowPartialScoring,
                    Answers: q.Answers.map(a => ({
                        id: a.id,
                        text: a.text,
                        isCorrect: a.isCorrect,
                        order: a.order
                    })).sort((a, b) => a.order - b.order)
                })).sort((a, b) => a.order - b.order)
            },
            results: {
                id: userTest.id,
                score: userTest.score,
                status: userTest.status,
                completedAt: userTest.completedAt,
                feedback: userTest.feedback,
                answers: userTest.UserAnswers.map(ua => ({
                    questionId: ua.questionId,
                    textAnswer: ua.textAnswer,
                    selectedAnswers: ua.selectedAnswers ? JSON.parse(ua.selectedAnswers) : null,
                    isCorrect: ua.isCorrect,
                    pointsAwarded: ua.pointsAwarded,
                    teacherComment: ua.teacherComment,
                }))
            }
        };

        res.json(response);
    } catch (error) {
        console.error("Error fetching test results:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};


const getTestSubmission = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            console.log("No token provided");
            return res.status(401).json({ message: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            console.log("User not found:", decoded.id);
            return res.status(401).json({ message: "Unauthorized: User not found" });
        }

        const { userTestId } = req.params;

        const userTest = await UserTest.findOne({
            where: { id: userTestId },
            include: [
                { model: User, atributtes: ['id', 'name', 'email'] },
                {
                    model: UserAnswer,
                    include: [Question]
                },
                {
                    model: Test,
                    include: [{
                        model: Question,
                        include: [Answer]
                    }]
                }
            ]
        });


        if (!userTest) {
            return res.status(404).json({ message: "Test submission not found" });
        }

        // fara ,get({ plain: true }) ar returna un obiect Sequelize, care contine metodele de instanta
        // si alte informatii interne, ceea ce nu este necesar pentru raspunsul API-ului
        res.json({
            userTest: {
                ...userTest.get({ plain: true }),
                UserAnswers: userTest.UserAnswers.map(ua => ({
                    ...ua.get({ plain: true }),
                    selectedAnswers: ua.selectedAnswers ? JSON.parse(ua.selectedAnswers) : null
                }))
            }
        });
    } catch (error) {
        console.error("Error fetching test submission:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const gradeTestSubmission = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            console.log("No token provided");
            return res.status(401).json({ message: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            console.log("User not found:", decoded.id);
            return res.status(401).json({ message: "Unauthorized: User not found" });
        }

        const { userTestId } = req.params;
        const { grades, comments, feedback } = req.body;

        const userTest = await UserTest.findOne({
            where: { id: userTestId },
            include: [UserAnswer]
        });

        if (!userTest) {
            return res.status(404).json({ message: "Test submission not found" });
        }

        await Promise.all(
            Object.entries(grades || {}).map(async ([questionId, points]) => {
                const userAnswer = userTest.UserAnswers.find(a => a.questionId === questionId);
                if (userAnswer) {
                    await userAnswer.update({
                        pointsAwarded: points,
                        teacherComment: comments[questionId] || null
                    });
                }
            })
        );

        await Promise.all(
            Object.entries(comments || {}).map(async ([questionId, comment]) => {
                if (grades && grades[questionId] !== undefined) return;

                const userAnswer = userTest.UserAnswers.find(a => a.questionId === questionId);
                if (userAnswer) {
                    await userAnswer.update({
                        teacherComment: comment
                    });
                }
            })
        );

        const totalScore = userTest.UserAnswers.reduce((sum, ua) => {
            return sum + (ua.pointsAwarded || 0);
        }, 0);

        await userTest.update({
            score: totalScore,
            status: 'graded',
            feedback: feedback || null
        });

        res.json({
            message: "Grades and comments saved successfully",
            totalScore,
            feedback
        });

    } catch (error) {
        console.error("Error grading test submission:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};


const getCompletedTests = async (req, res) => {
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

        const completedTests = await UserTest.findAll({
            where: {
                userId: user.id,
            },
            attributes: ['testId'],
            group: ['testId'] // Grupează după testId pentru a evita duplicatele
        });

        res.json({
            completedTests: completedTests.map(test => ({
                testId: test.testId
            }))
        });
    } catch (error) {
        console.error("Error getting completed tests:", error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: "Unauthorized: Invalid token" });
        }
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const getAllStudentCompletedTests = async (req, res) => {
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

        const completedTests = await UserTest.findAll({
            where: {
                userId: user.id,
                status: { [Op.not]: 'in_progress' } // Only completed/graded tests
            },
            include: [{
                model: Test,
                attributes: ['id', 'title']
            }],
            order: [['completedAt', 'DESC']]
        });


        console.log("Completed tests:", completedTests);

        res.json({
            completedTests: completedTests.map(test => ({
                id: test.id,
                testId: test.testId,
                title: test.Test.title,
                score: test.score,
                status: test.status,
                completedAt: test.completedAt
            }))
        });
    } catch (error) {
        console.error("Error getting all completed tests:", error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: "Unauthorized: Invalid token" });
        }
        res.status(500).json({ message: "Internal Server Error" });
    }
};


module.exports = { getMyTestResults, getTestSubmission, gradeTestSubmission, getCompletedTests, getAllStudentCompletedTests };