require('dotenv').config();

module.exports = {
  PORT:                 parseInt(process.env.PORT) || 3000,
  JWT_SECRET:           process.env.JWT_SECRET || 'sms-iraq-school-secret-change-in-production',
  JWT_EXPIRES_IN:       process.env.JWT_EXPIRES_IN || '8h',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  BCRYPT_ROUNDS:        parseInt(process.env.BCRYPT_ROUNDS) || 10,
  DB_PATH:              process.env.DB_PATH || './school.db',
  RATE_LIMIT_WINDOW_MS: 15 * 60 * 1000,
  RATE_LIMIT_MAX:       200,
  LOGIN_RATE_LIMIT_MAX: 50,
};
