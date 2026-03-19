const mongoose = require("mongoose");

const CustomerSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  address: String,
  city: String,
  location: {
    type: {
      type: String,
      default: "Point"
    },
    coordinates: [Number]
  },
  wallet_balance: Number,
  rating_avg: Number
});

module.exports = mongoose.model("Customer", CustomerSchema);