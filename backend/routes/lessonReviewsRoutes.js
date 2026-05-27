const express = require('express');
const { addReview, getReviews, getMyAverageRating} = require('../controllers/lessonReviewsController');

const router = express.Router();

router.post('/create-review/:lessonId', addReview);

router.get('/:lessonId', getReviews);

router.get('/:lessonId/my-avg', getMyAverageRating);

module.exports = router;