const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { verifyToken } = require("../middleware/auth");

// ─── helpers ─────────────────────────────────────────────────────────────────
const signToken = (user) =>
    jwt.sign(
        { id: user._id, email: user.email, phone: user.phone_number, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );

// ─── POST /api/users/register ─────────────────────────────────────────────────
router.post("/register", async (req, res) => {
    try {
        const { name, email, phone_number, password, role, language_preference } = req.body;

        if (!password || password.length < 6)
            return res.status(400).json({ error: "Password must be at least 6 characters" });
        if (!email && !phone_number)
            return res.status(400).json({ error: "Email or phone number is required" });

        // Check duplicate
        const query = [];
        if (email) query.push({ email });
        if (phone_number) query.push({ phone_number });
        const existing = await User.findOne({ $or: query });
        if (existing)
            return res.status(409).json({ error: "Email or phone number already registered" });

        const password_hash = await bcrypt.hash(password, 10);

        const user = new User({
            name,
            email,
            phone_number,
            password_hash,
            role: role || "customer",
            language_preference: language_preference || "en",
            created_at: new Date(),
        });

        const saved = await user.save();

        // Auto-create the corresponding profile document
        if (saved.role === "customer" || saved.role === "CUSTOMER") {
            const Customer = require("../models/Customer");
            await Customer.create({
                user_id: saved._id,
                wallet_balance: 0,
                rating_avg: 0
            });
        } else if (saved.role === "worker" || saved.role === "WORKER") {
            const Worker = require("../models/Worker");
            await Worker.create({
                user_id: saved._id,
                is_verified: false,
                availability_status: "offline",
                rating_avg: 0,
                total_jobs_completed: 0
            });
        }

        const token = signToken(saved);

        res.status(201).json({
            token,
            user: {
                id: saved._id,
                name: saved.name,
                email: saved.email,
                phone: saved.phone_number,
                role: saved.role,
                language: saved.language_preference,
            },
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── POST /api/users/login ────────────────────────────────────────────────────
router.post("/login", async (req, res) => {
    try {
        const { email, phone_number, password } = req.body;

        if (!password)
            return res.status(400).json({ error: "Password is required" });
        if (!email && !phone_number)
            return res.status(400).json({ error: "Email or phone number is required" });

        // Find by email or phone
        const query = email ? { email } : { phone_number };
        const user = await User.findOne(query);
        if (!user)
            return res.status(401).json({ error: "Invalid credentials" });

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch)
            return res.status(401).json({ error: "Invalid credentials" });

        // Update last login
        await User.findByIdAndUpdate(user._id, { last_login: new Date() });

        const token = signToken(user);

        res.json({
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone_number,
                role: user.role,
                language: user.language_preference,
            },
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── GET /api/users/me — Get current user from token ─────────────────────────
router.get("/me", verifyToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("-password_hash");
        if (!user) return res.status(404).json({ error: "User not found" });
        res.json({ user });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── GET /api/users — Get all users (admin) ───────────────────────────────────
router.get("/", async (req, res) => {
    try {
        const users = await User.find().select("-password_hash");
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── GET /api/users/:id ───────────────────────────────────────────────────────
router.get("/:id", async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select("-password_hash");
        if (!user) return res.status(404).json({ error: "User not found" });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── PUT /api/users/:id ───────────────────────────────────────────────────────
router.put("/:id", async (req, res) => {
    try {
        // Prevent updating password_hash directly via this route
        delete req.body.password_hash;
        const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true }).select("-password_hash");
        if (!user) return res.status(404).json({ error: "User not found" });
        res.json(user);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// ─── DELETE /api/users/:id ────────────────────────────────────────────────────
router.delete("/:id", async (req, res) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) return res.status(404).json({ error: "User not found" });
        res.json({ message: "User deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
