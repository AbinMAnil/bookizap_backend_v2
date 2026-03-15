import swaggerJsdoc from 'swagger-jsdoc';
import dotenv from 'dotenv';

dotenv.config();

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Saloon Booking API',
      version: '1.0.0',
      description: 'API documentation for Saloon Booking Backend',
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 3001}`,
        description: 'Local server',
      },
    ],
    components: {
      schemas: {
        Location: {
          type: 'object',
          required: ['address', 'city', 'state', 'country', 'postal_code'],
          properties: {
            address: { type: 'string' },
            city: { type: 'string' },
            state: { type: 'string' },
            country: { type: 'string' },
            postal_code: { type: 'string' },
            latitude: { type: 'number' },
            longitude: { type: 'number' },
          },
        },
        OnboardingStep1: {
          type: 'object',
          required: ['name', 'location', 'description', 'owner_name', 'phone'],
          properties: {
            name: { type: 'string' },
            description: { type: 'string' },
            owner_name: { type: 'string' },
            phone: { type: 'string' },
            email: { type: 'string' },
            location: { $ref: '#/components/schemas/Location' },
          },
        },
        OnboardingStep2: {
          type: 'object',
          required: ['salonId', 'services'],
          properties: {
            salonId: { type: 'integer' },
            services: {
              type: 'array',
              items: {
                type: 'object',
                required: ['name', 'duration_minutes', 'price'],
                properties: {
                  master_service_id: { type: 'integer' },
                  name: { type: 'string' },
                  service_code: { type: 'string' },
                  duration_minutes: { type: 'integer' },
                  price: { type: 'number' },
                  description: { type: 'string' },
                  image_url: { type: 'string' },
                  using_products: { type: 'string' },
                  availability_info: { type: 'string' },
                  capacity: { type: 'integer', default: 1 },
                  instant_booking_allowed: { type: 'boolean' },
                  translations: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        language_code: { type: 'string' },
                        name: { type: 'string' },
                        description: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        OnboardingStep3: {
          type: 'object',
          required: ['salonId', 'workers'],
          properties: {
            salonId: { type: 'integer' },
            workers: {
              type: 'array',
              items: {
                type: 'object',
                required: ['name', 'phone'],
                properties: {
                  name: { type: 'string' },
                  phone: { type: 'string' },
                },
              },
            },
          },
        },
        OnboardingStep4: {
          type: 'object',
          required: ['salonId', 'account_holder_name', 'bank_name', 'account_number', 'ifsc_code'],
          properties: {
            salonId: { type: 'integer' },
            account_holder_name: { type: 'string' },
            bank_name: { type: 'string' },
            account_number: { type: 'string' },
            ifsc_code: { type: 'string' },
            upi_id: { type: 'string' },
          },
        },
        AddToCart: {
          type: 'object',
          required: ['serviceId'],
          properties: {
            customerId: { type: 'integer' },
            serviceId: { type: 'integer' },
          },
        },
        EnquireSlot: {
          type: 'object',
          required: ['salonId', 'requestedDate', 'requestedTime'],
          properties: {
            salonId: { type: 'integer' },
            requestedDate: { type: 'string', format: 'date' },
            requestedTime: { type: 'string', description: 'HH:mm' },
            customerId: { type: 'integer' },
          },
        },
        Checkout: {
          type: 'object',
          required: ['salonId', 'bookingMode', 'scheduledDate', 'scheduledTime', 'cartId'],
          properties: {
            salonId: { type: 'integer' },
            bookingMode: { type: 'string', enum: ['ENQUIRY', 'INSTANT'] },
            scheduledDate: { type: 'string', format: 'date' },
            scheduledTime: { type: 'string' },
            cartId: { type: 'integer' },
            enquiryId: { type: 'integer' },
            customerId: { type: 'integer' },
          },
        },
        RescheduleBooking: {
          type: 'object',
          required: ['bookingId', 'newDate', 'newTime'],
          properties: {
            bookingId: { type: 'integer' },
            newDate: { type: 'string', format: 'date' },
            newTime: { type: 'string' },
          },
        },
        OTPRequest: {
          type: 'object',
          required: ['bookingId'],
          properties: {
            bookingId: { type: 'integer' },
          },
        },
        OTPVerify: {
          type: 'object',
          required: ['bookingId', 'otpCode'],
          properties: {
            bookingId: { type: 'integer' },
            otpCode: { type: 'string' },
          },
        },
      },
    },
  },
  apis: ['./src/routes/*.ts', './src/controllers/*.ts'],
};

export const specs = swaggerJsdoc(options);
