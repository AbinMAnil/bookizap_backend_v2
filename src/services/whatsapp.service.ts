import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const WHATSAPP_API_URL = `https://graph.facebook.com/v17.0/${process.env.WHATSAPP_PHONE_ID}/messages`;
const ACCESS_TOKEN = process.env.WHATSAPP_API_KEY;

export const sendWhatsAppInvite = async (phone: string, salonName: string) => {
  try {
    // This is a placeholder for actual Meta WhatsApp Business API call
    console.log(`Sending WhatsApp invite to ${phone} for salon ${salonName}`);
    
    /*
    await axios.post(WHATSAPP_API_URL, {
      messaging_product: "whatsapp",
      to: phone,
      type: "template",
      template: {
        name: "worker_invite",
        language: { code: "en_US" },
        components: [
          {
            type: "body",
            parameters: [{ type: "text", text: salonName }]
          }
        ]
      }
    }, {
      headers: { 'Authorization': `Bearer ${ACCESS_TOKEN}` }
    });
    */
    
    return true;
  } catch (error) {
    console.error('WhatsApp API Error:', error);
    return false;
  }
};
