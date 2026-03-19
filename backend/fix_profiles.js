require('dotenv').config();
const dns = require('dns');
dns.setServers(['8.8.8.8']);
const mongoose = require('mongoose');
const User = require('./models/User');
const Customer = require('./models/Customer');
const Worker = require('./models/Worker');

async function run() {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB.");

    const users = await User.find({});
    let fixed = 0;

    for (const u of users) {
        if (u.role && u.role.toLowerCase() === 'customer') {
            const c = await Customer.findOne({ user_id: u._id });
            if (!c) {
                await Customer.create({ user_id: u._id, wallet_balance: 0, rating_avg: 0 });
                fixed++;
                console.log(`Created missing Customer for ${u.email || u.phone_number}`);
            }
        } else if (u.role && u.role.toLowerCase() === 'worker') {
            const w = await Worker.findOne({ user_id: u._id });
            if (!w) {
                await Worker.create({ user_id: u._id, is_verified: false, availability_status: 'offline', rating_avg: 0, total_jobs_completed: 0 });
                fixed++;
                console.log(`Created missing Worker for ${u.email || u.phone_number}`);
            }
        }
    }

    console.log(`Done. Fixed ${fixed} users.`);
    process.exit(0);
}

run();
