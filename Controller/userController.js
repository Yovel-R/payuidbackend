const sql = require('mssql');
const bcrypt = require('bcrypt');

async function getPool(req) {
  return await req.app.locals.getPool();
}

// Registration (for UserSignin)
exports.registerUser = async (req, res) => {
  const { email, name, password } = req.body;
  const SALT_ROUNDS = 10;
  try {
    const pool = await getPool(req);
    const userExist = await pool.request()
      .input('email', sql.VarChar, email)
      .query('SELECT * FROM Users WHERE email = @email');
    if (userExist.recordset.length) {
      return res.status(409).json({ message: 'Account already exists' });
    }
    // Hash Password
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    // Insert user
    await pool.request()
      .input('id', sql.VarChar, email) 
      .input('email', sql.VarChar, email)
      .input('name', sql.VarChar, name)
      .input('password', sql.VarChar, hashedPassword)
      .query('INSERT INTO Users (id, email, name, password) VALUES (@id, @email, @name, @password)');
    res.status(201).json({ message: 'Registered Successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Login (for Userlogin)
exports.loginUser = async (req, res) => {
  const { email, password } = req.body;
  try {
    const pool = await getPool(req);
    const result = await pool.request()
      .input('email', sql.VarChar, email)
      .query('SELECT * FROM Users WHERE email = @email');
    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    const user = result.recordset[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Wrong password' });
    }
    res.status(200).json({
      id: user.id,
      name: user.name,
      email: user.email,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Get user details by ID or any filter, if needed (for UserScreen)
exports.getUserById = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await getPool(req);
    const result = await pool.request()
      .input('id', sql.VarChar, id)
      .query('SELECT id, email, name FROM Users WHERE id = @id');
    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(result.recordset[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
