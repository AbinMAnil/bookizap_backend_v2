import { Router } from 'express';
import { 
  onboardingStep1, 
  onboardingStep2, 
  onboardingStep3, 
  onboardingStep4,
  getOnboardingTracker,
  getMasterServices 
} from '../controllers/onboarding.controller.js';
import { validatePayload } from '../middleware/validator.middleware.js';
import { onboardingSchema } from '../utils/validators.js';

const router = Router();

/**
 * @swagger
 * /api/onboarding/step1:
 *   post:
 *     summary: Saloon Onboarding Step 1 - Basic Info
 *     tags: [Onboarding]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/OnboardingStep1'
 *     responses:
 *       201:
 *         description: Step 1 completed
 */
router.post('/step1', validatePayload(onboardingSchema.step1), onboardingStep1);

/**
 * @swagger
 * /api/onboarding/step2:
 *   post:
 *     summary: Saloon Onboarding Step 2 - Services
 *     tags: [Onboarding]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/OnboardingStep2'
 *     responses:
 *       200:
 *         description: Step 2 completed
 */
router.post('/step2', validatePayload(onboardingSchema.step2), onboardingStep2);

/**
 * @swagger
 * /api/onboarding/step3:
 *   post:
 *     summary: Saloon Onboarding Step 3 - Workers
 *     tags: [Onboarding]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/OnboardingStep3'
 *     responses:
 *       200:
 *         description: Step 3 completed
 */
router.post('/step3', validatePayload(onboardingSchema.step3), onboardingStep3);

/**
 * @swagger
 * /api/onboarding/step4:
 *   post:
 *     summary: Saloon Onboarding Step 4 - Payments
 *     tags: [Onboarding]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/OnboardingStep4'
 *     responses:
 *       200:
 *         description: Saloon onboarding completed
 */
router.post('/step4', validatePayload(onboardingSchema.step4), onboardingStep4);

/**
 * @swagger
 * /api/onboarding/tracker/{salonId}:
 *   get:
 *     summary: Get Saloon onboarding tracking status
 *     tags: [Onboarding]
 *     parameters:
 *       - in: path
 *         name: salonId
 *         required: true
 *         schema:
 *           type: integer
 *         description: The Saloon ID
 *     responses:
 *       200:
 *         description: Tracking status retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 salonId:
 *                   type: string
 *                 currentStep:
 *                   type: integer
 *                 nextStep:
 *                   type: integer
 *                 status:
 *                   type: string
 *                 message:
 *                   type: string
 */
router.get('/tracker/:salonId', getOnboardingTracker);

/**
 * @swagger
 * /api/onboarding/master-services:
 *   get:
 *     summary: Get master services list for dropdown
 *     tags: [Onboarding]
 *     parameters:
 *       - in: query
 *         name: gender
 *         schema:
 *           type: string
 *           enum: [MALE, FEMALE, UNISEX]
 *         description: Filter by gender
 *     responses:
 *       200:
 *         description: List of master services retrieved
 */
router.get('/master-services', getMasterServices);

export default router;
