const b = $response.body || "";
let out = [];
let re = /search/gi, m;
while ((m = re.exec(b)) && out.length < 6) out.push(b.slice(Math.max(0,m.index-60), m.index+120));
$notification.post("TB-SEARCH", $request.url.split("?")[0].slice(-60), out.join(" | ").slice(0,700));
$done({});
