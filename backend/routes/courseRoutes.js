const express = require('express');
const multer = require('multer');
const { createCourse, getCourseImage, getNewestCourses, getPopularCourses, getTeachingCourses,
    getCourseInfoById, modifyCourse, deleteCourse, removeLessonFromCourse, removeQuizFromCourse,
    removeStudentFromCourse, searchCourses, getLessons, getTests, getAllCoursesAlphabetical, getCoursesByType} = require('../controllers/courseController');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() }); // Salveaza imaginea in memorie

router.post('/create-course', upload.single('image'), createCourse);

router.get('/search', searchCourses);

router.get('/image/:title', getCourseImage);

router.get('/newest-courses', getNewestCourses);

router.get('/popular-courses', getPopularCourses);

router.get('/type/:type', getCoursesByType);

router.get('/teaching-courses', getTeachingCourses);

router.get('/all-alphabetical', getAllCoursesAlphabetical);

router.get('/:id', getCourseInfoById);

router.put('/modify-course/:id', upload.single('image'), modifyCourse);

router.delete('/delete-course/:id', deleteCourse);

router.delete('/:courseId/remove-lesson/:lessonId', removeLessonFromCourse);

router.delete('/:courseId/remove-quiz/:quizId', removeQuizFromCourse);

router.delete('/:courseId/remove-student/:studentId', removeStudentFromCourse);

router.get('/:courseId/lessons', getLessons);

router.get('/:courseId/tests', getTests);

module.exports = router;
