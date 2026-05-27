const { Course } = require('../models/Course');
const { User } = require('../models/User');
const { Lesson } = require('../models/Lesson');
const { Test } = require('../models/Test');
const { Enrollment } = require('../models/associations.js');
const { UserTest } = require('../models/UserTest');
const { UserAnswer } = require('../models/UserAnswer');
const { Question } = require('../models/Question');
const { Answer } = require('../models/Answer');
const sequelize = require('../config/database');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const { Op } = require('sequelize');
const { CourseReviews } = require('../models/CourseReviews');
const { LessonReviews } = require('../models/LessonReviews');



const defaultImagePath = path.join(__dirname, '..', 'images', 'course.avif');
const defaultImageBuffer = fs.readFileSync(defaultImagePath);

const createCourse = async (req, res) => {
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

        if (!req.body.title) {
            return res.status(400).json({ message: "Title is required" });
        }

        if (!req.body.type) {
            return res.status(400).json({ message: "Type is required" });
        }

        const existingCourseByTitle = await Course.findOne({ where: { title: req.body.title } });
        if (existingCourseByTitle) {
            return res.status(400).json({ message: "Course with the same title already exists. Please choose another one." });
        }

        const { title, description, type } = req.body;
        const image = req.file ? req.file.buffer : defaultImageBuffer;

        const newCourse = await Course.create({
            title,
            description,
            type,
            image: image,
            owner: user.id,
        });

        await user.addTeachingCourse(newCourse);

        const updatedUser = await User.findByPk(user.id, { include: { model: Course, as: "teachingCourses" } });

        console.log("Updated Teaching Courses:", updatedUser.teachingCourses.map(course => ({
            id: course.id,
            title: course.title
        })));

        res.status(201).json({ message: "Course created successfully", course: newCourse });
    } catch (error) {
        console.error("Error during creating course:", error);

        return res.status(500).json({ message: "Internal Server Error" });
    }
};


const modifyCourse = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, type } = req.body;

        if (!title) {
            return res.status(400).json({ error: "Title is required" });
        }

        const existingCourseByTitle = await Course.findOne({
            where: {
                title: title,
                id: { [Op.ne]: req.params.id }  // Exclude cursul cu id ul curent
            }
        });

        if (existingCourseByTitle) {
            return res.status(400).json({ message: "Course with same title already exists.  Please choose another one." });
        }

        const course = await Course.findOne({ where: { id: id } });
        if (!course) {
            return res.status(404).json({ error: "Course not found" });
        }

        console.log("req.file", req.file);

        // Update daca exista imagine noua, altfel pastreaza imaginea veche
        const newImage = req.file ? req.file.buffer : course.image;

        console.log("newImage", newImage);

        await course.update({
            title,
            description,
            type,
            image: newImage,
        });

        return res.json({ message: "Course updated successfully" });

    } catch (error) {
        console.error("Error updating course:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
};

const deleteCourse = async (req, res) => {
    try {
        const { id } = req.params;
        const token = req.headers.authorization?.split(' ')[1];

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({ error: "Unauthorized: User not found!" });
        }

        const course = await Course.findOne({
            where: { id, owner: user.id }
        });

        if (!course) {
            return res.status(404).json({ error: "Course not found or you don't have permission to delete it" });
        }

        await sequelize.transaction(async (t) => {
            const lessons = await Lesson.findAll({ where: { courseId: id }, transaction: t });
            const lessonIds = lessons.map(lesson => lesson.id);
            
            if (lessonIds.length > 0) {
                await LessonReviews.destroy({ 
                    where: { lessonId: lessonIds },
                    transaction: t 
                });
            }

            await Lesson.destroy({ 
                where: { courseId: id },
                transaction: t 
            });

            const quizzes = await Test.findAll({ where: { courseId: id }, transaction: t });
            const quizIds = quizzes.map(quiz => quiz.id);
            
            if (quizIds.length > 0) {
                const userTests = await UserTest.findAll({ 
                    where: { testId: quizIds },
                    transaction: t 
                });
                const userTestIds = userTests.map(ut => ut.id);
                
                if (userTestIds.length > 0) {
                    await UserAnswer.destroy({ 
                        where: { userTestId: userTestIds },
                        transaction: t 
                    });
                }

                await UserTest.destroy({ 
                    where: { testId: quizIds },
                    transaction: t 
                });

                const questions = await Question.findAll({ 
                    where: { testId: quizIds },
                    transaction: t 
                });
                const questionIds = questions.map(q => q.id);
                
                if (questionIds.length > 0) {
                    await Answer.destroy({ 
                        where: { questionId: questionIds },
                        transaction: t 
                    });
                }

                await Question.destroy({ 
                    where: { testId: quizIds },
                    transaction: t 
                });
            }

            await Test.destroy({ 
                where: { courseId: id },
                transaction: t 
            });

            await CourseReviews.destroy({ 
                where: { courseId: id },
                transaction: t 
            });

            await Enrollment.destroy({ 
                where: { courseId: id },
                transaction: t 
            });

            await course.destroy({ transaction: t });
        });

        return res.json({ message: "Course and all associated data deleted successfully" });
    } catch (error) {
        console.error("Error deleting course:", error);
        
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: "Invalid token" });
        }

        res.status(500).json({ error: "Internal Server Error" });
    }
};


const getCourseImage = async (req, res) => {
    try {
        const { title } = req.params;

        const course = await Course.findOne({ where: { title: title } });

        if (!course || !course.image) {
            console.log("Image not found");
            return res.status(404).json({ message: "Image not found" });
        }

        // Seteaza header pentru imagine
        res.setHeader("Content-Type", "image/png");
        res.send(course.image);
    } catch (error) {
        console.error("Error fetching course image:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const getNewestCourses = async (req, res) => {
    try {
        const courses = await Course.findAll({
            order: [["createdAt", "DESC"]], limit: 7,
            attributes: ["id", "title", "type", "image", "description", "owner"]
        });

        if (courses.length === 0) {
            return res.status(404).json({ message: "No courses found" });
        }

        //!!!!!!!!!!!!!!!!!!!!!!!!!
        const coursesImageOwner = await Promise.all(
            courses.map(async (course) => {
                let ownerInfo = null;

                try {
                    const userResponse = await axios.get(`http://localhost:5000/api/users/info/${course.owner}`);
                    const user = userResponse.data.user;

                    ownerInfo = {
                        name: user.name,
                        profileImage: `http://localhost:5000/api/users/image/${course.owner}`
                    };
                } catch (error) {
                    console.error(`Error fetching owner info for course ${course.id}:`, error);
                }

                return {
                    ...course.toJSON(),
                    image: `http://localhost:5000/api/courses/image/${encodeURIComponent(course.title)}`,
                    owner: ownerInfo
                };
            })
        );

        res.json(coursesImageOwner);
    } catch (error) {
        console.error("Error fetching newest courses:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
}

const getPopularCourses = async (req, res) => {
    try {
        const courses = await Course.findAll({
            order: [["createdAt", "ASC"]], limit: 7,
            attributes: ["id", "title", "type", "image", "description", "owner"]
        });

        if (courses.length === 0) {
            return res.status(404).json({ message: "No courses found" });
        }

        //!!!!!!!!!!!!!!!!!!!!!!!!!
        const coursesImageOwner = await Promise.all(
            courses.map(async (course) => {
                let ownerInfo = null;

                try {
                    const userResponse = await axios.get(`http://localhost:5000/api/users/info/${course.owner}`);
                    const user = userResponse.data.user;

                    ownerInfo = {
                        name: user.name,
                        profileImage: `http://localhost:5000/api/users/image/${course.owner}`
                    };
                } catch (error) {
                    console.error(`Error fetching owner info for course ${course.id}:`, error);
                }

                return {
                    ...course.toJSON(),
                    image: `http://localhost:5000/api/courses/image/${encodeURIComponent(course.title)}`,
                    owner: ownerInfo
                };
            })
        );

        res.json(coursesImageOwner);
    } catch (error) {
        console.error("Error fetching newest courses:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
}


const getCoursesByType = async (req, res) => {
    try {
        const { type } = req.params;
        
        const courses = await Course.findAll({
            where: { type },
            order: [["createdAt", "DESC"]],
            attributes: ["id", "title", "type", "image", "description", "owner"]
        });

        if (courses.length === 0) {
            return res.status(404).json({ message: "No courses found for this type" });
        }

        const coursesWithOwnerInfo = await Promise.all(
            courses.map(async (course) => {
                let ownerInfo = null;
                try {
                    const userResponse = await axios.get(`http://localhost:5000/api/users/info/${course.owner}`);
                    const user = userResponse.data.user;
                    ownerInfo = {
                        name: user.name,
                        profileImage: `http://localhost:5000/api/users/image/${course.owner}`
                    };
                } catch (error) {
                    console.error(`Error fetching owner info for course ${course.id}:`, error);
                }
                return {
                    ...course.toJSON(),
                    image: `http://localhost:5000/api/courses/image/${encodeURIComponent(course.title)}`,
                    owner: ownerInfo
                };
            })
        );

        res.json(coursesWithOwnerInfo);
    } catch (error) {
        console.error("Error fetching courses by type:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};


const getCourseInfoByTitle = async (req, res) => {
    try {
        const { title } = req.params;
        const course = await Course.findOne({ where: { title: title } });

        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        res.json({ course });
    } catch (error) {
        console.error("Error fetching course info:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
}

const getCourseInfoById = async (req, res) => {
    try {
        // const token = req.headers.authorization?.split(" ")[1];
        // if (!token) {
        //     return res.status(401).json({ message: "Unauthorized: No token provided" });
        // }

        // const decoded = jwt.verify(token, process.env.JWT_SECRET);
        // const user = await User.findByPk(decoded.id);

        // if (!user) {
        //     return res.status(401).json({ message: "Unauthorized: User not found" });
        // }

        const { id } = req.params;
        const course = await Course.findOne({
            where: { id: id },
            include: [
                { model: Lesson, as: "lessons" },
                { model: Test },
                { model: User, as: "students", attributes: ["id", "name", "image"] }
            ]
        });

        if (!course) {
            return res.status(404).json({ error: "Course not found" });
        }

        res.json({ course });
    } catch (error) {
        console.error("Error fetching course info:", error);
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
        const userId = decoded.id;

        const teachingCourses = await Course.findAll({
            where: { owner: userId },
            attributes: ["id", "title"],
        });

        res.status(200).json(teachingCourses);
    } catch (error) {
        console.error("Error fetching teaching courses:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};


const removeStudentFromCourse = async (req, res) => {
    try {
        const { courseId, studentId } = req.params;
        const token = req.headers.authorization?.split(' ')[1];

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const instructor = await User.findByPk(decoded.id);

        if (!instructor) {
            return res.status(401).json({ error: "Unauthorized: User not found!" });
        }

        const course = await Course.findOne({
            where: { id: courseId, owner: instructor.id }
        });

        if (!course) {
            return res.status(403).json({ error: "Permission denied" });
        }

        const deletedCount = await Enrollment.destroy({
            where: { userId: studentId, courseId }
        });

        if (deletedCount === 0) {
            return res.status(404).json({ error: "Enrollment not found" });
        }

        return res.status(200).json({ message: "Student removed successfully" });

    } catch (err) {
        console.error("Error removing student:", err);

        if (err.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: "Invalid token" });
        }

        return res.status(500).json({ error: "Internal server error" });
    }
};


const removeLessonFromCourse = async (req, res) => {
    try {
        const { courseId, lessonId } = req.params;
        const token = req.headers.authorization?.split(' ')[1];

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const instructor = await User.findByPk(decoded.id);

        if (!instructor) {
            return res.status(401).json({ error: "Unauthorized: User not found!" });
        }

        const course = await Course.findOne({
            where: { id: courseId, owner: instructor.id }
        });

        if (!course) {
            return res.status(403).json({ error: "Permission denied" });
        }

        const lesson = await Lesson.findOne({ where: { id: lessonId, courseId } });

        if (!lesson) {
            return res.status(404).json({ error: "Lesson not found" });
        }

        await lesson.destroy();

        return res.status(200).json({ message: "Lesson removed successfully" });

    } catch (err) {
        console.error("Error removing lesson:", err);

        if (err.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: "Invalid token" });
        }

        return res.status(500).json({ error: "Internal server error" });
    }
};


const removeQuizFromCourse = async (req, res) => {
    try {
        const { courseId, quizId } = req.params;
        const token = req.headers.authorization?.split(' ')[1];

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const instructor = await User.findByPk(decoded.id);

        if (!instructor) {
            return res.status(401).json({ error: "Unauthorized: User not found!" });
        }

        const course = await Course.findOne({
            where: { id: courseId, owner: instructor.id }
        });

        if (!course) {
            return res.status(403).json({ error: "Permission denied" });
        }

        const quiz = await Test.findOne({
            where: { id: quizId, courseId }
        });

        if (!quiz) {
            return res.status(404).json({ error: "Quiz not found" });
        }

        await sequelize.transaction(async (t) => {
            const userTests = await UserTest.findAll({
                where: { testId: quizId },
                transaction: t
            });

            const userTestIds = userTests.map(ut => ut.id);
            await UserAnswer.destroy({
                where: { userTestId: userTestIds },
                transaction: t
            });

            await UserTest.destroy({
                where: { testId: quizId },
                transaction: t
            });

            const questions = await Question.findAll({
                where: { testId: quizId },
                transaction: t
            });

            const questionIds = questions.map(q => q.id);
            await Answer.destroy({
                where: { questionId: questionIds },
                transaction: t
            });

            await Question.destroy({
                where: { testId: quizId },
                transaction: t
            });

            await Test.destroy({
                where: { id: quizId },
                transaction: t
            });
        });

        return res.status(200).json({
            success: true,
            message: "Quiz and all associated data removed successfully"
        });

    } catch (err) {
        console.error("Error removing quiz:", err);

        if (err.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                error: "Invalid token"
            });
        }

        return res.status(500).json({
            success: false,
            error: "Internal server error",
            details: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
};


const getLessons = async (req, res) => {
    try {
        console.log("Request received for courseId:", req.params.courseId); // Debugging

        const { courseId } = req.params;
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            console.log("No token provided"); // Debugging
            return res.status(401).json({ error: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            console.log("User not found"); // Debugging
            return res.status(401).json({ error: "Unauthorized: User not found" });
        }

        const course = await Course.findByPk(courseId);
        if (!course) {
            console.log("Course not found"); // Debugging
            return res.status(404).json({ error: "Course not found" });
        }

        const lessons = await Lesson.findAll({
            where: { courseId: courseId },
            order: [['createdAt', 'ASC']],
            attributes: ['id', 'title', 'description', 'createdAt', 'updatedAt']
        });

        console.log("Lessons found:", lessons.length); // Debugging
        return res.status(200).json({ lessons });
    } catch (err) {
        console.error("Error in getLessons:", err); // Debugging
        if (err.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: "Invalid token" });
        }
        return res.status(500).json({ error: "Internal server error" });
    }
};


const getTests = async (req, res) => {
    try {
        const { courseId } = req.params;
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({ error: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({ error: "Unauthorized: User not found" });
        }

        const course = await Course.findByPk(courseId);
        if (!course) {
            return res.status(404).json({ error: "Course not found" });
        }

        const tests = await Test.findAll({
            where: { courseId: courseId },
            order: [['createdAt', 'ASC']],
            attributes: ['id', 'title', 'description', 'createdAt', 'updatedAt']
        });

        return res.status(200).json({ tests });
    } catch (err) {
        console.error("Error in getTests:", err);
        if (err.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: "Invalid token" });
        }
        return res.status(500).json({ error: "Internal server error" });
    }
};

const getAllCoursesAlphabetical = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ error: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userId = decoded.id;

        const courses = await Course.findAll({
            order: [["title", "ASC"]],
            attributes: ["id", "title", "owner"],
            include: [{
                model: Enrollment,
                where: { userId: userId },
                attributes: [] 
            }]
        });

        res.json(courses);
    } catch (error) {
        console.error("Error fetching enrolled courses:", error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: "Invalid token" });
        }
        res.status(500).json({ 
            message: "Internal Server Error",
            error: error.message
        });
    }
};

const searchCourses = async (req, res) => {
    try {
        const { query } = req.query;

        console.log("Search query:", query); // Debugging
        
        if (!query || query.trim() === '') {
            return res.status(400).json({ message: "Search query is required" });
        }

        const courses = await Course.findAll({
            where: {
                [Op.or]: [
                    { title: { [Op.iLike]: `%${query}%` } },
                    { description: { [Op.iLike]: `%${query}%` } },
                    { type: { [Op.iLike]: `%${query}%` } }
                ]
            },
            attributes: ["id", "title", "type", "image", "description", "owner"],
            limit: 20
        });

        if (courses.length === 0) {
            return res.status(404).json({ message: "No courses found matching your search" });
        }

        const coursesWithOwnerInfo = await Promise.all(
            courses.map(async (course) => {
                let ownerInfo = null;
                try {
                    const user = await User.findByPk(course.owner, {
                        attributes: ['name']
                    });
                    ownerInfo = {
                        name: user.name,
                        profileImage: `http://localhost:5000/api/users/image/${course.owner}`
                    };
                } catch (error) {
                    console.error(`Error fetching owner info for course ${course.id}:`, error);
                }
                return {
                    ...course.toJSON(),
                    image: `http://localhost:5000/api/courses/image/${encodeURIComponent(course.title)}`,
                    owner: ownerInfo
                };
            })
        );

        res.json(coursesWithOwnerInfo);
    } catch (error) {
        console.error("Error searching courses:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

module.exports = {
    createCourse, getCourseImage, getNewestCourses, getPopularCourses,
    getCourseInfoByTitle, getCourseInfoById, getTeachingCourses, modifyCourse, deleteCourse, removeLessonFromCourse,
    removeStudentFromCourse, removeQuizFromCourse, getLessons, getTests, getAllCoursesAlphabetical, getCoursesByType,
    searchCourses
};
