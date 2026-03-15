import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import i18next from 'i18next';
import middleware from 'i18next-http-middleware';
import dotenv from 'dotenv';
import routes from './routes/index.js';
import swaggerUi from 'swagger-ui-express';
import { specs } from './config/swagger.js';

dotenv.config();

const app = express();

// Middleware
app.use(helmet({
  contentSecurityPolicy: false, // Disable CSP for Swagger UI compatibility in dev
}));
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// i18next configuration
i18next.use(middleware.LanguageDetector).init({
  fallbackLng: 'en',
  resources: {
    en: { translation: { welcome: "Welcome" } },
    hi: { translation: { welcome: "स्वागत है" } },
    bn: { translation: { welcome: "স্বাগতম" } },
    ml: { translation: { welcome: "സ്വാഗതം" } }
  }
});

app.use(middleware.handle(i18next));

// Swagger Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

// Routes
app.use('/api', routes);

// Health check
app.get('/health', (req: any, res: any) => {
  res.json({ status: 'ok', message: req.t('welcome') });
});

export default app;
