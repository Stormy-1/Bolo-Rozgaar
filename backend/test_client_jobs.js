require("dotenv").config({ path: __dirname + "/.env" });
const mongoose = require("mongoose");

async function testEndpoint() {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to DB");
    
    const User = require("./models/User");
    const Customer = require("./models/Customer");
    
    // Find a customer user
    const customerDoc = await Customer.findOne();
    if (!customerDoc) {
        console.log("No customers found");
        return;
    }
    const user = await User.findById(customerDoc.user_id);
    if (!user) {
         console.log("Customer user not found");
         return;
    }
    
    console.log("Testing with user:", user.email || user.phone_number);
    
    // Generate token
    const jwt = require("jsonwebtoken");
    const token = jwt.sign(
        { id: user._id, email: user.email, phone: user.phone_number, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
    
    // Hit endpoint
    try {
        const res = await fetch("http://localhost:5000/api/jobs/my", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });
        const text = await res.text();
        console.log("Status:", res.status);
        console.log("Body:", text);
    } catch (e) {
        console.error("Fetch failed:", e);
    }
    process.exit(0);
}

testEndpoint();
