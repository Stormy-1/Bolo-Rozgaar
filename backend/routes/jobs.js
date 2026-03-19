const express = require("express");
const router = express.Router();
const Job = require("../models/Job");
const Customer = require("../models/Customer");
const Profession = require("../models/Profession");
const { verifyToken } = require("../middleware/auth");

// ── Multilingual Natural-Language Date Parser ──────────────────────────
function parseNaturalDate(text) {
    if (!text) return null;
    const s = text.trim().toLowerCase();

    // 1. Relative day words (Hindi, Marathi, Telugu, Gujarati, English)
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const relWords = {
        'today': 0, 'aaj': 0, 'आज': 0, 'ఈ రోజు': 0, 'આજ': 0,
        'tomorrow': 1, 'kal': 1, 'कल': 1, 'कल्': 1, 'उद्या': 1, 'రేపు': 1, 'આવતીકાલે': 1,
        'parso': 2, 'परसों': 2, 'परवा': 2, 'ఎల్లుండి': 2,
    };
    for (const [word, offset] of Object.entries(relWords)) {
        if (s === word || s.includes(word)) {
            const d = new Date(today); d.setDate(d.getDate() + offset);
            return d;
        }
    }

    // 2. Indian-language month names → month index (0-based)
    const MONTHS = {
        'jan': 0, 'january': 0, 'जनवरी': 0, 'జనవరి': 0,
        'feb': 1, 'february': 1, 'फरवरी': 1, 'ఫిబ్రవరి': 1,
        'mar': 2, 'march': 2, 'मार्च': 2, 'మార్చి': 2,
        'apr': 3, 'april': 3, 'अप्रैल': 3, 'ఏప్రిల్': 3,
        'may': 4, 'मई': 4, 'మే': 4,
        'jun': 5, 'june': 5, 'जून': 5, 'జూన్': 5,
        'jul': 6, 'july': 6, 'जुलाई': 6, 'జూలై': 6,
        'aug': 7, 'august': 7, 'अगस्त': 7, 'ఆగస్టు': 7,
        'sep': 8, 'september': 8, 'सितंबर': 8, 'సెప్టెంబర్': 8,
        'oct': 9, 'october': 9, 'अक्टूबर': 9, 'అక్టోబర్': 9,
        'nov': 10, 'november': 10, 'नवंबर': 10, 'నవంబర్': 10,
        'dec': 11, 'december': 11, 'दिसंबर': 11, 'డిసెంబర్': 11,
    };
    // Try to find "DD <monthname>" or "<monthname> DD" pattern
    for (const [mName, mIdx] of Object.entries(MONTHS)) {
        if (s.includes(mName)) {
            const digits = s.match(/\d+/);
            const day = digits ? parseInt(digits[0], 10) : 1;
            let year = today.getFullYear();
            const candidate = new Date(year, mIdx, day);
            if (candidate < today) candidate.setFullYear(year + 1); // next year if past
            return candidate;
        }
    }

    // 3. Numeric formats: DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD
    const isoMatch = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
    if (isoMatch) return new Date(+isoMatch[1], +isoMatch[2] - 1, +isoMatch[3]);
    const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
    if (dmy) {
        let yr = +dmy[3]; if (yr < 100) yr += 2000;
        return new Date(yr, +dmy[2] - 1, +dmy[1]);
    }

    // 4. Fallback: try native Date parse
    const attempt = new Date(text);
    return isNaN(attempt.getTime()) ? null : attempt;
}

// POST /api/jobs — Create a job
router.post("/", verifyToken, async (req, res) => {
    try {
        const { skill, description, urgency, preferred_date, preferred_time, location, latitude, longitude, budget_estimate } = req.body;

        // Ensure user is customer
        const customer = await Customer.findOne({ user_id: req.user.id });
        if (!customer) {
            return res.status(403).json({ error: "Only registered customers can post jobs." });
        }

        // Resolve Profession ID from string "skill" (e.g. 'plumber' -> 'Plumber')
        let profNameRegex = new RegExp(`^${skill}$`, "i");
        let profession = await Profession.findOne({ profession_name: profNameRegex });
        if (!profession) {
            profession = await Profession.findOne(); // Fallback if custom DB doesn't perfectly match
        }

        const job = new Job({
            customer_id: customer._id,
            profession_id: profession ? profession._id : null,
            description,
            urgency,
            budget_estimate,
            job_status: "pending",
            history: [{ status: "pending", changed_at: new Date() }]
        });

        if (preferred_date || preferred_time) {
            const isFlexibleDate = !preferred_date || preferred_date.toLowerCase() === 'flexible';
            job.schedule = {
                date: isFlexibleDate ? null : parseNaturalDate(preferred_date),
                time: preferred_time || "Flexible"
            };
        }

        if (location || latitude || longitude) {
            job.location = {
                address: location || "",
                type: "Point",
                coordinates: longitude && latitude ? [Number(longitude), Number(latitude)] : []
            };
        }

        const saved = await job.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET /api/jobs/my — Get jobs for Current User
router.get("/my", verifyToken, async (req, res) => {
    try {
        const customer = await Customer.findOne({ user_id: req.user.id });
        if (!customer) {
            return res.status(403).json({ error: "Only registered customers have job history here." });
        }
        const jobs = await Job.find({ customer_id: customer._id })
            .populate("worker_id")
            .populate("profession_id", "profession_name icon_url")
            .sort({ created_at: -1 });

        // Require the Quote model to count quotes per job
        const mongoose = require('mongoose');
        const quoteSchema = new mongoose.Schema({ job_id: mongoose.Schema.Types.ObjectId, worker_id: mongoose.Schema.Types.ObjectId, amount: Number, includes_material: Boolean, note: String, status: String, created_at: Date });
        const Quote = mongoose.models.Quote || mongoose.model('Quote', quoteSchema);

        // Get quote counts for all of the customer's jobs in one query
        const jobIds = jobs.map(j => j._id);
        const quoteCounts = await Quote.aggregate([
            { $match: { job_id: { $in: jobIds } } },
            { $group: { _id: '$job_id', count: { $sum: 1 } } }
        ]);
        const quoteCountMap = {};
        quoteCounts.forEach(qc => { quoteCountMap[String(qc._id)] = qc.count; });

        // Map the backend DB structure to match what the frontend expects
        const formattedJobs = jobs.map(j => ({
            id: j._id,
            status: j.job_status,
            urgency: j.urgency,
            required_skill: j.profession_id ? j.profession_id.profession_name : 'Unknown',
            issue_text: j.description || '',
            preferred_date: j.schedule?.date ? new Date(j.schedule.date).toLocaleDateString() : 'Flexible',
            preferred_time: j.schedule?.time || 'Flexible',
            location_text: j.location?.address || 'Not specified',
            budget_estimate: j.budget_estimate || 'TBD',
            created_at: j.created_at,
            accepted_quote_amount: j.accepted_quote_amount,
            completion_photo_url: j.completion_photo_url,
            payment_status: j.payment_status,
            quotes_count: quoteCountMap[String(j._id)] || 0
        }));
        res.json({ jobs: formattedJobs });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/jobs — Get all jobs
router.get("/", async (req, res) => {
    try {
        const jobs = await Job.find()
            .populate("customer_id")
            .populate("worker_id")
            .populate("profession_id", "profession_name icon_url");
        res.json(jobs);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/jobs/customer/:customerId — Jobs for a customer
router.get("/customer/:customerId", async (req, res) => {
    try {
        const jobs = await Job.find({ customer_id: req.params.customerId })
            .populate("worker_id")
            .populate("profession_id", "profession_name");
        res.json(jobs);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/jobs/worker/:workerId — All jobs for a worker (used by History page)
router.get("/worker/:workerId", async (req, res) => {
    try {
        const jobs = await Job.find({ worker_id: req.params.workerId })
            .populate({
                path: "customer_id",
                populate: { path: "user_id", select: "name phone_number" }
            })
            .populate("profession_id", "profession_name icon_url")
            .sort({ created_at: -1 });
        res.json(jobs);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/jobs/:id — Get job by ID
router.get("/:id", async (req, res) => {
    try {
        const mongoose = require("mongoose");
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ error: "Invalid job ID format" });
        }
        const job = await Job.findById(req.params.id)
            .populate("customer_id")
            .populate("worker_id")
            .populate("profession_id");
        if (!job) return res.status(404).json({ error: "Job not found" });
        res.json(job);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/jobs/:id/status — Update job status
router.put("/:id/status", async (req, res) => {
    try {
        const mongoose = require("mongoose");
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ error: "Invalid job ID format" });
        }
        const { job_status } = req.body;
        const job = await Job.findByIdAndUpdate(
            req.params.id,
            {
                job_status,
                $push: { history: { status: job_status, changed_at: new Date() } }
            },
            { new: true }
        );
        if (!job) return res.status(404).json({ error: "Job not found" });
        res.json(job);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// PUT /api/jobs/:id/assign — Assign worker to job
router.put("/:id/assign", async (req, res) => {
    try {
        const mongoose = require("mongoose");
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ error: "Invalid job ID format" });
        }
        const { worker_id } = req.body;
        const job = await Job.findByIdAndUpdate(
            req.params.id,
            {
                worker_id,
                job_status: "assigned",
                $push: { history: { status: "assigned", changed_at: new Date() } }
            },
            { new: true }
        );
        if (!job) return res.status(404).json({ error: "Job not found" });
        res.json(job);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// POST /api/jobs/:id/otp/generate — Generate OTP for job
router.post("/:id/otp/generate", async (req, res) => {
    try {
        const mongoose = require("mongoose");
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ error: "Invalid job ID format" });
        }
        const otp_code = Math.floor(100000 + Math.random() * 900000).toString();
        const job = await Job.findByIdAndUpdate(
            req.params.id,
            { otp: { code: otp_code, is_verified: false, generated_at: new Date() } },
            { new: true }
        );
        if (!job) return res.status(404).json({ error: "Job not found" });
        res.json({ otp_code });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// PUT /api/jobs/:id/otp/verify — Verify OTP
router.put("/:id/otp/verify", async (req, res) => {
    try {
        const mongoose = require("mongoose");
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ error: "Invalid job ID format" });
        }
        const { otp_code } = req.body;
        const job = await Job.findById(req.params.id);
        if (!job) return res.status(404).json({ error: "Job not found" });
        if (job.otp.code !== otp_code) return res.status(400).json({ error: "Invalid OTP" });
        job.otp.is_verified = true;
        job.otp.verified_at = new Date();
        job.job_status = "in_progress";
        job.history.push({ status: "in_progress", changed_at: new Date() });
        await job.save();
        res.json({ message: "OTP verified, job started", job });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// PUT /api/jobs/:id/start — Start job without OTP
router.put("/:id/start", async (req, res) => {
    try {
        const mongoose = require("mongoose");
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ error: "Invalid job ID format" });
        }

        const job = await Job.findByIdAndUpdate(
            req.params.id,
            {
                job_status: "in_progress",
                $push: { history: { status: "in_progress", changed_at: new Date() } }
            },
            { new: true }
        );

        if (!job) return res.status(404).json({ error: "Job not found" });
        res.json({ message: "Job started successfully", job });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET /api/jobs/available/:professionId — Jobs available for a profession
// Shows jobs that are "pending" and have no worker assigned yet
router.get("/available/:professionId", async (req, res) => {
    console.log(`[DEBUG] Fetching available jobs for professionId: ${req.params.professionId}`);
    try {
        const jobs = await Job.find({
            profession_id: req.params.professionId,
            job_status: { $in: ["pending", "posted"] },
            $or: [
                { worker_id: null },
                { worker_id: { $exists: false } }
            ]
        })
            .populate({
                path: "customer_id",
                populate: { path: "user_id", select: "name phone_number" }
            })
            .populate("profession_id", "profession_name icon_url")
            .sort({ created_at: -1 });

        console.log(`[DEBUG] Found ${jobs.length} jobs matching professionId: ${req.params.professionId}`);
        // jobs.slice(0, 2).forEach(j => console.log(`[DEBUG] Matching job: ${j._id} | Status: ${j.job_status}`));
        res.json(jobs);
    } catch (err) {
        console.error(`[DEBUG] Error matching jobs: ${err.message}`);
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/jobs/:id/accept — Worker accepts a job
router.put("/:id/accept", async (req, res) => {
    try {
        const mongoose = require("mongoose");
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ error: "Invalid job ID format" });
        }
        const { worker_id } = req.body;
        const job = await Job.findByIdAndUpdate(
            req.params.id,
            {
                worker_id,
                job_status: "accepted",
                $push: { history: { status: "accepted", changed_at: new Date() } }
            },
            { new: true }
        ).populate("customer_id").populate("profession_id", "profession_name");
        if (!job) return res.status(404).json({ error: "Job not found" });
        res.json(job);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// PUT /api/jobs/:id/complete — Worker completes a job
router.put("/:id/complete", async (req, res) => {
    try {
        const mongoose = require("mongoose");
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ error: "Invalid job ID format" });
        }
        const job = await Job.findByIdAndUpdate(
            req.params.id,
            {
                job_status: "completed",
                updated_at: new Date(),
                $push: { history: { status: "completed", changed_at: new Date() } }
            },
            { new: true }
        ).populate("worker_id").populate("customer_id");
        if (!job) return res.status(404).json({ error: "Job not found" });

        // Increment worker's total_jobs_completed
        if (job.worker_id) {
            const Worker = require("../models/Worker");
            await Worker.findByIdAndUpdate(job.worker_id._id || job.worker_id, {
                $inc: { total_jobs_completed: 1 }
            });
        }

        // Create a notification for the customer
        try {
            const Notification = require("../models/Notification");
            const Customer = require("../models/Customer");

            // Get the customer's user_id so the notification targets the right user
            const customer = await Customer.findById(job.customer_id._id || job.customer_id);
            if (customer?.user_id) {
                const workerName = job.worker_id?.name || "Your worker";
                const parseMoney = (v) => v ? Number(String(v).replace(/[^0-9.]/g, "")) || 0 : 0;
                const amount = parseMoney(job.total_amount || job.budget_estimate);

                await Notification.create({
                    user_id: customer.user_id,
                    type: "job_completed",
                    title: "✅ Job Completed!",
                    message: `${workerName} has completed the job: "${job.description || "Service"}". Amount: ₹${amount.toLocaleString("en-IN")}. Please confirm and leave a review.`,
                    job_id: job._id,
                    amount,
                    is_read: false,
                    created_at: new Date()
                });
            }
        } catch (notifErr) {
            console.warn("Could not create completion notification:", notifErr.message);
        }

        res.json(job);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// DELETE /api/jobs/:id — Cancel/delete job
router.delete("/:id", async (req, res) => {
    try {
        const mongoose = require("mongoose");
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ error: "Invalid job ID format" });
        }
        const job = await Job.findByIdAndDelete(req.params.id);
        if (!job) return res.status(404).json({ error: "Job not found" });
        res.json({ message: "Job deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
