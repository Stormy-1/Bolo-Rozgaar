const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const Razorpay = require("razorpay");
const Payment = require("../models/Payment");
const Job = require("../models/Job");

// ─── Init Razorpay ───────────────────────────────────────────────────────────
const razorpay = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
    })
    : null;

// ─── POST /api/payment/create-order ─────────────────────────────────────────
router.post("/create-order", async (req, res) => {
    try {
        const { job_id, amount } = req.body;
        console.log('[create-order] job_id:', job_id, 'amount:', amount);

        if (!job_id) return res.status(400).json({ error: "job_id is required" });
        if (!amount || isNaN(Number(amount))) return res.status(400).json({ error: "valid amount is required" });

        if (!razorpay) {
            return res.json({ demo_mode: true });
        }

        const order = await razorpay.orders.create({
            amount: Math.round(Number(amount) * 100), // paise
            currency: "INR",
            receipt: `job_${job_id}_${Date.now()}`.slice(0, 40),
            notes: { job_id: String(job_id) },
        });

        res.json({ order, key_id: process.env.RAZORPAY_KEY_ID });
    } catch (err) {
        // Razorpay errors come as { statusCode, error: { code, description } }
        const errMsg = err?.error?.description || err?.message || JSON.stringify(err);
        console.error("[create-order] error:", errMsg);
        res.status(500).json({ error: errMsg });
    }
});

// ─── POST /api/payment/verify ────────────────────────────────────────────────
router.post("/verify", async (req, res) => {
    try {
        const { job_id, payment_id, order_id, signature, demo_mode } = req.body;

        if (!demo_mode) {
            // Verify Razorpay signature
            const body = order_id + "|" + payment_id;
            const expectedSignature = crypto
                .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
                .update(body)
                .digest("hex");

            if (expectedSignature !== signature) {
                return res.status(400).json({ error: "Invalid payment signature" });
            }
        }

        // Update job payment_status to PAID
        const job = await Job.findByIdAndUpdate(
            job_id,
            { payment_status: "PAID" },
            { new: true }
        );
        if (!job) return res.status(404).json({ error: "Job not found" });

        // Save payment record
        const payment = new Payment({
            job_id,
            customer_id: job.customer_id,
            worker_id: job.worker_id,
            payment_method: demo_mode ? "DEMO" : "RAZORPAY",
            payment_status: "paid",
            transaction_id: payment_id || "demo_" + Date.now(),
            amount: job.accepted_quote_amount || job.budget,
            paid_at: new Date(),
        });
        await payment.save();

        res.json({ success: true, payment });
    } catch (err) {
        console.error("Razorpay verify error:", err);
        res.status(500).json({ error: err.message });
    }
});

// ─── POST /api/payments — Create payment record ──────────────────────────────
router.post("/", async (req, res) => {
    try {
        const payment = new Payment(req.body);
        const saved = await payment.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET /api/payments — Get all payments
router.get("/", async (req, res) => {
    try {
        const payments = await Payment.find()
            .populate("job_id")
            .populate("customer_id")
            .populate("worker_id");
        res.json(payments);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/payments/job/:jobId
router.get("/job/:jobId", async (req, res) => {
    try {
        const payment = await Payment.findOne({ job_id: req.params.jobId })
            .populate("customer_id")
            .populate("worker_id");
        if (!payment) return res.status(404).json({ error: "Payment not found" });
        res.json(payment);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/payments/:id
router.get("/:id", async (req, res) => {
    try {
        const payment = await Payment.findById(req.params.id)
            .populate("job_id")
            .populate("customer_id")
            .populate("worker_id");
        if (!payment) return res.status(404).json({ error: "Payment not found" });
        res.json(payment);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/payments/:id/status
router.put("/:id/status", async (req, res) => {
    try {
        const { payment_status, transaction_id } = req.body;
        const payment = await Payment.findByIdAndUpdate(
            req.params.id,
            { payment_status, transaction_id, paid_at: payment_status === "paid" ? new Date() : undefined },
            { new: true }
        );
        if (!payment) return res.status(404).json({ error: "Payment not found" });
        res.json(payment);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// DELETE /api/payments/:id
router.delete("/:id", async (req, res) => {
    try {
        const payment = await Payment.findByIdAndDelete(req.params.id);
        if (!payment) return res.status(404).json({ error: "Payment not found" });
        res.json({ message: "Payment deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
