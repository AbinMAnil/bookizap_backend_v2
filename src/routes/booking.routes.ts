import { Router } from 'express';
import { 
  searchServices, 
  addToCart, 
  enquireForSlot, 
  checkout, 
  cancelBooking, 
  rescheduleBooking,
  customerRespondToEnquiry,
  getUserBookings,
  getUserEnquiries
} from '../controllers/booking.controller.js';
import { validatePayload } from '../middleware/validator.middleware.js';
import { bookingSchema } from '../utils/validators.js';

const router = Router();

/**
 * @swagger
 * /api/bookings/search:
 *   get:
 *     summary: Search for services
 *     tags: [Bookings]
 *     parameters:
 *       - in: query
 *         name: query
 *         schema:
 *           type: string
 *         required: true
 *         description: Search term (e.g., hair cut)
 *       - in: query
 *         name: lang
 *         schema:
 *           type: string
 *           default: en
 *         description: Language code (en, hi, ml, bn)
 *     responses:
 *       200:
 *         description: List of services
 */
router.get('/search', searchServices);

/**
 * @swagger
 * /api/bookings/cart:
 *   post:
 *     summary: Add service to cart
 *     tags: [Bookings]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AddToCart'
 *     responses:
 *       200:
 *         description: Added to cart
 */
router.post('/cart', validatePayload(bookingSchema.addToCart), addToCart);

/**
 * @swagger
 * /api/bookings/enquire:
 *   post:
 *     summary: Enquire for a slot
 *     tags: [Bookings]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EnquireSlot'
 *     responses:
 *       200:
 *         description: Enquiry sent
 */
router.post('/enquire', validatePayload(bookingSchema.enquire), enquireForSlot);

/**
 * @swagger
 * /api/bookings/checkout:
 *   post:
 *     summary: Checkout and create payment order
 *     tags: [Bookings]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Checkout'
 *     responses:
 *       200:
 *         description: Booking and order created
 */
router.post('/checkout', validatePayload(bookingSchema.checkout), checkout);

/**
 * @swagger
 * /api/bookings/cancel:
 *   post:
 *     summary: Cancel a booking
 *     tags: [Bookings]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [bookingId]
 *             properties:
 *               bookingId: { type: integer }
 *               reason: { type: string }
 *     responses:
 *       200:
 *         description: Booking cancelled
 */
router.post('/cancel', validatePayload(bookingSchema.cancel), cancelBooking);

/**
 * @swagger
 * /api/bookings/reschedule:
 *   post:
 *     summary: Reschedule a booking
 *     tags: [Bookings]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RescheduleBooking'
 *     responses:
 *       200:
 *         description: Booking rescheduled
 */
router.post('/reschedule', validatePayload(bookingSchema.reschedule), rescheduleBooking);

/**
 * @swagger
 * /api/bookings/enquire/respond:
 *   post:
 *     summary: Customer responds to an enquiry (Accept or Suggest new slot)
 *     tags: [Bookings]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [requestId, action]
 *             properties:
 *               requestId: { type: integer }
 *               action: { type: string, enum: [ACCEPT, SUGGEST, REJECT] }
 *               suggestedDate: { type: string, format: date }
 *               suggestedTime: { type: string }
 *     responses:
 *       200:
 *         description: Response processed
 */
router.post('/enquire/respond', customerRespondToEnquiry);

/**
 * @swagger
 * /api/bookings/list/{customerId}:
 *   get:
 *     summary: List customer's finalized bookings
 *     tags: [Bookings]
 *     parameters:
 *       - in: path
 *         name: customerId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [ACTIVE, COMPLETED, CANCELLED, PENDING]
 *         description: Filter by status (ACTIVE includes PENDING, CONFIRMED, IN_PROGRESS)
 *     responses:
 *       200:
 *         description: List of bookings
 */
router.get('/list/:customerId', getUserBookings);

/**
 * @swagger
 * /api/bookings/enquiries/list/{customerId}:
 *   get:
 *     summary: List customer's booking enquiries and progress
 *     tags: [Bookings]
 *     parameters:
 *       - in: path
 *         name: customerId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of enquiries with suggestion tracking
 */
router.get('/enquiries/list/:customerId', getUserEnquiries);

export default router;
