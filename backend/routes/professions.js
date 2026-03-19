const express = require("express");
const router = express.Router();
const Profession = require("../models/Profession");

// POST /api/professions — Create profession
router.post("/", async (req, res) => {
    try {
        const profession = new Profession(req.body);
        const saved = await profession.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET /api/professions — Get all professions
router.get("/", async (req, res) => {
    try {
        const professions = await Profession.find();
        res.json(professions);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/professions/:id — Get profession by ID
router.get("/:id", async (req, res) => {
    try {
        const profession = await Profession.findById(req.params.id);
        if (!profession) return res.status(404).json({ error: "Profession not found" });
        res.json(profession);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/professions/:id — Update profession
router.put("/:id", async (req, res) => {
    try {
        const profession = await Profession.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!profession) return res.status(404).json({ error: "Profession not found" });
        res.json(profession);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// DELETE /api/professions/:id — Delete profession
router.delete("/:id", async (req, res) => {
    try {
        const profession = await Profession.findByIdAndDelete(req.params.id);
        if (!profession) return res.status(404).json({ error: "Profession not found" });
        res.json({ message: "Profession deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
