const sql = require('mssql');
const bcrypt = require('bcrypt');


const ADMIN_EMAIL = "companyadmin@company.com";
const SALT_ROUNDS = 10;

async function getPool(req) {
  return await req.app.locals.getPool();
}

exports.signup = async (req, res) => {
  const { email, password } = req.body;
  if (email !== ADMIN_EMAIL) {
    return res.status(403).json({ message: 'Only one admin email allowed.' });
  }

  try {
    const pool = await getPool(req);
    const checkUser = await pool.request()
      .input('email', sql.VarChar, email)
      .query('SELECT * FROM Admins WHERE email = @email');
    if (checkUser.recordset.length > 0) {
      return res.status(409).json({ message: 'Admin already registered.' });
    }
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    await pool.request()
      .input('email', sql.VarChar, email)
      .input('password', sql.VarChar, hashedPassword)
      .query('INSERT INTO Admins (email, password) VALUES (@email, @password)');
    res.status(200).json({ message: 'Signup successful!' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Login for admin
exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (email !== ADMIN_EMAIL) {
    return res.status(403).json({ message: 'Only admin can login.' });
  }
  try {
    const pool = await getPool(req);
    const result = await pool.request()
      .input('email', sql.VarChar, email)
      .query('SELECT * FROM Admins WHERE email = @email');
    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Admin not found.' });
    }
    const admin = result.recordset[0];
    const match = await bcrypt.compare(password, admin.password);
    if (match) {
      res.status(200).json({ message: "Login successful!" });
    } else {
      res.status(401).json({ message: "Incorrect password." });
    }
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Forgot password (change password, no email for simplicity)
exports.forgotPassword = async (req, res) => {
  const { email, password } = req.body;
  if (email !== ADMIN_EMAIL) {
    return res.status(404).json({ message: 'Admin email not found.' });
  }
  try {
    const pool = await getPool(req);
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    await pool.request()
      .input('email', sql.VarChar, email)
      .input('password', sql.VarChar, hashedPassword)
      .query('UPDATE Admins SET password = @password WHERE email = @email');
    res.status(200).json({ message: `Password changed for ${email}` });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Auditor Signup: only pre-listed emails, password must be NULL
exports.auditorSignup = async (req, res) => {
  const { email, password } = req.body;

  try {
    const pool = await getPool(req);
    // Find auditor row
    const auditorResult = await pool.request()
      .input('email', sql.VarChar, email)
      .query('SELECT * FROM Auditors WHERE email = @email');

    if (auditorResult.recordset.length === 0) {
      return res.status(403).json({ message: 'Not authorized: Email not in auditor list.' });
    }

    const auditor = auditorResult.recordset[0];

    // Already registered (password is set)
    if (auditor.password) {
      return res.status(409).json({ message: 'Account already registered.' });
    }

    // First-time registration
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    await pool.request()
      .input('email', sql.VarChar, email)
      .input('password', sql.VarChar, hashedPassword)
      .query('UPDATE Auditors SET password = @password WHERE email = @email');

    res.status(200).json({ message: 'Signup successful!' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.auditorLogin = async (req, res) => {
  const { email, password } = req.body;

  try {
    const pool = await getPool(req);
    const auditorResult = await pool.request()
      .input('email', sql.VarChar, email)
      .query('SELECT * FROM Auditors WHERE email = @email');

    if (auditorResult.recordset.length === 0) {
      return res.status(403).json({ message: 'Not authorized: Email not in auditor list.' });
    }

    const auditor = auditorResult.recordset[0];

    if (!auditor.password) {
      return res.status(409).json({ message: 'No password set. Please signup first.' });
    }

    const match = await bcrypt.compare(password, auditor.password);
    if (!match) {
      return res.status(401).json({ message: 'Incorrect password.' });
    }

    res.status(200).json({ message: 'Login successful!' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};