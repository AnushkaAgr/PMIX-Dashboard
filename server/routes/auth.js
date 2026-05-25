const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Users are stored in USERS_JSON env var as {"email": "bcrypt_hash", ...}
// To generate a hash: node -e "console.log(require('bcryptjs').hashSync('yourpassword', 10))"
function getUsers() {
  try {
    return JSON.parse(process.env.USERS_JSON || '{}');
  } catch {
    return {};
  }
}

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  const users = getUsers();
  const hash = users[email.toLowerCase().trim()];
  if (!hash) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const valid = await bcrypt.compare(password, hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign(
    { email: email.toLowerCase().trim() },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  res.json({ token, user: { email: email.toLowerCase().trim() } });
});

module.exports = router;
