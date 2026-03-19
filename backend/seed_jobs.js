/**
 * Seed script: Create test jobs for worker dashboard testing.
 * 
 * Run: node backend/seed_jobs.js
 * 
 * Worker _id:       6999efa5a0b0799d4957bf8c
 * Worker user_id:   6999ef99a0b0799d4957bf86
 * Profession _id:   6999efa5a0b0799d4957bf89
 * Customer _id:     6999b7e9bf0572e9ceb38951  (from existing job data)
 */

require("dotenv").config({ path: __dirname + "/.env" });
const mongoose = require("mongoose");

const MONGO_URI = process.env.MONGO_URI;

// IDs from user's actual DB
const WORKER_ID    = "6999efa5a0b0799d4957bf8c"; // Worker document _id
const USER_ID      = "6999ef99a0b0799d4957bf86"; // Worker's user_id (WRONG value currently stored in old jobs)
const PROFESSION   = "6999efa5a0b0799d4957bf89"; // Profession doc _id
const CUSTOMER     = "6999b7e9bf0572e9ceb38951"; // Customer doc _id

async function seed() {
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB");

    const Job = require("./models/Job");

    // ── Step 1: Fix existing jobs that have user_id instead of worker _id ──
    const fixResult = await Job.updateMany(
        { worker_id: new mongoose.Types.ObjectId(USER_ID) },
        { $set: { worker_id: new mongoose.Types.ObjectId(WORKER_ID) } }
    );
    console.log(`🔧 Fixed ${fixResult.modifiedCount} existing jobs (worker_id: user→worker doc)`);

    // ── Step 2: Insert new test jobs covering every status ──
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0, 0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
    const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);

    const testJobs = [
        // 1. Completed job (should show in History)
        {
            customer_id: CUSTOMER,
            worker_id: WORKER_ID,
            profession_id: PROFESSION,
            job_status: "completed",
            description: "Fix kitchen sink leak and replace faucet",
            urgency: "normal",
            total_amount: 850,
            schedule: { date: yesterday, time: "09:00 AM" },
            location: { address: "45, Koregaon Park, Pune", type: "Point", coordinates: [73.8957, 18.5362] },
            otp: { code: "567890", is_verified: true, generated_at: yesterday, verified_at: yesterday },
            history: [
                { status: "pending", changed_at: new Date(yesterday.getTime() - 86400000) },
                { status: "accepted", changed_at: new Date(yesterday.getTime() - 43200000) },
                { status: "in_progress", changed_at: yesterday },
                { status: "completed", changed_at: new Date(yesterday.getTime() + 7200000) },
            ],
            created_at: new Date(yesterday.getTime() - 86400000),
        },

        // 2. Completed job from last month (should show in History under "Last Month")
        {
            customer_id: CUSTOMER,
            worker_id: WORKER_ID,
            profession_id: PROFESSION,
            job_status: "completed",
            description: "Bathroom tile repair and waterproofing",
            urgency: "high",
            total_amount: 1200,
            schedule: { date: new Date(now.getFullYear(), now.getMonth() - 1, 15), time: "11:00 AM" },
            location: { address: "78, Baner Road, Pune", type: "Point", coordinates: [73.7868, 18.5596] },
            otp: { code: "112233", is_verified: true },
            history: [
                { status: "pending", changed_at: new Date(now.getFullYear(), now.getMonth() - 1, 14) },
                { status: "accepted", changed_at: new Date(now.getFullYear(), now.getMonth() - 1, 14, 18) },
                { status: "in_progress", changed_at: new Date(now.getFullYear(), now.getMonth() - 1, 15, 11) },
                { status: "completed", changed_at: new Date(now.getFullYear(), now.getMonth() - 1, 15, 15) },
            ],
            created_at: new Date(now.getFullYear(), now.getMonth() - 1, 14),
        },

        // 3. In-progress job (should show on Dashboard as current job)
        {
            customer_id: CUSTOMER,
            worker_id: WORKER_ID,
            profession_id: PROFESSION,
            job_status: "in_progress",
            description: "AC servicing and gas refill - 1.5 ton split unit",
            urgency: "normal",
            total_amount: 600,
            schedule: { date: today, time: "02:00 PM" },
            location: { address: "23, Viman Nagar, Pune", type: "Point", coordinates: [73.9148, 18.5679] },
            otp: { code: "445566", is_verified: true, generated_at: today, verified_at: today },
            history: [
                { status: "pending", changed_at: new Date(today.getTime() - 86400000) },
                { status: "accepted", changed_at: new Date(today.getTime() - 43200000) },
                { status: "in_progress", changed_at: today },
            ],
            created_at: new Date(today.getTime() - 86400000),
        },

        // 4. Accepted job for tomorrow (should show on Dashboard under "Tomorrow")
        {
            customer_id: CUSTOMER,
            worker_id: WORKER_ID,
            profession_id: PROFESSION,
            job_status: "accepted",
            description: "Electrical wiring inspection for 2BHK flat",
            urgency: "low",
            total_amount: 500,
            schedule: { date: tomorrow, time: "10:00 AM" },
            location: { address: "56, Hinjewadi Phase 2, Pune", type: "Point", coordinates: [73.7378, 18.5912] },
            history: [
                { status: "pending", changed_at: now },
                { status: "accepted", changed_at: now },
            ],
            created_at: now,
        },

        // 5. Pending job assigned to this worker (should show on Dashboard)
        {
            customer_id: CUSTOMER,
            worker_id: WORKER_ID,
            profession_id: PROFESSION,
            job_status: "pending",
            description: "Water heater installation in master bathroom",
            urgency: "high",
            total_amount: 450,
            schedule: { date: today, time: "05:00 PM" },
            location: { address: "9, Kalyani Nagar, Pune", type: "Point", coordinates: [73.9025, 18.5535] },
            history: [
                { status: "pending", changed_at: now },
            ],
            created_at: now,
        },

        // 6. Unassigned pending job for same profession (should show in Available Jobs)
        {
            customer_id: CUSTOMER,
            worker_id: null,
            profession_id: PROFESSION,
            job_status: "pending",
            description: "Ceiling fan installation - need 3 fans installed",
            urgency: "normal",
            budget_estimate: "800",
            total_amount: 800,
            schedule: { date: tomorrow, time: "11:00 AM" },
            location: { address: "34, Wakad, Pune", type: "Point", coordinates: [73.7609, 18.5978] },
            history: [
                { status: "pending", changed_at: now },
            ],
            created_at: now,
        },

        // 7. Another unassigned pending job (Available Jobs)
        {
            customer_id: CUSTOMER,
            worker_id: null,
            profession_id: PROFESSION,
            job_status: "pending",
            description: "Full house electrical safety audit and MCB replacement",
            urgency: "high",
            budget_estimate: "1500",
            total_amount: 1500,
            schedule: { date: new Date(today.getTime() + 172800000), time: "09:00 AM" },
            location: { address: "101, Magarpatta City, Pune", type: "Point", coordinates: [73.9274, 18.5136] },
            history: [
                { status: "pending", changed_at: now },
            ],
            created_at: now,
        },

        // 8. Another completed job this month (History + earnings)
        {
            customer_id: CUSTOMER,
            worker_id: WORKER_ID,
            profession_id: PROFESSION,
            job_status: "completed",
            description: "Power socket replacement - 5 sockets",
            urgency: "normal",
            total_amount: 350,
            schedule: { date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 5), time: "03:00 PM" },
            location: { address: "67, Kothrud, Pune", type: "Point", coordinates: [73.8077, 18.5074] },
            otp: { code: "998877", is_verified: true },
            history: [
                { status: "pending", changed_at: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6) },
                { status: "accepted", changed_at: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 16) },
                { status: "in_progress", changed_at: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 5, 15) },
                { status: "completed", changed_at: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 5, 17) },
            ],
            created_at: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6),
        },
    ];

    const inserted = await Job.insertMany(testJobs);
    console.log(`✅ Inserted ${inserted.length} test jobs:`);
    inserted.forEach((j, i) => {
        console.log(`   ${i + 1}. [${j.job_status.toUpperCase()}] ${j.description.substring(0, 50)}... (${j._id})`);
    });

    // ── Summary ──
    const allWorkerJobs = await Job.countDocuments({ worker_id: new mongoose.Types.ObjectId(WORKER_ID) });
    const pendingUnassigned = await Job.countDocuments({ profession_id: new mongoose.Types.ObjectId(PROFESSION), job_status: "pending", worker_id: null });
    console.log(`\n📊 Summary:`);
    console.log(`   Total jobs for worker: ${allWorkerJobs}`);
    console.log(`   Unassigned pending jobs (Available): ${pendingUnassigned}`);
    console.log(`\n🎯 Expected on dashboard:`);
    console.log(`   • Dashboard (current jobs): in_progress + accepted + pending with worker_id`);
    console.log(`   • Available Jobs: pending with NO worker_id, same profession`);
    console.log(`   • History: completed jobs with this worker_id`);

    await mongoose.disconnect();
    console.log("\n✅ Done! Restart your backend server to test.");
}

seed().catch((err) => {
    console.error("❌ Seed error:", err);
    process.exit(1);
});
