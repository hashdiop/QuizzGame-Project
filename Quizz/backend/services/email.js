const nodemailer = require('nodemailer');

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  return nodemailer.createTransport({
    host,
    port: Number(port),
    secure: port === '465',
    auth: { user, pass },
  });
}

const from = process.env.MAIL_FROM || process.env.SMTP_USER || 'quiz@localhost';

/**
 * Envoie au participant un email avec son score.
 */
async function sendScoreToParticipant(toEmail, quizTitle, score, maxScore) {
  const transport = getTransporter();
  if (!transport) return;
  await transport.sendMail({
    from,
    to: toEmail,
    subject: `Résultat du quiz : ${quizTitle}`,
    text: `Bonjour,\n\nVous avez terminé le quiz « ${quizTitle} ».\n\nVotre score : ${score}/${maxScore}.\n\nCordialement.`,
    html: `<p>Bonjour,</p><p>Vous avez terminé le quiz <strong>${quizTitle}</strong>.</p><p><strong>Votre score : ${score}/${maxScore}</strong>.</p><p>Cordialement.</p>`,
  });
}

/**
 * Envoie au créateur du quiz un email avec l’email du participant et son score.
 */
async function sendScoreNotificationToCreator(creatorEmail, participantEmail, quizTitle, score, maxScore) {
  const transport = getTransporter();
  if (!transport) return;
  await transport.sendMail({
    from,
    to: creatorEmail,
    subject: `[Quiz] ${participantEmail} a terminé « ${quizTitle} »`,
    text: `Un participant a terminé le quiz « ${quizTitle} ».\n\nEmail du participant : ${participantEmail}\nScore : ${score}/${maxScore}.`,
    html: `<p>Un participant a terminé le quiz <strong>${quizTitle}</strong>.</p><p><strong>Email du participant :</strong> ${participantEmail}</p><p><strong>Score :</strong> ${score}/${maxScore}</p>`
  });
}

module.exports = {
  sendScoreToParticipant,
  sendScoreNotificationToCreator,
};
