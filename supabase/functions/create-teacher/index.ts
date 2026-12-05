import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ALLOWED_SUBJECTS = [
  "Mathematics", "English", "Biology", "Physics", "Chemistry",
  "Physical Education", "IRE", "History", "Geography",
];

const CLASSES: Record<string, string[]> = {
  O: ["S1", "S2", "S3", "S4"],
  A: ["S5", "S6"],
};

const STREAMS: Record<string, string[]> = {
  O: ["East", "West"],
  A: ["Arts", "Science"],
};


function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user: caller }, error: callerError } = await callerClient.auth.getUser();
    if (callerError || !caller) return json({ error: "Unauthorized" }, 401);

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: isAdmin } = await supabaseAdmin.rpc("has_role", {
      _user_id: caller.id,
      _role: "admin",
    });
    if (!isAdmin) return json({ error: "Forbidden" }, 403);

    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const fullName = String(body.fullName || "").trim();
    const subjects: string[] = Array.isArray(body.subjects) ? body.subjects : [];
    const level = body.level === "A" ? "A" : "O";
    const classes: string[] = Array.isArray(body.classes) ? body.classes : [];
    const streams: string[] = Array.isArray(body.streams) ? body.streams : [];

    if (!email || !password || !fullName) {
      return json({ error: "Name, email and password are required" }, 400);
    }
    if (password.length < 8) return json({ error: "Password must be at least 8 characters" }, 400);
    const validSubjects = subjects.filter((s) => ALLOWED_SUBJECTS.includes(s));
    if (validSubjects.length === 0) {
      return json({ error: "Assign at least one subject to this teacher" }, 400);
    }
    const validClasses = classes.filter((c) => CLASSES[level].includes(c));
    if (validClasses.length === 0) {
      return json({ error: "Assign at least one class to this teacher" }, 400);
    }
    const validStreams = streams.filter((s) => STREAMS[level].includes(s));
    if (validStreams.length === 0) {
      return json({ error: "Assign at least one stream to this teacher" }, 400);
    }

    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (authError || !authData?.user) {
      console.error("Auth error:", authError);
      const m = authError?.message || "";
      const msg = m.includes("already been registered")
        ? "This email is already registered"
        : /pwned|weak|compromised|leaked/i.test(m)
        ? "This password is too common or has appeared in a data leak. Choose a different password."
        : "Failed to create the teacher account";
      return json({ error: msg }, 400);
    }

    const userId = authData.user.id;

    const { error: teacherError } = await supabaseAdmin
      .from("teachers")
      .insert({
        user_id: userId,
        full_name: fullName,
        email,
        level,
        classes: validClasses,
        streams: validStreams,
      });

    if (teacherError) {
      console.error("Teacher error:", teacherError);
      await supabaseAdmin.auth.admin.deleteUser(userId);
      return json({ error: "Failed to save the teacher record" }, 500);
    }

    const { error: roleError } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: userId, role: "teacher" });
    if (roleError) console.error("Role error:", roleError);

    const { error: subjectError } = await supabaseAdmin
      .from("teacher_subjects")
      .insert(validSubjects.map((s) => ({ user_id: userId, subject_name: s })));
    if (subjectError) console.error("Subject error:", subjectError);

    return json({ success: true, userId });
  } catch (error) {
    console.error("Error:", error);
    return json({ error: "An unexpected error occurred. Please try again." }, 500);
  }
});
