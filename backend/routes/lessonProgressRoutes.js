const express = require('express');
const { createProgress, getCompletedLessons, checkLessonCompletion } = require('../controllers/lessonProgressController');

const router = express.Router();

router.post('/:lessonId', createProgress);

router.get('/my-completed', getCompletedLessons);

router.get('/:lessonId/status', checkLessonCompletion);

module.exports = router;