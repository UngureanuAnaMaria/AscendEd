const jwt = require('jsonwebtoken');
const sequelize = require('../config/database');
const Sequelize = require('sequelize');
const { User, Course, Enrollment, UserAnswer, UserTest, LessonProgress, LessonReviews, CourseReviews } = require("../models/associations");


const checkEnrollment = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ message: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id, { include: { model: Course, as: "teachingCourses" } });

        if (!user) {
            return res.status(401).json({ message: "Unauthorized: User not found" });
        }

        const { userId, courseId } = req.query;

        const enrollment = await Enrollment.findOne({
            where: { userId, courseId },
        });

        if (enrollment) {
            return res.json({ isEnrolled: true });
        } else {
            return res.json({ isEnrolled: false });
        }
    } catch (err) {
        console.error("Error checking enrollment:", err);
        return res.status(500).json({ error: "Internal server error" });
    }
};


const enrollInCourse = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ message: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id, { 
            include: { model: Course, as: "teachingCourses" } 
        });

        if (!user) {
            return res.status(401).json({ message: "Unauthorized: User not found" });
        }

        const { courseId } = req.body;
        if (!courseId) {
            return res.status(400).json({ message: "Course ID is required" });
        }

        const course = await Course.findByPk(courseId);
        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        const existingEnrollment = await Enrollment.findOne({
            where: { 
                userId: decoded.id, 
                courseId 
            },
        });

        if (existingEnrollment) {
            return res.status(400).json({ message: "User already enrolled in this course" });
        }

        const enrollment = await Enrollment.create({ 
            userId: decoded.id, 
            courseId 
        });

        return res.status(201).json({ 
            success: true,
            message: "Enrollment successful", 
            enrollment 
        });
    } catch (err) {
        console.error("Error enrolling user:", err);
        
        if (err.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: "Invalid token" });
        }
        
        return res.status(500).json({ 
            message: "Internal server error",
            error: err.message 
        });
    }
};

const unenrollFromCourse = async (req, res) => {
    let transaction;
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

        const { courseId } = req.body;
        if (!courseId) {
            return res.status(400).json({ message: "Course ID is required" });
        }

        transaction = await sequelize.transaction();

        const userTests = await UserTest.findAll({
            where: { 
                userId: decoded.id,
                testId: {
                    [Sequelize.Op.in]: sequelize.literal(
                        `(SELECT id FROM "Tests" WHERE "courseId" = '${courseId}')`
                    )
                }
            },
            transaction
        });

        const userTestIds = userTests.map(ut => ut.id);
        await UserAnswer.destroy({
            where: { 
                userTestId: userTestIds 
            },
            transaction
        });

        await UserTest.destroy({
            where: { 
                id: userTestIds 
            },
            transaction
        });

        await LessonProgress.destroy({
            where: {
                userId: decoded.id,
                lessonId: {
                    [Sequelize.Op.in]: sequelize.literal(
                        `(SELECT id FROM "Lessons" WHERE "courseId" = '${courseId}')`
                    )
                }
            },
            transaction
        });

        await LessonReviews.destroy({
            where: {
                userId: decoded.id,
                lessonId: {
                    [Sequelize.Op.in]: sequelize.literal(
                        `(SELECT id FROM "Lessons" WHERE "courseId" = '${courseId}')`
                    )
                }
            },
            transaction
        });

        await CourseReviews.destroy({
            where: {
                userId: decoded.id,
                courseId
            },
            transaction
        });

        const enrollment = await Enrollment.findOne({
            where: { 
                userId: decoded.id, 
                courseId 
            },
            transaction
        });

        if (!enrollment) {
            await transaction.rollback();
            return res.status(404).json({ message: "Enrollment not found" });
        }

        await enrollment.destroy({ transaction });

        await transaction.commit();

        return res.status(200).json({ 
            success: true,
            message: "Successfully unenrolled from course and all related data was removed" 
        });
    } catch (err) {
        // Rollback
        if (transaction) await transaction.rollback();
        
        console.error("Error unenrolling user:", err);
        
        if (err.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: "Invalid token" });
        }
        
        return res.status(500).json({ 
            message: "Internal server error",
            error: err.message 
        });
    }
};

const getEnrolledCourses = async (req, res) => {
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

        const enrollments = await Enrollment.findAll({
            where: { userId: user.id },
            include: [{
                model: Course,
                attributes: ['id', 'title', 'description', 'image']
            }]
        });

        const courses = enrollments.map(enrollment => enrollment.Course);

        console.log("User enrolled courses:", courses);

        res.json({ courses });
    } catch (error) {
        console.error("Error fetching enrolled courses:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const getTeachingCourses = async (req, res) => {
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

        const teachingCourses = await Course.findAll({
            where: { owner: user.id },
            attributes: ['id', 'title', 'description', 'image']
        });

        res.json({ courses: teachingCourses });
    } catch (error) {
        console.error("Error fetching teaching courses:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};


module.exports = { checkEnrollment, enrollInCourse, unenrollFromCourse, getEnrolledCourses,
    getTeachingCourses };