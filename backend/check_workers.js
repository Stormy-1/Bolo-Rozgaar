const mongoose = require("mongoose");
require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

async function checkWorkers() {
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 5000,
            family: 4
        });
        const Worker = require("./models/Worker");
        const User = require("./models/User");

        const workers = await Worker.find().populate("user_id", "email role");
        console.log(`Found ${workers.length} workers.`);
        workers.forEach(w => {
            console.log(`Worker ID: ${w._id} | User Email: ${w.user_id?.email} | Onboarding Complete: ${w.onboarding_complete} | Profession: ${w.profession_id}`);
        });
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
checkWorkers();
