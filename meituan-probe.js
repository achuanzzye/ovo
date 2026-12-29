const b = $response.body || "";
const u = $request.url.split("?")[0];
if (b.length > 3000 && !u.includes("homepage/display") && !u.includes("feedguess")) {
  $notification.post("MT-KW", u.replace("https://",""), "len=" + b.length);
}
$done({});
