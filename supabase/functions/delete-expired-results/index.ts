import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from("results")
      .delete()
      .lt("expires_at", now)
      .select("id");

    if (error) {
      console.error("Error deleting expired results:", error.message);
      return new Response(JSON.stringify({ error: "Failed to delete expired results" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    const count = data?.length || 0;
    console.log(`Deleted ${count} expired results`);

    return new Response(JSON.stringify({ deleted: count }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Unexpected error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
