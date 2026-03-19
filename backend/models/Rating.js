const mongoose = require("mongoose");

const RatingSchema = new mongoose.Schema({
    job_id: { type: mongoose.Schema.Types.ObjectId, ref: "Job", unique: true },
    customer_id: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
    worker_id: { type: mongoose.Schema.Types.ObjectId, ref: "Worker" },
    punctuality_rating: { type: Number, min: 1, max: 5 },
    friendliness_rating: { type: Number, min: 1, max: 5 },
    skill_rating: { type: Number, min: 1, max: 5 },
    pricing_rating: { type: Number, min: 1, max: 5 },
    overall_rating: { type: Number, min: 1, max: 5 },
    review_text: String,
    created_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Rating", RatingSchema);
