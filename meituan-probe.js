const b = $response.body || "";
const u = $request.url;
if (u.includes("horn")) {
  let hits = [];
  let re = /[A-Za-z0-9_]*(cart|mine|personal|assistant|recommend)[A-Za-z0-9_]*/gi, m;
  while ((m = re.exec(b)) && hits.length < 20) if (!hits.includes(m[0])) hits.push(m[0]);
  $notification.post("MT-HORN", u.split("?")[0].replace("https://",""), hits.join(",").slice(0,600));
}
$done({});
