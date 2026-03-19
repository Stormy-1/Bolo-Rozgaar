require("dotenv").config();
const mongoose = require("mongoose");
const dns = require("dns");
dns.setServers(["8.8.8.8"]);
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const Worker = require("./models/Worker");
const Profession = require("./models/Profession");

async function addElectricians() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("✅ Connected to MongoDB");

        const electricianProf = await Profession.findOne({ profession_name: "Electrician" });
        if (!electricianProf) {
            console.error("❌ Electrician profession not found.");
            process.exit(1);
        }

        const pw = await bcrypt.hash("bolorozgaar123", 10);

        // Create 5 New Worker Users
        const users = await User.insertMany([
            { name: "Rahul Electrician", email: "rahul.elec@example.com", password_hash: pw, role: "worker", language_preference: "hi", phone_number: "9876544001" },
            { name: "Amit Power Services", email: "amit.elec@example.com", password_hash: pw, role: "worker", language_preference: "en", phone_number: "9876544002" },
            { name: "Vikas Sparks", email: "vikas.elec@example.com", password_hash: pw, role: "worker", language_preference: "mr", phone_number: "9876544003" },
            { name: "Sanjay Wires", email: "sanjay.elec@example.com", password_hash: pw, role: "worker", language_preference: "hi", phone_number: "9876544004" },
            { name: "Deepak Fixes", email: "deepak.elec@example.com", password_hash: pw, role: "worker", language_preference: "te", phone_number: "9876544005" },
        ]);
        console.log(`✅ Added 5 new User accounts for electricians.`);

        // Create 5 Worker Profiles mapped to the new users
        await Worker.insertMany([
            {
                user_id: users[0]._id, profession_id: electricianProf._id, experience_years: 4,
                description: "Residential electrician and fan repair", is_verified: true,
                availability_status: "available", base_price: 250, rating_avg: 4.1, total_jobs_completed: 12
            },
            {
                user_id: users[1]._id, profession_id: electricianProf._id, experience_years: 8,
                description: "Commercial and heavy wiring expert", is_verified: true,
                availability_status: "available", base_price: 500, rating_avg: 4.8, total_jobs_completed: 55
            },
            {
                user_id: users[2]._id, profession_id: electricianProf._id, experience_years: 2,
                description: "Switchboard and light fittings", is_verified: true,
                availability_status: "available", base_price: 200, rating_avg: 3.9, total_jobs_completed: 5
            },
            {
                user_id: users[3]._id, profession_id: electricianProf._id, experience_years: 6,
                description: "AC wiring and main distribution board specialist", is_verified: true,
                availability_status: "available", base_price: 450, rating_avg: 4.6, total_jobs_completed: 30
            },
            {
                user_id: users[4]._id, profession_id: electricianProf._id, experience_years: 1,
                description: "Quick home fixes and testing", is_verified: false,
                availability_status: "available", base_price: 150, rating_avg: 4.0, total_jobs_completed: 2
            }
        ]);
        console.log(`✅ Added 5 new Worker profiles of type Electrician.`);

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

addElectricians();
