const { Lesson } = require('../models/Lesson');
const { LessonReviews } = require('../models/LessonReviews');
const { User } = require('../models/User');
const { Op } = require('sequelize');
const jwt = require('jsonwebtoken');


const addReview = async (req, res) => {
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
        const { rating, comment } = req.body;

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ message: "Rating must be between 1 and 5" });
        }

        const lesson = await Lesson.findByPk(lessonId);
        if (!lesson) {
            return res.status(404).json({ message: "Lesson not found" });
        }

        const newReview = await LessonReviews.create({
            lessonId,
            userId: user.id,
            rating,
            comment: comment || null
        });

        const reviewWithUser = await LessonReviews.findByPk(newReview.id, {
            include: [{
                model: User,
                attributes: ['id', 'name', 'email', 'image']
            }]
        });

        res.status(201).json({ 
            message: "Review added successfully",
            review: {
                id: reviewWithUser.id,
                rating: reviewWithUser.rating,
                text: reviewWithUser.comment,
                createdAt: reviewWithUser.createdAt,
                user: reviewWithUser.User
            }
        });

    } catch (error) {
        console.error("Error adding review:", error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: "Unauthorized: Invalid token" });
        }
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const getReviews = async (req, res) => {
    try {
        const { lessonId } = req.params;

        const lesson = await Lesson.findByPk(lessonId);
        if (!lesson) {
            return res.status(404).json({ message: "Lesson not found" });
        }

        const reviews = await LessonReviews.findAll({
            where: { lessonId },
            include: [{
                model: User,
                attributes: ['id', 'name', 'email', 'image']
            }],
            order: [['createdAt', 'DESC']]
        });

        res.json({
            reviews: reviews.map(review => ({
                id: review.id,
                rating: review.rating,
                text: review.comment,
                createdAt: review.createdAt,
                user: review.User
            }))
        });

    } catch (error) {
        console.error("Error fetching reviews:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const getMyAverageRating = async (req, res) => {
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

        const reviews = await LessonReviews.findAll({
            where: { 
                lessonId,
                userId: user.id
            },
            attributes: ['rating']
        });

        if (!reviews || reviews.length === 0) {
            return res.status(404).json({ 
                message: "No reviews found for this user and lesson",
                averageRating: 0
            });
        }

        const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
        const averageRating = parseFloat((totalRating / reviews.length).toFixed(1));

        res.json({
            averageRating
        });

    } catch (error) {
        console.error("Error calculating average rating:", error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: "Unauthorized: Invalid token" });
        }
        res.status(500).json({ message: "Internal Server Error" });
    }
};

module.exports = { addReview, getReviews, getMyAverageRating };