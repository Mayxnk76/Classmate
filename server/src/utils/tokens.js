const jwt = require('jsonwebtoken');
const config = require('../config/config');

const secret = () => config.jwtSecret || 'test-only-secret';

function signSessionToken(user) {
  const days = config.jwtExpiresInDays || 7;
  return jwt.sign({ sub: user._id.toString(), role: user.role }, secret(), {
    expiresIn: `${days}d`,
  });
}

function verifySessionToken(token) {
  return jwt.verify(token, secret());
}

module.exports = { signSessionToken, verifySessionToken };
