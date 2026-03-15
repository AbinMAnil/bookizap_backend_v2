import { Request, Response } from 'express';
import pool from '../config/db.js';
import Razorpay from 'razorpay';
import { lockSlot } from '../utils/slotLocking.js';

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_key',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret',
});

// Search Services
export const searchServices = async (req: Request, res: Response) => {
  const query = req.query.query || '';
  const lang = req.query.lang || 'en';
  try {
    const [services]: any = await pool.query(
      `SELECT s.*, 
              COALESCE(st.name, ms.name) as service_name, 
              COALESCE(st.description, ms.description, s.description) as service_description, 
              sl.id as salon_id, 
              sl.name as salon_name,
              ms.name as master_service_name
       FROM services s 
       LEFT JOIN service_translations st ON s.id = st.service_id AND st.language_code = ?
       JOIN salons sl ON s.salon_id = sl.id
       LEFT JOIN master_services ms ON s.master_service_id = ms.id
       WHERE (s.service_code LIKE ? OR st.name LIKE ? OR ms.name LIKE ? OR ms.category LIKE ? OR sl.name LIKE ?) AND sl.status = 'ACTIVE'`,
      [lang, `%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`]
    );
    res.json(services);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

// Cart Management
export const addToCart = async (req: Request, res: Response) => {
  const value = req.body;
  try {
    let cartId;
    const [carts]: any = await pool.query('SELECT id FROM carts WHERE customer_id = ? AND status = ?', [value.customerId || 0, 'ACTIVE']);
    
    if (carts.length === 0) {
      const [newCart]: any = await pool.query('INSERT INTO carts (customer_id) VALUES (?)', [value.customerId || 0]);
      cartId = newCart.insertId;
    } else {
      cartId = carts[0].id;
    }

    const [svc]: any = await pool.query('SELECT price, duration_minutes FROM services WHERE id = ?', [value.serviceId]);
    if (svc.length === 0) return res.status(404).json({ error: 'Service not found' });

    await pool.query(
      'INSERT INTO cart_items (cart_id, service_id, price, duration_minutes) VALUES (?, ?, ?, ?)',
      [cartId, value.serviceId, svc[0].price, svc[0].duration_minutes]
    );

    res.json({ cartId, message: 'Added to cart' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

// Enquiry Flow
export const enquireForSlot = async (req: Request, res: Response) => {
  const { customerId, salonId, requestedDate, requestedTime } = req.body;
  try {
    // Find active cart for this customer
    const [carts]: any = await pool.query(
      'SELECT id FROM carts WHERE customer_id = ? AND status = "ACTIVE" ORDER BY created_at DESC LIMIT 1',
      [customerId || 0]
    );

    if (carts.length === 0) {
      return res.status(400).json({ error: 'No active cart found for this customer' });
    }

    const cartId = carts[0].id;

    const [items]: any = await pool.query('SELECT SUM(price) as total FROM cart_items WHERE cart_id = ?', [cartId]);
    const totalPrice = items[0].total || 0;

    const [result]: any = await pool.query(
      'INSERT INTO booking_requests (customer_id, salon_id, cart_id, requested_date, requested_time, total_price, status, last_suggestion_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [customerId || 0, salonId, cartId, requestedDate, requestedTime, totalPrice, 'PENDING', 'CUSTOMER']
    );

    res.json({ requestId: result.insertId, cartId, totalPrice, message: 'Enquiry sent to salon using active cart' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const customerRespondToEnquiry = async (req: Request, res: Response) => {
  const { requestId, action, suggestedDate, suggestedTime } = req.body;
  try {
    const [request]: any = await pool.query('SELECT * FROM booking_requests WHERE id = ?', [requestId]);
    if (request.length === 0) return res.status(404).json({ error: 'Request not found' });

    if (action === 'ACCEPT') {
      if (request[0].last_suggestion_by !== 'WORKER') {
        return res.status(400).json({ error: 'You can only accept suggestions made by the worker' });
      }
      
      await pool.query('UPDATE booking_requests SET status = ? WHERE id = ?', ['ACCEPTED', requestId]);
      return res.json({ message: 'Enquiry accepted. You can now proceed to payment.' });
    }

    if (action === 'SUGGEST') {
      await pool.query(
        'UPDATE booking_requests SET status = ?, requested_date = ?, requested_time = ?, last_suggestion_by = ? WHERE id = ?',
        ['CUSTOMER_SUGGESTED', suggestedDate, suggestedTime, 'CUSTOMER', requestId]
      );
      return res.json({ message: 'New slot suggested to worker' });
    }

    if (action === 'REJECT') {
      await pool.query('UPDATE booking_requests SET status = ? WHERE id = ?', ['REJECTED', requestId]);
      return res.json({ message: 'Enquiry rejected' });
    }

    res.status(400).json({ error: 'Invalid action' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

// Checkout Flow
export const checkout = async (req: Request, res: Response) => {
  const value = req.body;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [items]: any = await connection.query('SELECT price, duration_minutes, service_id FROM cart_items WHERE cart_id = ?', [value.cartId]);
    const totalPrice = items.reduce((acc: number, item: any) => acc + parseFloat(item.price), 0);
    const totalDuration = items.reduce((acc: number, item: any) => acc + item.duration_minutes, 0);

    if (value.bookingMode === 'INSTANT') {
      const [availableWorkers]: any = await connection.query(
        'SELECT id FROM workers WHERE salon_id = ? AND status = "ACTIVE" LIMIT 1',
        [value.salonId]
      );
      
      if (availableWorkers.length === 0) {
        throw new Error('No workers available for instant booking');
      }

      const workerId = availableWorkers[0].id;
      const locked = await lockSlot(workerId, value.scheduledDate, value.scheduledTime, totalDuration);
      if (!locked) {
        throw new Error('Slot already locked or unavailable');
      }
    }

    if (value.bookingMode === 'ENQUIRY' && value.enquiryId) {
      const [enq]: any = await connection.query('SELECT status, worker_id FROM booking_requests WHERE id = ?', [value.enquiryId]);
      if (enq.length === 0 || enq[0].status !== 'ACCEPTED') {
        throw new Error('Enquiry must be accepted before checkout');
      }
      // Assign the worker who accepted the enquiry
      value.workerId = enq[0].worker_id; 
    }

    const [booking]: any = await connection.query(
      'INSERT INTO bookings (customer_id, salon_id, booking_mode, scheduled_date, scheduled_time, total_price, total_duration) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [value.customerId || 0, value.salonId, value.bookingMode, value.scheduledDate, value.scheduledTime, totalPrice, totalDuration]
    );

    const bookingId = booking.insertId;

    for (const item of items) {
      await connection.query(
        'INSERT INTO booking_services (booking_id, service_id, duration_minutes, price, worker_id) VALUES (?, ?, ?, ?, ?)',
        [bookingId, item.service_id, item.duration_minutes, item.price, value.workerId || null]
      );
    }

    const options = {
      amount: Math.round(totalPrice * 100),
      currency: "INR",
      receipt: `booking_${bookingId}`,
    };
    const order = await razorpay.orders.create(options);

    await connection.query(
      'INSERT INTO payments (booking_id, amount, provider_order_id, status) VALUES (?, ?, ?, ?)',
      [bookingId, totalPrice, order.id, 'INITIATED']
    );

    await connection.query('UPDATE carts SET status = ? WHERE id = ?', ['CHECKED_OUT', value.cartId]);

    await connection.commit();
    res.json({ bookingId, orderId: order.id, amount: options.amount });
  } catch (err: any) {
    await connection.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    connection.release();
  }
};

export const cancelBooking = async (req: Request, res: Response) => {
  const { bookingId } = req.body;
  try {
    const [booking]: any = await pool.query('SELECT total_price, scheduled_date, scheduled_time FROM bookings WHERE id = ?', [bookingId]);
    if (booking.length === 0) return res.status(404).json({ error: 'Booking not found' });

    const bookingDateTime = new Date(`${booking[0].scheduled_date}T${booking[0].scheduled_time}`);
    const now = new Date();
    const diffHours = (bookingDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);

    let refundAmount = 0;
    if (diffHours >= 4) {
      refundAmount = booking[0].total_price * 0.9;
    }

    await pool.query('UPDATE bookings SET status = ? WHERE id = ?', ['CANCELLED', bookingId]);
    console.log(`Refunded ${refundAmount} for booking ${bookingId}`);

    res.json({ message: 'Booking cancelled', refundAmount });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const rescheduleBooking = async (req: Request, res: Response) => {
  const { bookingId, newDate, newTime } = req.body;
  try {
    const [booking]: any = await pool.query('SELECT scheduled_date, scheduled_time FROM bookings WHERE id = ?', [bookingId]);
    if (booking.length === 0) return res.status(404).json({ error: 'Booking not found' });

    const bookingDateTime = new Date(`${booking[0].scheduled_date}T${booking[0].scheduled_time}`);
    const now = new Date();
    const diffHours = (bookingDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (diffHours < 4) {
      return res.status(400).json({ error: 'Cannot reschedule less than 4 hours before slot' });
    }

    await pool.query('UPDATE bookings SET scheduled_date = ?, scheduled_time = ? WHERE id = ?', [newDate, newTime, bookingId]);
    res.json({ message: 'Booking rescheduled successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const getUserBookings = async (req: Request, res: Response) => {
  const { customerId } = req.params;
  const { status } = req.query;
  try {
    let sqlQuery = `SELECT b.*, s.name as salon_name 
                    FROM bookings b
                    JOIN salons s ON b.salon_id = s.id
                    WHERE b.customer_id = ?`;
    const params: any[] = [customerId];

    if (status) {
      if (status === 'ACTIVE') {
        sqlQuery += " AND b.status IN ('PENDING', 'CONFIRMED', 'IN_PROGRESS')";
      } else if (status === 'COMPLETED') {
        sqlQuery += " AND b.status = 'COMPLETED'";
      } else {
        sqlQuery += " AND b.status = ?";
        params.push(status);
      }
    }

    sqlQuery += " ORDER BY b.created_at DESC";

    const [bookings]: any = await pool.query(sqlQuery, params);
    res.json(bookings);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const getUserEnquiries = async (req: Request, res: Response) => {
  const { customerId } = req.params;
  try {
    const [enquiries]: any = await pool.query(
      `SELECT br.*, s.name as salon_name,
              CASE 
                WHEN br.status = 'WORKER_SUGGESTED' THEN true 
                ELSE false 
              END as has_new_suggestion
       FROM booking_requests br
       JOIN salons s ON br.salon_id = s.id
       WHERE br.customer_id = ?
       ORDER BY br.created_at DESC`,
      [customerId]
    );
    res.json(enquiries);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
