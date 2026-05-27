const express = require('express');
const multer = require('multer');
const { registerUser, activateAccount, loginUser, forgotPassword, verifyResetCode,resetPassword, logoutUser, isUserLoggedIn,
    getUserInfoById, getUserImageById, getMyInfo, sendTeacherEmail, sendReplyEmail, getStudentsForTeacherCourses,
getUsersWithApplications, deleteUser, makeTeacher, downloadCV, getUserApplication, updateProfile } = require('../controllers/userController');
const router = express.Router();

const upload = multer({ storage: multer.memoryStorage() });

router.post('/register', upload.single('image'), registerUser);

router.get('/activate/:token', activateAccount);

router.post('/login', loginUser);

router.post('/forgot-password', forgotPassword);

router.post('/verify-reset-code', verifyResetCode);

router.post('/reset-password', resetPassword);

router.delete('/logout', logoutUser);

router.get('/is-logged-in', isUserLoggedIn);

router.get('/info/:id', getUserInfoById);

router.get('/image/:id', getUserImageById);

router.get('/me', getMyInfo);



router.post('/send-email', sendTeacherEmail);

router.post('/send-reply', sendReplyEmail);

router.get('/teacher/students', getStudentsForTeacherCourses);



router.get('/all-with-applications', getUsersWithApplications);

router.delete('/:userId', deleteUser);

router.put('/:userId/make-teacher', makeTeacher);

router.get('/:userId/cv', downloadCV);

router.get('/:userId/application', getUserApplication);

router.patch('/update-profile', upload.single('image'), updateProfile);

module.exports = router;
