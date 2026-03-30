const express = require('express');
const multer = require('multer');
const {
  list,
  addOne,
  addBulk,
  update,
  remove,
  generateLink,
  generateAll,
  importFromAddressBook,
} = require('../controllers/quizParticipantController');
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

router.get('/quizzes/:quizId/participants', list);
router.post('/quizzes/:quizId/participants/import-from-address-book', importFromAddressBook);
router.post('/quizzes/:quizId/participants/generate-all', generateAll);
router.post('/quizzes/:quizId/participants/bulk', upload.single('file'), addBulk);
router.post('/quizzes/:quizId/participants', addOne);
router.patch('/quizzes/:quizId/participants/:participantId', update);
router.delete('/quizzes/:quizId/participants/:participantId', remove);
router.post('/quizzes/:quizId/participants/:participantId/generate-link', generateLink);

module.exports = router;
