const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  name: String,
  phone_number: { type: String, unique: true },
  email: String,
  password_hash: String,
  role: String,
  language_preference: String,
  created_at: { type: Date, default: Date.now },
  last_login: Date
});

module.exports = mongoose.model("User", UserSchema);