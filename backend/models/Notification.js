const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    type: { type: String, default: "general" }, // e.g. "job_completed", "quote_received"
    title: String,
    message: String,
    job_id: { type: mongoose.Schema.Types.ObjectId, ref: "Job" },
    amount: { type: Number, default: 0 },
    is_read: { type: Boolean, default: false },
    created_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Notification", NotificationSchema);
