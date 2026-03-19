const fs = require('fs');
async function check() {
    try {
        const res = await fetch("http://localhost:5000/api/users");
        const users = await res.json();

        let targetUser = users.find(u => u.name && u.name.toLowerCase().includes('abhishek'));
        if (!targetUser) {
            // Fallback to searching all users for any 'worker' role if name doesn't match
            targetUser = users.find(u => u.role === 'worker');
        }

        let out = `Target User: ${targetUser ? targetUser.name + ' (' + targetUser._id + ')' : 'Not found'}\n\n`;

        if (targetUser) {
            const wRes = await fetch(`http://localhost:5000/api/workers/user/${targetUser._id}`);
            const worker = await wRes.json();
            out += `Worker Profile:\n${JSON.stringify(worker, null, 2)}\n\n`;
        }

        const jRes = await fetch("http://localhost:5000/api/jobs");
        const jobs = await jRes.json();
        const available = jobs.filter(j => (j.job_status === 'pending' || j.job_status === 'posted') && !j.worker_id);
        out += `--- AVAILABLE JOBS IN DB ---\n`;
        available.forEach(j => {
            out += `Job ID: ${j._id} | ProfID: ${j.profession_id?._id || j.profession_id} | Status: ${j.job_status}\n`;
        });

        fs.writeFileSync('debug_output.txt', out);
        console.log("Debug check done. See debug_output.txt");
    } catch (e) {
        console.error(e);
    }
}
check();
