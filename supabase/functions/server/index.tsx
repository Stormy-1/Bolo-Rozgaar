import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js";
import * as kv from "./kv_store.tsx";

const app = new Hono();

app.use("*", logger(console.log));
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  })
);

// ─── Supabase admin client ────────────────────────────────────────────────────
function getAdminClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
}

function getAnonClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!
  );
}

// ─── Auth helper ─────────────────────────────────────────────────────────────
async function getAuthUser(req: Request) {
  const token = req.headers.get("Authorization")?.split(" ")[1];
  if (!token) return null;
  const supabase = getAdminClient();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

// ─── Storage bucket init ──────────────────────────────────────────────────────
const BUCKET = "make-a0e123c2-kaamsetu";
(async () => {
  try {
    const supabase = getAdminClient();
    const { data: buckets } = await supabase.storage.listBuckets();
    const exists = buckets?.some((b) => b.name === BUCKET);
    if (!exists) {
      await supabase.storage.createBucket(BUCKET, { public: false });
      console.log(`Bucket ${BUCKET} created`);
    }
  } catch (e) {
    console.log("Bucket init error:", e);
  }
})();

// ─── Health ───────────────────────────────────────────────────────────────────
app.get("/make-server-a0e123c2/health", (c) => c.json({ status: "ok" }));

// ═══════════════════════════════════════════════════════════════════════════════
// AUTH ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// POST /auth/signup
app.post("/make-server-a0e123c2/auth/signup", async (c) => {
  try {
    const { email, phone, password, role, name, language } = await c.req.json();
    const supabase = getAdminClient();

    const { data, error } = await supabase.auth.admin.createUser({
      email: email || `${phone}@kaamsetu.app`,
      password,
      user_metadata: { name, role: role || "CLIENT", language: language || "en", phone },
      email_confirm: true,
    });

    if (error) {
      console.log("Signup error:", error.message);
      return c.json({ error: error.message }, 400);
    }

    const userId = data.user.id;

    // Save user profile in KV
    await kv.set(`ks:user:${userId}`, JSON.stringify({
      id: userId,
      name,
      email: email || null,
      phone: phone || null,
      role: role || "CLIENT",
      language: language || "en",
      created_at: new Date().toISOString(),
    }));

    // If worker role, initialize empty worker profile
    if (role === "WORKER") {
      await kv.set(`ks:worker:${userId}`, JSON.stringify({
        user_id: userId,
        name,
        skills: [],
        latitude: null,
        longitude: null,
        service_radius: 10,
        is_available: true,
        rating: 0,
        jobs_completed: 0,
        on_time_rate: 100,
        onboarding_complete: false,
        created_at: new Date().toISOString(),
      }));
      // Track all workers
      const allWorkers = JSON.parse((await kv.get("ks:workers:all")) || "[]");
      allWorkers.push(userId);
      await kv.set("ks:workers:all", JSON.stringify(allWorkers));
    }

    return c.json({ user: data.user, userId });
  } catch (e) {
    console.log("Signup exception:", e);
    return c.json({ error: "Signup failed: " + String(e) }, 500);
  }
});

// POST /auth/signin
app.post("/make-server-a0e123c2/auth/signin", async (c) => {
  try {
    const { email, phone, password } = await c.req.json();
    const supabase = getAnonClient();
    const loginEmail = email || `${phone}@kaamsetu.app`;

    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password,
    });

    if (error) {
      console.log("Signin error:", error.message);
      return c.json({ error: error.message }, 401);
    }

    return c.json({ session: data.session, user: data.user });
  } catch (e) {
    console.log("Signin exception:", e);
    return c.json({ error: "Signin failed: " + String(e) }, 500);
  }
});

// GET /auth/me
app.get("/make-server-a0e123c2/auth/me", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);

    const profileStr = await kv.get(`ks:user:${user.id}`);
    const profile = profileStr ? JSON.parse(profileStr) : null;

    let workerProfile = null;
    if (profile?.role === "WORKER") {
      const wpStr = await kv.get(`ks:worker:${user.id}`);
      workerProfile = wpStr ? JSON.parse(wpStr) : null;
    }

    return c.json({ user, profile, workerProfile });
  } catch (e) {
    console.log("Auth me error:", e);
    return c.json({ error: "Failed to fetch user: " + String(e) }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// WORKER ONBOARDING
// ═══════════════════════════════════════════════════════════════════════════════

app.post("/make-server-a0e123c2/worker/onboarding", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);

    const { skills, latitude, longitude, service_radius, language, profile_photo_url } = await c.req.json();

    const existingStr = await kv.get(`ks:worker:${user.id}`);
    const existing = existingStr ? JSON.parse(existingStr) : {};

    const workerProfile = {
      ...existing,
      user_id: user.id,
      skills: skills || [],
      latitude: latitude || null,
      longitude: longitude || null,
      service_radius: service_radius || 10,
      is_available: true,
      rating: existing.rating || 0,
      jobs_completed: existing.jobs_completed || 0,
      on_time_rate: existing.on_time_rate || 100,
      profile_photo_url: profile_photo_url || null,
      onboarding_complete: true,
      updated_at: new Date().toISOString(),
    };

    await kv.set(`ks:worker:${user.id}`, JSON.stringify(workerProfile));

    // Update language preference
    const userProfileStr = await kv.get(`ks:user:${user.id}`);
    if (userProfileStr) {
      const userProfile = JSON.parse(userProfileStr);
      userProfile.language = language || userProfile.language;
      await kv.set(`ks:user:${user.id}`, JSON.stringify(userProfile));
    }

    return c.json({ success: true, workerProfile });
  } catch (e) {
    console.log("Onboarding error:", e);
    return c.json({ error: "Onboarding failed: " + String(e) }, 500);
  }
});

// PUT /worker/availability
app.put("/make-server-a0e123c2/worker/availability", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);

    const { is_available } = await c.req.json();

    const wpStr = await kv.get(`ks:worker:${user.id}`);
    if (!wpStr) return c.json({ error: "Worker profile not found" }, 404);

    const wp = JSON.parse(wpStr);
    wp.is_available = is_available;
    wp.updated_at = new Date().toISOString();
    await kv.set(`ks:worker:${user.id}`, JSON.stringify(wp));

    return c.json({ success: true, is_available });
  } catch (e) {
    return c.json({ error: "Failed: " + String(e) }, 500);
  }
});

// GET /worker/profile/:id
app.get("/make-server-a0e123c2/worker/profile/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const wpStr = await kv.get(`ks:worker:${id}`);
    const upStr = await kv.get(`ks:user:${id}`);
    if (!wpStr) return c.json({ error: "Not found" }, 404);
    return c.json({
      workerProfile: JSON.parse(wpStr),
      userProfile: upStr ? JSON.parse(upStr) : null,
    });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// POST /worker/profile-photo
app.post("/make-server-a0e123c2/worker/profile-photo", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);

    const formData = await c.req.formData();
    const file = formData.get("photo") as File;
    if (!file) return c.json({ error: "No file provided" }, 400);

    const supabase = getAdminClient();
    const path = `profile-photos/${user.id}/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, file);
    if (error) return c.json({ error: error.message }, 400);

    const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24 * 30);
    return c.json({ url: data?.signedUrl });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// JOBS
// ═══════════════════════════════════════════════════════════════════════════════

// POST /jobs — create new job
app.post("/make-server-a0e123c2/jobs", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);

    const body = await c.req.json();
    const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const job = {
      id: jobId,
      client_id: user.id,
      required_skill: body.skill || "other",
      issue_text: body.description || "",
      latitude: body.latitude || null,
      longitude: body.longitude || null,
      location_text: body.location || null,
      urgency: body.urgency || "normal",
      preferred_date: body.preferred_date || "Flexible",
      preferred_time: body.preferred_time || "Flexible",
      status: "open",
      assigned_worker_id: null,
      payment_status: "pending",
      completion_photo_url: null,
      language: body.language || "en",
      budget_estimate: body.budget_estimate || "TBD",
      created_at: new Date().toISOString(),
      quotes_count: 0,
    };

    await kv.set(`ks:job:${jobId}`, JSON.stringify(job));

    // Track jobs by client
    const clientJobsStr = await kv.get(`ks:jobs:client:${user.id}`);
    const clientJobs = clientJobsStr ? JSON.parse(clientJobsStr) : [];
    clientJobs.unshift(jobId);
    await kv.set(`ks:jobs:client:${user.id}`, JSON.stringify(clientJobs));

    // Track open jobs by skill
    const skillJobsStr = await kv.get(`ks:jobs:open:${job.required_skill}`);
    const skillJobs = skillJobsStr ? JSON.parse(skillJobsStr) : [];
    skillJobs.unshift(jobId);
    await kv.set(`ks:jobs:open:${job.required_skill}`, JSON.stringify(skillJobs));

    // Track all open jobs
    const allOpenStr = await kv.get("ks:jobs:open:all");
    const allOpen = allOpenStr ? JSON.parse(allOpenStr) : [];
    allOpen.unshift(jobId);
    await kv.set("ks:jobs:open:all", JSON.stringify(allOpen));

    return c.json({ job });
  } catch (e) {
    console.log("Create job error:", e);
    return c.json({ error: "Failed to create job: " + String(e) }, 500);
  }
});

// GET /jobs/my — client's jobs
app.get("/make-server-a0e123c2/jobs/my", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);

    const clientJobsStr = await kv.get(`ks:jobs:client:${user.id}`);
    const jobIds: string[] = clientJobsStr ? JSON.parse(clientJobsStr) : [];

    const jobs = await Promise.all(
      jobIds.slice(0, 20).map(async (id) => {
        const str = await kv.get(`ks:job:${id}`);
        return str ? JSON.parse(str) : null;
      })
    );

    return c.json({ jobs: jobs.filter(Boolean) });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// GET /jobs/feed — worker job feed
app.get("/make-server-a0e123c2/jobs/feed", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);

    const wpStr = await kv.get(`ks:worker:${user.id}`);
    const wp = wpStr ? JSON.parse(wpStr) : null;

    const allOpenStr = await kv.get("ks:jobs:open:all");
    const allOpen: string[] = allOpenStr ? JSON.parse(allOpenStr) : [];

    const jobs = await Promise.all(
      allOpen.slice(0, 30).map(async (id) => {
        const str = await kv.get(`ks:job:${id}`);
        if (!str) return null;
        const job = JSON.parse(str);
        if (job.status !== "open") return null;
        // Filter by skill if worker has skills set
        if (wp?.skills?.length > 0 && !wp.skills.includes(job.required_skill)) return null;
        return job;
      })
    );

    return c.json({ jobs: jobs.filter(Boolean) });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// GET /jobs/:id
app.get("/make-server-a0e123c2/jobs/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const str = await kv.get(`ks:job:${id}`);
    if (!str) return c.json({ error: "Not found" }, 404);
    return c.json({ job: JSON.parse(str) });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// PUT /jobs/:id/status
app.put("/make-server-a0e123c2/jobs/:id/status", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);
    const id = c.req.param("id");
    const { status, assigned_worker_id } = await c.req.json();

    const str = await kv.get(`ks:job:${id}`);
    if (!str) return c.json({ error: "Not found" }, 404);
    const job = JSON.parse(str);
    job.status = status;
    if (assigned_worker_id) job.assigned_worker_id = assigned_worker_id;
    job.updated_at = new Date().toISOString();
    await kv.set(`ks:job:${id}`, JSON.stringify(job));
    return c.json({ job });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// POST /jobs/:id/complete — upload completion photo
app.post("/make-server-a0e123c2/jobs/:id/complete", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);
    const jobId = c.req.param("id");

    const formData = await c.req.formData();
    const file = formData.get("photo") as File;
    if (!file) return c.json({ error: "No photo provided" }, 400);

    const supabase = getAdminClient();
    const path = `job-completions/${jobId}/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, file);
    if (error) return c.json({ error: error.message }, 400);

    const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24 * 7);
    const photoUrl = data?.signedUrl;

    // Update job
    const str = await kv.get(`ks:job:${jobId}`);
    if (!str) return c.json({ error: "Job not found" }, 404);
    const job = JSON.parse(str);
    job.completion_photo_url = photoUrl;
    job.status = "awaiting_confirmation";
    job.updated_at = new Date().toISOString();
    await kv.set(`ks:job:${jobId}`, JSON.stringify(job));

    return c.json({ success: true, photo_url: photoUrl });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// POST /jobs/:id/confirm — client confirms completion
app.post("/make-server-a0e123c2/jobs/:id/confirm", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);
    const jobId = c.req.param("id");

    const str = await kv.get(`ks:job:${jobId}`);
    if (!str) return c.json({ error: "Not found" }, 404);
    const job = JSON.parse(str);

    if (job.client_id !== user.id) return c.json({ error: "Forbidden" }, 403);

    job.status = "completed";
    job.client_confirmed = true;
    job.updated_at = new Date().toISOString();
    await kv.set(`ks:job:${jobId}`, JSON.stringify(job));

    // Update worker stats
    if (job.assigned_worker_id) {
      const wpStr = await kv.get(`ks:worker:${job.assigned_worker_id}`);
      if (wpStr) {
        const wp = JSON.parse(wpStr);
        wp.jobs_completed = (wp.jobs_completed || 0) + 1;
        await kv.set(`ks:worker:${job.assigned_worker_id}`, JSON.stringify(wp));
      }
    }

    return c.json({ success: true, job });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// QUOTES
// ═══════════════════════════════════════════════════════════════════════════════

// POST /quotes
app.post("/make-server-a0e123c2/quotes", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);

    const { job_id, amount, includes_material, note } = await c.req.json();
    const quoteId = `quote_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    // Get worker name
    const upStr = await kv.get(`ks:user:${user.id}`);
    const up = upStr ? JSON.parse(upStr) : {};

    const quote = {
      id: quoteId,
      job_id,
      worker_id: user.id,
      worker_name: up.name || "Worker",
      amount: Number(amount),
      includes_material: Boolean(includes_material),
      note: note || "",
      status: "pending",
      ai_flag_lowball: Number(amount) < 200,
      created_at: new Date().toISOString(),
    };

    await kv.set(`ks:quote:${quoteId}`, JSON.stringify(quote));

    // Track quotes for job
    const jobQuotesStr = await kv.get(`ks:quotes:job:${job_id}`);
    const jobQuotes = jobQuotesStr ? JSON.parse(jobQuotesStr) : [];
    jobQuotes.push(quoteId);
    await kv.set(`ks:quotes:job:${job_id}`, JSON.stringify(jobQuotes));

    // Track quotes by worker
    const workerQuotesStr = await kv.get(`ks:quotes:worker:${user.id}`);
    const workerQuotes = workerQuotesStr ? JSON.parse(workerQuotesStr) : [];
    workerQuotes.unshift(quoteId);
    await kv.set(`ks:quotes:worker:${user.id}`, JSON.stringify(workerQuotes));

    // Update job quotes_count
    const jobStr = await kv.get(`ks:job:${job_id}`);
    if (jobStr) {
      const job = JSON.parse(jobStr);
      job.quotes_count = (job.quotes_count || 0) + 1;
      await kv.set(`ks:job:${job_id}`, JSON.stringify(job));
    }

    return c.json({ quote });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// GET /quotes/job/:id
app.get("/make-server-a0e123c2/quotes/job/:id", async (c) => {
  try {
    const jobId = c.req.param("id");
    const idsStr = await kv.get(`ks:quotes:job:${jobId}`);
    const ids: string[] = idsStr ? JSON.parse(idsStr) : [];

    const quotes = await Promise.all(
      ids.map(async (id) => {
        const str = await kv.get(`ks:quote:${id}`);
        return str ? JSON.parse(str) : null;
      })
    );
    return c.json({ quotes: quotes.filter(Boolean) });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// GET /quotes/my — worker's quotes
app.get("/make-server-a0e123c2/quotes/my", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);

    const idsStr = await kv.get(`ks:quotes:worker:${user.id}`);
    const ids: string[] = idsStr ? JSON.parse(idsStr) : [];

    const quotes = await Promise.all(
      ids.slice(0, 20).map(async (id) => {
        const str = await kv.get(`ks:quote:${id}`);
        return str ? JSON.parse(str) : null;
      })
    );
    return c.json({ quotes: quotes.filter(Boolean) });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// PUT /quotes/:id/accept — client accepts a quote
app.put("/make-server-a0e123c2/quotes/:id/accept", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);
    const qId = c.req.param("id");

    const str = await kv.get(`ks:quote:${qId}`);
    if (!str) return c.json({ error: "Not found" }, 404);
    const quote = JSON.parse(str);
    quote.status = "accepted";
    await kv.set(`ks:quote:${qId}`, JSON.stringify(quote));

    // Update job status to accepted
    const jobStr = await kv.get(`ks:job:${quote.job_id}`);
    if (jobStr) {
      const job = JSON.parse(jobStr);
      job.status = "accepted";
      job.assigned_worker_id = quote.worker_id;
      job.accepted_quote_amount = quote.amount;
      await kv.set(`ks:job:${quote.job_id}`, JSON.stringify(job));
    }

    return c.json({ success: true, quote });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// PAYMENT (Razorpay)
// ═══════════════════════════════════════════════════════════════════════════════

app.post("/make-server-a0e123c2/payment/create-order", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);

    const { job_id, amount } = await c.req.json();

    const RAZORPAY_KEY_ID = Deno.env.get("RAZORPAY_KEY_ID");
    const RAZORPAY_KEY_SECRET = Deno.env.get("RAZORPAY_KEY_SECRET");

    if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
      // Return a mock order for demo purposes when keys not configured
      return c.json({
        order: {
          id: `order_demo_${Date.now()}`,
          amount: amount * 100,
          currency: "INR",
          receipt: job_id,
        },
        key_id: "demo_key",
        demo_mode: true,
      });
    }

    const credentials = btoa(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`);
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${credentials}`,
      },
      body: JSON.stringify({
        amount: amount * 100, // paise
        currency: "INR",
        receipt: job_id,
      }),
    });

    const order = await response.json();
    if (!response.ok) return c.json({ error: order.error?.description }, 400);

    return c.json({ order, key_id: RAZORPAY_KEY_ID });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

app.post("/make-server-a0e123c2/payment/verify", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);

    const { job_id, payment_id, order_id, signature, demo_mode } = await c.req.json();

    if (demo_mode) {
      // Skip signature verification in demo mode
      const jobStr = await kv.get(`ks:job:${job_id}`);
      if (jobStr) {
        const job = JSON.parse(jobStr);
        job.payment_status = "PAID";
        job.payment_id = payment_id || "demo_payment";
        await kv.set(`ks:job:${job_id}`, JSON.stringify(job));
      }
      return c.json({ success: true, message: "Demo payment verified" });
    }

    const RAZORPAY_KEY_SECRET = Deno.env.get("RAZORPAY_KEY_SECRET");
    if (!RAZORPAY_KEY_SECRET) return c.json({ error: "Payment not configured" }, 400);

    // Verify signature
    const encoder = new TextEncoder();
    const keyData = encoder.encode(RAZORPAY_KEY_SECRET);
    const messageData = encoder.encode(`${order_id}|${payment_id}`);
    const cryptoKey = await crypto.subtle.importKey("raw", keyData, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const signatureBuffer = await crypto.subtle.sign("HMAC", cryptoKey, messageData);
    const computed = Array.from(new Uint8Array(signatureBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");

    if (computed !== signature) return c.json({ error: "Invalid signature" }, 400);

    // Update job payment
    const jobStr = await kv.get(`ks:job:${job_id}`);
    if (jobStr) {
      const job = JSON.parse(jobStr);
      job.payment_status = "PAID";
      job.payment_id = payment_id;
      job.order_id = order_id;
      await kv.set(`ks:job:${job_id}`, JSON.stringify(job));
    }

    return c.json({ success: true });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// LEADERBOARD
// ═══════════════════════════════════════════════════════════════════════════════

app.get("/make-server-a0e123c2/leaderboard/:category", async (c) => {
  try {
    const category = c.req.param("category");

    // Try cached leaderboard first
    const month = new Date().toISOString().slice(0, 7);
    const cacheKey = `ks:leaderboard:${category}:${month}`;
    const cachedStr = await kv.get(cacheKey);

    if (cachedStr) {
      return c.json({ leaderboard: JSON.parse(cachedStr), cached: true });
    }

    // Compute dynamically from all workers
    const allWorkerIdsStr = await kv.get("ks:workers:all");
    const allWorkerIds: string[] = allWorkerIdsStr ? JSON.parse(allWorkerIdsStr) : [];

    const workers = await Promise.all(
      allWorkerIds.map(async (id) => {
        const wpStr = await kv.get(`ks:worker:${id}`);
        const upStr = await kv.get(`ks:user:${id}`);
        if (!wpStr) return null;
        const wp = JSON.parse(wpStr);
        const up = upStr ? JSON.parse(upStr) : {};
        if (category !== "all" && !wp.skills?.includes(category)) return null;
        const score =
          (wp.jobs_completed || 0) * 0.4 +
          (wp.rating || 0) * 0.4 +
          ((wp.on_time_rate || 100) / 100) * 0.2;
        return {
          user_id: id,
          name: up.name || "Worker",
          skills: wp.skills || [],
          rating: wp.rating || 0,
          jobs_completed: wp.jobs_completed || 0,
          on_time_rate: wp.on_time_rate || 100,
          profile_photo_url: wp.profile_photo_url || null,
          score,
        };
      })
    );

    const leaderboard = workers
      .filter(Boolean)
      .sort((a, b) => b!.score - a!.score)
      .slice(0, 10);

    // Cache for 1 hour (we'll just store and read it fresh every time for simplicity)
    await kv.set(cacheKey, JSON.stringify(leaderboard));

    return c.json({ leaderboard });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// AI CHAT
// ═══════════════════════════════════════════════════════════════════════════════

app.post("/make-server-a0e123c2/ai/chat", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    const { message, history } = await c.req.json();

    if (!message) return c.json({ error: "No message" }, 400);

    // Simple multilingual NLP processing
    const result = analyzeMessage(message);

    // Save chat history if user is logged in
    if (user) {
      const chatKey = `ks:chat:${user.id}`;
      const chatStr = await kv.get(chatKey);
      const chat = chatStr ? JSON.parse(chatStr) : [];
      chat.push({
        role: "user",
        content: message,
        timestamp: new Date().toISOString(),
      });
      chat.push({
        role: "assistant",
        content: result,
        timestamp: new Date().toISOString(),
      });
      // Keep last 50 messages
      await kv.set(chatKey, JSON.stringify(chat.slice(-50)));
    }

    return c.json({ result });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// GET /ai/chat/history
app.get("/make-server-a0e123c2/ai/chat/history", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ history: [] });

    const chatStr = await kv.get(`ks:chat:${user.id}`);
    return c.json({ history: chatStr ? JSON.parse(chatStr) : [] });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// ─── NLP Engine ───────────────────────────────────────────────────────────────
function analyzeMessage(text: string) {
  const lower = text.toLowerCase();

  // Emergency detection
  const emergencyWords = ["leak", "burst", "flood", "sparking", "fire", "jal raha", "aag", "toota", "toot gaya", "urgent", "emergency", "asap", "abhi", "turant"];
  const is_emergency = emergencyWords.some((w) => lower.includes(w));

  // Intent detection
  let intent = "UNKNOWN";
  if (lower.includes("chahiye") || lower.includes("chaiye") || lower.includes("need") || lower.includes("want") || lower.includes("hire") || lower.includes("book") || lower.includes("bulao") || lower.includes("kaam") || lower.includes("kavali") || lower.includes("hava")) {
    intent = "POST_JOB";
  } else if (lower.includes("status") || lower.includes("kahan") || lower.includes("kyaa hua") || lower.includes("check")) {
    intent = "CHECK_STATUS";
  } else if (lower.includes("cancel") || lower.includes("band karo") || lower.includes("nahi chahiye")) {
    intent = "CANCEL_JOB";
  } else if (lower.includes("quote") || lower.includes("price") || lower.includes("kitna") || lower.includes("cost")) {
    intent = "SEND_QUOTE";
  } else if (lower.includes("dobara") || lower.includes("phir se") || lower.includes("again") || lower.includes("repeat")) {
    intent = "REPEAT_BOOKING";
  }

  // Skill detection
  const skillMap: Record<string, string> = {
    plumber: "plumber", plumbing: "plumber", "nal wala": "plumber", "nal": "plumber",
    electric: "electrician", electrician: "electrician", bijli: "electrician", "wire": "electrician",
    carpenter: "carpenter", "badhai": "carpenter", furniture: "carpenter", "lakdi": "carpenter",
    painter: "painter", painting: "painter", rang: "painter",
    mechanic: "mechanic", "car repair": "mechanic", "bike repair": "mechanic",
    clean: "cleaner", cleaner: "cleaner", safai: "cleaner", "jhaadu": "cleaner",
    technician: "technician", ac: "technician", "fridge": "technician", "washing machine": "technician",
  };
  let skill = null;
  for (const [kw, sk] of Object.entries(skillMap)) {
    if (lower.includes(kw)) { skill = sk; break; }
  }

  // Language detection
  const hindiChars = /[\u0900-\u097F]/;
  const teluguChars = /[\u0C00-\u0C7F]/;
  let language_detected = "English";
  if (hindiChars.test(text)) language_detected = "Hindi";
  else if (teluguChars.test(text)) language_detected = "Telugu";
  else if (lower.includes("la") && lower.includes("hava")) language_detected = "Marathi";

  // Date/time extraction
  let preferred_date = null;
  if (lower.includes("today") || lower.includes("aaj") || lower.includes("aaaj")) preferred_date = "Today";
  else if (lower.includes("tomorrow") || lower.includes("kal") || lower.includes("parso")) preferred_date = "Tomorrow";
  else if (lower.includes("evening") || lower.includes("shaam")) { preferred_date = "Today"; }

  let preferred_time = null;
  if (lower.includes("morning") || lower.includes("subah")) preferred_time = "Morning";
  else if (lower.includes("evening") || lower.includes("shaam")) preferred_time = "Evening";
  else if (lower.includes("night") || lower.includes("raat")) preferred_time = "Night";
  else if (lower.includes("asap") || lower.includes("abhi") || lower.includes("turant")) preferred_time = "ASAP";

  // Confidence
  let confidence = 0.5;
  if (intent !== "UNKNOWN") confidence += 0.2;
  if (skill) confidence += 0.2;
  if (preferred_date || preferred_time) confidence += 0.1;
  confidence = Math.min(confidence, 0.98);

  return {
    intent,
    skill,
    urgency: is_emergency ? "emergency" : "normal",
    is_emergency,
    preferred_date,
    preferred_time,
    language_detected,
    confidence_score: confidence,
    issue_description: text.slice(0, 200),
    location_if_mentioned: null,
    quoted_price: null,
    includes_material: null,
    additional_notes: null,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// REVIEWS
// ═══════════════════════════════════════════════════════════════════════════════

app.post("/make-server-a0e123c2/reviews", async (c) => {
  try {
    const user = await getAuthUser(c.req.raw);
    if (!user) return c.json({ error: "Unauthorized" }, 401);

    const { job_id, rating, comment } = await c.req.json();
    const reviewId = `review_${Date.now()}`;

    const jobStr = await kv.get(`ks:job:${job_id}`);
    if (!jobStr) return c.json({ error: "Job not found" }, 404);
    const job = JSON.parse(jobStr);

    const review = {
      id: reviewId,
      job_id,
      worker_id: job.assigned_worker_id,
      client_id: user.id,
      rating: Number(rating),
      comment: comment || "",
      created_at: new Date().toISOString(),
    };

    await kv.set(`ks:review:${reviewId}`, JSON.stringify(review));

    // Update worker rating
    if (job.assigned_worker_id) {
      const wpStr = await kv.get(`ks:worker:${job.assigned_worker_id}`);
      if (wpStr) {
        const wp = JSON.parse(wpStr);
        const totalJobs = wp.jobs_completed || 1;
        const currentRating = wp.rating || 0;
        wp.rating = ((currentRating * (totalJobs - 1)) + Number(rating)) / totalJobs;
        wp.rating = Math.round(wp.rating * 10) / 10;
        await kv.set(`ks:worker:${job.assigned_worker_id}`, JSON.stringify(wp));
      }
    }

    return c.json({ review });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// NEARBY WORKERS
// ═══════════════════════════════════════════════════════════════════════════════

app.get("/make-server-a0e123c2/workers/nearby", async (c) => {
  try {
    const { skill, lat, lng, radius } = c.req.query();
    const clientLat = parseFloat(lat || "0");
    const clientLng = parseFloat(lng || "0");
    const maxRadius = parseFloat(radius || "20");

    const allWorkerIdsStr = await kv.get("ks:workers:all");
    const allWorkerIds: string[] = allWorkerIdsStr ? JSON.parse(allWorkerIdsStr) : [];

    const workers = await Promise.all(
      allWorkerIds.map(async (id) => {
        const wpStr = await kv.get(`ks:worker:${id}`);
        const upStr = await kv.get(`ks:user:${id}`);
        if (!wpStr) return null;
        const wp = JSON.parse(wpStr);
        const up = upStr ? JSON.parse(upStr) : {};
        if (!wp.is_available || !wp.onboarding_complete) return null;
        if (skill && !wp.skills?.includes(skill)) return null;

        let distance = 0;
        if (wp.latitude && wp.longitude && clientLat && clientLng) {
          distance = haversineKm(clientLat, clientLng, wp.latitude, wp.longitude);
          if (distance > maxRadius) return null;
        }

        return {
          user_id: id,
          name: up.name || "Worker",
          skills: wp.skills || [],
          rating: wp.rating || 0,
          jobs_completed: wp.jobs_completed || 0,
          is_available: wp.is_available,
          profile_photo_url: wp.profile_photo_url || null,
          distance_km: Math.round(distance * 10) / 10,
          service_radius: wp.service_radius,
        };
      })
    );

    const sorted = workers
      .filter(Boolean)
      .sort((a, b) => {
        if (a!.distance_km !== b!.distance_km) return a!.distance_km - b!.distance_km;
        return b!.rating - a!.rating;
      })
      .slice(0, 20);

    return c.json({ workers: sorted });
  } catch (e) {
    return c.json({ error: String(e) }, 500);
  }
});

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

Deno.serve(app.fetch);
