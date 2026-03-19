const fs = require('fs');
async function check() {
    try {
        const res = await fetch("http://localhost:5000/api/jobs");
        const jobs = await res.json();

        let out = "--- ALL PENDING/POSTED JOBS ---\n";
        const available = jobs.filter(j => (j.job_status === 'pending' || j.job_status === 'posted') && !j.worker_id);

        if (available.length === 0) {
            out += "There are NO unassigned pending/posted jobs in the database.\n";
        } else {
            for (let j of available) {
                out += `Job [${j.job_status}] | Profession: ${j.profession_id?._id || j.profession_id} (${j.profession_id?.profession_name || 'Unknown'}) | Desc: ${j.description}\n`;
            }
        }

        out += "\n--- ALL PROFESSIONS ---\n";
        const pRes = await fetch("http://localhost:5000/api/professions");
        const profs = await pRes.json();
        for (let p of profs) {
            out += `${p._id} -> ${p.profession_name}\n`;
        }

        fs.writeFileSync('output.txt', out);
        console.log("Done");
    } catch (e) {
        console.error(e);
    }
}
check();
