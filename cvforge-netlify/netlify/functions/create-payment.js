// ─────────────────────────────────────────────────────────
//  Netlify Function: create-payment
//  Called when user clicks "Get Access" on the paywall
// ─────────────────────────────────────────────────────────

exports.handler = async (event) => {
  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const PAYMOB_API_KEY      = process.env.PAYMOB_API_KEY;
  const PAYMOB_INTEGRATION_ID = process.env.PAYMOB_INTEGRATION_ID;
  const PRICE_PIASTERS      = parseInt(process.env.PRICE_PIASTERS || '1499');
  const BASE_URL            = process.env.BASE_URL; // your Netlify site URL

  try {
    // STEP 1: Get Paymob auth token
    const authRes = await fetch('https://accept.paymob.com/api/auth/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: PAYMOB_API_KEY })
    });
    const authData = await authRes.json();
    const token = authData.token;
    if (!token) throw new Error('Auth failed');

    // STEP 2: Register order
    const orderRes = await fetch('https://accept.paymob.com/api/ecommerce/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token:      token,
        delivery_needed: false,
        amount_cents:    PRICE_PIASTERS,
        currency:        'EGP',
        items: [{
          name:         'CVForge — Lifetime Access',
          amount_cents: PRICE_PIASTERS,
          description:  'AI-powered ATS CV Builder',
          quantity:     1
        }]
      })
    });
    const orderData = await orderRes.json();
    const orderId = orderData.id;
    if (!orderId) throw new Error('Order creation failed');

    // STEP 3: Get payment key
    const keyRes = await fetch('https://accept.paymob.com/api/acceptance/payment_keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token:     token,
        amount_cents:   PRICE_PIASTERS,
        expiration:     3600,
        order_id:       orderId,
        billing_data: {
          first_name: 'CVForge', last_name: 'User',
          email: 'user@cvforge.com', phone_number: 'NA',
          apartment: 'NA', floor: 'NA', street: 'NA',
          building: 'NA', shipping_method: 'NA',
          postal_code: 'NA', city: 'NA', country: 'NA', state: 'NA'
        },
        currency:       'EGP',
        integration_id: parseInt(PAYMOB_INTEGRATION_ID)
      })
    });
    const keyData = await keyRes.json();
    const paymentKey = keyData.token;
    if (!paymentKey) throw new Error('Payment key failed');

    const paymentUrl = `https://accept.paymob.com/api/acceptance/iframes/${PAYMOB_INTEGRATION_ID}?payment_token=${paymentKey}`;

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payment_url: paymentUrl })
    };

  } catch (err) {
    console.error('Payment error:', err.message);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Could not create payment. Try again.' })
    };
  }
};
