const mongoose = require("mongoose");

const EmergencyRequestSchema = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    job_id: { type: mongoose.Schema.Types.ObjectId, ref: "Job" },
    message: String,
    location: {
        type: { type: String, default: "Point" },
        coordinates: [Number]   // [longitude, latitude]
    },
    status: { type: String, default: "pending" },
    created_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model("EmergencyRequest", EmergencyRequestSchema);
