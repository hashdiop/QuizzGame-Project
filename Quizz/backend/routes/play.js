const express = require('express');
const { getByToken, submit } = require('../controllers/playController');

const router = express.Router();

router.get('/:token', getByToken);
router.post('/:token/submit', submit);

module.exports = router;
