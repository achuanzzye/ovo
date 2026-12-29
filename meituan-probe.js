const b = $response.body || "";
const kw = ["recommend","cart","mine","personal","feed","ai_","assistant","member","wallet","order"];
let hits = kw.filter(k => b.toLowerCase().includes(k));
if (hits.length) $notification.post("MT-KW", $request.url.split("?")[0], hits.join(",") + " len=" + b.length);
$done({});
