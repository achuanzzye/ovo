if ($response.statusCode != 200) {
  $done(null);
} else {
  var obj = JSON.parse($response.body);
  var title = (obj["country"] || "") + " " + (obj["city"] || "");
  var subtitle = obj["org"] || obj["as"] || "";
  var ip = obj["query"];
  var description =
    "服务商:" + (obj["isp"] || "") + "\n" +
    "地区:" + (obj["regionName"] || "") + "\n" +
    "IP:" + obj["query"] + "\n" +
    "时区:" + (obj["timezone"] || "");
  $done({ title, subtitle, ip, description });
}
