const mongoose = require("mongoose");
require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

async function fixOnboarding() {
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 5000,
            family: 4
        });
        console.log("Connected to MongoDB for update.");

        const Worker = require("./models/Worker");

        // Mark onboarding complete if they have a profession assigned
        const result = await Worker.updateMany(
            { profession_id: { $exists: true, $ne: null } },
            { $set: { onboarding_complete: true } }
        );

        console.log(`Successfully updated ${result.modifiedCount} old worker profiles to onboarding_complete: true.`);
        process.exit(0);
    } catch (err) {
        console.error("Migration error:", err);
        process.exit(1);
    }
}

fixOnboarding();
