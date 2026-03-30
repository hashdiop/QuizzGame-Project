const express = require('express');
const authRoutes = require('./auth');
const userRoutes = require('./users');
const quizRoutes = require('./quizzes');
const questionRoutes = require('./questions');
const quizLinkRoutes = require('./quizLinks');
const quizParticipantRoutes = require('./quizParticipants');
const attemptRoutes = require('./attempts');
const playRoutes = require('./play');
const contactGroupRoutes = require('./contactGroups');
const contactRoutes = require('./contacts');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/quizzes', quizRoutes);
router.use('/play', playRoutes);
router.use('/contact-groups', contactGroupRoutes);
router.use('/contacts', contactRoutes);
router.use('/', questionRoutes);
router.use('/', quizParticipantRoutes);
router.use('/', quizLinkRoutes);
router.use('/', attemptRoutes);

module.exports = router;
