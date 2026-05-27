const express = require('express');
const { checkEnrollment, enrollInCourse, unenrollFromCourse, getEnrolledCourses, 
    getTeachingCourses
 } = require('../controllers/enrollmentsController');

const router = express.Router();

router.get('/check', checkEnrollment);

router.post('/enroll', enrollInCourse);

router.delete('/leave-course', unenrollFromCourse);

router.get('/my-courses', getEnrolledCourses);

router.get('/teaching', getTeachingCourses);


module.exports = router;