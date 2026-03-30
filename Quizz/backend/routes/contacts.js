const express = require('express');
const multer = require('multer');
const { list, addOne, addBulk, update, remove } = require('../controllers/contactController');
const auth = require('../middleware/auth');
const { requireCreatorApproved } = require('../middleware/roleCheck');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      'text/csv',
      'application/csv',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ];
    if (allowed.includes(file.mimetype)) return cb(null, true);
    cb(new Error('Format accepté : CSV ou Excel (.xlsx)'));
  },
});

const router = express.Router();

router.use(auth, requireCreatorApproved);

router.get('/', list);
router.post('/', addOne);
router.post('/bulk', upload.single('file'), addBulk);
router.patch('/:contactId', update);
router.delete('/:contactId', remove);

module.exports = router;
