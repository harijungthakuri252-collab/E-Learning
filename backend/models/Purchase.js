const mongoose = require('mongoose');

const purchaseSchema = new mongoose.Schema({
  studentId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User',      required: true },
  itemId:        { type: mongoose.Schema.Types.ObjectId, ref: 'StoreItem', required: true },
  price:         { type: Number, required: true },
  transactionId: { type: String, default: '' },
  paymentMethod: { type: String, default: 'esewa' },
  status:        { type: String, enum: ['pending','completed','failed'], default: 'completed' },
  purchasedAt:   { type: Date, default: Date.now }
});

module.exports = mongoose.model('Purchase', purchaseSchema);
