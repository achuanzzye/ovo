const url = $request.url;
let keys = "";
try {
  const obj = JSON.parse($response.body);
  keys = Object.keys(obj).slice(0, 20).join(",");
  if (obj.data && typeof obj.data === "object") keys += " | data:" + Object.keys(obj.data).slice(0, 30).join(",");
} catch (e) { keys = "not-json"; }
$notification.post("MT-PROBE", url.split("?")[0], keys.slice(0, 500));
$done({});
