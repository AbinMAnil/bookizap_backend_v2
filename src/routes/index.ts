import { Router } from 'express';
import onboardingRoutes from './onboarding.routes.js';
import bookingRoutes from './booking.routes.js';
import workerRoutes from './worker.routes.js';

const router = Router();

router.use('/onboarding', onboardingRoutes);
router.use('/bookings', bookingRoutes);
router.use('/workers', workerRoutes);

export default router;
