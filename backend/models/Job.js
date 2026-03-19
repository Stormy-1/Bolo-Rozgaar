const mongoose = require("mongoose");

const JobSchema = new mongoose.Schema({
  customer_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Customer"
  },
  worker_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Worker"
  },
  profession_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Profession"
  },
  job_status: String,
  description: String,
  urgency: String,
  budget_estimate: String,

  schedule: {
    date: Date,
    time: String
  },

  location: {
    address: String,
    type: {
      type: String,
      default: "Point"
    },
    coordinates: [Number]
  },

  total_amount: Number,

  otp: {
    code: String,
    is_verified: Boolean,
    generated_at: Date,
    verified_at: Date
  },

  payment_status: { type: String, default: "pending" },

  history: [
    {
      status: String,
      changed_at: Date
    }
  ],

  call_active: { type: Boolean, default: false },

  created_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Job", JobSchema);