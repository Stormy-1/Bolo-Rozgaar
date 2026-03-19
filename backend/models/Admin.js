const mongoose = require("mongoose");

const AdminSchema = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", unique: true },
    role_level: String,
    created_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Admin", AdminSchema);
