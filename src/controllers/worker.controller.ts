import { Request, Response } from 'express';
import pool from '../config/db.js';
import { lockSlot } from '../utils/slotLocking.js';

export const requestOTP = async (req: Request, res: Response) => {
  const { bookingId } = req.body;
  const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  try {
    await pool.query(
      'INSERT INTO otp_verifications (booking_id, otp_code, expires_at) VALUES (?, ?, ?)',
      [bookingId, otpCode, expiresAt]
    );
    console.log(`OTP ${otpCode} sent to customer for booking ${bookingId}`);
    res.json({ message: 'OTP sent to customer' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const verifyOTPAndComplete = async (req: Request, res: Response) => {
  const { bookingId, otpCode } = req.body;
  try {
    const [otpRecord]: any = await pool.query(
      'SELECT id FROM otp_verifications WHERE booking_id = ? AND otp_code = ? AND expires_at > NOW() AND verified_at IS NULL',
      [bookingId, otpCode]
    );

    if (otpRecord.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      await connection.query('UPDATE otp_verifications SET verified_at = NOW() WHERE id = ?', [otpRecord[0].id]);
      await connection.query('UPDATE bookings SET status = ? WHERE id = ?', ['COMPLETED', bookingId]);

      const [booking]: any = await connection.query('SELECT salon_id, total_price FROM bookings WHERE id = ?', [bookingId]);
      
      console.log(`Transferring ${booking[0].total_price} to Salon ${booking[0].salon_id}`);

      await connection.commit();
      res.json({ message: 'Work completed and payment initiated' });
    } catch (err: any) {
      await connection.rollback();
      res.status(500).json({ error: err.message });
    } finally {
      connection.release();
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const handleNoShow = async (req: Request, res: Response) => {
  const { bookingId } = req.body;
  try {
    await pool.query('UPDATE bookings SET status = ? WHERE id = ?', ['NO_SHOW', bookingId]);
    res.json({ message: 'Marked as No Show' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const getEnquiryRequests = async (req: Request, res: Response) => {
  const { workerId } = req.params;
  try {
    // 1. Get the salonId for this worker
    const [worker]: any = await pool.query('SELECT salon_id FROM workers WHERE id = ?', [workerId]);
    
    if (worker.length === 0) {
      return res.status(404).json({ error: 'Worker not found' });
    }

    const salonId = worker[0].salon_id;

    // 2. Get booking requests for that salon
    const [requests]: any = await pool.query(
      `SELECT br.*, 
              s.name as salon_name
       FROM booking_requests br
       JOIN salons s ON br.salon_id = s.id
       WHERE br.salon_id = ?
       ORDER BY br.created_at DESC`,
      [salonId]
    );

    res.json(requests);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const workerRespondToEnquiry = async (req: Request, res: Response) => {
  const { requestId, workerId, action, suggestedDate, suggestedTime } = req.body;
  try {
    const [request]: any = await pool.query('SELECT * FROM booking_requests WHERE id = ?', [requestId]);
    if (request.length === 0) return res.status(404).json({ error: 'Request not found' });

    if (action === 'ACCEPT') {
      if (request[0].last_suggestion_by !== 'CUSTOMER') {
        return res.status(400).json({ error: 'You can only accept suggestions made by the customer' });
      }

      // Block slot for 10 minutes (duration is placeholder here, ideally get from services)
      const locked = await lockSlot(workerId, request[0].requested_date, request[0].requested_time, 60); 
      if (!locked) {
        return res.status(409).json({ error: 'Slot is already occupied' });
      }
      
      await pool.query(
        'UPDATE booking_requests SET status = ?, worker_id = ? WHERE id = ?', 
        ['ACCEPTED', workerId, requestId]
      );
      return res.json({ message: 'Enquiry accepted and slot blocked for 10 minutes' });
    }

    if (action === 'SUGGEST') {
      await pool.query(
        'UPDATE booking_requests SET status = ?, requested_date = ?, requested_time = ?, last_suggestion_by = ?, worker_id = ? WHERE id = ?',
        ['WORKER_SUGGESTED', suggestedDate, suggestedTime, 'WORKER', workerId, requestId]
      );
      return res.json({ message: 'New slot suggested back to customer' });
    }

    if (action === 'REJECT') {
      await pool.query('UPDATE booking_requests SET status = ?, worker_id = ? WHERE id = ?', ['REJECTED', workerId, requestId]);
      return res.json({ message: 'Enquiry rejected' });
    }

    res.status(400).json({ error: 'Invalid action' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
