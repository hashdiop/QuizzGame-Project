const express = require('express');
const { list, create, approve, reject } = require('../controllers/userController');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

const router = express.Router();

router.use(auth, requireRole('admin'));

router.post('/', create);
router.get('/', list);
router.patch('/:id/approve', approve);
router.patch('/:id/reject', reject);

module.exports = router;
