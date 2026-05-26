const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const Purchase = require('../models/Purchase');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  // Set status=completed on all purchases that don't have a status
  const result = await Purchase.updateMany(
    { $or: [{ status: { $exists: false } }, { status: null }] },
    { $set: { status: 'completed', paymentMethod: 'direct' } }
  );
  console.log('✅ Migrated', result.modifiedCount, 'purchases to status=completed');
  process.exit(0);
}).catch(e => { console.error(e.message); process.exit(1); });
