const express = require("express");
const router = express.Router();
const Notification = require("../models/Notification");

// POST /api/notifications — Create notification
router.post("/", async (req, res) => {
    try {
        const notification = new Notification(req.body);
        const saved = await notification.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET /api/notifications/user/:userId — Get notifications for a user
router.get("/user/:userId", async (req, res) => {
    try {
        const notifications = await Notification.find({ user_id: req.params.userId }).sort({ created_at: -1 });
        res.json(notifications);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/notifications/user/:userId/unread — Get unread count
router.get("/user/:userId/unread", async (req, res) => {
    try {
        const count = await Notification.countDocuments({ user_id: req.params.userId, is_read: false });
        res.json({ unread_count: count });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/notifications/:id/read — Mark as read
router.put("/:id/read", async (req, res) => {
    try {
        const notification = await Notification.findByIdAndUpdate(
            req.params.id,
            { is_read: true },
            { new: true }
        );
        if (!notification) return res.status(404).json({ error: "Notification not found" });
        res.json(notification);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// PUT /api/notifications/user/:userId/read-all — Mark all as read for a user
router.put("/user/:userId/read-all", async (req, res) => {
    try {
        await Notification.updateMany({ user_id: req.params.userId }, { is_read: true });
        res.json({ message: "All notifications marked as read" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/notifications/:id — Delete notification
router.delete("/:id", async (req, res) => {
    try {
        const notification = await Notification.findByIdAndDelete(req.params.id);
        if (!notification) return res.status(404).json({ error: "Notification not found" });
        res.json({ message: "Notification deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
