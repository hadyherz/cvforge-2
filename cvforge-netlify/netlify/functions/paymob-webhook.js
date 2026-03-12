// ─────────────────────────────────────────────────────────
//  Netlify Function: paymob-webhook
//  Paymob calls this server-to-server when a payment is made
// ─────────────────────────────────────────────────────────
const crypto = require('crypto');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const { obj, hmac } = body;
    const PAYMOB_HMAC = process.env.PAYMOB_HMAC;

    // Verify HMAC
    if (!obj) return { statusCode: 400, body: 'No data' };
    const fields = [
      'amount_cents','created_at','currency','error_occured',
      'has_parent_transaction','id','integration_id','is_3d_secure',
      'is_auth','is_capture','is_refunded','is_standalone_payment',
      'is_voided','order','owner','pending','source_data_pan',
      'source_data_sub_type','source_data_type','success'
    ];
    const str = fields.map(f => obj[f] !== undefined ? String(obj[f]) : '').join('');
    const computed = crypto.createHmac('sha512', PAYMOB_HMAC).update(str).digest('hex');

    if (computed !== hmac) {
      console.error('Invalid HMAC — webhook rejected');
      return { statusCode: 400, body: 'Invalid signature' };
    }

    if (obj.success === true) {
      // ✅ Payment confirmed
      console.log(`Payment confirmed — Order: ${obj.order?.id}, Amount: ${obj.amount_cents / 100} EGP`);
      // You could send a confirmation email here in the future
    }

    return { statusCode: 200, body: JSON.stringify({ received: true }) };

  } catch (err) {
    console.error('Webhook error:', err);
    return { statusCode: 500, body: 'Error' };
  }
};
