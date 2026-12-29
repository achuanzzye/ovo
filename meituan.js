const url = $request.url;
let body = $response.body;
try {
  let obj = JSON.parse(body);
  if (url.includes("feedguess")) { obj.data = []; obj.bottom = true; }
  else if (url.includes("assistify")) { let d = JSON.parse(obj.data); d.skills = {}; obj.data = JSON.stringify(d); }
  else if (url.includes("usercenter/display")) {
    $notification.post("MT-MINE", "children", (obj.children||[]).map(c=>c.name).join(",").slice(0,600));
    obj.children = (obj.children||[]).filter(c => ["mine_cross_recommend"].indexOf(c.name) < 0);
  }
  body = JSON.stringify(obj);
} catch(e) {}
$done({body});
