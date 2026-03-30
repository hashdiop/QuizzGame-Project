/**
 * Vérifie que le quiz est dans sa plage de disponibilité (availableFrom / availableUntil).
 * @param {Object} quiz - Document Quiz Mongoose
 * @returns {{ valid: boolean, message?: string }}
 */
function checkQuizAvailability(quiz) {
  const now = new Date();
  if (quiz.availableFrom && now < new Date(quiz.availableFrom)) {
    return {
      valid: false,
      message: `Ce quiz sera disponible à partir du ${new Date(quiz.availableFrom).toLocaleString()}.`,
    };
  }
  if (quiz.availableUntil && now > new Date(quiz.availableUntil)) {
    return {
      valid: false,
      message: 'Ce quiz n’est plus disponible.',
    };
  }
  return { valid: true };
}

module.exports = { checkQuizAvailability };
