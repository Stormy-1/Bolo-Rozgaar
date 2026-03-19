const mongoose = require("mongoose");

const PaymentSchema = new mongoose.Schema({
  job_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Job"
  },
  customer_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Customer"
  },
  worker_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Worker"
  },
  payment_method: String,
  payment_status: String,
  transaction_id: String,
  amount: Number,
  paid_at: Date
});

module.exports = mongoose.model("Payment", PaymentSchema);