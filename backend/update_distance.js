require("dotenv").config();
const mongoose = require("mongoose");
const dns = require("dns");
dns.setServers(["8.8.8.8"]);
const Worker = require("./models/Worker");
const Profession = require("./models/Profession");

async function updateWorkerDistances() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("✅ Connected to MongoDB");

        const electricianProf = await Profession.findOne({ profession_name: "Electrician" });
        if (!electricianProf) {
            console.error("❌ Electrician profession not found.");
            process.exit(1);
        }

        // Fetch all workers
        const workers = await Worker.find({});
        for (let worker of workers) {
            // If they are an electrician, assign a random distance between 1 and 4 km (e.g. 1.2, 3.5)
            if (worker.profession_id && worker.profession_id.toString() === electricianProf._id.toString()) {
                worker.distance_km = parseFloat((Math.random() * 3 + 1).toFixed(1));
            } else {
                // For other professions, assign a random distance between 2 and 10 km
                worker.distance_km = parseFloat((Math.random() * 8 + 2).toFixed(1));
            }
            await worker.save();
        }

        console.log(`✅ Updated distance_km for ${workers.length} workers.`);

        process.exit(0);
    } catch (err) {
        console.error("❌ Update failed:", err);
        process.exit(1);
    }
}

updateWorkerDistances();
