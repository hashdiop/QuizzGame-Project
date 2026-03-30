const express = require('express');
const {
  list,
  create,
  update,
  remove,
} = require('../controllers/questionController');
const auth = require('../middleware/auth');
const { requireCreatorApproved } = require('../middleware/roleCheck');

const router = express.Router();

router.use(auth, requireCreatorApproved);

router.get('/quizzes/:quizId/questions', list);
router.post('/quizzes/:quizId/questions', create);
router.patch('/:id', update);
router.delete('/:id', remove);

module.exports = router;
