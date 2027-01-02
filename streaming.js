/*
 * 流媒体解锁查询（Surge 面板版）
 * 改自 KOP-XIAO 的 Quantumult X 版 streaming-ui-check.js
 * https://raw.githubusercontent.com/KOP-XIAO/QuantumultX/master/Scripts/streaming-ui-check.js
 * 检测：YouTube Premium / Netflix / Disney+ / Dazn / Paramount+ / Discovery+ / ChatGPT
 * 在 Clash 里长按节点运行时，节点名在 $environment.params.node。
 * 注意：Clash App 内脚本的 $httpClient 不认 policy/node 参数（源码
 * ModuleAppScriptNetwork 只跟 auto-redirect，其余选项忽略，请求走
 * URLSession 按规则出）；policy 只在隧道扩展内的脚本里生效。
 * 所以长按时改用 Loon 家族的 $config：临时把 GLOBAL 选中切到该节点
 * 并切全局模式，测完还原原来的模式和 GLOBAL 选中。模块必须是
 * .plugin（Loon 格式）才会注入 $config。面板刷新没有节点名，按规则测。
 */

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/94.0.4606.61 Safari/537.36'
const UA_WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/80.0.3987.87 Safari/537.36'

let NODE = ''
try {
  if (typeof $environment !== 'undefined' && $environment && $environment.params && $environment.params.node) {
    NODE = String($environment.params.node)
  }
} catch (e) {}

function req(method, options) {
  return new Promise(function (resolve, reject) {
    const opts = Object.assign({ timeout: 8 }, options)
    if (NODE) opts.policy = NODE
    $httpClient[method](opts, function (error, response, data) {
      if (error) reject(error)
      else resolve({ status: response.status, headers: response.headers || {}, body: data || '' })
    })
  })
}

function header(headers, name) {
  const lower = name.toLowerCase()
  for (const k in headers) {
    if (k.toLowerCase() === lower) return headers[k]
  }
  return ''
}

async function testYouTube() {
  try {
    const r = await req('get', {
      url: 'https://www.youtube.com/premium',
      headers: { 'User-Agent': UA, 'Accept-Language': 'en' },
    })
    if (r.status !== 200) return 'YouTube Premium: 检测失败 ❗️'
    if (r.body.indexOf('Premium is not available in your country') !== -1) {
      return 'YouTube Premium: 未支持 🚫'
    }
    let region = ''
    let m = /"GL":"(.*?)"/.exec(r.body) || /"countryCode":"(.*?)"/.exec(r.body)
    if (m) region = m[1]
    else if (r.body.indexOf('www.google.cn') !== -1) region = 'CN'
    else region = 'US'
    return 'YouTube Premium: 支持 ➟ ' + region.toUpperCase() + ' 🎉'
  } catch (e) {
    return 'YouTube Premium: 检测超时 🚦'
  }
}

async function testNetflix() {
  try {
    const r = await req('get', {
      url: 'https://www.netflix.com/title/81280792',
      headers: { 'User-Agent': UA, 'Accept-Language': 'en' },
    })
    if (r.status === 404) return 'Netflix: 支持自制剧集 ⚠️'
    if (r.status === 403) return 'Netflix: 未支持 🚫'
    if (r.status === 200) {
      let region = 'US'
      const url = header(r.headers, 'x-originating-url')
      if (url) {
        const seg = (url.split('/')[3] || '').split('-')[0]
        if (seg && seg !== 'title') region = seg.toUpperCase()
      }
      return 'Netflix: 完整支持 ➟ ' + region + ' 🎉'
    }
    return 'Netflix: 检测失败 ❗️'
  } catch (e) {
    return 'Netflix: 检测超时 🚦'
  }
}

async function testDisney() {
  try {
    const home = await req('get', {
      url: 'https://www.disneyplus.com/',
      headers: { 'User-Agent': UA, 'Accept-Language': 'en' },
    })
    if (home.status !== 200 || home.body.indexOf('not available in your region') !== -1) {
      return 'Disney+: 未支持 🚫'
    }
    let region = ''
    const m = /Region: ([A-Za-z]{2})[\s\S]*?CNBL: ([12])/.exec(home.body)
    if (m) region = m[1]

    const r = await req('post', {
      url: 'https://disney.api.edge.bamgrid.com/graph/v1/device/graphql',
      headers: {
        'Accept-Language': 'en',
        Authorization: 'ZGlzbmV5JmJyb3dzZXImMS4wLjA.Cu56AgSfBTDag5NiRA81oLHkDZfu5L3CKadnefEAY84',
        'Content-Type': 'application/json',
        'User-Agent': UA,
      },
      body: JSON.stringify({
        query: 'mutation registerDevice($input: RegisterDeviceInput!) { registerDevice(registerDevice: $input) { grant { grantType assertion } } }',
        variables: {
          input: {
            applicationRuntime: 'chrome',
            attributes: {
              browserName: 'chrome',
              browserVersion: '94.0.4606',
              manufacturer: 'apple',
              model: null,
              operatingSystem: 'macintosh',
              operatingSystemVersion: '10.15.7',
              osDeviceIds: [],
            },
            deviceFamily: 'browser',
            deviceLanguage: 'en',
            deviceProfile: 'macosx',
          },
        },
      }),
    })
    if (r.status !== 200) return 'Disney+: 未支持 🚫'
    const sdk = (JSON.parse(r.body) || {}).extensions?.sdk
    const session = sdk && sdk.session
    if (!session) return 'Disney+: 检测失败 ❗️'
    const country = (session.location && session.location.countryCode) || region
    if (session.inSupportedLocation === false || session.inSupportedLocation === 'false') {
      return 'Disney+: 即将登陆 ➟ ' + String(country).toUpperCase() + ' ⚠️'
    }
    return 'Disney+: 支持 ➟ ' + String(country).toUpperCase() + ' 🎉'
  } catch (e) {
    return 'Disney+: 检测超时 🚦'
  }
}

async function testDazn() {
  try {
    const r = await req('post', {
      url: 'https://startup.core.indazn.com/misl/v5/Startup',
      headers: { 'User-Agent': UA_WIN, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        LandingPageKey: 'generic',
        Platform: 'web',
        PlatformAttributes: {},
        Manufacturer: '',
        PromoCode: '',
        Version: '2',
      }),
    })
    if (r.status !== 200) return 'Dazn: 检测失败 ❗️'
    const m = /"GeolocatedCountry":"(.*?)"/.exec(r.body)
    if (m) return 'Dazn: 支持 ➟ ' + m[1].toUpperCase() + ' 🎉'
    return 'Dazn: 未支持 🚫'
  } catch (e) {
    return 'Dazn: 检测超时 🚦'
  }
}

async function testParamount() {
  try {
    const r = await req('get', {
      url: 'https://www.paramountplus.com/',
      headers: { 'User-Agent': UA, 'Accept-Language': 'en' },
      'auto-redirect': false,
    })
    if (r.status === 200) return 'Paramount+: 支持 🎉'
    if (r.status >= 300 && r.status < 400) return 'Paramount+: 未支持 🚫'
    return 'Paramount+: 检测失败 ❗️'
  } catch (e) {
    return 'Paramount+: 检测超时 🚦'
  }
}

async function testDiscovery() {
  try {
    const t = await req('get', {
      url: 'https://us1-prod-direct.discoveryplus.com/token?deviceId=d1a4a5d25212400d1e6985984604d740&realm=go&shortlived=true',
      headers: { 'User-Agent': UA_WIN },
      'auto-redirect': false,
    })
    if (t.status !== 200) return 'Discovery+: 检测失败 ❗️'
    const token = JSON.parse(t.body).data.attributes.token
    const cookie =
      '_gcl_au=1.1.858579665.1632206782; _rdt_uuid=1632206782474.6a9ad4f2-8ef7-4a49-9d60-e071bce45e88; _scid=d154b864-8b7e-4f46-90e0-8b56cff67d05; _pin_unauth=dWlkPU1qWTRNR1ZoTlRBdE1tSXdNaTAwTW1Nd0xUbGxORFV0WWpZMU0yVXdPV1l6WldFeQ; _sctr=1|1632153600000; aam_fw=aam%3D9354365%3Baam%3D9040990; aam_uuid=24382050115125439381416006538140778858; st=' +
      token +
      '; gi_ls=0; _uetvid=a25161a01aa711ec92d47775379d5e4d; AMCV_BC501253513148ED0A490D45%40AdobeOrg=-1124106680%7CMCIDTS%7C18894%7CMCMID%7C24223296309793747161435877577673078228%7CMCAAMLH-1633011393%7C9%7CMCAAMB-1633011393%7CRKhpRz8krg2tLO6pguXWp5olkAcUniQYPHaMWWgdJ3xzPWQmdj0y%7CMCOPTOUT-1632413793s%7CNONE%7CvVersion%7C5.2.0; ass=19ef15da-95d6-4b1d-8fa2-e9e099c9cc38.1632408400.1632406594'
    const r = await req('get', {
      url: 'https://us1-prod-direct.discoveryplus.com/users/me',
      headers: { 'User-Agent': UA_WIN, Cookie: cookie },
      'auto-redirect': false,
      'auto-cookie': false,
    })
    const loc = JSON.parse(r.body).data.attributes.currentLocationTerritory
    if (loc === 'us') return 'Discovery+: 支持 🎉'
    return 'Discovery+: 未支持 🚫'
  } catch (e) {
    return 'Discovery+: 检测超时 🚦'
  }
}

const GPT_COUNTRIES = ['T1','XX','AL','DZ','AD','AO','AG','AR','AM','AU','AT','AZ','BS','BD','BB','BE','BZ','BJ','BT','BA','BW','BR','BG','BF','CV','CA','CL','CO','KM','CR','HR','CY','DK','DJ','DM','DO','EC','SV','EE','FJ','FI','FR','GA','GM','GE','DE','GH','GR','GD','GT','GN','GW','GY','HT','HN','HU','IS','IN','ID','IQ','IE','IL','IT','JM','JP','JO','KZ','KE','KI','KW','KG','LV','LB','LS','LR','LI','LT','LU','MG','MW','MY','MV','ML','MT','MH','MR','MU','MX','MC','MN','ME','MA','MZ','MM','NA','NR','NP','NL','NZ','NI','NE','NG','MK','NO','OM','PK','PW','PA','PG','PE','PH','PL','PT','QA','RO','RW','KN','LC','VC','WS','SM','ST','SN','RS','SC','SL','SG','SK','SI','SB','ZA','ES','LK','SR','SE','CH','TH','TG','TO','TT','TN','TR','TV','UG','AE','US','UY','VU','ZM','BO','BN','CG','CZ','VA','FM','MD','PS','KR','TW','TZ','TL','GB']

async function testChatGPT() {
  try {
    const main = await req('get', {
      url: 'https://chat.openai.com/',
      headers: { 'User-Agent': UA },
      'auto-redirect': false,
    })
    if ((main.body || '').indexOf('text/plain') !== -1) return 'ChatGPT: 未支持 🚫'
    const trace = await req('get', {
      url: 'https://chat.openai.com/cdn-cgi/trace',
      headers: { 'User-Agent': UA },
      'auto-redirect': false,
    })
    const m = /loc=([A-Z]{2})/.exec(trace.body || '')
    if (!m) return 'ChatGPT: 检测失败 ❗️'
    const region = m[1]
    if (GPT_COUNTRIES.indexOf(region) !== -1) return 'ChatGPT: 支持 ➟ ' + region + ' 🎉'
    return 'ChatGPT: 未支持 🚫'
  } catch (e) {
    return 'ChatGPT: 检测超时 🚦'
  }
}

async function exitRegion() {
  try {
    const r = await req('get', { url: 'https://www.cloudflare.com/cdn-cgi/trace' })
    const m = /loc=([A-Z]{2})/.exec(r.body || '')
    return m ? m[1] : ''
  } catch (e) { return '' }
}

function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms) }) }

// 长按节点：临时切全局到该节点，返回还原函数；切不了返回 null。
function switchToNode() {
  if (!NODE || typeof $config === 'undefined' || !$config.getConfig) return null
  try {
    const cfg = JSON.parse($config.getConfig() || '{}')
    const prevModel = typeof cfg.running_model === 'number' ? cfg.running_model : 1
    const prevGlobal = cfg.global_proxy || ''
    if (!$config.setSelectPolicy('GLOBAL', NODE)) return null
    if (prevModel !== 2 && !$config.setRunningModel(2)) {
      if (prevGlobal) $config.setSelectPolicy('GLOBAL', prevGlobal)
      return null
    }
    return function restore() {
      try {
        if (prevModel !== 2) $config.setRunningModel(prevModel)
        if (prevGlobal) $config.setSelectPolicy('GLOBAL', prevGlobal)
      } catch (e) {}
    }
  } catch (e) { return null }
}

;(async function () {
  const restore = switchToNode()
  let lines = []
  let exit = ''
  try {
    if (restore) await sleep(400)
    const results = await Promise.all([
      testYouTube(),
      testNetflix(),
      testDisney(),
      testDazn(),
      testParamount(),
      testDiscovery(),
      testChatGPT(),
      exitRegion(),
    ])
    lines = results.slice(0, 7)
    exit = results[7]
  } finally {
    if (restore) restore()
  }
  let head = ''
  if (NODE) {
    head = '节点: ' + NODE + (exit ? ' · 出口 ' + exit : '') + '\n'
    if (!restore) head += '⚠️ 未能切到该节点，结果按规则走\n'
  } else if (exit) {
    head = '出口 ' + exit + '\n'
  }
  $done({
    title: '流媒体解锁查询',
    content: head + lines.join('\n'),
    icon: 'play.tv.fill',
    'icon-color': '#FF2D55',
  })
})()
