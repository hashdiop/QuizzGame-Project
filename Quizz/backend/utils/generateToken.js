const crypto = require('crypto');

/**
 * Génère un token unique pour les liens de passage (quiz).
 * @returns {string}
 */
function generateLinkToken() {
  return crypto.randomBytes(32).toString('hex');
}

module.exports = { generateLinkToken };
