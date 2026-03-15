import { Router } from 'express';
import { 
  requestOTP, 
  verifyOTPAndComplete, 
  handleNoShow,
  getEnquiryRequests,
  workerRespondToEnquiry
} from '../controllers/worker.controller.js';
import { validatePayload } from '../middleware/validator.middleware.js';
import { workerSchema } from '../utils/validators.js';

const router = Router();

/**
 * @swagger
 * /api/workers/request-otp:
 *   post:
 *     summary: Request OTP from customer to start/complete work
 *     tags: [Worker]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/OTPRequest'
 *     responses:
 *       200:
 *         description: OTP sent
 */
router.post('/request-otp', validatePayload(workerSchema.requestOTP), requestOTP);

/**
 * @swagger
 * /api/workers/complete:
 *   post:
 *     summary: Verify OTP and complete booking
 *     tags: [Worker]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/OTPVerify'
 *     responses:
 *       200:
 *         description: Work completed
 */
router.post('/complete', validatePayload(workerSchema.complete), verifyOTPAndComplete);

/**
 * @swagger
 * /api/workers/no-show:
 *   post:
 *     summary: Mark customer as no-show
 *     tags: [Worker]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [bookingId]
 *             properties:
 *               bookingId: { type: integer }
 *     responses:
 *       200:
 *         description: Marked as no-show
 */
router.post('/no-show', validatePayload(workerSchema.noShow), handleNoShow);

/**
 * @swagger
 * /api/workers/enquiries/{workerId}:
 *   get:
 *     summary: List booking enquiries for a worker's salon
 *     tags: [Worker]
 *     parameters:
 *       - in: path
 *         name: workerId
 *         required: true
 *         schema:
 *           type: integer
 *         description: The Worker ID to fetch enquiries for their salon
 *     responses:
 *       200:
 *         description: List of booking requests
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id: { type: integer }
 *                   salon_id: { type: integer }
 *                   requested_date: { type: string, format: date }
 *                   requested_time: { type: string }
 *                   status: { type: string }
 */
router.get('/enquiries/:workerId', getEnquiryRequests);

/**
 * @swagger
 * /api/workers/enquiry/respond:
 *   post:
 *     summary: Worker responds to a booking enquiry (Accept or Suggest new slot)
 *     tags: [Worker]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [requestId, workerId, action]
 *             properties:
 *               requestId: { type: integer }
 *               workerId: { type: integer }
 *               action: { type: string, enum: [ACCEPT, SUGGEST, REJECT] }
 *               suggestedDate: { type: string, format: date }
 *               suggestedTime: { type: string }
 *     responses:
 *       200:
 *         description: Response processed
 */
router.post('/enquiry/respond', workerRespondToEnquiry);

export default router;
