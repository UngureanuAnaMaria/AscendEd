const express = require('express');
const multer = require('multer');
const { createLesson, DeleteLesson, modifyLesson, getLessonInfoById } = require('../controllers/lessonController');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() }); // Salveaza pdf/video in memorie

router.post('/create-lesson', upload.fields([{ name: 'pdf', maxCount: 1 }, { name: 'video', maxCount: 1 }]), createLesson);

router.put('/modify-lesson/:id', upload.fields([{ name: 'pdf', maxCount: 1 }, { name: 'video', maxCount: 1 }]), modifyLesson);

router.delete('/delete-lesson/:id', DeleteLesson);

router.get('/:id', getLessonInfoById);

module.exports = router;