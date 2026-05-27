const { TeacherApplication } = require('../models/TeacherApplications');
const { User } = require('../models/User');
const jwt = require('jsonwebtoken');

const submitApplication = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ 
                success: false,
                error: "Unauthorized: No token provided" 
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({ 
                success: false,
                error: "Unauthorized: User not found" 
            });
        }

        const { motivation, qualifications, subjects } = req.body;
        const userId = user.id;

        console.log('Received application data:', req.body);
        console.log('Received file:', req.file);

        if (!req.file) {
            return res.status(400).json({
                success: false,
                error: "CV file is required"
            });
        }

        const cvFile = req.file; // Using req.file, not req.files.cv

        if (!cvFile.mimetype.includes('pdf')) {
            return res.status(400).json({
                success: false,
                error: "Only PDF files are allowed"
            });
        }

        // Check file size (5MB limit)
        if (cvFile.size > 5 * 1024 * 1024) {
            return res.status(400).json({
                success: false,
                error: "File size must be less than 5MB"
            });
        }

        const application = await TeacherApplication.create({
            motivation,
            qualifications,
            subjects,
            cv: cvFile.buffer, // Using buffer, not data
            cvContentType: cvFile.mimetype,
            userId
        });

        res.status(201).json({
            success: true,
            applicationId: application.id
        });
    } catch (error) {
        console.error('Error submitting application:', error);
        res.status(500).json({
            success: false,
            error: error.message || "Internal server error"
        });
    }
};


const checkApplication = async (req, res) => {
    try {
         const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ 
                success: false,
                error: "Unauthorized: No token provided" 
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({ 
                success: false,
                error: "Unauthorized: User not found" 
            });
        }

        const application = await TeacherApplication.findOne({
            where: { userId: user.id }
        });

        res.json({
            hasApplication: !!application,
            status: application?.status || null
        });
    } catch (error) {
        console.error('Error checking application:', error);
        res.status(500).json({
            success: false,
            error: "Internal server error"
        });
    }
};

module.exports = {
    submitApplication,
    checkApplication
};