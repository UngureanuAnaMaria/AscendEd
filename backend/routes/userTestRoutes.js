const express = require('express');
const { getMyTestResults, getTestSubmission, gradeTestSubmission, getCompletedTests, getAllStudentCompletedTests } = require('../controllers/userTestController');

const router = express.Router();

router.get('/:userTestId/results', getMyTestResults);

router.get('/:userTestId/submission', getTestSubmission);

router.put('/:userTestId/grade', gradeTestSubmission);

router.get('/completed', getCompletedTests);

router.get('/completed/all', getAllStudentCompletedTests);


module.exports = router;