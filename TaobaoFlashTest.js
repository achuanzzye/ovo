// 测试：把顶栏闪购频道换成美食外卖界面（带搜索框）
(function () {
  var body = $response.body || "";
  body = body.split("et-home/home").join("et-scene-site/home");
  body = body.split("wx_snapshot_key=wx-etHome-cache").join("isTab=false&iconBizType=meishi_channel&isIndependent=true&skiplocation=true");
  $done({ body: body });
})();
