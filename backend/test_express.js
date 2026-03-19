require("dotenv").config({ path: __dirname + "/.env" });
const express = require("express");
const mongoose = require("mongoose");
const http = require("http");

async function test() {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to DB");

    const app = express();
    app.use(express.json());
    // Directly mount the jobs router
    app.use("/api/jobs", require("./routes/jobs"));
    
    // Create a mock token for a customer
    const User = require("./models/User");
    const Customer = require("./models/Customer");
    
    const customerDoc = await Customer.findOne();
    if (!customerDoc) return console.log("No customers found");
    const user = await User.findById(customerDoc.user_id);
    if (!user) return console.log("Customer User not found");

    const jwt = require("jsonwebtoken");
    const token = jwt.sign(
        { id: user._id, email: user.email, phone: user.phone_number, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );

    const srv = http.createServer(app).listen(0, async () => {
        const port = srv.address().port;
        console.log(`Testing GET /api/jobs/my on isolated port ${port}...`);
        
        try {
            const fetch = require("node-fetch");
            // Oops, no node-fetch, just use global fetch
        } catch (e) {}

        const res = await fetch(`http://localhost:${port}/api/jobs/my`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
            
        console.log("Status:", res.status);
        console.log("Body:", await res.text());
        
        process.exit(0);
    });
}

test();
