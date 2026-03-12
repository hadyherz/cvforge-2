// ─────────────────────────────────────────────────────────
//  Netlify Function: verify-payment
//  Called after Paymob redirects user back to your site
// ─────────────────────────────────────────────────────────
const crypto = require('crypto');

exports.handler = async (event) => {
  const params = event.queryStringParameters || {};
  const { success, hmac } = params;

  const PAYMOB_HMAC = process.env.PAYMOB_HMAC;

  // Verify the HMAC signature so we know Paymob sent this
  const fields = [
    'amount_cents','created_at','currency','error_occured',
    'has_parent_transaction','id','integration_id','is_3d_secure',
    'is_auth','is_capture','is_refunded','is_standalone_payment',
    'is_voided','order','owner','pending','source_data_pan',
    'source_data_sub_type','source_data_type','success'
  ];
  const str = fields.map(f => params[f] ?? '').join('');
  const computed = crypto.createHmac('sha512', PAYMOB_HMAC).update(str).digest('hex');
  const isValid = computed === hmac;

  if (success === 'true' && isValid) {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true })
    };
  } else {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: false, reason: 'Payment not confirmed' })
    };
  }
};
