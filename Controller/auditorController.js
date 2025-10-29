const sql = require('mssql');

// Helper for DB pool access
async function getPool(req) {
  return await req.app.locals.getPool();
}

// Get all auditors
exports.getAll = async (req, res) => {
  try {
    const pool = await getPool(req);
    const result = await pool.request().query('SELECT * FROM Auditors');
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// Add new auditor
exports.create = async (req, res) => {
  const { id, name, email, startTime, endTime, slotDurationMax, slotDurationMinutes } = req.body;
  try {
    const pool = await getPool(req);
    await pool.request()
      .input('id', sql.VarChar, id)
      .input('name', sql.VarChar, name)
      .input('email', sql.VarChar, email)
      .input('startTime', sql.VarChar, startTime)
      .input('endTime', sql.VarChar, endTime)
      .input('slotDurationMax', sql.VarChar, slotDurationMax)
      .input('slotDurationMinutes', sql.VarChar(), slotDurationMinutes)
      .query('INSERT INTO Auditors (id, name, email, startTime, endTime, slotDurationMax, slotDurationMinutes) VALUES (@id, @name, @email, @startTime, @endTime, @slotDurationMax, @slotDurationMinutes)');
    res.status(201).json({ message: "Auditor added" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// Update auditor
exports.update = async (req, res) => {
  const { id } = req.params;
  const { name, email, startTime, endTime, slotDurationMax, slotDurationMinutes } = req.body;
  try {
    const pool = await getPool(req);
    await pool.request()
      .input('id', sql.VarChar, id)
      .input('name', sql.VarChar, name)
      .input('email', sql.VarChar, email)
      .input('startTime', sql.VarChar, startTime)
      .input('endTime', sql.VarChar, endTime)
      .input('slotDurationMax', sql.VarChar, slotDurationMax)
      .input('slotDurationMinutes', sql.VarChar(), slotDurationMinutes)
      .query('UPDATE Auditors SET name=@name, email=@email, startTime=@startTime, endTime=@endTime, slotDurationMax=@slotDurationMax, slotDurationMinutes=@slotDurationMinutes WHERE id=@id');
    res.json({ message: "Auditor updated" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// Delete auditor
exports.delete = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await getPool(req);
    await pool.request()
      .input('id', sql.VarChar, id)
      .query('DELETE FROM Auditors WHERE id=@id');
    res.json({ message: "Auditor deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
// Get auditor by email
exports.getByEmail = async (req, res) => {
  const { email } = req.query;
  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }
  try {
    const pool = await getPool(req);
    const result = await pool.request()
      .input('email', sql.VarChar, email)
      .query('SELECT * FROM Auditors WHERE email = @email');
    res.json(result.recordset); // returns array
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
