require('dotenv').config();
const mongoose = require('mongoose');
const Profession = require('./models/Profession');

mongoose.connect(process.env.MONGO_URI)
    .then(async () => {
        const professions = await Profession.find();
        console.log(JSON.stringify(professions, null, 2));
        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
