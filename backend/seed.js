/**
 * BoloRozgaar — Minimal Seed Script
 * Seeds all 10 collections with just enough data to make the UI functional.
 * Estimated storage: < 50 KB total (well within 350 MB limit).
 *
 * Run once:  node seed.js
 * Re-seed:   node seed.js --reset  (clears all collections first)
 */
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const dns = require("dns");
dns.setServers(["8.8.8.8"]);

// ─── Models ───────────────────────────────────────────────────────────────────
const User = require("./models/User");
const Customer = require("./models/Customer");
const Worker = require("./models/Worker");
const Profession = require("./models/Profession");
const Job = require("./models/Job");
const Payment = require("./models/Payment");
const Rating = require("./models/Rating");
const Notification = require("./models/Notification");
const EmergencyRequest = require("./models/EmergencyRequest");
const Admin = require("./models/Admin");

const RESET = process.argv.includes("--reset");

async function seed() {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB");

    if (RESET) {
        await Promise.all([
            User.deleteMany({}), Customer.deleteMany({}), Worker.deleteMany({}),
            Profession.deleteMany({}), Job.deleteMany({}), Payment.deleteMany({}),
            Rating.deleteMany({}), Notification.deleteMany({}),
            EmergencyRequest.deleteMany({}), Admin.deleteMany({})
        ]);
        console.log("🗑️  All collections cleared");
    }

    const hash = (p) => bcrypt.hash(p, 10);

    // ─── 1. PROFESSIONS (6) ────────────────────────────────────────────────────
    const professionDocs = await Profession.insertMany([
        { profession_name: "Plumber", description: "Pipe fitting, leak repairs, bathroom installation", icon_url: "🔧", avg_rate: 350 },
        { profession_name: "Electrician", description: "Wiring, panel installation, appliance repair", icon_url: "⚡", avg_rate: 400 },
        { profession_name: "Carpenter", description: "Furniture, doors, wooden fixtures", icon_url: "🪚", avg_rate: 300 },
        { profession_name: "Painter", description: "Interior and exterior painting", icon_url: "🖌️", avg_rate: 250 },
        { profession_name: "Cleaner", description: "Home and office deep cleaning", icon_url: "🧹", avg_rate: 200 },
        { profession_name: "AC Technician", description: "AC installation, service and repair", icon_url: "❄️", avg_rate: 500 },
    ]);
    console.log(`✅ Professions: ${professionDocs.length}`);

    // ─── 2. USERS (5) ──────────────────────────────────────────────────────────
    const pw = await hash("bolorozgaar123");

    // Create users without phone_number first (admin)
    const uAdmin = await User.create(
        { name: "Admin Ravi", email: "admin@bolorozgaar.com", password_hash: pw, role: "admin", language_preference: "en" }
    );

    // Create users with phone_number
    const [uClient1, uClient2, uClient3, uClient4, uWorker1, uWorker2, uWorker3, uWorker4, uWorker5] = await User.insertMany([
        { name: "Priya Sharma", email: "priya@example.com", password_hash: pw, role: "customer", language_preference: "hi", phone_number: "9876543001" },
        { name: "Rajesh Mehta", email: "rajesh@example.com", password_hash: pw, role: "customer", language_preference: "en", phone_number: "9876543002" },
        { name: "Anita Desai", email: "anita@example.com", password_hash: pw, role: "customer", language_preference: "mr", phone_number: "9876543005" },
        { name: "Vikram Singh", email: "vikram@example.com", password_hash: pw, role: "customer", language_preference: "en", phone_number: "9876543006" },
        { name: "Suresh Plumber", email: "suresh@example.com", password_hash: pw, role: "worker", language_preference: "hi", phone_number: "9876543003" },
        { name: "Ankit Electric", email: "ankit@example.com", password_hash: pw, role: "worker", language_preference: "en", phone_number: "9876543004" },
        { name: "Ramesh Carpenter", email: "ramesh@example.com", password_hash: pw, role: "worker", language_preference: "mr", phone_number: "9876543007" },
        { name: "Sunil Painter", email: "sunil@example.com", password_hash: pw, role: "worker", language_preference: "hi", phone_number: "9876543008" },
        { name: "Raju Cleaner", email: "raju@example.com", password_hash: pw, role: "worker", language_preference: "te", phone_number: "9876543009" },
    ]);
    console.log("✅ Users: 9");

    // ─── 3. ADMIN ──────────────────────────────────────────────────────────────
    await Admin.create({ user_id: uAdmin._id, role_level: 1 });
    console.log("✅ Admin: 1");

    // ─── 4. CUSTOMERS (4) ──────────────────────────────────────────────────────
    const [cust1, cust2, cust3, cust4] = await Customer.insertMany([
        {
            user_id: uClient1._id,
            address: "12, MG Road, Pune",
            city: "Pune",
            location: { type: "Point", coordinates: [73.8567, 18.5204] },
            wallet_balance: 500,
            rating_avg: 4.5
        },
        {
            user_id: uClient2._id,
            address: "5, Park Street, Mumbai",
            city: "Mumbai",
            location: { type: "Point", coordinates: [72.8777, 19.0760] },
            wallet_balance: 1200,
            rating_avg: 4.0
        },
        {
            user_id: uClient3._id,
            address: "8, FC Road, Pune",
            city: "Pune",
            location: { type: "Point", coordinates: [73.8398, 18.5246] },
            wallet_balance: 300,
            rating_avg: 4.8
        },
        {
            user_id: uClient4._id,
            address: "15, Bandra West, Mumbai",
            city: "Mumbai",
            location: { type: "Point", coordinates: [72.8347, 19.0596] },
            wallet_balance: 2500,
            rating_avg: 4.2
        },
    ]);
    console.log("✅ Customers: 4");

    // ─── 5. WORKERS (5) ────────────────────────────────────────────────────────
    const [wkr1, wkr2, wkr3, wkr4, wkr5] = await Worker.insertMany([
        {
            user_id: uWorker1._id,
            profession_id: professionDocs[0]._id, // Plumber
            experience_years: 8,
            description: "Expert in bathroom renovation and pipeline work",
            is_verified: true,
            availability_status: "available",
            base_price: 350,
            rating_avg: 4.7,
            total_jobs_completed: 42,
            documents: [{ document_type: "Aadhar", document_number: "XXXX-XXXX-1234", verified_status: true, uploaded_at: new Date() }]
        },
        {
            user_id: uWorker2._id,
            profession_id: professionDocs[1]._id, // Electrician
            experience_years: 5,
            description: "Licensed electrician, home wiring and MCB panel work",
            is_verified: true,
            availability_status: "available",
            base_price: 400,
            rating_avg: 4.4,
            total_jobs_completed: 27,
            documents: [{ document_type: "Electrician License", document_number: "MH-ELEC-2019", verified_status: true, uploaded_at: new Date() }]
        },
        {
            user_id: uWorker3._id,
            profession_id: professionDocs[2]._id, // Carpenter
            experience_years: 12,
            description: "Furniture repair and custom woodwork expert",
            is_verified: true,
            availability_status: "available",
            base_price: 300,
            rating_avg: 4.9,
            total_jobs_completed: 85,
            documents: [{ document_type: "Aadhar", document_number: "XXXX-XXXX-1235", verified_status: true, uploaded_at: new Date() }]
        },
        {
            user_id: uWorker4._id,
            profession_id: professionDocs[3]._id, // Painter
            experience_years: 3,
            description: "Specialist in texture painting and polishing",
            is_verified: true,
            availability_status: "busy",
            base_price: 250,
            rating_avg: 4.2,
            total_jobs_completed: 15,
            documents: [{ document_type: "PAN", document_number: "ABCDE1234F", verified_status: true, uploaded_at: new Date() }]
        },
        {
            user_id: uWorker5._id,
            profession_id: professionDocs[4]._id, // Cleaner
            experience_years: 2,
            description: "Deep cleaning for homes, offices, and tanks",
            is_verified: true,
            availability_status: "available",
            base_price: 200,
            rating_avg: 4.6,
            total_jobs_completed: 53,
            documents: [{ document_type: "Aadhar", document_number: "XXXX-XXXX-1236", verified_status: true, uploaded_at: new Date() }]
        },
    ]);
    console.log("✅ Workers: 5");

    // ─── 6. JOBS (8) ───────────────────────────────────────────────────────────
    const yesterday = new Date(Date.now() - 86400000);
    const tomorrow = new Date(Date.now() + 86400000);

    const [job1, job2, job3, job4, job5, job6, job7, job8] = await Job.insertMany([
        {
            customer_id: cust1._id, worker_id: wkr1._id, profession_id: professionDocs[0]._id,
            job_status: "completed",
            schedule: { date: yesterday, time: "10:00 AM" },
            location: { address: "12, MG Road, Pune", type: "Point", coordinates: [73.8567, 18.5204] },
            total_amount: 700,
            otp: { code: "1234", is_verified: true, generated_at: yesterday, verified_at: yesterday },
            history: [{ status: "pending", changed_at: yesterday }, { status: "in_progress", changed_at: yesterday }, { status: "completed", changed_at: yesterday }],
            created_at: yesterday
        },
        {
            customer_id: cust2._id, worker_id: wkr2._id, profession_id: professionDocs[1]._id,
            job_status: "in_progress",
            schedule: { date: new Date(), time: "2:00 PM" },
            location: { address: "5, Park Street, Mumbai", type: "Point", coordinates: [72.8777, 19.0760] },
            total_amount: 800,
            otp: { code: "5678", is_verified: false, generated_at: new Date() },
            history: [{ status: "pending", changed_at: new Date() }, { status: "in_progress", changed_at: new Date() }],
            created_at: new Date()
        },
        {
            customer_id: cust1._id, profession_id: professionDocs[2]._id,
            job_status: "pending",
            schedule: { date: tomorrow, time: "9:00 AM" },
            location: { address: "12, MG Road, Pune", type: "Point", coordinates: [73.8567, 18.5204] },
            total_amount: 600,
            history: [{ status: "pending", changed_at: new Date() }],
            created_at: new Date()
        },
        {
            customer_id: cust2._id, worker_id: wkr1._id, profession_id: professionDocs[0]._id, // Worker 1 doing another job
            job_status: "completed",
            schedule: { date: yesterday, time: "11:00 AM" },
            location: { address: "5, Park Street, Mumbai", type: "Point", coordinates: [72.8777, 19.0760] },
            total_amount: 400,
            otp: { code: "9999", is_verified: true, generated_at: yesterday, verified_at: yesterday },
            history: [{ status: "pending", changed_at: yesterday }, { status: "completed", changed_at: yesterday }],
            created_at: yesterday
        },
        {
            customer_id: cust3._id, worker_id: wkr3._id, profession_id: professionDocs[2]._id,
            job_status: "completed",
            schedule: { date: yesterday, time: "1:00 PM" },
            location: { address: "8, FC Road, Pune", type: "Point", coordinates: [73.8398, 18.5246] },
            total_amount: 1200,
            otp: { code: "1111", is_verified: true, generated_at: yesterday, verified_at: yesterday },
            history: [{ status: "pending", changed_at: yesterday }, { status: "in_progress", changed_at: yesterday }, { status: "completed", changed_at: yesterday }],
            created_at: yesterday
        },
        {
            customer_id: cust4._id, worker_id: wkr5._id, profession_id: professionDocs[4]._id,
            job_status: "completed",
            schedule: { date: yesterday, time: "4:00 PM" },
            location: { address: "15, Bandra West, Mumbai", type: "Point", coordinates: [72.8347, 19.0596] },
            total_amount: 500,
            otp: { code: "2222", is_verified: true, generated_at: yesterday, verified_at: yesterday },
            history: [{ status: "pending", changed_at: yesterday }, { status: "completed", changed_at: yesterday }],
            created_at: yesterday
        },
        {
            customer_id: cust3._id, worker_id: wkr4._id, profession_id: professionDocs[3]._id,
            job_status: "in_progress",
            schedule: { date: new Date(), time: "11:30 AM" },
            location: { address: "8, FC Road, Pune", type: "Point", coordinates: [73.8398, 18.5246] },
            total_amount: 2500,
            otp: { code: "3333", is_verified: true, generated_at: new Date(), verified_at: new Date() },
            history: [{ status: "pending", changed_at: new Date() }, { status: "in_progress", changed_at: new Date() }],
            created_at: new Date()
        },
        {
            customer_id: cust4._id, profession_id: professionDocs[0]._id,
            job_status: "pending",
            schedule: { date: tomorrow, time: "3:00 PM" },
            location: { address: "15, Bandra West, Mumbai", type: "Point", coordinates: [72.8347, 19.0596] },
            total_amount: 350,
            history: [{ status: "pending", changed_at: new Date() }],
            created_at: new Date()
        },
    ]);
    console.log("✅ Jobs: 8");

    // ─── 7. PAYMENTS (6) ───────────────────────────────────────────────────────
    await Payment.insertMany([
        { job_id: job1._id, customer_id: cust1._id, worker_id: wkr1._id, amount: 700, payment_method: "UPI", payment_status: "completed", transaction_id: "TXN001", paid_at: yesterday },
        { job_id: job4._id, customer_id: cust2._id, worker_id: wkr1._id, amount: 400, payment_method: "Cash", payment_status: "completed", transaction_id: "TXN002", paid_at: yesterday },
        { job_id: job2._id, customer_id: cust2._id, worker_id: wkr2._id, amount: 800, payment_method: "UPI", payment_status: "pending", transaction_id: "TXN003" },
        { job_id: job5._id, customer_id: cust3._id, worker_id: wkr3._id, amount: 1200, payment_method: "Card", payment_status: "completed", transaction_id: "TXN004", paid_at: yesterday },
        { job_id: job6._id, customer_id: cust4._id, worker_id: wkr5._id, amount: 500, payment_method: "UPI", payment_status: "completed", transaction_id: "TXN005", paid_at: yesterday },
        { job_id: job7._id, customer_id: cust3._id, worker_id: wkr4._id, amount: 2500, payment_method: "Cash", payment_status: "pending" },
    ]);
    console.log("✅ Payments: 6");

    // ─── 8. RATINGS (4) ────────────────────────────────────────────────────────
    await Rating.insertMany([
        {
            job_id: job1._id, customer_id: cust1._id, worker_id: wkr1._id,
            rating_punctuality: 5, rating_quality: 4, rating_behaviour: 5, rating_overall: 4.7,
            review: "Suresh fixed the leak quickly and cleanly. Very professional!",
            created_at: yesterday
        },
        {
            job_id: job4._id, customer_id: cust2._id, worker_id: wkr1._id,
            rating_punctuality: 4, rating_quality: 5, rating_behaviour: 5, rating_overall: 4.7,
            review: "Great cleaning job, very thorough.",
            created_at: yesterday
        },
        {
            job_id: job5._id, customer_id: cust3._id, worker_id: wkr3._id,
            rating_punctuality: 5, rating_quality: 5, rating_behaviour: 5, rating_overall: 5.0,
            review: "Excellent woodwork. Fixed my broken chair beautifully.",
            created_at: yesterday
        },
        {
            job_id: job6._id, customer_id: cust4._id, worker_id: wkr5._id,
            rating_punctuality: 5, rating_quality: 4, rating_behaviour: 4, rating_overall: 4.3,
            review: "Raju was on time and cleaned well.",
            created_at: yesterday
        },
    ]);
    console.log("✅ Ratings: 4");

    // ─── 9. NOTIFICATIONS (4) ──────────────────────────────────────────────────
    await Notification.insertMany([
        { user_id: uClient1._id, title: "Job Completed ✅", message: "Your plumbing job has been completed. Please rate Suresh!", read: false },
        { user_id: uClient2._id, title: "Worker On the Way 🚗", message: "Ankit will arrive in 30 mins for your electrical job.", read: false },
        { user_id: uWorker1._id, title: "New Job Request 🔔", message: "You have a new cleaning job from Rajesh Mehta.", read: true },
        { user_id: uClient1._id, title: "Payment Received 💰", message: "₹700 payment confirmed for your plumbing job.", read: true },
    ]);
    console.log("✅ Notifications: 4");

    // ─── 10. EMERGENCY REQUEST (1) ─────────────────────────────────────────────
    await EmergencyRequest.create({
        user_id: uClient1._id,
        message: "Burst pipe — water flooding the bathroom urgently!",
        location: { type: "Point", coordinates: [73.8567, 18.5204] },
        status: "resolved"
    });
    console.log("✅ Emergency Requests: 1");

    console.log("\n🎉 Seed complete! All collections populated.");
    console.log("\n📋 Test login credentials (password: bolorozgaar123):");
    console.log("   Client  → priya@example.com");
    console.log("   Client  → rajesh@example.com");
    console.log("   Worker  → suresh@example.com");
    console.log("   Worker  → ankit@example.com");
    console.log("   Admin   → admin@bolorozgaar.com");

    await mongoose.disconnect();
}

seed().catch((err) => {
    console.error("❌ Seed failed:", err.message);
    mongoose.disconnect();
    process.exit(1);
});
