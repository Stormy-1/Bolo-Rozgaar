require('dotenv').config();
const dns = require('dns');
dns.setServers(['8.8.8.8']);
const mongoose = require('mongoose');
const fs = require('fs');

async function check() {
    await mongoose.connect(process.env.MONGO_URI);
    const Job = require('./models/Job');
    const User = require('./models/User');
    const Customer = require('./models/Customer');

    const jobs = await Job.find({});
    const customers = await Customer.find({});
    const users = await User.find({});

    const report = {
        jobs: jobs.map(j => ({ id: j._id, customer: j.customer_id, created: j.created_at })),
        customers: customers.map(c => ({ id: c._id, user: c.user_id })),
        users: users.map(u => ({ id: u._id, email: u.email, phone: u.phone_number }))
    };

    fs.writeFileSync('db_report.json', JSON.stringify(report, null, 2));
    console.log('Report saved to db_report.json');
    process.exit();
}
check();
