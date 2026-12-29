const url = $request.url;
let keys = "";
try {
  const obj = JSON.parse($response.body);
  const walk = (o, d) => {
    if (!o || typeof o !== "object" || d > 2) return "";
    return Object.keys(o).slice(0, 30).map(k => {
      const v = o[k];
      const t = Array.isArray(v) ? `arr${v.length}` : typeof v;
      return k + ":" + t + (d < 2 && v && typeof v === "object" && !Array.isArray(v) ? "{" + walk(v, d + 1) + "}" : "");
    }).join(",");
  };
  keys = walk(obj, 0);
} catch (e) { keys = "not-json len=" + ($response.body || "").length; }
console.log("[MT-PROBE] " + url.split("?")[0] + " :: " + keys.slice(0, 900));
$done({});
