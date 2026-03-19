const mongoose = require('mongoose');
const Job = require('./models/Job');
const Customer = require('./models/Customer');
const Profession = require('./models/Profession');

const MONGO_URI = "mongodb+srv://abhishekpandey19042007_db_user:Abhishek@cluster0.kdc2giq.mongodb.net/Worker_platform?appName=Cluster0";

async function seed() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log("Connected to MongoDB");

        const customer = await Customer.findOne();
        const mechanic = await Profession.findOne({ profession_name: /mechanic/i });

        if (!customer || !mechanic) {
            console.log("Missing customer or mechanic profession");
            process.exit(1);
        }

        const job = new Job({
            customer_id: customer._id,
            profession_id: mechanic._id,
            job_status: "pending",
            description: "Test Mechanic Job - Pls fix my engine",
            urgency: "high",
            budget_estimate: "1500",
            location: {
                address: "Lucknow, Uttar Pradesh",
                type: "Point",
                coordinates: [80.9462, 26.8467]
            },
            schedule: {
                date: new Date(),
                time: "ASAP"
            },
            history: [{ status: "pending", changed_at: new Date() }]
        });

        await job.save();
        console.log("Job seeded successfully!");
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
seed();
