const express = require('express');
const { createAnnouncement, getCourseAnnouncements, deleteAnnouncement, editAnnouncement } = require('../controllers/announcementController');

const router = express.Router();

router.post('/create/:courseId', createAnnouncement);

router.get('/:courseId', getCourseAnnouncements);

router.delete('/delete/:announcementId', deleteAnnouncement);

router.put('/edit/:announcementId', editAnnouncement);

module.exports = router;