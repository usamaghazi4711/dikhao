// Dikhao phone remote relay (njs, runs inside nginx).
// Keeps only the latest message per room and channel, in memory, for up to 6 hours.
// POST /relay/<room>/<cmd|state>  body: JSON up to 16 KB
// GET  /relay/<room>/<cmd|state>?after=<seq>  -> 200 {"seq":n,"data":...} or 204
const RE = /^\/relay\/([a-z0-9]{12})\/(cmd|state)$/;

function handle(r) {
  if (r.uri === "/relay/ping") return r.return(200, "ok");
  const m = r.uri.match(RE);
  if (!m) return r.return(404);
  const key = m[1] + ":" + m[2];
  const dict = ngx.shared.relay;
  if (r.method === "POST") {
    const body = r.requestText || "";
    if (body.length > 16384) return r.return(413);
    try {
      JSON.parse(body);
    } catch (e) {
      return r.return(400);
    }
    const old = dict.get(key);
    const seq = old ? parseInt(old.slice(0, old.indexOf("\n")), 10) + 1 : 1;
    dict.set(key, seq + "\n" + body);
    r.headersOut["Content-Type"] = "application/json";
    return r.return(200, '{"seq":' + seq + "}");
  }
  if (r.method === "GET") {
    const after = parseInt(r.args.after || "0", 10) || 0;
    const v = dict.get(key);
    if (!v) return r.return(204);
    const i = v.indexOf("\n");
    const seq = parseInt(v.slice(0, i), 10);
    if (seq <= after) return r.return(204);
    r.headersOut["Content-Type"] = "application/json";
    r.headersOut["Cache-Control"] = "no-store";
    return r.return(200, '{"seq":' + seq + ',"data":' + v.slice(i + 1) + "}");
  }
  return r.return(405);
}

export default { handle };
