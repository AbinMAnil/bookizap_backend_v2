import Joi from 'joi';

export const onboardingSchema = {
  step1: Joi.object({
    name: Joi.string().required(),
    location: Joi.object({
      address: Joi.string().required(),
      city: Joi.string().required(),
      state: Joi.string().required(),
      country: Joi.string().required(),
      postal_code: Joi.string().required(),
      latitude: Joi.number(),
      longitude: Joi.number(),
    }).required(),
    description: Joi.string().required(),
    owner_name: Joi.string().required(),
    phone: Joi.string().required(),
    email: Joi.string().email(),
  }),

  step2: Joi.object({
    salonId: Joi.number().required(),
    services: Joi.array().items(
      Joi.object({
        master_service_id: Joi.number(),
        name: Joi.string().required(),
        service_code: Joi.string(),
        duration_minutes: Joi.number().required(),
        price: Joi.number().required(),
        description: Joi.string(),
        image_url: Joi.string(),
        using_products: Joi.string(),
        availability_info: Joi.string(),
        capacity: Joi.number().default(1),
        instant_booking_allowed: Joi.boolean().default(false),
        translations: Joi.array().items(
          Joi.object({
            language_code: Joi.string().required(),
            name: Joi.string().required(),
            description: Joi.string(),
          })
        ),
      })
    ).required(),
  }),

  step3: Joi.object({
    salonId: Joi.number().required(),
    workers: Joi.array().items(
      Joi.object({
        name: Joi.string().required(),
        phone: Joi.string().required(),
      })
    ).required(),
  }),

  step4: Joi.object({
    salonId: Joi.number().required(),
    account_holder_name: Joi.string().required(),
    bank_name: Joi.string().required(),
    account_number: Joi.string().required(),
    ifsc_code: Joi.string().required(),
    upi_id: Joi.string(),
  }),
};

export const bookingSchema = {
  addToCart: Joi.object({
    customerId: Joi.number(),
    serviceId: Joi.number().required(),
  }),

  enquire: Joi.object({
    salonId: Joi.number().required(),
    requestedDate: Joi.date().required(),
    requestedTime: Joi.string().required(),
    customerId: Joi.number(),
  }),

  checkout: Joi.object({
    salonId: Joi.number().required(),
    bookingMode: Joi.string().valid('ENQUIRY', 'INSTANT').required(),
    scheduledDate: Joi.date().required(),
    scheduledTime: Joi.string().required(),
    cartId: Joi.number().required(),
    enquiryId: Joi.number(),
    customerId: Joi.number(),
  }),
  
  cancel: Joi.object({
    bookingId: Joi.number().required(),
    reason: Joi.string(),
  }),

  reschedule: Joi.object({
    bookingId: Joi.number().required(),
    newDate: Joi.date().required(),
    newTime: Joi.string().required(),
  })
};

export const workerSchema = {
  requestOTP: Joi.object({
    bookingId: Joi.number().required(),
  }),

  complete: Joi.object({
    bookingId: Joi.number().required(),
    otpCode: Joi.string().length(6).required(),
  }),

  noShow: Joi.object({
    bookingId: Joi.number().required(),
  }),
};
