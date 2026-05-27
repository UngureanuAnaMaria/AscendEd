const express = require('express');
const { createTest, updateTest,getTestsForCourse, getTestById, deleteTest, saveTestProgress, getTestProgress, 
    submitTest, getTestResults, getTestWithCourse } = require('../controllers/testController');

const router = express.Router();


router.post('/create-test', createTest);

router.get('/course/:courseId/tests', getTestsForCourse);

router.get('/:id', getTestById);

router.delete('/:id', deleteTest);

router.put('/update-quiz/:id', updateTest);

router.post('/:id/save-progress', saveTestProgress);

router.get('/:id/progress', getTestProgress);

router.post('/:id/submit', submitTest);

router.get('/:id/results', getTestResults);

router.get('/:id/course', getTestWithCourse);

module.exports = router;
