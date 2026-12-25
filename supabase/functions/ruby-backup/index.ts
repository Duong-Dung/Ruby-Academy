// Deploy with --no-verify-jwt. The private cron key is checked below.
Deno.serve(async (req: Request) => {
  const secret = Deno.env.get("RUBY_BACKUP_KEY") || "";
  const supplied = req.headers.get("x-ruby-backup-key") || "";
  let diff = secret.length ^ supplied.length;
  for (let i = 0; i < secret.length; i++) diff |= secret.charCodeAt(i) ^ (supplied.charCodeAt(i) || 0);
  if (req.method !== "POST" || secret.length < 32 || diff !== 0) {
    return new Response("Unauthorized", { status: 401 });
  }
  const url = Deno.env.get("SUPABASE_URL") || "";
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!url || !key) return new Response("Not configured", { status: 503 });
  const headers: Record<string, string> = { apikey: key, "content-type": "application/json" };
  if (key.startsWith("eyJ")) headers.authorization = "Bearer " + key;
  try {
    const snapshot = await fetch(url + "/rest/v1/rpc/ruby_backup_snapshot", {
      method: "POST", headers, body: "{}",
    });
    if (!snapshot.ok) throw new Error("Snapshot failed");
    const data = await snapshot.text();
    const name = new Date().toISOString().replace(/[:.]/g, "-") + ".json";
    const upload = await fetch(url + "/storage/v1/object/ruby-backups/" + name, {
      method: "POST", headers, body: data,
    });
    if (!upload.ok) throw new Error("Upload failed");
    return Response.json({ ok: true, file: name });
  } catch {
    return new Response("Backup failed", { status: 503 });
  }
});
