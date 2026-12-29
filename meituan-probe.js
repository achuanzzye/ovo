try {
  const obj = JSON.parse($response.body);
  let d = obj.data;
  let s = Array.isArray(d) ? "arr" + d.length + " " + (d[0] ? Object.keys(d[0]).join(",") : "") : (d && typeof d === "object" ? Object.keys(d).join(",") : String(d).slice(0,100));
  $notification.post("MT-PROBE", $request.url.split("?")[0], s.slice(0,600));
} catch(e) {}
$done({});
