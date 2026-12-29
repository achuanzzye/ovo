const b = $response.body || "";
if (b.length > 5000 && /recommend|assistant/i.test(b)) {
  const u = $request.url.split("?")[0];
  $notification.post("MT-KW", u.replace("https://",""), "len=" + b.length);
}
$done({});
