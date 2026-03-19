const express = require("express");
const router = express.Router();
const Admin = require("../models/Admin");

// POST /api/admins — Create admin
router.post("/", async (req, res) => {
    try {
        const admin = new Admin(req.body);
        const saved = await admin.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET /api/admins — Get all admins
router.get("/", async (req, res) => {
    try {
        const admins = await Admin.find().populate("user_id", "name email phone_number");
        res.json(admins);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/admins/:id — Get admin by ID
router.get("/:id", async (req, res) => {
    try {
        const admin = await Admin.findById(req.params.id).populate("user_id");
        if (!admin) return res.status(404).json({ error: "Admin not found" });
        res.json(admin);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/admins/:id — Remove admin
router.delete("/:id", async (req, res) => {
    try {
        const admin = await Admin.findByIdAndDelete(req.params.id);
        if (!admin) return res.status(404).json({ error: "Admin not found" });
        res.json({ message: "Admin removed" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
