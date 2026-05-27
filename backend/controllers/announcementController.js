const { Announcement, Course, User } = require('../models/associations');
const jwt = require('jsonwebtoken');

const createAnnouncement = async (req, res) => {
    try {
        const { courseId } = req.params;
        const { content } = req.body;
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

        if (course.owner !== user.id && user.role !== 'admin') {
            return res.status(403).json({ error: "Forbidden: Only course instructors can create announcements" });
        }

        const announcement = await Announcement.create({
            content,
            courseId,
            userId: user.id
        });

        const announcementWithUser = await Announcement.findByPk(announcement.id, {
            include: [{
                model: User,
                attributes: ['id', 'name', 'image']
            }]
        });

        res.status(201).json(announcementWithUser);
    } catch (error) {
        console.error("Error creating announcement:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
};

const getCourseAnnouncements = async (req, res) => {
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

        const isEnrolled = await user.hasEnrolledCourse(courseId);
        const isTeacher = await Course.findOne({
            where: { id: courseId, owner: user.id }
        });

        if (!isEnrolled && !isTeacher && user.role !== 'admin') {
            return res.status(403).json({ error: "Forbidden: You must be enrolled in the course to view announcements" });
        }

        const announcements = await Announcement.findAll({
            where: { courseId },
            include: [{
                model: User,
                attributes: ['id', 'name', 'image']
            }],
            order: [['createdAt', 'DESC']]
        });

        res.json(announcements);
    } catch (error) {
        console.error("Error fetching announcements:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
};

const deleteAnnouncement = async (req, res) => {
    try {
        const { announcementId } = req.params;
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({ error: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({ error: "Unauthorized: User not found" });
        }

        const announcement = await Announcement.findByPk(announcementId);
        if (!announcement) {
            return res.status(404).json({ error: "Announcement not found" });
        }

        if (announcement.userId !== user.id && user.role !== 'admin') {
            const course = await Course.findByPk(announcement.courseId);
            if (course.owner !== user.id) {
                return res.status(403).json({ error: "Forbidden: You don't have permission to delete this announcement" });
            }
        }

        await announcement.destroy();
        res.json({ message: "Announcement deleted successfully" });
    } catch (error) {
        console.error("Error deleting announcement:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
};


const editAnnouncement = async (req, res) => {
    try {
        const { announcementId } = req.params;
        const { content } = req.body;
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({ error: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({ error: "Unauthorized: User not found" });
        }

        const announcement = await Announcement.findByPk(announcementId);
        if (!announcement) {
            return res.status(404).json({ error: "Announcement not found" });
        }

        if (announcement.userId !== user.id && user.role !== 'admin') {
            return res.status(403).json({ error: "Forbidden: You don't have permission to edit this announcement" });
        }

        const updatedAnnouncement = await announcement.update({ content });
        
        const announcementWithUser = await Announcement.findByPk(updatedAnnouncement.id, {
            include: [{
                model: User,
                attributes: ['id', 'name', 'image']
            }]
        });

        res.json(announcementWithUser);
    } catch (error) {
        console.error("Error editing announcement:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
};

module.exports = {
    createAnnouncement,
    getCourseAnnouncements,
    deleteAnnouncement,
    editAnnouncement
};