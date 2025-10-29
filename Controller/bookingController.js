const sql = require('mssql');
const nodemailer = require('nodemailer');

async function getPool(req) {
  return await req.app.locals.getPool();
}

// Controller to get bookings by auditor and date (to check booked slots)
exports.getBookings = async (req, res) => {
  const { auditorId, date } = req.query;
  try {
    const pool = await getPool(req);
    const result = await pool.request()
      .input('auditorId', sql.VarChar, auditorId)
      .input('date', sql.VarChar, date)
      .query(`
        SELECT startTime, endTime 
        FROM Bookings 
        WHERE auditorId = @auditorId AND date = @date AND status = 'confirmed'
      `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Controller to add a new booking with overlap checking
// exports.createBooking = async (req, res) => {
//   const {
//     auditorId,
//     auditorName,
//     userId,
//     userName,
//     date,
//     startTime,
//     endTime,
//     duration,
//     status,
//     meetingDescription
//   } = req.body;

//   try {
//     const pool = await getPool(req);

//     // Check for overlapping bookings
//     const conflict = await pool.request()
//       .input('auditorId', sql.VarChar, auditorId)
//       .input('date', sql.VarChar, date)
//       .input('newStartTime', sql.VarChar, startTime)
//       .input('newEndTime', sql.VarChar, endTime)
//       .query(`
//         SELECT 1 FROM Bookings 
//         WHERE auditorId = @auditorId AND date = @date AND status = 'confirmed'
//           AND (
//               (startTime < @newEndTime AND endTime > @newStartTime)
//           )
//       `);

//     if (conflict.recordset.length > 0) {
//       return res.status(409).json({ message: "Slot already booked in this time range" });
//     }

//     // Insert the booking if there's no overlap
//     await pool.request()
//       .input('auditorId', sql.VarChar, auditorId)
//       .input('auditorName', sql.VarChar, auditorName)
//       .input('userId', sql.VarChar, userId)
//       .input('userName', sql.VarChar, userName)
//       .input('date', sql.VarChar, date)
//       .input('startTime', sql.VarChar, startTime)
//       .input('endTime', sql.VarChar, endTime)
//       .input('duration', sql.Int, duration)
//       .input('status', sql.VarChar, status)
//       .input('meetingDescription', sql.VarChar, meetingDescription || '')
//       .query(`
//         INSERT INTO Bookings 
//         (auditorId, auditorName, userId, userName, date, startTime, endTime, duration, status, meetingDescription)
//         VALUES (@auditorId, @auditorName, @userId, @userName, @date, @startTime, @endTime, @duration, @status, @meetingDescription)
//       `);
//     res.status(201).json({ message: 'Booking done!' });
//   } catch (error) {
//     res.status(500).json({ message: 'Server error', error: error.message });
//   }
// };
exports.createBooking = async (req, res) => {
  const {
    auditorId,
    auditorName,
    userId,
    userName,
    date,
    slot,
    duration,
    meetingDescription
  } = req.body;

  try {
    const pool = await getPool(req);

    // Check for overlapping bookings (now by slot)
    const conflict = await pool.request()
      .input('auditorId', sql.VarChar, auditorId)
      .input('date', sql.VarChar, date)
      .input('slot', sql.VarChar, slot)
      .query(`
        SELECT 1 FROM Bookings
        WHERE auditorId = @auditorId AND date = @date AND slot = @slot
      `);

    if (conflict.recordset.length > 0) {
      return res.status(409).json({ message: "Slot already booked" });
    }

    // Create Jitsi meeting link (room based on unique timestamp or a generated ID)
    const jitsiBase = 'https://meet.jit.si';
    // Example: create a unique room name (could also use userId+date+slot)
    const now = Date.now();
    const roomId = `auditor_${auditorId}_${userId}_${now}`;

    await pool.request()
      .input('auditorId', sql.VarChar, auditorId)
      .input('auditorName', sql.VarChar, auditorName)
      .input('userId', sql.VarChar, userId)
      .input('userName', sql.VarChar, userName)
      .input('date', sql.VarChar, date)
      .input('slot', sql.VarChar, slot)
      .input('duration', sql.Int, duration)
      .input('status', sql.VarChar, 'approved')
      .input('meetingDescription', sql.VarChar, meetingDescription || '')
      .input('meeting_link', sql.VarChar, roomId)
      .query(`
        INSERT INTO Bookings
        (auditorId, auditorName, userId, userName, date, slot, duration, status, meetingDescription, meeting_link)
        VALUES (@auditorId, @auditorName, @userId, @userName, @date, @slot, @duration, @status, @meetingDescription, @meeting_link)
      `);
    res.status(201).json({ message: 'Booking done!' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getUserBookings = async (req, res) => {
  const { userId } = req.query;
  try {
    const pool = await getPool(req);
    const result = await pool.request()
      .input('userId', sql.VarChar, userId)
      .query(`
        SELECT * FROM Bookings WHERE userId = @userId 
      `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getBookings = async (req, res) => {
  const { auditorId, date } = req.query;
  try {
    const pool = await getPool(req);
    let query = 'SELECT * FROM Bookings WHERE auditorId = @auditorId';
    if (date) {
      query += ' AND date = @date';
    }
    const request = pool.request().input('auditorId', sql.VarChar, auditorId);
    if (date) request.input('date', sql.VarChar, date);
    const result = await request.query(query);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
exports.getBookingsByAuditor = async (req, res) => {
  const { auditorId } = req.query;
  try {
    const pool = await getPool(req);
    const result = await pool.request()
      .input('auditorId', sql.VarChar, auditorId)
      .query('SELECT * FROM Bookings WHERE auditorId = @auditorId AND status = \'approved\'');
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
exports.updateBookingStatus = async (req, res) => {
  const { bookingId, status } = req.body;
  try {
    const pool = await getPool(req);
    await pool.request()
      .input('bookingId', sql.Int, bookingId)
      .input('status', sql.VarChar, status)
      .query(`
        UPDATE Bookings SET status = @status WHERE id = @bookingId
      `);
    res.status(200).json({ message: 'Status updated' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};


exports.rejectBooking = async (req, res) => {
  const { bookingId, reason } = req.body;
  try {
    const pool = await getPool(req);

    const result = await pool.request()
      .input('bookingId', sql.Int, bookingId)
      .query(`
        SELECT 
          b.*, 
          a.name AS auditorName, 
          u.email AS userEmail, 
          u.name AS userName
        FROM Bookings b
        JOIN Auditors a ON b.auditorId = a.id
        JOIN Users u ON b.userId = u.id
        WHERE b.id = @bookingId
      `);

    if (!result.recordset.length) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const booking = result.recordset[0];

    // Update booking status
    await pool.request()
      .input('bookingId', sql.Int, bookingId)
      .input('reason', sql.VarChar, reason)
      .query(`
        UPDATE Bookings 
        SET status = 'rejected', rejectionReason = @reason 
        WHERE id = @bookingId
      `);

    // Configure email
    const transporter = nodemailer.createTransport({
      service: 'Gmail',
      auth: {
        user: 'app736955@gmail.com',
        pass: 'phet xsoq zpfm jwfd', // app password
      },
    });

    try {
      console.log("📧 Sending email to:", booking.userEmail);
      await transporter.sendMail({
        from: '"YourCompany" <app736955@gmail.com>',
        to: booking.userEmail,
        subject: 'Booking Rejected',
        html: `
          <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <p>Dear <b>${booking.userName}</b>,</p>
            <p>Your appointment with <b>${booking.auditorName}</b> has been <span style="color:red;"><b>rejected</b></span>.</p>
            
            <p><b>Details:</b></p>
            <ul>
              <li><b>Date:</b> ${booking.date}</li>
              <li><b>Slot:</b> ${booking.slot}</li>
              <li><b>Description:</b> ${booking.meetingDescription || 'N/A'}</li>
            </ul>

            <p><b>Reason for rejection:</b> ${reason}</p>

            <p>We apologize for the inconvenience. You may try booking another slot or contact support for assistance.</p>

            <br>
            <p>Best regards,<br><b>YourCompany Team</b></p>
          </div>
        `,
      });
    } catch (emailError) {
      console.error('Email failed:', emailError);
    }

    res.status(200).json({ message: 'Booking rejected and email sent' });

  } catch (err) {
    console.error('❌ Server error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};


exports.rejectMultipleBookings = async (req, res) => {
  const { bookingIds, reason } = req.body;

  if (!bookingIds || !Array.isArray(bookingIds) || bookingIds.length === 0 || !reason) {
    return res.status(400).json({ message: 'Missing booking IDs or reason' });
  }

  try {
    const pool = await getPool(req);

    const transporter = nodemailer.createTransport({
      service: 'Gmail',
      auth: {
        user: 'app736955@gmail.com',
        pass: 'phet xsoq zpfm jwfd', 
      },
    });

    for (const bookingId of bookingIds) {
      // ✅ Fetch full details (same joins as single)
      const result = await pool.request()
        .input('bookingId', sql.Int, bookingId)
        .query(`
          SELECT 
            b.*, 
            a.name AS auditorName, 
            u.email AS userEmail, 
            u.name AS userName
          FROM Bookings b
          JOIN Auditors a ON b.auditorId = a.id
          JOIN Users u ON b.userId = u.id
          WHERE b.id = @bookingId
        `);

      if (!result.recordset.length) continue;
      const booking = result.recordset[0];

      // ✅ Update booking status
      await pool.request()
        .input('bookingId', sql.Int, bookingId)
        .input('reason', sql.VarChar, reason)
        .query(`
          UPDATE Bookings 
          SET status = 'rejected', rejectionReason = @reason 
          WHERE id = @bookingId
        `);

      // ✅ Send email
      if (booking.userEmail) {
        try {
          console.log("📧 Sending email to:", booking.userEmail);
          await transporter.sendMail({
            from: '"YourCompany" <app736955@gmail.com>',
            to: booking.userEmail,
            subject: 'Booking Rejected',
            html: `
              <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <p>Dear <b>${booking.userName}</b>,</p>
                <p>Your appointment with <b>${booking.auditorName}</b> has been <span style="color:red;"><b>rejected</b></span>.</p>

                <p><b>Details:</b></p>
                <ul>
                  <li><b>Date:</b> ${booking.date}</li>
                  <li><b>Slot:</b> ${booking.slot}</li>
                  <li><b>Description:</b> ${booking.meetingDescription || 'N/A'}</li>
                </ul>

                <p><b>Reason for rejection:</b> ${reason}</p>

                <p>We apologize for the inconvenience. You may try booking another slot or contact support for assistance.</p>

                <br>
                <p>Best regards,<br><b>YourCompany Team</b></p>
              </div>
            `,
          });
        } catch (emailError) {
          console.error('❌ Email failed:', emailError);
        }
      }
    }

    return res.status(200).json({ message: 'Selected bookings rejected and users notified' });

  } catch (err) {
    console.error('❌ Server error:', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
};