const { Lesson } = require('../models/Lesson');
const { Op } = require('sequelize');
const jwt = require('jsonwebtoken');
const { User } = require('../models/User');
const { Course } = require('../models/Course');

const createLesson = async (req, res) => {
    try {
        const { title, description, courseId } = req.body;

        if (!title) {
            return res.status(400).json({ message: "Title is required" });
        }

        console.log("1");
        const existingLessonByTitle = await Lesson.findOne({ where: { title, courseId } });
        if (existingLessonByTitle) {
            return res.status(400).json({ message: "Lesson with the same title already exists in this course." });
        }

        console.log("2");

        if (!description && !req.files?.pdf && !req.files?.video) {
            return res.status(400).json({ message: "Description, PDF, or Video are required" });
        }

        console.log("3");

        const video = req.files?.video ? req.files.video[0].buffer : null;
        const pdf = req.files?.pdf ? req.files.pdf[0].buffer : null;

        const newLesson = await Lesson.create({
            title,
            description,
            courseId,
            video,
            pdf
        });

        res.status(201).json({ message: "Lesson created successfully", lesson: newLesson });

    } catch (error) {
        console.error("Error during creating lesson:", error);
        return res.status(500).json({ message: "Internal Server Error" });
    }
};


const modifyLesson = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description } = req.body;

        if (!title) {
            return res.status(400).json({ error: "Title is required" });
        }

        const existingLessonByTitle = await Lesson.findOne({ where: {
            title: title,
            id: { [Op.ne]: req.params.id }
        } });

        if (existingLessonByTitle) {
            return res.status(400).json({ error: "Lesson with same title already exists.  Please choose another one." });
        }

        const lesson = await Lesson.findOne({ where: { id : id } });
        if (!lesson) {
            return res.status(404).json({ error: "Lesson not found" });
        }

        const video = req.files?.video ? req.files.video[0].buffer : lesson.video;
        const pdf = req.files?.pdf ? req.files.pdf[0].buffer : lesson.pdf;


        await lesson.update({
            title,
            description,
            video: video,
            pdf: pdf
        });

        return res.json({ message: "Lesson updated successfully" });

    } catch (error) {
        console.error("Error updating lesson:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
};


const DeleteLesson = async (req, res) => {
    try {
        const { id } = req.params;
        
        const lesson = await Lesson.findByPk(id);
        if (!lesson) {
            return res.status(404).json({ error: "Lesson not found" });
        }

        await lesson.destroy();

        return res.json({ message: "Lesson deleted successfully" });
    } catch (error) {
        console.error("Error deleting lesson:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
};

const getLessonInfoById = async (req, res) => {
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
        const lesson = await Lesson.findOne({ where: { id: id } });

        if (!lesson) {
            return res.status(404).json({ error: "Lesson not found" });
        }

        const course = await Course.findByPk(lesson.courseId);

        if (!course) {
            return res.status(404).json({ error: "Course not found" });
        }

        const lessonInfo = {
            id: lesson.id,
            title: lesson.title,
            description: lesson.description,
            video: lesson.video,
            pdf: lesson.pdf,
            courseId: lesson.courseId,
            image: course.image
        };

        console.log(lessonInfo);

        res.json({ lesson: lessonInfo });
    } catch (error) {
        console.error("Error fetching course info:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};



module.exports = { createLesson, DeleteLesson, modifyLesson, getLessonInfoById };