const fs = require('fs');
async function check() {
    try {
        const uRes = await fetch("http://localhost:5000/api/users");
        const users = await uRes.json();

        const wRes = await fetch("http://localhost:5000/api/workers");
        const workersData = await wRes.json();
        const workers = workersData.by_profession ? Object.values(workersData.by_profession).flat() : workersData;

        let out = "--- ALL USERS WITH ROLE WORKER ---\n";
        users.filter(u => u.role === 'worker').forEach(u => {
            out += `User: ${u.name} | ID: ${u._id} | Email: ${u.email}\n`;
        });

        out += "\n--- ALL WORKER PROFILES ---\n";
        workers.forEach(w => {
            out += `Worker ID: ${w._id} | UserID: ${w.user_id?._id || w.user_id} | Prof: ${w.profession_id?.profession_name || w.profession_id}\n`;
        });

        fs.writeFileSync('debug_all.txt', out);
        console.log("Check done. See debug_all.txt");
    } catch (e) {
        console.error(e);
    }
}
check();
