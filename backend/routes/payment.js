const express  = require('express');
const router   = express.Router();
const crypto   = require('crypto');
const { v4: uuidv4 } = require('uuid');
const StoreItem = require('../models/StoreItem');
const Purchase  = require('../models/Purchase');
const { authenticate, authorize } = require('../middleware/auth');

const ESEWA_PRODUCT_CODE = process.env.ESEWA_PRODUCT_CODE || 'EPAYTEST';
const ESEWA_SECRET_KEY   = process.env.ESEWA_SECRET_KEY   || '8gBm/:&EnhH.1/q';
const ESEWA_BASE_URL     = process.env.ESEWA_BASE_URL      || 'https://rc-epay.esewa.com.np';
const FRONTEND_URL       = process.env.FRONTEND_URL        || 'http://localhost:3000';

function generateSignature(message, secret) {
  return crypto.createHmac('sha256', secret).update(message).digest('base64');
}

// ── Initiate eSewa payment ──
router.post('/initiate', authenticate, authorize('student'), async (req, res) => {
  try {
    const { itemId } = req.body;
    if (!itemId) return res.status(400).json({ message: 'itemId is required' });

    const item = await StoreItem.findById(itemId);
    if (!item || !item.isActive) return res.status(404).json({ message: 'Item not found or inactive' });

    if (item.price <= 0) return res.status(400).json({ message: 'This item is free — use direct purchase' });

    // Only block if there is a COMPLETED purchase (not pending)
    const completed = await Purchase.findOne({
      studentId: req.user._id,
      itemId,
      status: 'completed'
    });
    if (completed) return res.status(400).json({ message: 'You already own this item' });

    // Clean up any old pending purchases for this item
    await Purchase.deleteMany({
      studentId: req.user._id,
      itemId,
      status: 'pending'
    });

    const transactionUuid = `MST-${uuidv4()}`;
    const totalAmount     = item.price.toFixed(2);
    const productCode     = ESEWA_PRODUCT_CODE;

    const signatureMessage = `total_amount=${totalAmount},transaction_uuid=${transactionUuid},product_code=${productCode}`;
    const signature = generateSignature(signatureMessage, ESEWA_SECRET_KEY);

    // Save pending purchase
    await Purchase.create({
      studentId:     req.user._id,
      itemId,
      price:         item.price,
      transactionId: `PENDING-${transactionUuid}`,
      paymentMethod: 'esewa',
      status:        'pending'
    });

    res.json({
      esewaUrl: `${ESEWA_BASE_URL}/api/epay/main/v2/form`,
      formData: {
        amount:                   totalAmount,
        tax_amount:               '0',
        total_amount:             totalAmount,
        transaction_uuid:         transactionUuid,
        product_code:             productCode,
        product_service_charge:   '0',
        product_delivery_charge:  '0',
        success_url: `${FRONTEND_URL}/student/store/payment-callback`,
        failure_url: `${FRONTEND_URL}/student/store/payment-callback?status=failed`,
        signed_field_names:       'total_amount,transaction_uuid,product_code',
        signature,
      },
      itemTitle: item.title,
      amount:    item.price,
    });
  } catch (error) {
    console.error('eSewa initiate error:', error);
    res.status(500).json({ message: error.message || 'Payment initiation failed' });
  }
});

// ── Verify eSewa payment after callback ──
router.post('/verify', authenticate, authorize('student'), async (req, res) => {
  try {
    const { encodedData } = req.body;
    if (!encodedData) return res.status(400).json({ message: 'encodedData is required' });

    let decoded;
    try {
      decoded = JSON.parse(Buffer.from(encodedData, 'base64').toString('utf-8'));
    } catch (e) {
      return res.status(400).json({ message: 'Invalid encoded data from eSewa' });
    }

    const { transaction_uuid, status, total_amount, transaction_code, signed_field_names, signature: receivedSignature } = decoded;

    // Verify signature
    const fields = (signed_field_names || '').split(',');
    const signatureMessage = fields.map(f => `${f}=${decoded[f]}`).join(',');
    const expectedSignature = generateSignature(signatureMessage, ESEWA_SECRET_KEY);

    if (expectedSignature !== receivedSignature) {
      return res.status(400).json({ message: 'Signature mismatch — payment may be tampered' });
    }

    if (status !== 'COMPLETE') {
      return res.status(400).json({ message: `Payment not completed. Status: ${status}` });
    }

    // Find pending purchase
    const pendingPurchase = await Purchase.findOne({
      studentId:     req.user._id,
      transactionId: `PENDING-${transaction_uuid}`
    });

    if (!pendingPurchase) {
      const alreadyDone = await Purchase.findOne({ studentId: req.user._id, transactionId: transaction_code });
      if (alreadyDone) {
        const item = await StoreItem.findById(alreadyDone.itemId);
        return res.json({ message: 'Already purchased', fileUrl: item?.fileUrl, alreadyOwned: true });
      }
      return res.status(404).json({ message: 'Pending transaction not found. Please contact support.' });
    }

    const item = await StoreItem.findById(pendingPurchase.itemId);
    if (!item) return res.status(404).json({ message: 'Item not found' });

    // Complete the purchase
    pendingPurchase.transactionId = transaction_code;
    pendingPurchase.status        = 'completed';
    pendingPurchase.price         = parseFloat(total_amount);
    await pendingPurchase.save();

    item.downloads += 1;
    await item.save();

    res.json({
      message:       'Payment verified! You can now download the item.',
      fileUrl:       item.fileUrl,
      transactionId: transaction_code,
      amount:        parseFloat(total_amount),
      itemTitle:     item.title
    });
  } catch (error) {
    console.error('eSewa verify error:', error);
    res.status(500).json({ message: error.message || 'Payment verification failed' });
  }
});

module.exports = router;
