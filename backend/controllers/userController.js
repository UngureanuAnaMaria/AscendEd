const { sendActivationEmail, sendResetPasswordEmail, sendSpecificEmail } = require('../services/emailService');
const { User } = require('../models/User');
const { Course } = require('../models/Course');
const { v4: uuidv4 } = require('uuid');
const { Op } = require('sequelize');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const e = require('express');
const { TeacherApplication } = require('../models/associations');

const defaultImagePath = path.join(__dirname, '..', 'images', 'profile.jpg');
const defaultImageBuffer = fs.readFileSync(defaultImagePath);


const registerUser = async (req, res) => {
    try {
        const { email, password, name, role } = req.body;
        const image = req.file ? req.file.buffer : null;

        const existingUserByName = await User.findOne({ where: { name: name } });
        if (existingUserByName) {
            return res.status(400).json({ error: 'Username already exists. Please choose another one.' });
        }

        const existingUserByEmail = await User.findOne({ where: { email: email } });
        if (existingUserByEmail) {
            return res.status(400).json({ error: 'Email already exists. Please choose another one.' });
        }

        const saltRounds = 10;  // Numarul de "rounds" pentru crearea unui salt
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const activationToken = uuidv4();
        const expirationTime = 24 * 60 * 60 * 1000; // 24 de ore
        const activationTokenExpiry = new Date(Date.now() + expirationTime);

        const newUser = await User.create({
            email,
            password: hashedPassword,
            name,
            role,
            image: image ? image : defaultImageBuffer,
            activationToken,
            activationTokenExpiry,
            isActive: false,
        });

        await sendActivationEmail(newUser.email, activationToken);

        res.status(201).send({ message: 'Registration successful. Please check your email for activation.' });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).send({ message: 'Registration error. Please try again later.' });
    }
};


const activateAccount = async (req, res) => {
    try {
        const { token } = req.params;
        const { ee } = req.query;

        const email = ee ? decodeURIComponent(ee) : null;

        const user = await User.findOne({
            where: { email: email },
        });

        if (user.isActive) {
            return res.redirect(`${process.env.FRONTEND_URL}/error-register?message=Account was already activated`);
        }

        const userByActivationToken = await User.findOne({
            where: { activationToken: token },
        });

        if (!userByActivationToken) {
            return res.redirect(`${process.env.FRONTEND_URL}/error-register?message=Invalid or expired activation token`);
        }

        const currentTime = new Date();
        if (currentTime > userByActivationToken.activationTokenExpiry) {
            await userByActivationToken.destroy();
            return res.redirect(
                `${process.env.FRONTEND_URL}/error-register?message=Activation token expired. Please register again`
            );
        }

        user.isActive = true;
        user.activationToken = null;
        user.activationTokenExpiry = null;
        await user.save();

        return res.redirect(`${process.env.FRONTEND_URL}/success-register`);
    } catch (error) {
        console.error('Error during account activation:', error);
        return res.redirect(
            `${process.env.FRONTEND_URL}/error-register?message=Account activation failed.`
        );
    }
};


const loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {

        const user = await User.findOne({ where: { email: email } });
        if (!user) {
            return res.status(400).send({ message: 'Invalid email or account does not exist.' });
        }

        await user.update({ authToken: null }); // Reset authToken to null before login

        if (!user.isActive) {
            return res.status(400).send({ message: 'Account is not active. Please check your email for activation.' });
        }

        if (user.authToken) {
            return res.status(400).send({ message: 'User is already logged in.' });
        }

        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) {
            return res.status(400).send({ message: 'Incorrect password.' });
        }

        const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, process.env.JWT_SECRET);

        await user.update({ authToken: token });

        res.status(200).send({ message: 'Login successful', token });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).send({ message: 'Internal error. Please try again later.' });
    }
};


const forgotPassword = async (req, res) => {
    const { email } = req.body;

    try {
        const user = await User.findOne({ where: { email } });
        if (!user) {
            return res.status(400).send({ message: 'User not found.' });
        }

        const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
        const resetCodeExpiry = new Date(Date.now() + 3600000); // 1 ora

        await user.update({
            resetToken: resetCode,
            resetTokenExpiry: resetCodeExpiry
        });

        await sendResetPasswordEmail(user.email, resetCode);

        res.status(200).send({ message: 'Reset code sent to your email.' });
    } catch (error) {
        console.error('Error sending reset code:', error);
        res.status(500).send({ message: 'Internal error. Please try again later.' });
    }
};


const verifyResetCode = async (req, res) => {
    const { email, code } = req.body;

    try {
        if (!email || !code) {
            return res.status(400).json({ success: false, message: 'Email and reset code are required' });
        }

        const user = await User.findOne({
            where: {
                email,
                resetToken: code,
                resetTokenExpiry: {
                    [Op.gt]: new Date() // verif ca codul nu a expirat
                }
            }
        });

        if (!user) {
            return res.status(400).json({ success: false, message: 'Invalid or expired reset code' });
        }

        const emailHashed = await bcrypt.hash(email, 10);

        return res.status(200).json({ success: true, message: 'Reset code is valid', emailHashed: emailHashed });

    } catch (error) {
        console.error('Error verifying reset code:', error);
        return res.status(500).json({ success: false, message: 'Internal server error' });
    }
};


const resetPassword = async (req, res) => {
    try {
        const { email, newPassword } = req.body;

        const user = await User.findOne({ where: { email } });
        if (!user) return res.status(400).json({ message: 'User not found' });

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await user.update({
            password: hashedPassword,
            resetToken: null,
            resetTokenExpiry: null
        });

        res.json({ message: 'Password reset successfully' });
    } catch (error) {
        console.error('Error resetting password:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};


const logoutUser = async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        return res.status(400).send({ message: 'No token provided' });
    }

    console.log('Token:', token);
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        console.log('id:', decoded.id);
        console.log('email:', decoded.email);

        const user = await User.findOne({ where: { id: decoded.id } });
        if (!user) {
            return res.status(400).send({ message: 'User not found.' });
        }

        console.log('User:', user);

        //stergere token
        await user.update({ authToken: null });

        res.status(200).send({ message: 'Logout successful' });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).send({ message: 'Internal error. Please try again later.' });
    }
};


const isUserLoggedIn = async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        return res.status(200).send({ isLoggedIn: false });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findOne({ where: { id: decoded.id, authToken: token } });
        if (!user) {
            return res.status(200).send({ isLoggedIn: false });
        }

        return res.status(200).send({ isLoggedIn: true, role: user.role });
    } catch (error) {
        console.error('Authentication error:', error);
        return res.status(500).send({ message: 'Internal error. Please try again later.' });
    }
};


async function createRootAdmin() {
    try {
        const existingAdmin = await User.findOne({ where: { role: 'admin', name: 'admin' } });

        if (!existingAdmin) {
            const saltRounds = 10;
            const hashedPassword = await bcrypt.hash(process.env.ROOT_ADMIN_PASSWORD, saltRounds);
            await User.create({
                name: process.env.ROOT_ADMIN_USERNAME,
                email: process.env.ROOT_ADMIN_EMAIL,
                password: hashedPassword,
                role: 'admin',
                isActive: true,
            });

            console.log('Admin account created successfully.');
        } else {
            console.log('Admin account already exists.');
        }
    } catch (error) {
        console.error('Error creating root admin:', error);
    }
}

const getUserInfoById = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);

        if (!user) {
            return res.status(404).send({ message: 'User not found.' });
        }

        res.json({ user });
    } catch (error) {
        console.error('Error fetching user info:', error);
        res.status(500).send({ message: 'Internal Server Error' });
    }
}

const getUserImageById = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);

        if (!user || !user.image) {
            return res.status(404).json({ message: "Image not found" });
        }

        // Setează header pentru imagine
        res.setHeader("Content-Type", "image/png");
        res.send(user.image);
    } catch (error) {
        console.error("Error fetching user image:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};


const getMyInfo = async (req, res) => {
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

        console.log("User data:", user.image);

        res.json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                image: user.image,
                teachingCourses: user.teachingCourses,
            },
        });
    } catch (error) {
        console.error("Error fetching user data:", error);
        res.status(500).json({ message: "Internal server error." });
    }
};


const sendTeacherEmail = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ error: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const sender = await User.findByPk(decoded.id);

        const { message, courseOwnerId } = req.body;

        if (!message) {
            return res.status(400).json({ error: "Message is required" });
        }

        // If no specific teacher is selected, send to admin
        const recipient = courseOwnerId
            ? await User.findByPk(courseOwnerId)
            : await User.findOne({ where: { role: 'admin' } });

        if (!recipient) {
            return res.status(404).json({ error: "Recipient not found" });
        }

        // Send the email
        await sendSpecificEmail({
            senderEmail: sender.email,
            senderName: sender.name,
            recipientEmail: recipient.email,
            recipientName: recipient.name,
            message,
            courseTitle: courseOwnerId ? (await Course.findOne({
                where: { owner: courseOwnerId },
                attributes: ['title']
            }))?.title : null
        });

        res.status(200).json({ message: "Email sent successfully" });
    } catch (error) {
        console.error("Error sending teacher email:", error);
        res.status(500).json({
            message: "Internal Server Error",
            error: error.message
        });
    }
};


const sendReplyEmail = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ error: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const teacher = await User.findByPk(decoded.id);

        const { studentEmail, message, courseTitle } = req.body;

        if (!studentEmail || !message) {
            return res.status(400).json({ error: "Student email and message are required" });
        }

        await sendSpecificEmail({
            senderEmail: null,
            senderName: teacher.name,
            recipientEmail: studentEmail,
            recipientName: 'Student',
            message,
            courseTitle
        });

        res.status(200).json({ message: "Reply sent successfully" });
    } catch (error) {
        console.error("Error sending reply email:", error);
        res.status(500).json({
            message: "Internal Server Error",
            error: error.message
        });
    }
};

const getStudentsForTeacherCourses = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ error: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const teacher = await User.findByPk(decoded.id, {
            include: [{
                model: Course,
                as: 'teachingCourses',
                include: [{
                    model: User,
                    as: 'students',
                    attributes: ['id', 'name', 'email'],
                    through: { attributes: [] } // Exclude enrollment details
                }]
            }]
        });

        if (!teacher) {
            return res.status(404).json({ error: "Teacher not found" });
        }

        // Format the response
        const coursesWithStudents = teacher.teachingCourses.map(course => ({
            courseId: course.id,
            courseTitle: course.title,
            students: course.students
        }));

        res.status(200).json({ coursesWithStudents });
    } catch (error) {
        console.error("Error fetching students:", error);
        res.status(500).json({
            message: "Internal Server Error",
            error: error.message
        });
    }
};


const getUsersWithApplications = async (req, res) => {
    try {
        const users = await User.findAll({
            include: [{
                model: TeacherApplication,
                required: false, 
                where: {
                    [Op.or]: [
                        { status: 'pending' },
                        { status: 'approved' }
                    ]
                }
            }],
            where: {
                [Op.or]: [
                    { role: 'student' },
                    { role: 'teacher' }
                ]
            }
        });
        res.json({
            success: true,
            users: users
        });
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({
            success: false,
            error: error.message || "Internal server error"
        });
    }
};

const deleteUser = async (req, res) => {
    try {
        const { userId } = req.params;
        await User.destroy({ where: { id: userId } });

        res.json({
            success: true,
            message: "User deleted successfully"
        });
    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({
            success: false,
            error: error.message || "Internal server error"
        });
    }
};

const makeTeacher = async (req, res) => {
    try {
        const { userId } = req.params;
        const { applicationId } = req.body;

        await User.update({ role: 'teacher' }, { where: { id: userId } });
        await TeacherApplication.update({ status: 'approved' }, { where: { id: applicationId } });

        res.json({
            success: true,
            message: "User promoted to teacher successfully"
        });
    } catch (error) {
        console.error('Error promoting user:', error);
        res.status(500).json({
            success: false,
            error: error.message || "Internal server error"
        });
    }
};

const downloadCV = async (req, res) => {
    try {
        const { userId } = req.params;
        const application = await TeacherApplication.findOne({ where: { userId } });

        if (!application || !application.cv) {
            return res.status(404).json({
                success: false,
                error: "CV not found"
            });
        }

        res.setHeader('Content-Type', application.cvContentType);
        res.setHeader('Content-Disposition', `attachment; filename=CV_${userId}.pdf`);
        res.send(application.cv);
    } catch (error) {
        console.error('Error downloading CV:', error);
        res.status(500).json({
            success: false,
            error: error.message || "Internal server error"
        });
    }
};


const getUserApplication = async (req, res) => {
    try {
        const { userId } = req.params;

        const application = await TeacherApplication.findOne({
            where: { userId },
            include: [{
                model: User,
                attributes: ['id', 'name', 'email', 'role'],
                as: 'User'
            }]
        });

        if (!application) {
            return res.status(404).json({
                success: false,
                error: "Teacher application not found for this user"
            });
        }

        const responseData = {
            id: application.id,
            motivation: application.motivation,
            qualifications: application.qualifications,
            subjects: application.subjects,
            status: application.status,
            createdAt: application.createdAt,
            updatedAt: application.updatedAt,
            User: application.User
        };

        res.json({
            success: true,
            application: responseData
        });

    } catch (error) {
        console.error('Error fetching teacher application:', error);
        res.status(500).json({
            success: false,
            error: error.message || "Internal server error"
        });
    }
};


const updateProfile = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ message: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const { name, email, password } = req.body;
        const image = req.file?.buffer;

        if (name) user.name = name;
        if (email) user.email = email;
        if (password) {
            const saltRounds = 10;
            user.password = await bcrypt.hash(password, saltRounds);
        }
        if (image) user.image = image;

        await user.save();

        res.json({
            success: true,
            message: "Profile updated successfully",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                image: user.image ? user.image.toString('base64') : null
            }
        });
    } catch (error) {
        console.error("Error updating profile:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

module.exports = {
    getUsersWithApplications,
    deleteUser,
    makeTeacher,
    updateProfile,
    downloadCV,
    registerUser,
    activateAccount,
    loginUser,
    forgotPassword,
    verifyResetCode,
    resetPassword,
    logoutUser,
    isUserLoggedIn,
    createRootAdmin,
    getUserInfoById,
    getUserImageById,
    getMyInfo,
    sendTeacherEmail,
    sendReplyEmail,
    getStudentsForTeacherCourses,
    getUserApplication
};
