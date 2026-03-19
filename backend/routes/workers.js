const express = require("express");
const router = express.Router();
const Worker = require("../models/Worker");

// POST /api/workers — Create worker profile
router.post("/", async (req, res) => {
    try {
        const worker = new Worker(req.body);
        const saved = await worker.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// POST /api/workers/onboard — Worker onboarding (from frontend)
router.post("/onboard", async (req, res) => {
    try {
        const { user_id, skills, latitude, longitude, service_radius, language, profile_photo_url } = req.body;

        if (!user_id || !skills || skills.length === 0) {
            return res.status(400).json({ error: "user_id and at least one skill are required" });
        }

        const Profession = require("../models/Profession");

        // Find or create profession from first selected skill
        const primarySkill = skills[0];
        let profession = await Profession.findOne({
            profession_name: { $regex: new RegExp(`^${primarySkill}$`, "i") }
        });

        if (!profession) {
            profession = await new Profession({
                profession_name: primarySkill.charAt(0).toUpperCase() + primarySkill.slice(1),
                icon_url: null
            }).save();
        }

        // Check if worker already exists for this user
        let worker = await Worker.findOne({ user_id });
        if (worker) {
            // Update existing
            worker.profession_id = profession._id;
            worker.description = skills.join(", ");
            worker.availability_status = "available";
            worker.latitude = latitude;
            worker.longitude = longitude;
            worker.service_radius = service_radius;
            worker.language = language;
            worker.onboarding_complete = true;
            worker.profile_photo_url = profile_photo_url;
            await worker.save();
        } else {
            // Create new worker profile
            worker = await new Worker({
                user_id,
                profession_id: profession._id,
                description: skills.join(", "),
                is_verified: false,
                availability_status: "available",
                base_price: 0,
                rating_avg: 0,
                total_jobs_completed: 0,
                experience_years: 0,
                latitude,
                longitude,
                service_radius,
                language,
                onboarding_complete: true,
                profile_photo_url,
                documents: [],
            }).save();
        }

        // Populate and return
        const populated = await Worker.findById(worker._id)
            .populate("user_id", "name email phone_number")
            .populate("profession_id", "profession_name icon_url");

        res.status(201).json(populated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/workers — Get all workers
router.get("/", async (req, res) => {
    try {
        const workers = await Worker.find()
            .populate("user_id", "name email phone_number")
            .populate("profession_id", "profession_name icon_url");
        res.json(workers);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/workers/leaderboard — Top workers for leaderboard
router.get("/leaderboard", async (req, res) => {
    try {
        const workers = await Worker.find({ total_jobs_completed: { $gt: 0 } })
            .populate("user_id", "name phone_number")
            .populate("profession_id", "profession_name icon_url")
            .sort({ rating_avg: -1, total_jobs_completed: -1 });

        // Group by profession
        const grouped = {};
        workers.forEach((w) => {
            const profName = w.profession_id?.profession_name || "Other";
            if (!grouped[profName]) grouped[profName] = [];
            grouped[profName].push(w);
        });

        // Overall top 3
        const top3 = workers.slice(0, 3);

        res.json({ top3, by_profession: grouped });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/workers/:id/dashboard — Aggregate dashboard data
router.get("/:id/dashboard", async (req, res) => {
    try {
        const worker = await Worker.findById(req.params.id)
            .populate("user_id", "name phone_number email")
            .populate("profession_id", "profession_name icon_url");
        if (!worker) return res.status(404).json({ error: "Worker not found" });

        const Job = require("../models/Job");
        const Payment = require("../models/Payment");

        // Current month boundaries
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

        // Safely parse any money field (could be number or string like "1500" or "₹1500")
        const parseMoney = (val) => {
            if (!val) return 0;
            if (typeof val === 'number') return val;
            return Number(String(val).replace(/[^0-9.]/g, '')) || 0;
        };

        // Try to get formal Payments
        let payment_earnings = 0;
        try {
            const Payment = require("../models/Payment");
            const payments = await Payment.find({
                worker_id: req.params.id,
                paid_at: { $gte: monthStart, $lte: monthEnd }
            });
            payment_earnings = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
        } catch { /* Payment collection may not exist yet */ }

        // Count earnings from ALL completed jobs for this worker this month
        // (use created_at as a proxy since Job schema has no updated_at)
        const completedJobs = await Job.find({
            worker_id: req.params.id,
            job_status: 'completed',
            created_at: { $gte: monthStart, $lte: monthEnd }
        });
        const job_earnings = completedJobs.reduce(
            (sum, j) => sum + parseMoney(j.total_amount || j.budget_estimate), 0
        );

        const total_earnings_month = payment_earnings + job_earnings;

        // Projected: sum of accepted/in-progress jobs (not yet complete)
        const acceptedJobs = await Job.find({
            worker_id: req.params.id,
            job_status: { $in: ["accepted", "assigned", "in_progress"] }
        });
        const projected_earnings = acceptedJobs.reduce(
            (sum, j) => sum + parseMoney(j.total_amount || j.budget_estimate), 0
        );

        // Current jobs (to display on dashboard)
        const currentJobs = await Job.find({
            worker_id: req.params.id,
            job_status: { $in: ["pending", "assigned", "accepted", "in_progress"] }
        })
            .populate("customer_id")
            .populate("profession_id", "profession_name")
            .sort({ "schedule.date": 1 });

        res.json({
            worker,
            total_earnings_month,
            estimated_month_earnings: total_earnings_month + projected_earnings,
            total_jobs_completed: worker.total_jobs_completed || 0,
            rating_avg: worker.rating_avg || 0,
            current_jobs: currentJobs
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/* Score Functions */
function distanceScore(distanceKm, maxDistance = 10) {
    const score = 1 - (distanceKm || 0) / maxDistance;
    return Math.max(0, score);
}

function ratingScore(rating) {
    return (rating || 0) / 5;
}

function availabilityScore(isAvailable) {
    return isAvailable ? 1 : 0.3;
}

function trustScore(completedJobs, verified) {
    let score = Math.min((completedJobs || 0) / 50, 1);
    if (verified) score += 0.2;
    return Math.min(score, 1);
}

function newWorkerBoost(daysSinceJoin) {
    if (daysSinceJoin < 14) return 0.1;
    return 0;
}

function urgencyBoost(isUrgent) {
    return isUrgent ? 0.1 : 0;
}

function calculateMatchScore(worker, distanceKm, urgent) {
    const dScore = distanceScore(distanceKm);
    const rScore = ratingScore(worker.rating_avg);
    const aScore = availabilityScore(worker.availability_status === "available");
    const tScore = trustScore(worker.total_jobs_completed, worker.verified || true); // Assuming verified contextually, default true

    // Calculate days since joining if created_at exists, else assume not new
    let daysSinceJoin = 100;
    if (worker.created_at) {
        const diffTime = Math.abs(new Date() - new Date(worker.created_at));
        daysSinceJoin = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    const newBoost = newWorkerBoost(daysSinceJoin);
    const urgentBoost = urgencyBoost(urgent);

    const score =
        0.4 * dScore +
        0.2 * rScore +
        0.2 * aScore +
        0.2 * tScore +
        newBoost +
        urgentBoost;

    return score;
}

// GET /api/workers/nearby?lat=&lng=&radius=&skill=&minRating=&language=&urgent=
router.get("/nearby", async (req, res) => {
    try {
        const { lat, lng, radius, skill, minRating, language, urgent } = req.query;

        let query = { availability_status: "available" };

        // If skill provided, look up its actual ID
        if (skill) {
            const Profession = require("../models/Profession");
            let profNameRegex = new RegExp(`^${skill}$`, "i");
            let profession = await Profession.findOne({ profession_name: profNameRegex });
            if (profession) {
                query.profession_id = profession._id;
            } else {
                return res.json([]); // Matching profession doesn't exist
            }
        }

        // Apply filters
        if (radius) {
            query.distance_km = { $lte: Number(radius) };
        }
        if (minRating) {
            query.rating_avg = { $gte: Number(minRating) };
        }
        if (language && language !== 'any' && language !== '') {
            query.language = language;
        }

        const workers = await Worker.find(query)
            .populate("user_id", "name phone_number")
            .populate("profession_id", "profession_name");

        const isUrgent = urgent === 'true';

        // Calculate Match Score dynamically for every worker
        const scoredWorkers = workers.map(worker => {
            // Mongoose documents need to be converted to plain objects so we can attach computed fields
            const workerObj = worker.toObject();

            // Assume missing distance_km is 5.0 for default calculation logic
            const distance = workerObj.distance_km || 5.0;

            workerObj.matchScore = calculateMatchScore(workerObj, distance, isUrgent);
            return workerObj;
        });

        // 4. Sort strictly descending by match score
        scoredWorkers.sort((a, b) => b.matchScore - a.matchScore);

        res.json(scoredWorkers);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/workers/user/:userId — Get worker by user_id
// ⚠️ MUST be before /:id route, otherwise Express matches "user" as an :id param
router.get("/user/:userId", async (req, res) => {
    try {
        const worker = await Worker.findOne({ user_id: req.params.userId })
            .populate("user_id")
            .populate("profession_id");
        if (!worker) return res.status(404).json({ error: "Worker not found" });
        res.json(worker);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/workers/:id — Get worker by ID
router.get("/:id", async (req, res) => {
    try {
        const worker = await Worker.findById(req.params.id)
            .populate("user_id", "name email phone_number")
            .populate("profession_id", "profession_name icon_url");
        if (!worker) return res.status(404).json({ error: "Worker not found" });
        res.json(worker);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/workers/:id — Update worker
router.put("/:id", async (req, res) => {
    try {
        const worker = await Worker.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!worker) return res.status(404).json({ error: "Worker not found" });
        res.json(worker);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// PUT /api/workers/:id/availability — Toggle availability
router.put("/:id/availability", async (req, res) => {
    try {
        const { availability_status } = req.body;
        const worker = await Worker.findByIdAndUpdate(
            req.params.id,
            { availability_status },
            { new: true }
        );
        if (!worker) return res.status(404).json({ error: "Worker not found" });
        res.json({ message: "Availability updated", availability_status: worker.availability_status });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// POST /api/workers/:id/documents — Add a document
router.post("/:id/documents", async (req, res) => {
    try {
        const worker = await Worker.findByIdAndUpdate(
            req.params.id,
            { $push: { documents: req.body } },
            { new: true }
        );
        if (!worker) return res.status(404).json({ error: "Worker not found" });
        res.status(201).json(worker.documents);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// DELETE /api/workers/:id — Delete worker
router.delete("/:id", async (req, res) => {
    try {
        const worker = await Worker.findByIdAndDelete(req.params.id);
        if (!worker) return res.status(404).json({ error: "Worker not found" });
        res.json({ message: "Worker deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
