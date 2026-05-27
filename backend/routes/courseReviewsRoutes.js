const express = require('express');
const { addReview, getReviews, getAverageRating } = require('../controllers/courseReviewsController');

const router = express.Router();

router.post('/create-review/:courseId', addReview);

router.get('/:courseId', getReviews);

router.get('/:courseId/avg', getAverageRating);

module.exports = router;