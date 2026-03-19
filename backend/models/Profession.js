const mongoose = require("mongoose");

const ProfessionSchema = new mongoose.Schema({
  profession_name: String,
  icon_url: String,
  description: String,
  avg_rate: Number
});

module.exports = mongoose.model("Profession", ProfessionSchema);