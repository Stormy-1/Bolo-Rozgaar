const express = require("express");
const router = express.Router();
const EmergencyRequest = require("../models/EmergencyRequest");

// POST /api/emergencies — Create emergency request
router.post("/", async (req, res) => {
    try {
        const emergency = new EmergencyRequest(req.body);
        const saved = await emergency.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET /api/emergencies — Get all emergencies (admin)
router.get("/", async (req, res) => {
    try {
        const emergencies = await EmergencyRequest.find()
            .populate("user_id", "name phone_number")
            .populate("job_id")
            .sort({ created_at: -1 });
        res.json(emergencies);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/emergencies/:id — Get emergency by ID
router.get("/:id", async (req, res) => {
    try {
        const emergency = await EmergencyRequest.findById(req.params.id)
            .populate("user_id", "name phone_number")
            .populate("job_id");
        if (!emergency) return res.status(404).json({ error: "Emergency not found" });
        res.json(emergency);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/emergencies/:id/status — Update emergency status
router.put("/:id/status", async (req, res) => {
    try {
        const { status } = req.body;
        const emergency = await EmergencyRequest.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );
        if (!emergency) return res.status(404).json({ error: "Emergency not found" });
        res.json(emergency);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

module.exports = router;
