const express = require("express");
const router = express.Router();
const Rating = require("../models/Rating");
const Worker = require("../models/Worker");

// POST /api/ratings — Submit a rating
router.post("/", async (req, res) => {
    try {
        const { worker_id, punctuality_rating, friendliness_rating, skill_rating, pricing_rating } = req.body;

        // Calculate overall average
        const scores = [punctuality_rating, friendliness_rating, skill_rating, pricing_rating].filter(Boolean);
        const overall_rating = scores.length
            ? parseFloat((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2))
            : null;

        const rating = new Rating({ ...req.body, overall_rating });
        const saved = await rating.save();

        // Update worker's average rating
        const allRatings = await Rating.find({ worker_id });
        const avgRating = (allRatings.reduce((sum, r) => sum + (r.overall_rating || 0), 0) / allRatings.length).toFixed(2);
        await Worker.findByIdAndUpdate(worker_id, { rating_avg: parseFloat(avgRating) });

        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET /api/ratings/worker/:workerId — Get all ratings for a worker
router.get("/worker/:workerId", async (req, res) => {
    try {
        const ratings = await Rating.find({ worker_id: req.params.workerId })
            .populate("customer_id")
            .populate("job_id");
        res.json(ratings);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/ratings/job/:jobId — Get rating for a specific job
router.get("/job/:jobId", async (req, res) => {
    try {
        const rating = await Rating.findOne({ job_id: req.params.jobId });
        if (!rating) return res.status(404).json({ error: "No rating found for this job" });
        res.json(rating);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/ratings/:id — Delete rating
router.delete("/:id", async (req, res) => {
    try {
        const rating = await Rating.findByIdAndDelete(req.params.id);
        if (!rating) return res.status(404).json({ error: "Rating not found" });
        res.json({ message: "Rating deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
