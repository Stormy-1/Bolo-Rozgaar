const express = require("express");
const router = express.Router();
const Customer = require("../models/Customer");

// POST /api/customers — Create customer profile
router.post("/", async (req, res) => {
    try {
        const customer = new Customer(req.body);
        const saved = await customer.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET /api/customers — Get all customers
router.get("/", async (req, res) => {
    try {
        const customers = await Customer.find().populate("user_id", "name email phone_number");
        res.json(customers);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/customers/:id — Get customer by ID
router.get("/:id", async (req, res) => {
    try {
        const customer = await Customer.findById(req.params.id).populate("user_id", "name email phone_number");
        if (!customer) return res.status(404).json({ error: "Customer not found" });
        res.json(customer);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/customers/user/:userId — Get customer by user_id
router.get("/user/:userId", async (req, res) => {
    try {
        const customer = await Customer.findOne({ user_id: req.params.userId }).populate("user_id");
        if (!customer) return res.status(404).json({ error: "Customer not found" });
        res.json(customer);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/customers/:id — Update customer
router.put("/:id", async (req, res) => {
    try {
        const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!customer) return res.status(404).json({ error: "Customer not found" });
        res.json(customer);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// DELETE /api/customers/:id — Delete customer
router.delete("/:id", async (req, res) => {
    try {
        const customer = await Customer.findByIdAndDelete(req.params.id);
        if (!customer) return res.status(404).json({ error: "Customer not found" });
        res.json({ message: "Customer deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
