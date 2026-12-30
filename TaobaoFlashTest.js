// 测试：把顶栏闪购频道换成美食外卖界面（带搜索框）
(function () {
  var body = $response.body || "";
  var from = "https://tb.ele.me/app/TBTakeout/et-home/home?wh_weex=true&weex_mode=dom&tms_force=true&from=miniapp.taobao";
  var to = "https://tb.ele.me/app/TBTakeout/et-scene-site/home?wh_weex=true&weex_mode=dom&tms_force=true&_wx_statusbar_hidden=true&wx_navbar_hidden=true&disableNav=YES&status_bar_transparent=true&isTab=false&iconBizType=meishi_channel&isIndependent=true&skiplocation=true&from=miniapp.taobao";
  if (body.indexOf(from) >= 0) body = body.split(from).join(to);
  $done({ body: body });
})();
