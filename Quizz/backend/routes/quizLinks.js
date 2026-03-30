const express = require('express');
const multer = require('multer');
const { createOne, createBulk, list, regenerate, removeLink } = require('../controllers/quizLinkController');
const auth = require('../middleware/auth');
const { requireCreatorApproved } = require('../middleware/roleCheck');

const router = express.Router();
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

router.use(auth, requireCreatorApproved);

router.post('/quizzes/:quizId/links', createOne);
router.post('/quizzes/:quizId/links/bulk', upload.single('file'), createBulk);
router.get('/quizzes/:quizId/links', list);
router.patch('/quizzes/:quizId/links/:linkId/regenerate', regenerate);
router.delete('/quizzes/:quizId/links/:linkId', removeLink);

module.exports = router;
