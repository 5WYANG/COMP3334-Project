const { authenticator } = require("otplib");

function generateOtpSecret() {
  return authenticator.generateSecret();
}

function verifyOtpToken({ token, secret }) {
  return authenticator.verify({ token, secret });
}

module.exports = {
  generateOtpSecret,
  verifyOtpToken,
};
