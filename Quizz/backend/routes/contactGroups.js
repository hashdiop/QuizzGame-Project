const express = require('express');
const { list, create, update, remove } = require('../controllers/contactGroupController');
const auth = require('../middleware/auth');
const { requireCreatorApproved } = require('../middleware/roleCheck');

const router = express.Router();

router.use(auth, requireCreatorApproved);

router.get('/', list);
router.post('/', create);
router.patch('/:groupId', update);
router.delete('/:groupId', remove);

module.exports = router;
