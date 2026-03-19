require("dotenv").config();
const mongoose = require("mongoose");
const dns = require("dns");
dns.setServers(["8.8.8.8"]);
const Worker = require("./models/Worker");
const User = require("./models/User");

async function populateLanguages() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("✅ Connected to MongoDB");

        // Fetch all workers and populate their user data to check language_preference
        const workers = await Worker.find({}).populate("user_id");

        for (let worker of workers) {
            if (worker.user_id && worker.user_id.language_preference) {
                worker.language = worker.user_id.language_preference;
                await worker.save();
            } else if (!worker.language) {
                // fallback if user somehow has no language preference
                worker.language = "en";
                await worker.save();
            }
        }

        console.log(`✅ Updated language for ${workers.length} workers.`);

        process.exit(0);
    } catch (err) {
        console.error("❌ Update failed:", err);
        process.exit(1);
    }
}

populateLanguages();
