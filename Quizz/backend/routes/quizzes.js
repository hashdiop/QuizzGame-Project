const express = require('express');
const {
  list,
  create,
  getOne,
  update,
  remove,
  stats,
} = require('../controllers/quizController');
const auth = require('../middleware/auth');
const { requireCreatorApproved } = require('../middleware/roleCheck');

const router = express.Router();

router.use(auth, requireCreatorApproved);

router.get('/', list);
router.post('/', create);
router.get('/:id/stats', stats);
router.get('/:id', getOne);
router.patch('/:id', update);
router.delete('/:id', remove);

module.exports = router;
