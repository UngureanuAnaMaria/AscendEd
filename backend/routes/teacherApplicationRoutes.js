const express = require('express');
const router = express.Router();
const multer = require('multer');
const { submitApplication, checkApplication } = require('../controllers/teacherApplicationController');

const upload = multer({ storage: multer.memoryStorage() }); 

router.post('/submit-application', upload.single('cv'), submitApplication);

router.get('/check-application', checkApplication);

module.exports = router;