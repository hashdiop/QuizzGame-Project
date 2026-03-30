const express = require('express');
const { list, getOne } = require('../controllers/attemptController');
const auth = require('../middleware/auth');
const { requireCreatorApproved } = require('../middleware/roleCheck');

const router = express.Router();

router.use(auth, requireCreatorApproved);

router.get('/quizzes/:quizId/attempts', list);
router.get('/attempts/:id', getOne);

module.exports = router;
