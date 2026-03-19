const mongoose = require("mongoose");

const WorkerSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  profession_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Profession"
  },
  experience_years: Number,
  description: String,
  is_verified: Boolean,
  availability_status: String,
  base_price: Number,
  rating_avg: Number,
  total_jobs_completed: Number,

  // New Onboarding Fields
  latitude: Number,
  longitude: Number,
  service_radius: Number,
  language: String,
  onboarding_complete: { type: Boolean, default: false },
  profile_photo_url: String,
  distance_km: Number,

  documents: [
    {
      document_type: String,
      document_number: String,
      verified_status: Boolean,
      uploaded_at: Date
    }
  ]
});

module.exports = mongoose.model("Worker", WorkerSchema);