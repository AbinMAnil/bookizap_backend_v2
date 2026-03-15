import { Request, Response } from 'express';
import pool from '../config/db.js';
import { sendWhatsAppInvite } from '../services/whatsapp.service.js';

export const onboardingStep1 = async (req: Request, res: Response) => {
  const value = req.body;
  try {
    const [result]: any = await pool.query(
      'INSERT INTO salons (name, description, owner_name, phone, email, last_onboarding_step) VALUES (?, ?, ?, ?, ?, ?)',
      [value.name, value.description, value.owner_name, value.phone, value.email, 1]
    );

    const salonId = result.insertId;

    await pool.query(
      'INSERT INTO salon_locations (salon_id, address, city, state, country, postal_code, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        salonId,
        value.location.address,
        value.location.city,
        value.location.state,
        value.location.country,
        value.location.postal_code,
        value.location.latitude || null,
        value.location.longitude || null,
      ]
    );

    res.status(201).json({ salonId, message: 'Step 1 completed' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const onboardingStep2 = async (req: Request, res: Response) => {
  const value = req.body;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    for (const service of value.services) {
      const [svcResult]: any = await connection.query(
        'INSERT INTO services (salon_id, master_service_id, service_code, duration_minutes, price, description, image_url, instant_booking_allowed, capacity) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          value.salonId, 
          service.master_service_id || null, 
          service.service_code || null, 
          service.duration_minutes, 
          service.price, 
          service.description || null, 
          service.image_url || null,
          service.instant_booking_allowed || false,
          service.capacity || 1
        ]
      );

      const serviceId = svcResult.insertId;

      await connection.query(
        'INSERT INTO service_details (service_id, using_products, availability_info) VALUES (?, ?, ?)',
        [serviceId, service.using_products || null, service.availability_info || null]
      );

      if (service.translations) {
        for (const trans of service.translations) {
          await connection.query(
            'INSERT INTO service_translations (service_id, language_code, name, description) VALUES (?, ?, ?, ?)',
            [serviceId, trans.language_code, trans.name, trans.description || null]
          );
        }
      }
    }

    await connection.query('UPDATE salons SET last_onboarding_step = 2 WHERE id = ?', [value.salonId]);

    await connection.commit();
    res.json({ message: 'Step 2 completed' });
  } catch (err: any) {
    await connection.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    connection.release();
  }
};

export const onboardingStep3 = async (req: Request, res: Response) => {
  const value = req.body;
  try {
    const [salon]: any = await pool.query('SELECT name FROM salons WHERE id = ?', [value.salonId]);
    const salonName = salon[0] ? salon[0].name : 'Our Saloon';

    for (const worker of value.workers) {
      await pool.query(
        'INSERT INTO workers (salon_id, name, phone, status) VALUES (?, ?, ?, ?)',
        [value.salonId, worker.name, worker.phone, 'INVITED']
      );
      
      await sendWhatsAppInvite(worker.phone, salonName);
    }

    await pool.query('UPDATE salons SET last_onboarding_step = 3 WHERE id = ?', [value.salonId]);

    res.json({ message: 'Step 3 completed' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const onboardingStep4 = async (req: Request, res: Response) => {
  const value = req.body;
  try {
    await pool.query(
      'INSERT INTO salon_payment_accounts (salon_id, account_holder_name, bank_name, account_number, ifsc_code, upi_id) VALUES (?, ?, ?, ?, ?, ?)',
      [value.salonId, value.account_holder_name, value.bank_name, value.account_number, value.ifsc_code, value.upi_id || null]
    );

    await pool.query('UPDATE salons SET status = ?, last_onboarding_step = ? WHERE id = ?', ['ACTIVE', 4, value.salonId]);

    res.json({ message: 'Saloon onboarding completed' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const getOnboardingTracker = async (req: Request, res: Response) => {
  const { salonId } = req.params;
  try {
    const [rows]: any = await pool.query('SELECT last_onboarding_step FROM salons WHERE id = ?', [salonId]);

    if (!rows || rows.length === 0) {
      return res.status(404).json({ error: 'Saloon not found' });
    }

    const lastStep = rows[0].last_onboarding_step;
    let nextStep = lastStep + 1;
    let status = 'IN_PROGRESS';

    if (lastStep >= 4) {
      nextStep = null;
      status = 'COMPLETED';
    }

    res.json({
      salonId,
      currentStep: lastStep,
      nextStep,
      status,
      message: lastStep >= 4 ? 'Onboarding completed' : `Next step is ${nextStep}`
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const getMasterServices = async (req: Request, res: Response) => {
  try {
    const { gender } = req.query;
    let query = 'SELECT * FROM master_services';
    const params = [];

    if (gender) {
      query += ' WHERE gender = ?';
      params.push(gender);
    }

    const [rows]: any = await pool.query(query, params);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
