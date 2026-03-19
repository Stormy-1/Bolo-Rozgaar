const express = require('express');
const router = express.Router();
const Job = require('../models/Job');
const mongoose = require('mongoose');
const { verifyToken } = require('../middleware/auth');

// Define Quote schema with negotiation tracking
const quoteSchema = new mongoose.Schema({
    job_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    worker_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    includes_material: { type: Boolean, default: false },
    note: { type: String, default: "" },
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
    // Negotiation tracking
    last_counter_by: { type: String, enum: ['worker', 'client'], default: 'worker' },
    negotiation_history: [{
        by: { type: String, enum: ['worker', 'client'] },
        amount: Number,
        note: String,
        sent_at: { type: Date, default: Date.now }
    }],
    created_at: { type: Date, default: Date.now }
});
const Quote = mongoose.models.Quote || mongoose.model('Quote', quoteSchema);


// POST /api/quotes — Worker submits initial offer
router.post('/', async (req, res) => {
    try {
        const { job_id, amount, includes_material, note } = req.body;
        const worker_id = req.user?.id || req.body.worker_id;
        if (!worker_id) return res.status(401).json({ error: "Unauthorized" });

        const job = await Job.findById(job_id);
        if (!job) return res.status(404).json({ error: "Job not found" });

        const quote = new Quote({
            job_id,
            worker_id,
            amount: Number(amount),
            includes_material,
            note,
            status: 'pending',
            last_counter_by: 'worker',
            negotiation_history: [{ by: 'worker', amount: Number(amount), note: note || '' }]
        });

        // Bargain Auto-Accept Logic
        let clientBudget = 0;
        if (job.budget_estimate && job.budget_estimate !== 'TBD' && job.budget_estimate !== 'Not Mentioned') {
            clientBudget = Number(job.budget_estimate.replace(/[^0-9.-]+/g, ""));
        }

        // If client specified a budget and the quote is <= budget, auto-accept
        if (clientBudget > 0 && quote.amount <= clientBudget) {
            quote.status = 'accepted';
            job.job_status = 'assigned';
            job.worker_id = worker_id;
            job.accepted_quote_amount = quote.amount;
            job.history.push({ status: 'assigned', changed_at: new Date() });
            await job.save();
        }

        await quote.save();
        res.status(201).json(quote);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Server error" });
    }
});

// GET /api/quotes/my — Worker gets their own quotes (to see client counters)
router.get('/my', verifyToken, async (req, res) => {
    try {
        const user_id = req.user?.id;
        if (!user_id) return res.status(401).json({ error: "Unauthorized" });

        // Quotes are stored with the WorkerProfile._id, not the User._id
        // So we need to find the Worker profile first
        const Worker = require('mongoose').models.Worker || require('../models/Worker');
        const workerProfile = await Worker.findOne({ user_id });
        if (!workerProfile) return res.status(404).json({ error: "Worker profile not found" });

        const quotes = await Quote.find({ worker_id: workerProfile._id, status: 'pending' })
            .populate('job_id', 'description profession_id location schedule budget_estimate job_status')
            .sort({ created_at: -1 });

        const mapped = quotes
            .filter(q => q.job_id)
            .map(q => ({
                ...q.toObject(),
                job_description: q.job_id?.description || '',
                job_location: q.job_id?.location?.address || '',
                job_budget: q.job_id?.budget_estimate || ''
            }));

        res.json({ quotes: mapped });
    } catch (err) {
        console.error('GET /quotes/my error:', err);
        res.status(500).json({ error: "Server error" });
    }
});

// GET /api/quotes/job/:jobId — Client views quotes for their job
router.get('/job/:jobId', async (req, res) => {
    try {
        const quotes = await Quote.find({ job_id: req.params.jobId })
            .populate('worker_id', 'name email phone')
            .sort({ created_at: -1 });

        const mapped = quotes.map(q => ({
            ...q.toObject(),
            worker_name: q.worker_id?.name || 'Unknown Worker'
        }));

        res.json({ quotes: mapped });
    } catch (err) {
        res.status(500).json({ error: "Server error" });
    }
});

// PUT /api/quotes/:id/counter — Client sends counter-offer back to worker
router.put('/:id/counter', async (req, res) => {
    try {
        const { amount, note } = req.body;
        const quote = await Quote.findById(req.params.id);
        if (!quote) return res.status(404).json({ error: "Quote not found" });

        quote.amount = Number(amount);
        quote.note = note || quote.note;
        quote.status = 'pending';
        quote.last_counter_by = 'client';
        quote.negotiation_history.push({
            by: 'client',
            amount: Number(amount),
            note: note || ''
        });

        await quote.save();
        res.json({ message: "Counter-offer sent to worker", quote });
    } catch (err) {
        res.status(500).json({ error: "Server error" });
    }
});

// PUT /api/quotes/:id/accept — Client accepts worker's quote
router.put('/:id/accept', async (req, res) => {
    try {
        const quote = await Quote.findById(req.params.id);
        if (!quote) return res.status(404).json({ error: "Quote not found" });

        quote.status = 'accepted';
        await quote.save();

        const job = await Job.findById(quote.job_id);
        if (job) {
            job.job_status = 'assigned';
            job.worker_id = quote.worker_id;
            job.accepted_quote_amount = quote.amount;
            job.history.push({ status: 'assigned', changed_at: new Date() });
            await job.save();
        }

        // Reject other quotes for this job
        await Quote.updateMany(
            { job_id: quote.job_id, _id: { $ne: quote._id } },
            { $set: { status: 'rejected' } }
        );

        res.json({ message: "Quote accepted", quote, job });
    } catch (err) {
        res.status(500).json({ error: "Server error" });
    }
});

// PUT /api/quotes/:id/accept-by-worker — Worker accepts the client's counter-offer
router.put('/:id/accept-by-worker', async (req, res) => {
    try {
        const quote = await Quote.findById(req.params.id);
        if (!quote) return res.status(404).json({ error: "Quote not found" });

        quote.status = 'accepted';
        await quote.save();

        const job = await Job.findById(quote.job_id);
        if (job) {
            job.job_status = 'accepted';
            job.worker_id = quote.worker_id;
            job.accepted_quote_amount = quote.amount;
            job.history.push({ status: 'accepted', changed_at: new Date() });
            await job.save();
        }

        res.json({ message: "Worker accepted client counter-offer", quote, job });
    } catch (err) {
        res.status(500).json({ error: "Server error" });
    }
});

// PUT /api/quotes/:id/reject — Worker rejects the client's counter-offer
router.put('/:id/reject', async (req, res) => {
    try {
        const quote = await Quote.findByIdAndUpdate(
            req.params.id,
            { status: 'rejected' },
            { new: true }
        );
        if (!quote) return res.status(404).json({ error: "Quote not found" });
        res.json({ message: "Quote rejected", quote });
    } catch (err) {
        res.status(500).json({ error: "Server error" });
    }
});

module.exports = router;
