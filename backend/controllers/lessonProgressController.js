const { Lesson } = require('../models/Lesson');
const { LessonProgress } = require('../models/LessonProgress');
const { User } = require('../models/User');
const jwt = require('jsonwebtoken');


const createProgress = async (req, res) => {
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

        const { lessonId } = req.params;

        const lesson = await Lesson.findByPk(lessonId);
        if (!lesson) {
            return res.status(404).json({ message: "Lesson not found" });
        }

        // Check if progress already exists
        const existingProgress = await LessonProgress.findOne({
            where: { 
                lessonId,
                userId: user.id
            }
        });

        // If progress exists and is completed, return it
        if (existingProgress && existingProgress.completed) {
            return res.json({
                completed: true,
                message: "Lesson already marked as completed"
            });
        }

        // If no progress exists or it's not completed, create/update it
        const [progress] = await LessonProgress.upsert({
            lessonId,
            userId: user.id,
            completed: true
        }, {
            returning: true
        });

        res.json({
            completed: progress.completed,
            message: "Lesson marked as completed"
        });

    } catch (error) {
        console.error("Error updating lesson progress:", error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: "Unauthorized: Invalid token" });
        }
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const getCompletedLessons = async (req, res) => {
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

        const completedLessons = await LessonProgress.findAll({
            where: { 
                userId: user.id,
                completed: true
            },
            include: [{
                model: Lesson,
                as: 'lesson',
                attributes: ['id']
            }]
        });

        console.log("Completed Lessons:", completedLessons);

        res.json({
            completedLessons: completedLessons.map(progress => ({
                lessonId: progress.lessonId,
                completedAt: progress.updatedAt
            }))
        });

    } catch (error) {
        console.error("Error getting completed lessons:", error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: "Unauthorized: Invalid token" });
        }
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const checkLessonCompletion = async (req, res) => {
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

        const { lessonId } = req.params;

        const progress = await LessonProgress.findOne({
            where: { 
                lessonId,
                userId: user.id
            }
        });

        res.json({
            completed: progress ? progress.completed : false
        });

    } catch (error) {
        console.error("Error checking lesson completion:", error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: "Unauthorized: Invalid token" });
        }
        res.status(500).json({ message: "Internal Server Error" });
    }
};

module.exports = { createProgress, getCompletedLessons, checkLessonCompletion };