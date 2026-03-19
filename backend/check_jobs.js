const mongoose = require("mongoose");
const Job = require("./models/Job");
const Profession = require("./models/Profession");
require('dotenv').config();

async function check() {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB.");

    const allJobs = await Job.find().populate("profession_id");
    console.log("Total jobs:", allJobs.length);
    for (let j of allJobs.slice(-5)) {
        console.log(`Job [${j.job_status}] - Profession: ${j.profession_id?._id} (${j.profession_id?.profession_name}) - WorkerID: ${j.worker_id}`);
    }
    process.exit();
}

check();
