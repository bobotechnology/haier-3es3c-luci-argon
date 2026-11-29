/* Argon CPE — LuCI-style, dependency-free GoAhead client */
(function () {
  "use strict";

  var APP_VERSION = "2.0.4";
  var GET_URL = "/goform/goform_get_cmd_process";
  var SET_URL = "/goform/goform_set_cmd_process";
  var app = document.getElementById("app");
  var toastRoot = document.getElementById("toast-root");
  var modalRoot = document.getElementById("modal-root");

  var state = {
    authenticated: false,
    route: "home",
    routeToken: 0,
    poller: null,
    cache: {},
    history: [],
    apnIndex: 0,
    lastStatus: {},
    runtime: {},
    openGroups: {status:true, network:false, system:false},
    loginMessage: "",
    busy: 0
  };

  var PATHS = {
    home: "M3 13h8V3H3v10Zm10 8h8V11h-8v10ZM3 21h8v-6H3v6Zm10-12h8V3h-8v6Z",
    sms: "M4 4h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8l-5 3v-4.27A2 2 0 0 1 2 16V6a2 2 0 0 1 2-2Zm1 4v2h14V8H5Zm0 4v2h10v-2H5Z",
    wifi: "M12 18.5 15.5 22 12 25.5 8.5 22l3.5-3.5Zm-6.6-3.3L8 17.8a5.66 5.66 0 0 1 8 0l2.6-2.6a9.34 9.34 0 0 0-13.2 0Zm-5.2-5.1 2.6 2.6a13 13 0 0 1 18.4 0l2.6-2.6a16.68 16.68 0 0 0-23.6 0Z",
    users: "M16 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM6 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm10 2c-3.33 0-6 1.67-6 4v3h12v-3c0-2.33-2.67-4-6-4ZM6 14c-2.67 0-5 1.34-5 3.5V21h7v-3c0-1.25.48-2.35 1.3-3.25A8.7 8.7 0 0 0 6 14Z",
    cellular: "M4 20h3v-5H4v5Zm5 0h3v-9H9v9Zm5 0h3V7h-3v13Zm5 0h3V3h-3v17Z",
    apn: "M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 10.5A3.5 3.5 0 1 1 12 5a3.5 3.5 0 0 1 0 7.5Z",
    band: "M12 2 2 7l10 5 8.18-4.09L22 7 12 2ZM2 12l10 5 10-5v3l-10 5-10-5v-3Z",
    network: "M7 3h10v4H7V3Zm4 6h2v3h6a2 2 0 0 1 2 2v2h-2v-2h-6v2h-2v-2H5v2H3v-2a2 2 0 0 1 2-2h6V9ZM1 18h6v4H1v-4Zm8 0h6v4H9v-4Zm8 0h6v4h-6v-4Z",
    data: "M4 19h16v2H4v-2Zm1-3 4-4 3 3 6-7 2 2-8 9-3-3-2 2-2-2Z",
    system: "m19.14 12.94.86.5v2l-.86.5c-.1.6-.26 1.17-.48 1.72l.5.86-1.42 1.42-.86-.5c-.55.22-1.12.38-1.72.48l-.5.86h-2l-.5-.86a7.9 7.9 0 0 1-1.72-.48l-.86.5-1.42-1.42.5-.86A7.9 7.9 0 0 1 8.86 17L8 16.5v-2l.86-.5c.1-.6.26-1.17.48-1.72l-.5-.86L10.26 10l.86.5c.55-.22 1.12-.38 1.72-.48l.5-.86h2l.5.86c.6.1 1.17.26 1.72.48l.86-.5 1.42 1.42-.5.86c.22.55.38 1.12.48 1.72ZM14.34 17a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM5 3h6v2H5v14h2v2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z",
    terminal: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm1.5 4 3 3-3 3 1.4 1.4 4.4-4.4-4.4-4.4L5.5 8ZM12 15h6v-2h-6v2Z",
    menu: "M3 6h18v2H3V6Zm0 5h18v2H3v-2Zm0 5h18v2H3v-2Z",
    moon: "M21 15.1A9 9 0 0 1 8.9 3a9 9 0 1 0 12.1 12.1Z",
    sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6h1v4h-2V2h1Zm0 16h1v4h-2v-4h1ZM2 11h4v2H2v-2Zm16 0h4v2h-4v-2ZM4.22 5.64l1.42-1.42 2.83 2.83-1.42 1.42-2.83-2.83Zm11.31 11.31 1.42-1.42 2.83 2.83-1.42 1.42-2.83-2.83Zm0-9.9 2.83-2.83 1.42 1.42-2.83 2.83-1.42-1.42ZM4.22 18.36l2.83-2.83 1.42 1.42-2.83 2.83-1.42-1.42Z",
    refresh: "M17.65 6.35A8 8 0 1 0 20 12h-2a6 6 0 1 1-1.76-4.24L13 11h8V3l-3.35 3.35Z",
    logout: "M10 17v-3H3v-4h7V7l5 5-5 5Zm3-14h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7v-2h7V5h-7V3Z",
    shield: "M12 2 4 5v6c0 5.1 3.4 9.82 8 11 4.6-1.18 8-5.9 8-11V5l-8-3Zm-1 14-4-4 1.4-1.4 2.6 2.58 4.6-4.58L17 10l-6 6Z",
    upload: "M5 17h14v2H5v-2Zm7-14 6 6h-4v6h-4V9H6l6-6Z",
    download: "M10 3h4v6h4l-6 6-6-6h4V3ZM5 17h14v2H5v-2Z",
    battery: "M2 7h18v10H2V7Zm2 2v6h12V9H4Zm17 1h2v4h-2v-4Z",
    device: "M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-6v2h3v2H7v-2h3v-2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 2v11h16V5H4Z",
    info: "M11 10h2v7h-2v-7Zm0-4h2v2h-2V6Zm1-4a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z",
    warning: "M12 2 1 21h22L12 2Zm-1 7h2v5h-2V9Zm0 7h2v2h-2v-2Z",
    eye: "M12 5c5 0 9.27 3.11 11 7-1.73 3.89-6 7-11 7S2.73 15.89 1 12c1.73-3.89 6-7 11-7Zm0 2.5A4.5 4.5 0 1 0 12 16a4.5 4.5 0 0 0 0-9Zm0 2a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z",
    close: "m6.4 4.99 5.6 5.6 5.6-5.6L19 6.4 13.4 12l5.6 5.6-1.4 1.41-5.6-5.6-5.6 5.6L5 17.6l5.6-5.6L5 6.4l1.4-1.41Z",
    check: "m9 16.2-4.2-4.2L3.4 13.4 9 19 21 7l-1.4-1.4L9 16.2Z",
    trash: "M7 21a2 2 0 0 1-2-2V6h14v13a2 2 0 0 1-2 2H7ZM9 2h6l1 2h5v2H3V4h5l1-2Zm0 7v8h2V9H9Zm4 0v8h2V9h-2Z",
    send: "M2 21 23 12 2 3v7l15 2-15 2v7Z",
    edit: "m3 17.25 9.92-9.92 3.75 3.75L6.75 21H3v-3.75ZM18.37 9.38l-3.75-3.75 2.25-2.25a1.5 1.5 0 0 1 2.12 0l1.63 1.63a1.5 1.5 0 0 1 0 2.12l-2.25 2.25Z",
    power: "M13 3h-2v10h2V3Zm4.83 2.17-1.42 1.42A7 7 0 1 1 7.59 6.6L6.17 5.17a9 9 0 1 0 11.66 0Z",
    clock: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 5v4.59l3.2 3.2-1.4 1.42L11 12.41V7h2Z"
  };

  var NAV = [
    { id:"status", label:"状态", icon:"home", items:[
      ["home","概览"], ["clients","客户端"], ["sms","短信"]
    ]},
    { id:"network", label:"网络", icon:"network", items:[
      ["cellular","接口"], ["wifi","无线"], ["apn","APN"], ["band","频段与小区"], ["network","DHCP / DNS"], ["data","流量"]
    ]},
    { id:"system", label:"系统", icon:"system", items:[
      ["system","系统"], ["diagnostics","诊断"]
    ]}
  ];

  var ROUTES = {
    home:["概览","状态"],
    clients:["客户端","状态"],
    sms:["短信","状态"],
    cellular:["接口","网络"],
    wifi:["无线","网络"],
    apn:["APN","网络"],
    band:["频段与小区","网络"],
    network:["DHCP / DNS","网络"],
    data:["流量","网络"],
    system:["系统","系统"],
    diagnostics:["诊断","系统"]
  };

  function icon(name, size) {
    size = size || 18;
    var path = PATHS[name] || PATHS.info;
    return '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="currentColor"><path d="' + path + '"></path></svg>';
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }

  function attr(value) { return esc(value); }
  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clamp(n, min, max) { return Math.min(max, Math.max(min, Number(n) || 0)); }
  function checked(v) { return v === true || v === 1 || v === "1" || v === "yes" || v === "true"; }
  function selected(a, b) { return String(a) === String(b) ? " selected" : ""; }
  function checkedAttr(v) { return checked(v) ? " checked" : ""; }
  function okResult(res) {
    var v = res && String(res.result);
    return v === "success" || v === "0" || v === "set_devicemode successfully!" || v === "OK" || (v && v.indexOf("OK") >= 0);
  }

  function decode64(value) {
    if (!value) return "";
    try { return decodeURIComponent(Array.prototype.map.call(atob(value), function(c){return "%"+("00"+c.charCodeAt(0).toString(16)).slice(-2);}).join("")); }
    catch (_) { try { return atob(value); } catch (e) { return value; } }
  }

  function encode64(value) {
    try { return btoa(unescape(encodeURIComponent(value))); }
    catch (_) { return btoa(value); }
  }

  function toUcs2Hex(value) {
    var out = "";
    for (var i = 0; i < value.length; i++) out += value.charCodeAt(i).toString(16).padStart(4, "0");
    return out.toUpperCase();
  }

  function smsEncoding(value) {
    var gsm = /^[\x0A\x0C\x0D\x20-\x7E\u00A1\u00A3-\u00A5\u00A7\u00BF\u00C4-\u00C9\u00D1\u00D6\u00D8\u00DC\u00DF-\u00E9\u00EC\u00F1\u00F2\u00F6\u00F8\u00F9\u00FC\u0393\u0394\u0398\u039B\u039E\u03A0\u03A3\u03A6\u03A8\u03A9\u20AC]*$/;
    return gsm.test(value) ? "GSM7_default" : "UNICODE";
  }

  function smsTime(date) {
    var d = date || new Date();
    return [d.getFullYear() % 100, d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()]
      .map(function(v){return String(v).padStart(2,"0");}).concat(String(-d.getTimezoneOffset()/60)).join(";");
  }

  function formatSmsDate(value) {
    if (!value) return "—";
    if (String(value).indexOf(";") < 0) return String(value);
    var p = String(value).split(";").map(Number);
    if (p.length < 6 || p.some(function(v){return !isFinite(v);})) return String(value).replace(/;/g, "-");
    var d = new Date(2000 + p[0], p[1] - 1, p[2], p[3], p[4], p[5]);
    if (isFinite(p[6])) d.setMinutes(d.getMinutes() - p[6]);
    return d.getFullYear() + "/" + String(d.getMonth()+1).padStart(2,"0") + "/" + String(d.getDate()).padStart(2,"0") + " " + String(d.getHours()).padStart(2,"0") + ":" + String(d.getMinutes()).padStart(2,"0");
  }

  function formatBytes(value, digits) {
    var n = Number(value);
    if (!isFinite(n) || n < 0) return "—";
    if (n === 0) return "0 B";
    var units = ["B","KB","MB","GB","TB"];
    var i = Math.min(Math.floor(Math.log(n) / Math.log(1024)), units.length - 1);
    return (n / Math.pow(1024, i)).toFixed(digits == null ? (i > 1 ? 2 : 1) : digits) + " " + units[i];
  }

  function formatSpeed(value) { return formatBytes(Number(value) || 0, 1) + "/s"; }
  function formatSignal(value, unit) {
    if (value == null || value === "") return "—";
    var n=Number(value);
    if (!isFinite(n)) return String(value) + (unit ? " " + unit : "");
    if (n === 255) return "未知";
    if (n > 0) n=-n;
    return n + (unit ? " " + unit : "");
  }
  function formatRsrq(value) {
    if (value == null || value === "") return "—";
    var n=Number(value);
    if (!isFinite(n)) return String(value) + " dB";
    if (n === 255) return "未知";
    // HAIER_3ES3C C19P002 only: this firmware exposes the 3GPP +CESQ
    // RSRQ index (0–34), not a positive dB magnitude.
    if (n === 0) return "< −19.5 dB";
    if (n >= 1 && n <= 33) return (-20 + n * 0.5).toFixed(1) + " dB";
    if (n === 34) return "≥ −3.0 dB";
    return n + " dB";
  }
  function normalizeMac(value) { return String(value||"").trim().toLowerCase(); }
  function clientMac(client) { return client.mac_addr||client.mac||client.macaddr||""; }
  function clientIp(client, runtime) {
    var direct=client.ip_addr||client.ip||client.ipaddr||client.ip_address;
    if(direct)return direct;
    var mac=normalizeMac(clientMac(client)),arp=(runtime&&Array.isArray(runtime.arp))?runtime.arp:[];
    for(var i=0;i<arp.length;i++)if(normalizeMac(arp[i].mac)===mac)return arp[i].ip||"—";
    return "—";
  }
  function formatDuration(value) {
    var sec = Math.max(0, Number(value) || 0);
    var d = Math.floor(sec/86400), h = Math.floor(sec%86400/3600), m = Math.floor(sec%3600/60);
    return (d ? d + "天 " : "") + String(h).padStart(2,"0") + ":" + String(m).padStart(2,"0");
  }

  function formObject(form) {
    var out = {};
    new FormData(form).forEach(function(v,k){ out[k] = v; });
    qa("input[type=checkbox]", form).forEach(function(el){ if (!el.name) return; out[el.name] = el.checked ? (el.dataset.on || "1") : (el.dataset.off || "0"); });
    return out;
  }

  function timeoutFetch(url, options, timeout) {
    var controller = window.AbortController ? new AbortController() : null;
    var timer = controller ? setTimeout(function(){ controller.abort(); }, timeout || 10000) : null;
    options = options || {};
    if (controller) options.signal = controller.signal;
    return fetch(url, options).then(function(res){
      if (timer) clearTimeout(timer);
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.text();
    }).then(function(text){
      try { return JSON.parse(text); }
      catch (_) { throw new Error("设备返回了无效数据"); }
    }).catch(function(err){
      if (timer) clearTimeout(timer);
      if (err && err.name === "AbortError") throw new Error("请求超时，请检查设备连接");
      throw err;
    });
  }

  var api = {
    get: function (commands, extra, multi) {
      var params = new URLSearchParams();
      params.set("isTest", "false");
      params.set("cmd", Array.isArray(commands) ? commands.join(",") : commands);
      if (multi !== false && (Array.isArray(commands) ? commands.length > 1 : String(commands).indexOf(",") >= 0)) params.set("multi_data", "1");
      params.set("hide", "Young");
      params.set("_", Date.now());
      Object.keys(extra || {}).forEach(function(k){ params.set(k, extra[k]); });
      return timeoutFetch(GET_URL + "?" + params.toString(), {method:"GET", headers:{"Accept":"application/json, text/javascript, */*; q=0.01"}}, 10000);
    },
    set: function (payload) {
      var body = new URLSearchParams();
      body.set("isTest", "false");
      Object.keys(payload || {}).forEach(function(k){ if (payload[k] != null) body.set(k, payload[k]); });
      return timeoutFetch(SET_URL, {method:"POST", headers:{"Content-Type":"application/x-www-form-urlencoded; charset=UTF-8","Accept":"application/json, text/javascript, */*; q=0.01"}, body:body.toString()}, 15000);
    },
    login: function(password){ return this.set({goformId:"LOGIN",password:encode64(password)}); },
    logout: function(){ return this.set({goformId:"LOGOUT"}); }
  };

  function toast(message, type, duration) {
    type = type || "info";
    var node = document.createElement("div");
    node.className = "toast " + type;
    node.innerHTML = icon(type === "success" ? "check" : type === "error" || type === "warning" ? "warning" : "info", 17) + '<div>' + esc(message) + '</div>';
    toastRoot.appendChild(node);
    setTimeout(function(){ node.classList.add("out"); setTimeout(function(){ node.remove(); }, 260); }, duration || 3200);
  }

  function busy(show, label) {
    state.busy += show ? 1 : -1;
    state.busy = Math.max(0, state.busy);
    var old = document.getElementById("busy-overlay");
    if (state.busy && !old) {
      var node = document.createElement("div");
      node.id = "busy-overlay";
      node.className = "busy";
      node.innerHTML = '<div class="busy-box"><span class="spinner"></span><span>' + esc(label || "正在与设备通信…") + '</span></div>';
      document.body.appendChild(node);
    } else if (!state.busy && old) old.remove();
  }

  function modal(title, body, options) {
    options = options || {};
    return new Promise(function(resolve){
      var resolved = false;
      modalRoot.innerHTML = '<div class="modal-backdrop" data-modal-backdrop><section class="modal' + (options.wide ? " wide" : "") + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
        '<header class="modal-head"><h3 id="modal-title">' + esc(title) + '</h3><button class="icon-btn" type="button" data-modal-cancel aria-label="关闭">' + icon("close",16) + '</button></header>' +
        '<div class="modal-body">' + body + '</div>' +
        (options.actions === false ? "" : '<footer class="modal-actions"><button class="btn btn-muted" type="button" data-modal-cancel>' + esc(options.cancelText || "取消") + '</button><button class="btn ' + esc(options.danger ? "btn-danger" : "btn-primary") + '" type="button" data-modal-ok>' + esc(options.okText || "确定") + '</button></footer>') + '</section></div>';
      function done(v){ if(resolved)return; resolved=true; modalRoot.innerHTML=""; document.removeEventListener("keydown",key); resolve(v); }
      function key(e){ if(e.key==="Escape")done(false); if(e.key==="Enter"&&options.actions!==false)done(true); }
      document.addEventListener("keydown", key);
      qa("[data-modal-cancel]", modalRoot).forEach(function(el){el.addEventListener("click",function(){done(false);});});
      var yes = q("[data-modal-ok]", modalRoot); if(yes) yes.addEventListener("click",function(){done(true);});
      var bg = q("[data-modal-backdrop]", modalRoot); if(bg) bg.addEventListener("click",function(e){if(e.target===bg)done(false);});
      if(options.actions===false) resolve = function(){};
    });
  }

  function confirmAction(title, text, danger, okText) {
    return modal(title, '<div class="callout ' + (danger ? "danger" : "warning") + '">' + icon("warning",18) + '<div>' + esc(text) + '</div></div>', {danger:!!danger,okText:okText||"继续"});
  }

  function pageHead(title, subtitle, actions) {
    var group=(ROUTES[state.route]&&ROUTES[state.route][1])||subtitle||"";
    return '<div class="view-head"><div class="view-title"><p data-group="' + attr(group) + '"></p><h1>' + esc(title) + '</h1></div><div class="view-actions">' + (actions || "") + '</div></div>';
  }

  function skeletonPage() {
    return '<div class="view-head"><div class="view-title"><div class="skeleton" style="height:14px;width:130px"></div></div></div>' +
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><div class="skeleton" style="height:16px;width:120px"></div></div><div class="card-body cbi-section-node"><div class="skeleton line"></div><div class="skeleton line"></div><div class="skeleton line short"></div><div class="skeleton line"></div></div></section>';
  }

  function navMarkup() {
    return NAV.map(function(group){
      var open=state.openGroups[group.id]!==false;
      return '<div class="nav-section '+(open?'open':'')+'" data-nav-group="'+attr(group.id)+'"><button type="button" class="nav-section-toggle" data-action="toggle-group" data-group="'+attr(group.id)+'" aria-expanded="'+(open?'true':'false')+'">'+icon(group.icon,17)+'<span>'+esc(group.label)+'</span></button><ul class="nav-submenu">'+group.items.map(function(item){
        return '<li><button type="button" class="nav-item" data-route="'+item[0]+'"><span>'+esc(item[1])+'</span></button></li>';
      }).join("")+'</ul></div>';
    }).join("");
  }

  function renderLogin(message) {
    stopPolling();
    state.authenticated = false;
    app.innerHTML = '<main class="login-screen"><section class="login-wrap"><div class="login-panel">' +
      '<div class="login-brand"><img src="assets/argon.png" alt=""><span>Argon</span></div>' +
      '<h2>登录</h2><p class="hint">WIFIAdmin</p>' +
      (message ? '<div class="callout warning" style="margin-bottom:18px">' + icon("warning",16) + '<div>' + esc(message) + '</div></div>' : "") +
      '<form class="login-form" data-form="login"><div class="field"><label for="login-user">用户名</label><input class="input" id="login-user" value="admin" disabled autocomplete="username"></div>' +
      '<div class="field"><label for="login-password">密码</label><div class="input-wrap"><input class="input" id="login-password" name="password" type="password" required autofocus autocomplete="current-password" placeholder="请输入密码"><button class="input-icon" type="button" data-action="toggle-password" aria-label="显示或隐藏密码">' + icon("eye",16) + '</button></div></div>' +
      '<button class="btn btn-primary" type="submit">登录</button></form><p class="login-foot">LuCI · Argon<br>WIFIAdmin ' + esc(APP_VERSION) + '</p></div></section></main>';
    bindCommonEvents();
  }

  function renderShell() {
    state.authenticated = true;
    var dark=document.documentElement.classList.contains("dark");
    app.innerHTML = '<div class="shell" id="shell"><div class="nav-shade" data-action="close-nav"></div>' +
      '<aside class="sidebar"><div class="sidebar-head"><div class="brand"><img class="brand-logo" src="assets/argon.png" alt=""><span>Argon<small class="brand-sub">WIFIADMIN</small></span></div></div>' +
      '<nav class="nav-scroll" aria-label="主菜单">' + navMarkup() + '</nav><div class="sidebar-foot"><span>LuCI · Argon</span><span>v' + APP_VERSION + '</span></div></aside>' +
      '<div class="main-shell"><header class="topbar"><div class="top-left"><button class="icon-btn mobile-menu" type="button" data-action="toggle-nav" aria-label="菜单">' + icon("menu",18) + '</button><div class="crumb-main" id="crumb-main">概览</div></div>' +
      '<div class="top-right"><span class="host-name" id="top-hostname">WIFIAdmin</span><button class="top-link" type="button" data-action="theme" aria-label="切换主题">' + icon(dark ? "sun" : "moon",16) + '<span>'+(dark?'亮色':'暗色')+'</span></button>' +
      '<button class="top-link" type="button" data-action="logout">' + icon("logout",16) + '<span>登出</span></button></div></header>' +
      '<main class="content" id="view"></main></div></div>';
    bindCommonEvents();
    window.addEventListener("hashchange", onHashChange);
    onHashChange();
    startPolling();
  }

  function bindCommonEvents() {
    app.onclick = handleClick;
    app.onsubmit = handleSubmit;
    app.onchange = handleChange;
    app.oninput = handleInput;
  }

  function routeFromHash() {
    var raw = (location.hash || "#/home").replace(/^#\/?/, "").replace(/\//g, "-");
    var aliases = {"wifi-adv":"wifi","wifi-band":"wifi","cell-apn":"apn","cell-band":"band","net":"network","sys":"system"};
    raw = aliases[raw] || raw;
    return ROUTES[raw] ? raw : "home";
  }

  function go(route) {
    if (!ROUTES[route]) route = "home";
    if (routeFromHash() === route) renderRoute(route);
    else location.hash = "#/" + route;
  }

  function onHashChange() { if (state.authenticated) renderRoute(routeFromHash()); }

  function setActiveRoute(route) {
    qa("[data-route]", app).forEach(function(el){el.classList.toggle("active", el.dataset.route === route);});
    var meta = ROUTES[route];
    var main = q("#crumb-main");
    if (main) main.textContent = meta[0];
    var parent=NAV.find(function(group){return group.items.some(function(item){return item[0]===route;});});
    if(parent){
      state.openGroups[parent.id]=true;
      qa("[data-nav-group]",app).forEach(function(groupEl){
        var active=groupEl.dataset.navGroup===parent.id;
        groupEl.classList.toggle("active-group",active);
        if(active)groupEl.classList.add("open");
        var toggle=q(".nav-section-toggle",groupEl);if(toggle)toggle.setAttribute("aria-expanded",groupEl.classList.contains("open")?"true":"false");
      });
    }
    document.title = meta[0] + " · Argon";
    var shell = q("#shell"); if (shell) shell.classList.remove("nav-open");
  }

  function decorateForms(root) {
    qa("section.card",root).forEach(function(el){el.classList.add("cbi-section");});
    qa(".card-header",root).forEach(function(el){el.classList.add("cbi-section-header");});
    qa(".card-body",root).forEach(function(el){el.classList.add("cbi-section-node");});
    qa("form[data-form]",root).forEach(function(form){
      qa(".field",form).forEach(function(field){
        field.classList.add("cbi-value");
        var label=field.firstElementChild;if(label&&label.tagName==="LABEL")label.classList.add("cbi-value-title");
      });
      var actions=q(".form-actions",form);
      if(actions&&!q('[type="reset"]',actions)&&form.dataset.form!=="at"){
        var reset=document.createElement("button");reset.type="reset";reset.className="btn btn-reset";reset.textContent="复位";actions.insertBefore(reset,actions.firstChild);
      }
      var submit=q('[type="submit"]',form), apply=["wifi-basic","wifi-performance","wifi-radio","sim-switch","apn-apply","band-list","band-mask","cell-lock","dhcp","dns","data-limit","data-calibrate","time","quick-boot","imei"];
      if(submit&&apply.indexOf(form.dataset.form)>=0)submit.textContent="保存并应用";
      if(submit&&["password","apn-add"].indexOf(form.dataset.form)>=0)submit.textContent="保存";
    });
  }

  function renderRoute(route) {
    state.route = route;
    var token = ++state.routeToken;
    setActiveRoute(route);
    var view = q("#view");
    if (!view) return;
    view.innerHTML = skeletonPage();
    var loader = {
      home: loadHome, sms: loadSms, clients: loadClients, wifi: loadWifi,
      cellular: loadCellular, apn: loadApn, band: loadBand, network: loadNetwork,
      data: loadData, system: loadSystem, diagnostics: loadDiagnostics
    }[route];
    Promise.resolve().then(loader).then(function(html){
      if (state.routeToken === token && state.route === route) { view.innerHTML = html; decorateForms(view); }
    }).catch(function(err){
      if (state.routeToken !== token) return;
      view.innerHTML = pageHead(ROUTES[route][0], ROUTES[route][1]) + '<div class="card"><div class="empty">' + icon("warning",38) + '<div><strong>读取失败</strong><span>' + esc(err.message || "无法读取设备数据") + '</span><br><button class="btn btn-primary" style="margin-top:16px" data-action="refresh">重试</button></div></div></div>';
    });
  }

  function updateTopStatus(data) {
    data = data || {};
    state.lastStatus = Object.assign({}, state.lastStatus, data);
    var provider = q("#top-provider"), dot = q("#top-status-dot"), bars = qa("#top-signal i");
    var connected = data.ppp_status === "ppp_connected" || data.loginfo === "ok" && state.lastStatus.ppp_status === "ppp_connected";
    if (provider) provider.textContent = data.network_provider || state.lastStatus.network_provider || (connected ? "已连接" : "未连接");
    if (dot) { dot.className = "status-dot " + (connected ? "online" : "warn"); }
    var level = clamp(data.signalbar != null ? data.signalbar : state.lastStatus.signalbar, 0, 4);
    bars.forEach(function(el,i){el.classList.toggle("on", i < level);});
    var host=q("#top-hostname");if(host)host.textContent=state.runtime.hostname||data.rootdev_friendlyname||data.product_model||"WIFIAdmin";
  }

  function fetchRuntimeStatus() {
    return timeoutFetch("/runtime/status.json?_="+Date.now(),{method:"GET",cache:"no-store",headers:{"Accept":"application/json"}},2500).then(function(data){
      state.runtime=data||{};
      var host=q("#top-hostname");if(host)host.textContent=state.runtime.hostname||"WIFIAdmin";
      return state.runtime;
    }).catch(function(){return state.runtime||{};});
  }

  function refreshStatus(silent) {
    fetchRuntimeStatus();
    return api.get(["loginfo","network_provider","network_type","sub_network_type","signalbar","lte_rsrp","ppp_status","realtime_tx_thrpt","realtime_rx_thrpt","wifi_cur_state","sta_count","m_sta_count","sms_unread_num"]).then(function(data){
      if (data.loginfo && data.loginfo !== "ok") { renderLogin("登录状态已失效，请重新登录"); return; }
      updateTopStatus(data);
      state.history.push({tx:Number(data.realtime_tx_thrpt)||0,rx:Number(data.realtime_rx_thrpt)||0,t:Date.now()});
      if (state.history.length > 24) state.history.shift();
      updateLiveNodes(data);
      return data;
    }).catch(function(err){ if(!silent) toast(err.message,"error"); });
  }

  function updateLiveNodes(data) {
    Object.keys(data || {}).forEach(function(k){ qa('[data-live="'+k+'"]', app).forEach(function(el){
      var fmt=el.dataset.format; var v=data[k];
      el.textContent = fmt === "speed" ? formatSpeed(v) : fmt === "bytes" ? formatBytes(v) : (v || "—");
    }); });
    var graph=q("#traffic-graph",app);if(graph)graph.innerHTML=trafficGraph(state.history);
  }

  function startPolling() {
    stopPolling();
    refreshStatus(true);
    state.poller = setInterval(function(){ if (!document.hidden && state.authenticated) refreshStatus(true); }, 5000);
  }
  function stopPolling() { if (state.poller) clearInterval(state.poller); state.poller = null; }

  function detailRows(rows) {
    return '<div class="detail-list">' + rows.map(function(row){
      return '<div class="detail-row"><span>' + esc(row[0]) + '</span><strong' + (row[2] ? ' class="'+esc(row[2])+'"' : '') + '>' + (row[3] ? row[1] : esc(row[1] || "—")) + '</strong></div>';
    }).join("") + '</div>';
  }

  function emptyState(title, text, iconName) {
    return '<div class="empty">' + icon(iconName || "device",40) + '<div><strong>' + esc(title) + '</strong><span>' + esc(text) + '</span></div></div>';
  }

  function trafficGraph(history) {
    var samples=(history||[]).slice(-24);if(!samples.length)samples=[{rx:0,tx:0},{rx:0,tx:0}];if(samples.length===1)samples.unshift({rx:samples[0].rx,tx:samples[0].tx});
    var peak=Math.max.apply(Math,samples.reduce(function(a,x){return a.concat([Number(x.rx)||0,Number(x.tx)||0]);},[1]));
    var scale=1,unit="B/s";if(peak>=1024*1024){scale=1024*1024;unit="MB/s";}else if(peak>=1024){scale=1024;unit="KB/s";}
    var max=Math.max(1,peak/scale),step=Math.pow(10,Math.floor(Math.log(max)/Math.LN10));max=Math.ceil(max/step)*step;
    var w=760,h=210,left=54,right=14,top=12,bottom=30,gw=w-left-right,gh=h-top-bottom;
    function point(v,i){var x=left+gw*i/Math.max(1,samples.length-1),y=top+gh-(Math.min(max,(Number(v)||0)/scale)/max)*gh;return [x,y];}
    function pathFor(key){return samples.map(function(s,i){var p=point(s[key],i);return (i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1);}).join(" ");}
    var grid="";for(var i=0;i<=4;i++){var y=top+gh*i/4,val=max*(4-i)/4;grid+='<line class="traffic-grid" x1="'+left+'" y1="'+y.toFixed(1)+'" x2="'+(w-right)+'" y2="'+y.toFixed(1)+'"></line><text class="traffic-axis" x="'+(left-8)+'" y="'+(y+4).toFixed(1)+'" text-anchor="end">'+(val>=10?val.toFixed(0):val.toFixed(1))+'</text>';}
    return '<div class="traffic-legend"><span><i></i>下载</span><span class="tx"><i></i>上传</span><span>'+unit+'</span></div><svg class="traffic-graph" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" role="img" aria-label="实时流量图">'+grid+'<text class="traffic-axis" x="'+left+'" y="'+(h-7)+'">过去 '+Math.max(5,(samples.length-1)*5)+' 秒</text><text class="traffic-axis" x="'+(w-right)+'" y="'+(h-7)+'" text-anchor="end">现在</text><path class="traffic-rx" d="'+pathFor("rx")+'"></path><path class="traffic-tx" d="'+pathFor("tx")+'"></path></svg>';
  }

  async function loadHome() {
    var cmd=["loginfo","rootdev_friendlyname","rootdev_modelname","product_model","zcgmm","cr_version","hw_version","network_provider","network_type","sub_network_type","lte_band","detail_cell_pci","detail_cell_id","lte_rsrp","detail_cell_rsrq","detail_cell_sinr","ppp_status","wan_ipaddr","realtime_time","realtime_tx_bytes","realtime_rx_bytes","realtime_tx_thrpt","realtime_rx_thrpt","lan_ipaddr","sntp_year","sntp_month","sntp_day","sntp_hour","sntp_minute","sntp_second"];
    var out=await Promise.allSettled([api.get(cmd),api.get("station_list",{},false),api.get("lan_station_list",{},false),fetchRuntimeStatus(),api.get("GET_RESIDE_BAND",{},false)]);
    if(out[0].status!=="fulfilled")throw out[0].reason;
    var d=out[0].value||{},rt=out[3].status==="fulfilled"?out[3].value||{}:state.runtime||{};
    var wifi=out[1].status==="fulfilled"?(out[1].value.station_list||[]):[],lan=out[2].status==="fulfilled"?(out[2].value.lan_station_list||[]):[];
    if(!Array.isArray(wifi))wifi=[];if(!Array.isArray(lan))lan=[];
    var clients=[],seen={};wifi.concat(lan).forEach(function(x){if(!x)return;var key=clientMac(x)||clientIp(x,rt)||JSON.stringify(x);if(seen[key])return;seen[key]=1;clients.push(x);});
    state.cache.home=d;state.cache.clients=clients;updateTopStatus(d);
    if(!state.history.length)state.history.push({tx:Number(d.realtime_tx_thrpt)||0,rx:Number(d.realtime_rx_thrpt)||0,t:Date.now()});
    var model=d.product_model||d.zcgmm||d.rootdev_modelname||rt.model||"—";
    var localTime=rt.local_time||[d.sntp_year,d.sntp_month,d.sntp_day].join("-")+" "+[d.sntp_hour,d.sntp_minute,d.sntp_second].join(":");
    var load=(rt.load_1!=null)?[rt.load_1,rt.load_5,rt.load_15].join(" / ")+(rt.load_tasks?" · "+rt.load_tasks+" 任务":""):"不可用";
    var cpu=rt.cpu_percent!=null?Number(rt.cpu_percent).toFixed(1)+" %":"不可用";
    var resideBand=out[4].status==="fulfilled"?(out[4].value.result||""):"";
    var memory="不可用";if(Number(rt.mem_total_kb)>0){var available=Number(rt.mem_available_kb||rt.mem_free_kb)||0;memory=formatBytes((Number(rt.mem_total_kb)-available)*1024)+" / "+formatBytes(Number(rt.mem_total_kb)*1024);}
    var clientRows=clients.map(function(x){var lease=x.lease_time||x.lease_remaining||x.expire_time||"—";return '<tr><td data-label="主机名">'+esc(x.hostname||x.host_name||x.name||"未知")+'</td><td data-label="IPv4 地址" class="mono">'+esc(clientIp(x,rt))+'</td><td data-label="MAC 地址" class="mono">'+esc(clientMac(x)||"—")+'</td><td data-label="剩余租期">'+esc(lease)+'</td></tr>';}).join("");
    if(!clientRows)clientRows='<tr><td colspan="4">当前没有 DHCP 客户端</td></tr>';
    return pageHead("概览","",'<button class="btn btn-ghost" data-action="refresh">'+icon("refresh",14)+'刷新</button>')+
      '<div class="overview-stack">'+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>系统</h2><span class="card-note">/proc · nv</span></div><div class="card-body cbi-section-node">'+detailRows([["主机名",rt.hostname||d.rootdev_friendlyname||"WIFIAdmin","mono"],["型号",model],["固件版本",d.cr_version||rt.firmware,"mono"],["内核版本",rt.kernel||"不可用","mono"],["本地时间",localTime,"mono"],["运行时间",rt.uptime_seconds!=null?formatDuration(rt.uptime_seconds):"不可用"],["CPU 使用率",cpu,"mono"],["平均负载（内核原始值）",load,"mono"],["内存",memory]])+'</div></section>'+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>蜂窝网络</h2><span class="card-note">GoAhead · AT</span></div><div class="card-body cbi-section-node">'+detailRows([["运营商",d.network_provider],["制式",String(d.sub_network_type||d.network_type||"—").replace(/_/g," ")],["频段",resideBand||d.lte_band||"—"],["PCI",d.detail_cell_pci,"mono"],["小区 ID",d.detail_cell_id,"mono"],["RSRP",formatSignal(d.lte_rsrp||d.rssi,"dBm"),"mono"],["RSRQ",formatRsrq(d.detail_cell_rsrq),"mono"],["SINR",(d.detail_cell_sinr||"—")+" dB","mono"],["WAN IPv4",d.wan_ipaddr,"mono"],["连接时间",formatDuration(d.realtime_time)]])+'</div></section>'+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>网络</h2><span class="card-note">GoAhead · ARP</span></div><div class="card-body cbi-section-node compact"><table class="raw-table"><tbody><tr><th>LAN IPv4</th><td class="mono">'+esc(d.lan_ipaddr||"—")+'</td></tr></tbody></table><div class="table-wrap"><table class="table responsive"><thead><tr><th>主机名</th><th>IPv4 地址</th><th>MAC 地址</th><th>剩余租期</th></tr></thead><tbody>'+clientRows+'</tbody></table></div></div></section>'+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>实时流量</h2><span class="card-note">5 秒采样</span></div><div class="traffic-wrap" id="traffic-graph">'+trafficGraph(state.history)+'</div><div class="table-wrap traffic-table-wrap"><table class="traffic-table"><thead><tr><th>方向</th><th>当前速率</th><th>累计流量</th></tr></thead><tbody><tr><th><i class="traffic-key rx"></i>下载</th><td class="mono" data-live="realtime_rx_thrpt" data-format="speed">'+esc(formatSpeed(d.realtime_rx_thrpt))+'</td><td class="mono">'+esc(formatBytes(d.realtime_rx_bytes))+'</td></tr><tr><th><i class="traffic-key tx"></i>上传</th><td class="mono" data-live="realtime_tx_thrpt" data-format="speed">'+esc(formatSpeed(d.realtime_tx_thrpt))+'</td><td class="mono">'+esc(formatBytes(d.realtime_tx_bytes))+'</td></tr></tbody></table></div></section>'+
      '</div>';
  }

  async function loadSms() {
    var results = await Promise.all([
      api.get("sms_capacity_info",{},false),
      api.get("sms_data_total",{page:"0",data_per_page:"500",mem_store:"1",tags:"10",order_by:"order by id desc"},false)
    ]);
    var cap=results[0]||{}, messages=Array.isArray(results[1].messages)?results[1].messages:[];
    messages=messages.filter(function(m){return m && m.number!=="Config";});
    state.cache.sms={capacity:cap,messages:messages};
    var used=(Number(cap.sms_nv_draftbox_total)||0)+(Number(cap.sms_nv_rev_total)||0)+(Number(cap.sms_nv_send_total)||0);
    var total=Number(cap.sms_nv_total)||20;
    var list=messages.length?messages.map(function(m){
      var unread=String(m.tag)==="1";
      return '<article class="sms-item" data-action="sms-open" data-id="'+attr(m.id)+'"><span class="sms-avatar '+(unread?"unread":"")+'">'+esc(String(m.number||"?").slice(-2))+'</span><div class="sms-main"><div class="sms-top"><strong>'+esc(m.number||"未知号码")+'</strong>'+smsTag(m.tag)+'</div><p>'+esc(m.content||"（空消息）")+'</p></div><time class="sms-date">'+esc(formatSmsDate(m.date))+'</time></article>';
    }).join(""):emptyState("暂无短信","收到或保存的短信会显示在这里","sms");
    return pageHead("短信","",'<button class="btn btn-ghost" data-action="refresh">'+icon("refresh",14)+'刷新</button>')+
      '<div class="grid sms-layout"><section class="card"><div class="card-header"><div><h2>短信列表</h2><span class="card-note">设备存储 '+used+' / '+total+'</span></div><span class="badge '+(used>=total?"red":"green")+'">'+messages.length+' 条</span></div><div class="card-body compact" style="max-height:610px;overflow:auto">'+list+'</div></section>'+
      '<section class="card"><div class="card-header"><h2>编写短信</h2><span class="badge">UCS2 / GSM7</span></div><div class="card-body"><form data-form="sms-compose"><div class="form-grid one"><div class="field"><label>收件号码</label><input class="input" name="number" autocomplete="tel" required minlength="4" maxlength="32" placeholder="输入手机号码"></div><div class="field"><label>短信内容 <small data-sms-count>0 字</small></label><textarea class="textarea" name="content" required maxlength="670" placeholder="输入短信内容…"></textarea><div class="compose-count">长短信将由设备自动拆分</div></div></div><div class="form-actions"><button type="button" class="btn btn-muted" data-action="sms-draft">保存草稿</button><button type="submit" class="btn btn-primary">'+icon("send",14)+'发送短信</button></div></form></div></section></div>';
  }

  function smsTag(tag) {
    var map={"0":["已读","gray"],"1":["未读","red"],"2":["已发送","green"],"3":["发送失败","orange"],"4":["草稿","gray"]};
    var t=map[String(tag)]||["短信","gray"];
    return '<span class="badge '+t[1]+'">'+t[0]+'</span>';
  }

  async function loadClients() {
    var out=await Promise.allSettled([api.get("station_list",{},false),api.get("lan_station_list",{},false),fetchRuntimeStatus()]);
    var wifi=out[0].status==="fulfilled"?(out[0].value.station_list||[]):[];
    var lan=out[1].status==="fulfilled"?(out[1].value.lan_station_list||[]):[];
    if(!Array.isArray(wifi))wifi=[];if(!Array.isArray(lan))lan=[];
    var rt=out[2].status==="fulfilled"?(out[2].value||{}):(state.runtime||{}),all=[],seen={};
    wifi.concat(lan).forEach(function(x){
      if(!x)return;
      var key=clientMac(x)||clientIp(x,rt)||JSON.stringify(x);
      if(seen[key])return;seen[key]=1;all.push(x);
    });
    state.cache.clients=all;
    var rows=all.map(function(x){
      var type=x.dev_type||x.ip_type||((wifi.indexOf(x)>=0)?"无线":"LAN");
      return '<tr><td data-label="主机名">'+esc(x.hostname||x.host_name||x.name||"未知")+'</td><td data-label="IPv4 地址" class="mono">'+esc(clientIp(x,rt))+'</td><td data-label="MAC 地址" class="mono">'+esc(clientMac(x)||"—")+'</td><td data-label="接口">'+esc(type)+'</td><td data-label="连接时间">'+esc(x.duration||x.connect_time||x.lease_time||"—")+'</td></tr>';
    }).join("");
    if(!rows)rows='<tr><td colspan="5">当前没有活动客户端</td></tr>';
    return pageHead("客户端","",'<button class="btn btn-ghost" data-action="refresh">'+icon("refresh",14)+'刷新</button>')+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>活动客户端</h2><span class="card-note">无线 '+wifi.length+' · LAN '+lan.length+' · 共 '+all.length+'</span></div><div class="card-body cbi-section-node compact"><div class="table-wrap"><table class="table responsive"><thead><tr><th>主机名</th><th>IPv4 地址</th><th>MAC 地址</th><th>接口</th><th>连接时间</th></tr></thead><tbody>'+rows+'</tbody></table></div></div></section>';
  }

  async function loadWifi() {
    var d=await api.get(["wifi_cur_state","SSID1","AuthMode","WPAPSK1_encode","HideSSID","MAX_Access_num","NoForwarding","show_qrcode_flag","show_ssid_on_lcd","m_ssid_enable","m_SSID","m_AuthMode","m_WPAPSK1_encode","m_HideSSID","m_MAX_Access_num","wifi_coverage","Sleep_interval","wifi_band","Channel","CountryCode","WirelessMode","wifi_11n_cap","wifi_sta_connection"]);
    state.cache.wifi=d;
    var pass=decode64(d.WPAPSK1_encode||"");
    var security=d.AuthMode||"WPA2PSK";
    var securityOpts=[["OPEN","开放网络"],["WPA2PSK","WPA2-PSK"],["WPAPSKWPA2PSK","WPA/WPA2 混合"],["WPA3Personal","WPA3 Personal"],["WPA2WPA3","WPA2/WPA3 混合"]];
    var channels='<option value="0">自动</option>'; for(var i=1;i<=13;i++)channels+='<option value="'+i+'"'+selected(d.Channel,i)+'>'+i+'</option>';
    return pageHead("无线","",'<label class="switch"><input type="checkbox" data-action="toggle-wifi"'+checkedAttr(d.wifi_cur_state)+'><span class="switch-track"></span><span class="switch-text">无线开关</span></label>')+
      '<div class="grid cols-3"><section class="card span-2"><div class="card-header"><h2>主 Wi-Fi 网络</h2><span class="badge '+(checked(d.wifi_cur_state)?"green":"gray")+'">'+(checked(d.wifi_cur_state)?"已启用":"已关闭")+'</span></div><div class="card-body"><form data-form="wifi-basic"><div class="form-grid"><div class="field"><label>网络名称（SSID）</label><input class="input" name="ssid" required maxlength="32" value="'+attr(d.SSID1)+'"></div><div class="field"><label>最大接入数</label><select class="select" name="MAX_Access_num">'+[1,2,3,4,5,6,7,8,9,10].map(function(n){return '<option value="'+n+'"'+selected(d.MAX_Access_num,n)+'>'+n+' 台</option>';}).join("")+'</select></div><div class="field"><label>安全模式</label><select class="select" name="security_mode" data-action="wifi-security">'+securityOpts.map(function(x){return '<option value="'+x[0]+'"'+selected(security,x[0])+'>'+x[1]+'</option>';}).join("")+'</select></div><div class="field" data-wifi-password><label>无线密码 <small>8–63 个字符</small></label><div class="input-wrap"><input class="input" type="password" name="passphrase" minlength="8" maxlength="63" value="'+attr(pass)+'"><button class="input-icon" type="button" data-action="toggle-password">'+icon("eye",16)+'</button></div></div><div class="field"><label>广播网络名称</label><label class="switch"><input type="checkbox" name="broadcast" data-on="1" data-off="0"'+checkedAttr(d.HideSSID==="0")+'><span class="switch-track"></span><span class="switch-text">允许设备发现</span></label></div><div class="field"><label>终端隔离</label><label class="switch"><input type="checkbox" name="NoForwarding"'+checkedAttr(d.NoForwarding)+'><span class="switch-track"></span><span class="switch-text">阻止客户端互访</span></label></div><div class="field"><label>屏幕显示 SSID</label><label class="switch"><input type="checkbox" name="show_ssid_on_lcd"'+checkedAttr(d.show_ssid_on_lcd==="yes")+'><span class="switch-track"></span><span class="switch-text">设备屏幕显示</span></label></div><div class="field"><label>显示二维码</label><label class="switch"><input type="checkbox" name="show_qrcode_flag"'+checkedAttr(d.show_qrcode_flag)+'><span class="switch-track"></span><span class="switch-text">允许扫码连接</span></label></div></div><div class="form-actions"><button class="btn btn-primary" type="submit">保存无线设置</button></div></form></div></section>'+
      '<section class="card"><div class="card-header"><h2>当前状态</h2></div><div class="card-body">'+detailRows([["无线状态",checked(d.wifi_cur_state)?"开启":"关闭"],["工作频段",d.wifi_band==="b"?"2.4 GHz":d.wifi_band],["当前信道",d.Channel==="0"?"自动":d.Channel],["国家 / 地区",d.CountryCode],["连接客户端",d.wifi_sta_connection||"0"],["访客网络",checked(d.m_ssid_enable)?"已开启":"未开启"]])+'<div class="callout" style="margin-top:16px">'+icon("info",16)+'<div>保存主网络名称或密码后，已连接的无线终端需要重新连接。</div></div></div></section></div>'+
      '<div class="grid cols-2" style="margin-top:18px"><section class="card"><div class="card-header"><h2>无线性能</h2><span class="card-note">覆盖范围与休眠</span></div><div class="card-body"><form data-form="wifi-performance"><div class="form-grid"><div class="field"><label>覆盖范围</label><select class="select" name="wifi_coverage"><option value="short_mode"'+selected(d.wifi_coverage,"short_mode")+'>近距离 · 省电</option><option value="medium_mode"'+selected(d.wifi_coverage,"medium_mode")+'>中距离</option><option value="long_mode"'+selected(d.wifi_coverage,"long_mode")+'>远距离</option></select></div><div class="field"><label>闲置休眠</label><select class="select" name="Sleep_interval"><option value="-1"'+selected(d.Sleep_interval,"-1")+'>从不</option>'+[5,10,20,30,60].map(function(n){return '<option value="'+n+'"'+selected(d.Sleep_interval,n)+'>'+n+' 分钟</option>';}).join("")+'</select></div></div><div class="form-actions"><button class="btn btn-primary" type="submit">应用性能设置</button></div></form></div></section>'+
      '<section class="card"><div class="card-header"><h2>射频参数</h2><span class="badge">'+esc(d.wifi_band==="b"?"2.4 GHz":d.wifi_band)+'</span></div><div class="card-body"><form data-form="wifi-radio"><div class="form-grid"><div class="field"><label>无线模式</label><select class="select" name="wifiMode"><option value="6"'+selected(d.WirelessMode,"6")+'>802.11 b/g/n/ax</option><option value="4"'+selected(d.WirelessMode,"4")+'>802.11 b/g/n</option><option value="2"'+selected(d.WirelessMode,"2")+'>仅 802.11 n</option></select></div><div class="field"><label>信道带宽</label><select class="select" name="wifi_11n_cap"><option value="0"'+selected(d.wifi_11n_cap,"0")+'>20 MHz</option><option value="1"'+selected(d.wifi_11n_cap,"1")+'>20 / 40 MHz</option></select></div><div class="field"><label>无线信道</label><select class="select" name="selectedChannel">'+channels+'</select></div><div class="field"><label>国家代码</label><input class="input" name="countryCode" maxlength="2" value="'+attr(d.CountryCode||"CN")+'"></div></div><div class="form-actions"><button class="btn btn-primary" type="submit">应用射频设置</button></div></form></div></section></div>';
  }

  async function loadCellular() {
    var cellOut=await Promise.allSettled([api.get(["modem_main_state","pin_status","network_provider","network_type","sub_network_type","signalbar","lte_band","lte_rsrp","rssi","rscp","detail_cell_rsrq","detail_cell_rssi","detail_cell_pci","detail_cell_sinr","detail_cell_id","ppp_status","wan_ipaddr","ipv6_wan_ipaddr","imei","imsi","sim_imsi","ziccid","msisdn","simcard_roam","roam_setting_option","pdp_type","ipv6_pdp_type","sim_switch_number","sim_auto_switch_enable","sim_current_type","sim_switch_running_detect","sim_default_type","sim_lock_status","cstm_webui_simswitch"]),api.get("GET_RESIDE_BAND",{},false)]);
    if(cellOut[0].status!=="fulfilled")throw cellOut[0].reason;
    var d=cellOut[0].value||{},resideBand=cellOut[1].status==="fulfilled"?(cellOut[1].value.result||""):"";
    state.cache.cellular=d;updateTopStatus(d);
    var connected=d.ppp_status==="ppp_connected";
    var simOk=d.modem_main_state!=="modem_sim_undetected";
    var simNames={"0":"外置 SIM","1":"内置 eSIM 1","2":"内置 eSIM 2"};
    return pageHead("接口","",'<label class="switch"><input type="checkbox" data-action="toggle-cellular"'+checkedAttr(connected)+'><span class="switch-track"></span><span class="switch-text">数据连接</span></label>')+
      '<div class="overview-stack">'+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>移动网络</h2><div class="section-links"><button class="btn btn-xs" data-route="apn">APN</button><button class="btn btn-xs" data-route="band">频段与小区</button></div></div><div class="card-body cbi-section-node">'+detailRows([
        ["连接状态",connected?"已连接":"未连接"],
        ["运营商",d.network_provider],
        ["网络制式",String(d.sub_network_type||d.network_type||"—").replace(/_/g," ")],
        ["频段",resideBand||d.lte_band||"—"],
        ["WAN IPv4",d.wan_ipaddr,"mono"],
        ["WAN IPv6",d.ipv6_wan_ipaddr,"mono"],
        ["PCI",d.detail_cell_pci,"mono"],
        ["小区 ID",d.detail_cell_id,"mono"],
        ["RSRP",formatSignal(d.lte_rsrp||d.rssi,"dBm"),"mono"],
        ["RSRQ",formatRsrq(d.detail_cell_rsrq),"mono"],
        ["SINR",(d.detail_cell_sinr||"—")+" dB","mono"]
      ])+'</div></section>'+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>SIM 卡</h2><span class="card-note">'+(simOk?"已就绪":"未检测到")+'</span></div><div class="card-body cbi-section-node">'+detailRows([
        ["当前卡槽",simNames[d.sim_current_type]||d.sim_current_type],
        ["PIN 状态",d.pin_status==="0"?"就绪":d.pin_status],
        ["SIM 锁",d.sim_lock_status||"—"],
        ["电话号码",d.msisdn||"未提供","mono"],
        ["IMSI",d.imsi||d.sim_imsi,"mono"],
        ["ICCID",d.ziccid,"mono"],
        ["IMEI",d.imei,"mono"],
        ["漫游",checked(d.simcard_roam)?"是":"否"]
      ])+'</div></section>'+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>SIM 卡选择</h2></div><div class="card-body cbi-section-node"><form data-form="sim-switch"><div class="form-grid"><div class="field"><label>默认 SIM</label><select class="select" name="sim_default_type"'+(d.sim_lock_status==="lock"?" disabled":"")+'><option value="0"'+selected(d.sim_default_type,"0")+'>外置 SIM</option><option value="1"'+selected(d.sim_default_type,"1")+'>内置 eSIM 1</option><option value="2"'+selected(d.sim_default_type,"2")+'>内置 eSIM 2</option></select></div><div class="field"><label>自动切换</label><label class="switch"><input type="checkbox" name="sim_auto_switch_enable"'+checkedAttr(d.sim_auto_switch_enable)+'><span class="switch-track"></span><span class="switch-text">故障时自动切换</span></label></div></div><div class="form-actions"><button type="button" class="btn btn-muted" data-action="sim-unlock">服务解锁</button><button type="submit" class="btn btn-primary"'+(d.sim_lock_status==="lock"?" disabled":"")+'>保存并应用</button></div></form></div></section>'+
      '</div>';
  }

  function parseApnConfig(value, index) {
    if (!value) return null;
    var p=String(value).split("($)");
    return {index:index,profile_name:p[0]||("Profile "+index),wan_apn:p[1]||"",mode:p[2]||"manual",wan_dial:p[3]||"*99#",ppp_auth_mode:p[4]||"none",ppp_username:p[5]||"",ppp_passwd:p[6]||"",pdp_type:p[7]||"IP"};
  }

  async function loadApn() {
    var cmds=["apn_mode","wan_dial","Current_index","index","apn_num_preset","m_profile_name","profile_name","wan_apn","ppp_auth_mode","ppp_username","ppp_passwd","pdp_type","ipv6_pdp_type","pdp_select","apn_auto_config","ipv6_apn_auto_config"];
    for(var i=0;i<20;i++){cmds.push("APN_config"+i);cmds.push("ipv6_APN_config"+i);}
    var d=await api.get(cmds);
    var profiles=[]; for(i=0;i<20;i++){var p=parseApnConfig(d["APN_config"+i],i);if(p)profiles.push(p);}
    if(!profiles.length && d.wan_apn)profiles.push({index:0,profile_name:d.profile_name||"Default",wan_apn:d.wan_apn,wan_dial:d.wan_dial||"*99#",ppp_auth_mode:d.ppp_auth_mode||"none",ppp_username:d.ppp_username||"",ppp_passwd:"",pdp_type:d.pdp_type||"IP"});
    var currentName=d.m_profile_name||d.profile_name||"Default";
    var currentIdx=profiles.findIndex(function(x){return x.profile_name===currentName;});
    if(!state.cache.apn)state.apnIndex=currentIdx>=0?currentIdx:0;
    if(state.apnIndex>=profiles.length)state.apnIndex=currentIdx>=0?currentIdx:0;
    var active=profiles[state.apnIndex]||{index:0,profile_name:"",wan_apn:"",wan_dial:"*99#",ppp_auth_mode:"none",ppp_username:"",ppp_passwd:"",pdp_type:"IP"};
    state.cache.apn={raw:d,profiles:profiles};
    var options=profiles.map(function(x,i){return '<option value="'+i+'"'+selected(state.apnIndex,i)+'>'+esc(x.profile_name)+' · '+esc(x.wan_apn||"未设置")+'</option>';}).join("");
    return pageHead("APN","",'<span class="badge '+(d.apn_mode==="auto"?"green":"orange")+'">'+(d.apn_mode==="auto"?"自动模式":"手动模式")+'</span>')+
      '<div class="grid cols-3"><section class="card span-2"><div class="card-header"><h2>配置文件</h2><span class="card-note">当前：'+esc(currentName)+'</span></div><div class="card-body"><div class="callout" style="margin-bottom:18px">'+icon("info",16)+'<div>切换 APN 时设备会短暂断开并重新建立蜂窝数据连接。</div></div><form data-form="apn-apply"><div class="form-grid"><div class="field full"><label>选择配置</label><select class="select" name="profile_index" data-action="apn-select">'+options+'</select></div><div class="field"><label>配置名称</label><input class="input" value="'+attr(active.profile_name)+'" disabled></div><div class="field"><label>APN</label><input class="input" value="'+attr(active.wan_apn)+'" disabled></div><div class="field"><label>PDP 类型</label><input class="input" value="'+attr(active.pdp_type)+'" disabled></div><div class="field"><label>认证方式</label><input class="input" value="'+attr(active.ppp_auth_mode)+'" disabled></div><div class="field"><label>拨号号码</label><input class="input" value="'+attr(active.wan_dial)+'" disabled></div><div class="field"><label>用户名</label><input class="input" value="'+attr(active.ppp_username||"—")+'" disabled></div></div><div class="form-actions"><button type="button" class="btn btn-danger" data-action="apn-delete"'+((active.profile_name==="Default"||!profiles.length)?" disabled":"")+'>'+icon("trash",13)+'删除</button><button type="button" class="btn btn-muted" data-action="apn-auto">自动选择</button><button type="submit" class="btn btn-primary"'+(!profiles.length?" disabled":"")+'>应用此配置</button></div></form></div></section>'+
      '<section class="card"><div class="card-header"><h2>新增 APN</h2><span class="badge">最多 20 个</span></div><div class="card-body"><form data-form="apn-add"><div class="form-grid one"><div class="field"><label>配置名称</label><input class="input" name="profile_name" maxlength="30" required placeholder="例如 CMNET"></div><div class="field"><label>APN</label><input class="input" name="wan_apn" maxlength="64" required placeholder="例如 cmnet"></div><div class="field"><label>PDP 类型</label><select class="select" name="pdp_type"><option value="IP">IPv4</option><option value="IPv6">IPv6</option><option value="IPv4v6">IPv4 / IPv6</option></select></div><div class="field"><label>认证方式</label><select class="select" name="ppp_auth_mode"><option value="none">无</option><option value="PAP">PAP</option><option value="CHAP">CHAP</option><option value="PAP|CHAP">PAP / CHAP</option></select></div><div class="field"><label>用户名</label><input class="input" name="ppp_username" autocomplete="off"></div><div class="field"><label>密码</label><input class="input" type="password" name="ppp_passwd" autocomplete="new-password"></div></div><div class="form-actions"><button class="btn btn-primary" type="submit">保存配置</button></div></form></div></section></div>';
  }

  async function loadBand() {
    var out=await Promise.allSettled([api.get("set_band_list",{},false),api.get("get_support_band",{},false),api.get(["lte_band","work_lte_band","cell_id","ping_google"]),api.get("GET_RESIDE_BAND",{},false)]);
    var selectedList=out[0].status==="fulfilled"?out[0].value.set_band_list||"":"";
    var supportRaw=out[1].status==="fulfilled"?out[1].value:{};
    var d=out[2].status==="fulfilled"?out[2].value:{};
    var resideBand=out[3].status==="fulfilled"?(out[3].value.result||""):"";
    var support=(supportRaw.get_support_band && typeof supportRaw.get_support_band==="object")?supportRaw.get_support_band:supportRaw;
    var entries=Object.keys(support||{}).filter(function(k){return /^(LTEB|WB|GSM)/.test(k);});
    state.cache.band={data:d,support:support,selected:selectedList};
    var checks=entries.length?entries.map(function(k){var label=k.replace(/^LTEB/,"LTE Band ").replace(/^WB/,"WCDMA Band ");return '<label class="switch" style="justify-content:space-between;padding:9px 0;border-bottom:1px dashed var(--line)"><span class="switch-text">'+esc(label)+'</span><input type="checkbox" name="band" value="'+attr(k)+'"'+checkedAttr(selectedList.split(",").indexOf(k)>=0)+'><span class="switch-track"></span></label>';}).join(""):'<div class="callout warning">'+icon("warning",16)+'<div>该固件未返回可枚举频段列表，可在右侧使用设备原生频段掩码。</div></div>';
    return pageHead("频段与小区","",'<button class="btn btn-ghost" data-action="cell-read">'+icon("refresh",14)+'读取小区锁</button>')+
      '<div class="grid cols-3"><section class="card"><div class="card-header"><h2>当前无线电</h2><span class="badge">'+esc(resideBand||d.lte_band||"—")+'</span></div><div class="card-body">'+detailRows([["当前频段",resideBand||d.lte_band||"—"],["驻留频段",resideBand||"—"],["Cell ID",d.cell_id||"—"],["外网探测",d.ping_google||"—"]])+'</div></section>'+
      '<section class="card"><div class="card-header"><h2>频段列表</h2><span class="card-note">标准接口</span></div><div class="card-body"><form data-form="band-list">'+checks+'<div class="form-actions"><button class="btn btn-primary" type="submit"'+(!entries.length?" disabled":"")+'>应用频段列表</button></div></form></div></section>'+
      '<section class="card"><div class="card-header"><h2>原生频段掩码</h2><span class="badge orange">高级</span></div><div class="card-body"><form data-form="band-mask"><div class="form-grid one"><div class="field"><label>当前频段</label><input class="input" value="'+attr(d.lte_band||"—")+'" disabled></div><div class="field"><label>work_lte_band</label><input class="input mono" name="work_lte_band" required value="'+attr(String(d.work_lte_band||"").replace(/,0$/,""))+'" placeholder="149,0,0,0,160,1,0,0"><p class="field-help">保持设备原生逗号分隔格式；无把握时请勿修改。</p></div></div><div class="form-actions"><button class="btn btn-warning" type="submit">应用并重启</button></div></form></div></section></div>'+
      '<section class="card" style="margin-top:18px"><div class="card-header"><h2>小区锁定</h2><span class="card-note">AT+ZLTELC</span></div><div class="card-body"><div class="callout warning" style="margin-bottom:18px">'+icon("warning",16)+'<div>错误的频点或 PCI 可能导致设备失去蜂窝服务。解锁会恢复自动选网。</div></div><form data-form="cell-lock"><div class="form-grid"><div class="field"><label>锁定状态</label><input class="input" id="cell-lock-state" value="尚未读取" disabled></div><div class="field"><label>EARFCN</label><input class="input" name="earfcn" inputmode="numeric" min="1" max="65535" placeholder="1–65535"></div><div class="field"><label>PCI（可选）</label><input class="input" name="pci" inputmode="numeric" min="0" max="65535" placeholder="留空则不限制"></div></div><div class="form-actions"><button type="button" class="btn btn-muted" data-action="cell-reload">热重载基带</button><button type="button" class="btn btn-danger" data-action="cell-unlock">解除锁定</button><button type="submit" class="btn btn-primary">锁定小区</button></div></form></div></section>';
  }

  async function loadNetwork() {
    var d=await api.get(["lan_ipaddr","lan_netmask","dhcpEnabled","dhcpStart","dhcpEnd","dhcpLease_hour","dhcpDns","dns_manual_enable","mac_address","LocalDomain"]);
    state.cache.network=d;
    return pageHead("DHCP / DNS","",'<span class="badge">LAN '+esc(d.lan_ipaddr||"—")+'</span>')+
      '<div class="grid cols-2"><section class="card"><div class="card-header"><h2>LAN / DHCP</h2><span class="badge '+(checked(d.dhcpEnabled)?"green":"gray")+'">DHCP '+(checked(d.dhcpEnabled)?"开启":"关闭")+'</span></div><div class="card-body"><div class="callout warning" style="margin-bottom:18px">'+icon("warning",16)+'<div>修改 LAN 地址或 DHCP 设置将重启设备；新的地址可能需要手动重新打开。</div></div><form data-form="dhcp"><div class="form-grid"><div class="field"><label>LAN IP 地址</label><input class="input" name="lan_ipaddr" required value="'+attr(d.lan_ipaddr)+'"></div><div class="field"><label>子网掩码</label><input class="input" name="lan_netmask" required value="'+attr(d.lan_netmask)+'"></div><div class="field"><label>DHCP 服务</label><label class="switch"><input type="checkbox" name="dhcpEnabled"'+checkedAttr(d.dhcpEnabled)+'><span class="switch-track"></span><span class="switch-text">自动分配地址</span></label></div><div></div><div class="field"><label>地址池起始</label><input class="input" name="dhcpStart" required value="'+attr(d.dhcpStart)+'"></div><div class="field"><label>地址池结束</label><input class="input" name="dhcpEnd" required value="'+attr(d.dhcpEnd)+'"></div><div class="field"><label>租约时间</label><input class="input" name="dhcpLease_hour" type="number" min="1" max="720" required value="'+attr(d.dhcpLease_hour||24)+'"></div><div class="field"><label>本地域名</label><input class="input" value="'+attr(d.LocalDomain||"m.home")+'" disabled></div></div><div class="form-actions"><button class="btn btn-warning" type="submit">保存并重启</button></div></form></div></section>'+
      '<section class="card"><div class="card-header"><h2>DNS 设置</h2><span class="badge '+(checked(d.dns_manual_enable)?"orange":"green")+'">'+(checked(d.dns_manual_enable)?"手动":"自动")+'</span></div><div class="card-body"><form data-form="dns"><div class="form-grid one"><div class="field"><label>手动 DNS</label><label class="switch"><input type="checkbox" name="dns_manual_enable"'+checkedAttr(d.dns_manual_enable)+'><span class="switch-track"></span><span class="switch-text">覆盖运营商 DNS</span></label></div><div class="field"><label>DNS 服务器</label><input class="input" name="dhcpDns" required value="'+attr(d.dhcpDns||"")+'" placeholder="例如 223.5.5.5"><p class="field-help">关闭手动 DNS 后，设备将使用移动网络下发的解析服务器。</p></div></div><div class="form-actions"><button class="btn btn-primary" type="submit">应用 DNS</button></div></form><div style="margin-top:22px">'+detailRows([["LAN MAC",d.mac_address||"—"],["本地域名",d.LocalDomain||"m.home"],["网关地址",d.lan_ipaddr]])+'</div></div></section></div>';
  }

  function parseDataLimit(value, kind) {
    kind=kind||"data"; value=String(value||"");
    if(kind==="time")return {kind:"time",value:Number(value)||0,unit:"小时",rawBytes:0};
    var p=value.split("_"); var n=Number(p[0])||0, factor=Number(p[1])||1;
    var unit=factor===1048576?"TB":factor===1024?"GB":"MB";
    return {kind:"data",value:n,unit:unit,rawBytes:n*factor*1024*1024};
  }

  async function loadData() {
    var d=await api.get(["data_volume_limit_switch","data_volume_limit_size","data_volume_limit_unit","data_volume_alert_percent","monthly_rx_bytes","monthly_tx_bytes","monthly_time","traffic_alined_delta","realtime_rx_bytes","realtime_tx_bytes"]);
    state.cache.data=d;
    var limit=parseDataLimit(d.data_volume_limit_size,d.data_volume_limit_unit);
    var used=(Number(d.monthly_rx_bytes)||0)+(Number(d.monthly_tx_bytes)||0)+(Number(d.traffic_alined_delta)||0);
    var percent=limit.rawBytes?clamp(used/limit.rawBytes*100,0,100):0;
    return pageHead("流量","",'<button class="btn btn-ghost" data-action="refresh">'+icon("refresh",14)+'刷新</button>')+
      '<div class="overview-stack">'+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>流量统计</h2></div><div class="card-body cbi-section-node">'+detailRows([
        ["本月接收",formatBytes(d.monthly_rx_bytes)],
        ["本月发送",formatBytes(d.monthly_tx_bytes)],
        ["本月在线",formatDuration(d.monthly_time)],
        ["会话接收",formatBytes(d.realtime_rx_bytes)],
        ["会话发送",formatBytes(d.realtime_tx_bytes)],
        ["累计校准偏移",d.traffic_alined_delta?formatBytes(d.traffic_alined_delta):"0 B"]
      ])+'</div></section>'+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>套餐限额</h2><span class="card-note">'+(checked(d.data_volume_limit_switch)?"已启用":"未启用")+'</span></div><div class="card-body cbi-section-node"><div class="data-meter"><div class="progress '+(percent>90?"danger":"")+'"><i style="width:'+percent.toFixed(1)+'%"></i></div><div class="usage-labels"><span>已用 '+esc(formatBytes(used))+'（'+percent.toFixed(1)+'%）</span><span>'+(limit.kind==="data"?(limit.value+" "+limit.unit):(limit.value+" 小时"))+'</span></div></div><form data-form="data-limit"><div class="form-grid"><div class="field"><label>启用限额</label><label class="switch"><input type="checkbox" name="enabled"'+checkedAttr(d.data_volume_limit_switch)+'><span class="switch-track"></span><span class="switch-text">达到阈值时提醒</span></label></div><div class="field"><label>统计类型</label><select class="select" name="kind"><option value="data"'+selected(limit.kind,"data")+'>流量</option><option value="time"'+selected(limit.kind,"time")+'>在线时间</option></select></div><div class="field"><label>套餐额度</label><input class="input" type="number" name="size" min="1" required value="'+attr(limit.value)+'"></div><div class="field"><label>单位</label><select class="select" name="unit"><option value="MB"'+selected(limit.unit,"MB")+'>MB</option><option value="GB"'+selected(limit.unit,"GB")+'>GB</option><option value="TB"'+selected(limit.unit,"TB")+'>TB</option><option value="hour"'+selected(limit.unit,"小时")+'>小时</option></select></div><div class="field"><label>提醒阈值 <small>1–100%</small></label><input class="input" type="number" name="alert" min="1" max="100" required value="'+attr(d.data_volume_alert_percent||90)+'"></div></div><div class="form-actions"><button class="btn btn-primary" type="submit">保存并应用</button></div></form></div></section>'+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>手动校准</h2></div><div class="card-body cbi-section-node"><div class="callout warning" style="margin-bottom:14px">'+icon("warning",16)+'<div>校准会覆盖当前月度使用基准。</div></div><form data-form="data-calibrate"><div class="form-grid"><div class="field"><label>校准类型</label><select class="select" name="calibration_way"><option value="data">流量</option><option value="time">在线时间</option></select></div><div class="field"><label>已使用数值</label><input class="input" type="number" name="value" min="0" step="0.01" required></div><div class="field"><label>单位</label><select class="select" name="unit"><option value="MB">MB</option><option value="GB">GB</option><option value="TB">TB</option><option value="hour">小时</option></select></div></div><div class="form-actions"><button class="btn btn-primary" type="submit">保存并应用</button></div></form></div></section>'+
      '</div>';
  }

  async function loadSystem() {
    var result=await Promise.allSettled([
      api.get(["cr_version","hw_version","imei","ziccid","mac_address","lan_ipaddr","sntp_year","sntp_month","sntp_day","sntp_hour","sntp_minute","sntp_second","sntp_time_set_mode","sntp_timezone","sntp_timezone_index","sntp_dst_enable","sntp_server0","sntp_server1","sntp_server2","sntp_process_result","mgmt_quicken_power_on","need_hard_reboot","sim_current_type"]),
      fetchRuntimeStatus()
    ]);
    if(result[0].status!=="fulfilled")throw result[0].reason;
    var d=result[0].value||{},rt=result[1].status==="fulfilled"?(result[1].value||{}):(state.runtime||{});
    state.cache.system=d;
    var date=[d.sntp_year,d.sntp_month,d.sntp_day].join("-");var time=[d.sntp_hour,d.sntp_minute,d.sntp_second].join(":");
    var tz=(d.sntp_timezone||"CST-8")+"_"+(d.sntp_timezone_index||"0");
    var tzs=[["CST-8_0","GMT+08:00 中国标准时间"],["JST-9_0","GMT+09:00 东京"],["UTC0_0","GMT+00:00 UTC"],["PST8PDT,M3.2.0,M11.1.0_0","GMT-08:00 太平洋时间"],["EST5EDT,M3.2.0,M11.1.0_0","GMT-05:00 东部时间"],["<-01>1_0","GMT-01:00"],["<-07>7_0","GMT-07:00"],["<-10>10_0","GMT-10:00"]];
    if(!tzs.some(function(x){return x[0]===tz;}))tzs.unshift([tz,tz.replace(/_\d+$/,'')]);
    return pageHead("系统","",'')+
      '<div class="overview-stack">'+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>系统</h2></div><div class="card-body cbi-section-node">'+detailRows([
        ["主机名",rt.hostname||"WIFIAdmin","mono"],
        ["型号",rt.model||"—"],
        ["固件版本",d.cr_version||rt.firmware,"mono"],
        ["内核版本",rt.kernel||"—","mono"],
        ["硬件版本",d.hw_version,"mono"],
        ["IMEI",d.imei,"mono"],
        ["ICCID",d.ziccid,"mono"],
        ["LAN IPv4",d.lan_ipaddr,"mono"],
        ["LAN MAC",d.mac_address,"mono"],
        ["管理界面","LuCI · Argon "+APP_VERSION]
      ])+'</div></section>'+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>日期与时间</h2><span class="card-note">'+esc(date+' '+time)+'</span></div><div class="card-body cbi-section-node"><form data-form="time"><div class="form-grid"><div class="field"><label>设置模式</label><select class="select" name="manualsettime"><option value="auto"'+selected(d.sntp_time_set_mode,"auto")+'>自动同步 SNTP</option><option value="manual"'+selected(d.sntp_time_set_mode,"manual")+'>手动设置</option></select></div><div class="field"><label>时区</label><select class="select" name="timezone_full">'+tzs.map(function(x){return '<option value="'+attr(x[0])+'"'+selected(tz,x[0])+'>'+esc(x[1])+'</option>';}).join("")+'</select></div><div class="field"><label>SNTP 服务器 1</label><input class="input" name="sntp_server0" value="'+attr(d.sntp_server0)+'"></div><div class="field"><label>SNTP 服务器 2</label><input class="input" name="sntp_server1" value="'+attr(d.sntp_server1)+'"></div><div class="field"><label>SNTP 服务器 3</label><input class="input" name="sntp_server2" value="'+attr(d.sntp_server2)+'"></div><div class="field"><label>日期</label><input class="input" type="date" name="date" value="'+attr(date)+'"></div><div class="field"><label>时间</label><input class="input" type="time" step="1" name="time" value="'+attr(time)+'"></div><div class="field"><label>夏令时</label><label class="switch"><input type="checkbox" name="dst"'+checkedAttr(d.sntp_dst_enable)+'><span class="switch-track"></span><span class="switch-text">启用 DST</span></label></div></div><div class="form-actions"><button class="btn btn-primary" type="submit">保存并应用</button></div></form></div></section>'+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>管理员密码</h2></div><div class="card-body cbi-section-node"><form data-form="password"><div class="form-grid"><div class="field"><label>当前密码</label><input class="input" type="password" name="oldPassword" minlength="4" maxlength="20" required autocomplete="current-password"></div><div class="field"><label>新密码</label><input class="input" type="password" name="newPassword" minlength="4" maxlength="20" required autocomplete="new-password"></div><div class="field"><label>确认新密码</label><input class="input" type="password" name="confirmPassword" minlength="4" maxlength="20" required autocomplete="new-password"></div></div><div class="form-actions"><button class="btn btn-primary" type="submit">保存</button></div></form></div></section>'+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>高级设置</h2></div><div class="card-body cbi-section-node"><form data-form="quick-boot"><div class="form-grid"><div class="field"><label>快速开机</label><label class="switch"><input type="checkbox" name="mgmt_quicken_power_on"'+checkedAttr(d.mgmt_quicken_power_on)+'><span class="switch-track"></span><span class="switch-text">缩短启动流程</span></label></div></div><div class="form-actions"><button class="btn btn-primary" type="submit">保存并应用</button></div></form><form class="sub-form" data-form="imei"><div class="form-grid"><div class="field"><label>IMEI <small>15 位数字</small></label><input class="input mono" name="imei" inputmode="numeric" pattern="[0-9]{15}" required value="'+attr(d.imei)+'"></div></div><div class="form-actions"><button class="btn btn-primary" type="submit">保存并应用</button></div></form><div class="cbi-value action-value"><label class="cbi-value-title">ADB 设备模式</label><div class="segmented"><button class="segment" data-action="device-mode-on" type="button">开启</button><button class="segment" data-action="device-mode-off" type="button">关闭</button></div></div></div></section>'+
      '<section class="cbi-section card"><div class="card-header cbi-section-header"><h2>系统维护</h2></div><div class="card-body cbi-section-node"><div class="maintenance-actions"><button class="btn" type="button" data-action="reboot">重新启动</button><button class="btn" type="button" data-action="power-off">关闭设备</button><button class="btn btn-danger" type="button" data-action="factory-reset">恢复出厂设置</button></div></div></section>'+
      '</div>';
  }

  async function loadDiagnostics() {
    var d=await api.get(["loginfo","modem_main_state","ppp_status","network_type","sub_network_type","wan_ipaddr","lan_ipaddr","imei","cr_version","cell_id","detail_cell_id","detail_cell_pci","lte_rsrp","rssi","detail_cell_rsrq","detail_cell_rssi","detail_cell_sinr"]);
    state.cache.diagnostics=d;
    return pageHead("诊断","",'<button class="btn btn-ghost" data-action="refresh">'+icon("refresh",14)+'刷新</button>')+
      '<div class="grid cols-3"><section class="card span-2"><div class="card-header"><h2>AT 命令终端</h2><span class="badge orange">root / modem</span></div><div class="card-body"><div class="callout warning" style="margin-bottom:18px">'+icon("warning",16)+'<div>AT 命令会直接发送给基带。仅执行你理解的命令；错误命令可能中断移动网络。</div></div><form data-form="at"><div class="field"><label>AT 命令</label><div style="display:flex;gap:9px"><input class="input mono" name="at_cmd" required value="AT" placeholder="AT+CSQ"><button class="btn btn-primary" type="submit">执行</button></div></div><div class="field" style="margin-top:16px"><label>响应</label><textarea class="textarea mono" id="at-output" rows="15" readonly placeholder="命令响应将显示在这里…"></textarea></div><div class="form-actions"><button class="btn btn-muted" data-action="at-clear" type="button">清空输出</button></div></form></div></section>'+
      '<section class="card"><div class="card-header"><h2>运行快照</h2><span class="badge '+(d.loginfo==="ok"?"green":"red")+'">'+esc(d.loginfo||"未知")+'</span></div><div class="card-body">'+detailRows([["基带状态",d.modem_main_state],["数据会话",d.ppp_status],["网络制式",d.sub_network_type||d.network_type],["WAN",d.wan_ipaddr],["LAN",d.lan_ipaddr],["Cell ID",d.detail_cell_id||d.cell_id],["PCI",d.detail_cell_pci],["RSRP",formatSignal(d.lte_rsrp||d.rssi,"dBm")],["RSRQ",formatRsrq(d.detail_cell_rsrq)],["SINR",(d.detail_cell_sinr||"—")+" dB"]])+'</div></section></div>';
  }

  function sleep(ms) { return new Promise(function(resolve){setTimeout(resolve,ms);}); }

  function promptValue(title, label, placeholder, secret) {
    return new Promise(function(resolve){
      modalRoot.innerHTML='<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true"><header class="modal-head"><h3>'+esc(title)+'</h3><button class="icon-btn" type="button" data-prompt-cancel>'+icon("close",16)+'</button></header><form data-prompt-form><div class="modal-body"><div class="field"><label>'+esc(label)+'</label><input class="input" name="value" type="'+(secret?"password":"text")+'" required autofocus placeholder="'+attr(placeholder||"")+'"></div></div><footer class="modal-actions"><button class="btn btn-muted" type="button" data-prompt-cancel>取消</button><button class="btn btn-primary" type="submit">确定</button></footer></form></section></div>';
      var done=false; function close(v){if(done)return;done=true;modalRoot.innerHTML="";resolve(v);}
      qa("[data-prompt-cancel]",modalRoot).forEach(function(x){x.onclick=function(){close(null);};});
      q("[data-prompt-form]",modalRoot).onsubmit=function(e){e.preventDefault();close(new FormData(e.target).get("value"));};
      setTimeout(function(){var el=q("input",modalRoot);if(el)el.focus();},20);
    });
  }

  async function setAndNotify(payload, message, refresh) {
    busy(true);
    try {
      var res=await api.set(payload);
      if(!okResult(res))throw new Error((res&&res.result)||"设备拒绝了操作");
      toast(message||"设置已应用","success");
      if(refresh!==false)setTimeout(function(){renderRoute(state.route);},450);
      return res;
    } catch(err) { toast(err.message||"请求失败","error"); throw err; }
    finally { busy(false); }
  }

  async function handleClick(event) {
    var el=event.target.closest("[data-route],[data-action]");
    if(!el)return;
    if(el.dataset.route){event.preventDefault();go(el.dataset.route);return;}
    var action=el.dataset.action;
    if(action==="toggle-password"){
      event.preventDefault();var input=el.parentElement.querySelector("input");if(input)input.type=input.type==="password"?"text":"password";return;
    }
    if(action==="toggle-group"){
      var group=el.closest(".nav-section"),id=el.dataset.group;if(!group)return;
      var open=!group.classList.contains("open");group.classList.toggle("open",open);state.openGroups[id]=open;el.setAttribute("aria-expanded",open?"true":"false");return;
    }
    if(action==="toggle-nav"){q("#shell").classList.toggle("nav-open");return;}
    if(action==="close-nav"){q("#shell").classList.remove("nav-open");return;}
    if(action==="theme"){
      var dark=!document.documentElement.classList.contains("dark");document.documentElement.classList.toggle("dark",dark);localStorage.setItem("argon-theme",dark?"dark":"light");el.innerHTML=icon(dark?"sun":"moon",16)+'<span>'+(dark?'亮色':'暗色')+'</span>';return;
    }
    if(action==="refresh"){renderRoute(state.route);return;}
    if(action==="logout"){await doLogout();return;}
    if(action==="toggle-cellular" && el.tagName==="INPUT"){await toggleCellular(el);return;}
    if(action==="toggle-wifi" && el.tagName==="INPUT"){await toggleWifi(el);return;}
    if(action==="sms-open"){await openSms(el.dataset.id);return;}
    if(action==="sms-draft"){await saveSmsDraft(el.closest("form"));return;}
    if(action==="apn-auto"){await setAndNotify({goformId:"APN_PROC_EX",apn_mode:"auto"},"APN 已切换为自动模式");return;}
    if(action==="apn-delete"){await deleteApn();return;}
    if(action==="cell-read"){await readCellLock();return;}
    if(action==="cell-unlock"){await unlockCell();return;}
    if(action==="cell-reload"){await reloadModem();return;}
    if(action==="sim-unlock"){await unlockSim();return;}
    if(action==="reboot"){await deviceAction("REBOOT_DEVICE","重新启动设备","设备将断开约 1–3 分钟，确认现在重启吗？",false);return;}
    if(action==="power-off"){await deviceAction("TURN_OFF_DEVICE","关闭设备","关闭后需要通过电源键或重新供电才能恢复，确认继续吗？",true);return;}
    if(action==="factory-reset"){await deviceAction("RESTORE_FACTORY_SETTINGS","恢复出厂设置","这会清除网络、Wi-Fi、APN 与管理密码等全部配置，且不可撤销。",true);return;}
    if(action==="device-mode-on"||action==="device-mode-off"){await toggleDeviceMode(action==="device-mode-on");return;}
    if(action==="at-clear"){var out=q("#at-output");if(out)out.value="";return;}
  }

  function handleChange(event) {
    var el=event.target;
    if(el.dataset.action==="apn-select") { state.apnIndex=Number(el.value)||0; renderRoute("apn"); }
    if(el.dataset.action==="wifi-security") { var box=q("[data-wifi-password]"); if(box)box.style.display=el.value==="OPEN"?"none":"block"; }
    if(el.name==="kind"&&el.closest('[data-form="data-limit"]')){
      var unit=el.closest("form").querySelector('[name="unit"]');if(unit){unit.value=el.value==="time"?"hour":"GB";qa("option",unit).forEach(function(o){o.disabled=el.value==="time"?o.value!=="hour":o.value==="hour";});}
    }
  }

  function handleInput(event) {
    if(event.target.name==="content"&&event.target.closest('[data-form="sms-compose"]')){var n=q("[data-sms-count]",event.target.closest("form"));if(n)n.textContent=event.target.value.length+" 字";}
  }

  async function handleSubmit(event) {
    var form=event.target.closest("form[data-form]"); if(!form)return;
    event.preventDefault();
    var name=form.dataset.form;
    try {
      if(name==="login")await submitLogin(form);
      else if(name==="sms-compose")await sendSms(form);
      else if(name==="wifi-basic")await saveWifiBasic(form);
      else if(name==="wifi-performance")await saveWifiPerformance(form);
      else if(name==="wifi-radio")await saveWifiRadio(form);
      else if(name==="sim-switch")await saveSim(form);
      else if(name==="apn-apply")await applyApn(form);
      else if(name==="apn-add")await addApn(form);
      else if(name==="band-list")await saveBandList(form);
      else if(name==="band-mask")await saveBandMask(form);
      else if(name==="cell-lock")await lockCell(form);
      else if(name==="dhcp")await saveDhcp(form);
      else if(name==="dns")await saveDns(form);
      else if(name==="data-limit")await saveDataLimit(form);
      else if(name==="data-calibrate")await calibrateData(form);
      else if(name==="time")await saveTime(form);
      else if(name==="password")await changePassword(form);
      else if(name==="quick-boot")await saveQuickBoot(form);
      else if(name==="imei")await saveImei(form);
      else if(name==="at")await executeAt(form);
    } catch(_) {}
  }

  async function submitLogin(form) {
    var password=new FormData(form).get("password")||"";
    busy(true,"正在登录设备…");
    try{
      var res=await api.login(password);
      if(String(res.result)==="0"){toast("登录成功","success");renderShell();}
      else {var msg=String(res.result)==="1"?"账号已锁定，请稍后再试":String(res.result)==="3"?"密码错误":"登录失败，设备返回："+res.result;toast(msg,"error");var input=q("#login-password");if(input){input.select();input.focus();}}
    }catch(err){toast(err.message,"error");}
    finally{busy(false);}
  }

  async function doLogout() {
    if(state.authenticated && !(await confirmAction("退出登录","确定结束当前设备管理会话吗？",false,"退出")))return;
    busy(true,"正在退出…");
    try{await api.logout();}catch(_){}
    finally{busy(false);renderLogin("");}
  }

  async function toggleCellular(input) {
    var wanted=input.checked;
    busy(true,wanted?"正在连接移动网络…":"正在断开移动网络…");
    try{var res=await api.set({goformId:wanted?"CONNECT_NETWORK":"DISCONNECT_NETWORK",notCallback:"true"});if(!okResult(res))throw new Error(res.result||"操作失败");toast(wanted?"已请求连接移动网络":"已请求断开移动网络","success");setTimeout(function(){refreshStatus(true);},1200);}catch(err){input.checked=!wanted;toast(err.message,"error");}finally{busy(false);}
  }

  async function toggleWifi(input) {
    var wanted=input.checked;
    if(!(await confirmAction(wanted?"开启 Wi-Fi":"关闭 Wi-Fi",wanted?"确认开启设备无线网络吗？":"关闭后所有无线终端会立即断开；如果你正通过 Wi-Fi 管理设备，将失去当前连接。",!wanted,wanted?"开启":"关闭"))){input.checked=!wanted;return;}
    try{await setAndNotify({goformId:"SET_WIFI_INFO",wifiEnabled:wanted?"1":"0"},wanted?"Wi-Fi 已开启":"Wi-Fi 已关闭",false);}catch(_){input.checked=!wanted;}
  }

  async function openSms(id) {
    var item=(state.cache.sms&&state.cache.sms.messages||[]).find(function(m){return String(m.id)===String(id);});if(!item)return;
    if(String(item.tag)==="1"){api.set({goformId:"SET_MSG_READ",tag:"0",msg_id:item.id+";"}).catch(function(){});item.tag="0";}
    var body='<div class="metric-row" style="margin-bottom:16px"><div class="metric-box"><span>号码</span><strong>'+esc(item.number||"—")+'</strong></div><div class="metric-box"><span>时间</span><strong>'+esc(formatSmsDate(item.date))+'</strong></div></div><div class="field"><label>短信内容</label><div style="padding:14px;border-radius:12px;background:var(--field);white-space:pre-wrap;word-break:break-word">'+esc(item.content||"")+'</div></div>';
    var keep=await modal("短信详情",body,{okText:"删除短信",cancelText:"关闭",danger:true});
    if(keep && await confirmAction("删除短信","这条短信将从设备存储中永久删除。",true,"删除"))await deleteSms(item.id);
  }

  async function deleteSms(id) {
    await setAndNotify({goformId:"DELETE_SMS",msg_id:id+";",notCallback:"true"},"短信已删除");
  }

  async function sendSms(form) {
    var f=formObject(form); if(String(f.number).length<4)throw toast("请输入正确的号码","warning");if(!f.content)throw toast("短信内容不能为空","warning");
    if(!(await confirmAction("发送短信","确认向 "+f.number+" 发送这条短信吗？",false,"发送")))return;
    var payload={goformId:"SEND_SMS",ID:"-1",notCallback:"true",Number:f.number,encode_type:smsEncoding(f.content),sms_time:smsTime(),MessageBody:toUcs2Hex(f.content)};
    await setAndNotify(payload,"短信已提交发送");
  }

  async function saveSmsDraft(form) {
    var f=formObject(form);if(String(f.number).length<4||!f.content){toast("请填写号码与短信内容","warning");return;}
    var payload={goformId:"SAVE_SMS",notCallback:"true",SMSMessage:toUcs2Hex(f.content),SMSNumber:f.number,Index:"-1",encode_type:smsEncoding(f.content),sms_time:smsTime(),draft_group_id:""};
    await setAndNotify(payload,"草稿已保存");
  }

  async function saveWifiBasic(form) {
    var f=formObject(form), open=f.security_mode==="OPEN";
    if(!f.ssid||new TextEncoder().encode(f.ssid).length>32){toast("SSID 必须为 1–32 字节","warning");return;}
    if(!open&&(String(f.passphrase).length<8||String(f.passphrase).length>63)){toast("无线密码需要 8–63 个字符","warning");return;}
    if(!(await confirmAction("应用 Wi-Fi 设置","无线名称或密码变化会使已连接终端断开，确认继续吗？",false,"应用")))return;
    var cipher=["WPA2PSK","WPA3Personal","WPA2WPA3"].indexOf(f.security_mode)>=0?"1":"2";
    var shared=["WPAPSK","WPA2PSK","WPAPSKWPA2PSK","WPA3Personal","WPA2WPA3"].indexOf(f.security_mode)>=0?cipher:(f.security_mode==="SHARED"?"WEP":"NONE");
    var payload={goformId:"SET_WIFI_SSID1_SETTINGS",ssid:f.ssid,broadcastSsidEnabled:f.broadcast==="1"?"0":"1",MAX_Access_num:f.MAX_Access_num,security_mode:f.security_mode,cipher:cipher,security_shared_mode:shared,NoForwarding:f.NoForwarding,show_qrcode_flag:f.show_qrcode_flag,show_ssid_on_lcd:f.show_ssid_on_lcd==="1"?"yes":"no"};
    if(!open)payload.passphrase=encode64(f.passphrase);
    await setAndNotify(payload,"Wi-Fi 设置已保存");
  }

  async function saveWifiPerformance(form) {
    var f=formObject(form);busy(true);
    try{var a=await api.set({goformId:"SET_WIFI_COVERAGE",wifi_coverage:f.wifi_coverage});if(!okResult(a))throw new Error(a.result||"覆盖范围设置失败");var b=await api.set({goformId:"SET_WIFI_SLEEP_INFO",sysIdleTimeToSleep:f.Sleep_interval});if(!okResult(b))throw new Error(b.result||"休眠设置失败");toast("无线性能设置已应用","success");setTimeout(function(){renderRoute("wifi");},400);}catch(err){toast(err.message,"error");throw err;}finally{busy(false);}
  }

  async function saveWifiRadio(form) {
    var f=formObject(form),old=state.cache.wifi||{};
    if(!(await confirmAction("应用射频参数","所有 Wi-Fi 终端可能需要重新连接，确认继续吗？",false,"应用")))return;
    await setAndNotify({goformId:"SET_WIFI_INFO",wifiMode:f.wifiMode,countryCode:f.countryCode,MAX_Access_num:old.MAX_Access_num||"10",m_MAX_Access_num:old.m_MAX_Access_num||"0",wifi_band:old.wifi_band||"b",selectedChannel:f.selectedChannel,abg_rate:"0",wifi_11n_cap:f.wifi_11n_cap},"射频参数已应用");
  }

  async function saveSim(form) {
    var f=formObject(form);if(!(await confirmAction("切换 SIM","切换卡槽会中断当前移动网络连接，确认继续吗？",false,"切换")))return;
    await setAndNotify({goformId:"SIM_SWITCH",sim_auto_switch_enable:f.sim_auto_switch_enable,sim_default_type:f.sim_default_type,sim_switch_running_detect:"0"},"SIM 设置已提交");
  }

  async function unlockSim() {
    var code=await promptValue("SIM 服务解锁","服务解锁码","请输入设备服务解锁码",true);if(!code)return;
    await setAndNotify({goformId:"GORORM_UNLOCK_SIM",notCallback:"true",sim_unlock_code:code},"解锁请求已提交");
  }

  async function applyApn(form) {
    var f=formObject(form),cache=state.cache.apn||{},p=(cache.profiles||[])[Number(f.profile_index)];if(!p)return;
    if(!(await confirmAction("应用 APN","设备将短暂断开蜂窝数据并使用“"+p.profile_name+"”重新连接。",false,"应用")))return;
    busy(true,"正在切换 APN…");
    try{var r=await api.set({goformId:"DISCONNECT_NETWORK",notCallback:"DISCONNECT_NETWORK"});if(!okResult(r))throw new Error("断开数据连接失败");r=await api.set({goformId:"APN_PROC_EX",apn_action:"set_default",apn_mode:"manual",set_default_flag:"1",pdp_type:p.pdp_type,index:p.index});if(!okResult(r))throw new Error(r.result||"APN 应用失败");await sleep(1500);r=await api.set({goformId:"CONNECT_NETWORK",notCallback:"true"});if(!okResult(r))throw new Error("APN 已切换，但重新连接失败");toast("APN 已应用并重新连接","success");setTimeout(function(){renderRoute("apn");},600);}catch(err){toast(err.message,"error");throw err;}finally{busy(false);}
  }

  async function addApn(form) {
    var f=formObject(form),profiles=(state.cache.apn&&state.cache.apn.profiles)||[];
    if(profiles.some(function(x){return x.profile_name===f.profile_name;})){toast("配置名称不能重复","warning");return;}
    var p={goformId:"APN_PROC_EX",apn_action:"save",apn_mode:"manual",profile_name:f.profile_name,wan_dial:"*99#",pdp_type:f.pdp_type,pdp_select:"auto",index:profiles.length,ppp_auth_mode:f.ppp_auth_mode||"none",ppp_username:f.ppp_username||"",ppp_passtmp:f.ppp_passwd||""};
    if(f.pdp_type!=="IPv6")p.wan_apn=f.wan_apn;
    if(f.pdp_type!=="IP"){p.ipv6_wan_apn=f.wan_apn;p.ipv6_ppp_auth_mode=f.ppp_auth_mode||"none";p.ipv6_ppp_username=f.ppp_username||"";p.ipv6_ppp_passtmp=f.ppp_passwd||"";}
    await setAndNotify(p,"APN 配置已添加");
  }

  async function deleteApn() {
    var cache=state.cache.apn||{},p=(cache.profiles||[])[state.apnIndex];if(!p||p.profile_name==="Default")return;
    if(!(await confirmAction("删除 APN","确认删除配置“"+p.profile_name+"”吗？",true,"删除")))return;
    await setAndNotify({goformId:"APN_PROC_EX",apn_action:"delete",index:p.index,apn_mode:"manual"},"APN 已删除");state.apnIndex=0;
  }

  async function saveBandList(form) {
    var bands=qa('input[name="band"]',form).filter(function(x){return x.checked;}).map(function(x){return x.value;});if(!bands.length){toast("请至少选择一个频段","warning");return;}
    if(!(await confirmAction("应用频段列表","设备会自动重启以应用新的频段选择。",false,"应用")))return;
    await setAndNotify({goformId:"GOFORM_SET_BAND",band_list:bands.join(",")},"频段设置已提交",false);
  }

  async function saveBandMask(form) {
    var f=formObject(form);if(!f.work_lte_band){toast("频段掩码不能为空","warning");return;}
    if(!(await confirmAction("应用原生频段掩码","此操作将自动重启设备；错误掩码可能使蜂窝网络不可用。",true,"应用并重启")))return;
    await setAndNotify({goformId:"SET_FREQ_BAND",ping_google:"no",work_lte_band:f.work_lte_band},"频段掩码已提交",false);
  }

  async function atCommand(command) {
    var res=await api.set({goformId:"EXECUTE_AT_COMMAND",at_cmd:command});if(!res||res.result==null)throw new Error("基带未返回响应");return String(res.result);
  }

  async function readCellLock() {
    busy(true,"正在读取小区锁…");try{var result=await atCommand("AT+ZLTELC?");var nums=result.match(/\d+/g)||[];var field=q("#cell-lock-state");if(field)field.value=nums.length>=3?(nums[0]==="1"?"已锁定":"自动")+" · EARFCN "+nums[1]+" · PCI "+nums[2]:result;toast("小区锁状态已读取","success");}catch(err){toast(err.message,"error");}finally{busy(false);}
  }

  async function unlockCell() {
    if(!(await confirmAction("解除小区锁定","设备将恢复自动选择频点与小区。",false,"解锁")))return;
    busy(true);try{var r=await atCommand("AT+ZLTELC=0,65535,65535");if(r.indexOf("OK")<0)throw new Error(r);toast("小区锁已解除","success");await readCellLock();}catch(err){toast(err.message,"error");}finally{busy(false);}
  }

  async function lockCell(form) {
    var f=formObject(form),ear=Number(f.earfcn),pci=f.pci===""?null:Number(f.pci);if(!Number.isInteger(ear)||ear<1||ear>65535||pci!==null&&(!Number.isInteger(pci)||pci<0||pci>65535)){toast("请输入有效的 EARFCN / PCI","warning");return;}
    if(!(await confirmAction("锁定小区","锁定到指定频点可能中断当前网络，确认继续吗？",true,"锁定")))return;
    busy(true);try{var cmd="AT+ZLTELC=1,"+ear+(pci===null?"":","+pci);var r=await atCommand(cmd);if(r.indexOf("OK")<0)throw new Error(r);toast("小区锁定命令执行成功","success");await readCellLock();}catch(err){toast(err.message,"error");}finally{busy(false);}
  }

  async function reloadModem() {
    if(!(await confirmAction("热重载基带","移动网络会短暂断开，确认执行 CFUN 重载吗？",false,"重载")))return;
    busy(true,"正在重载基带…");try{var a=await atCommand("AT+CFUN=0");if(a.indexOf("OK")<0)throw new Error(a);await sleep(500);var b=await atCommand("AT+CFUN=1");if(b.indexOf("OK")<0)throw new Error(b);toast("基带热重载成功","success");}catch(err){toast(err.message,"error");}finally{busy(false);}
  }

  function validIPv4(ip) {
    var p=String(ip).split(".");return p.length===4&&p.every(function(x){return /^\d{1,3}$/.test(x)&&Number(x)>=0&&Number(x)<=255;});
  }
  function ipInt(ip){return String(ip).split(".").reduce(function(a,x){return (a*256+Number(x))>>>0;},0);}

  async function saveDhcp(form) {
    var f=formObject(form);if(![f.lan_ipaddr,f.lan_netmask,f.dhcpStart,f.dhcpEnd].every(validIPv4)){toast("请输入有效的 IPv4 地址","warning");return;}
    if(ipInt(f.dhcpStart)>ipInt(f.dhcpEnd)){toast("地址池起始地址不能大于结束地址","warning");return;}
    var mask=ipInt(f.lan_netmask),net=ipInt(f.lan_ipaddr)&mask;if(f.dhcpEnabled==="1"&&((ipInt(f.dhcpStart)&mask)!==net||(ipInt(f.dhcpEnd)&mask)!==net)){toast("DHCP 地址池必须位于 LAN 子网内","warning");return;}
    if(!(await confirmAction("保存 LAN 设置","设备将立即重启。若 LAN 地址发生变化，请改用新地址重新打开后台。",true,"保存并重启")))return;
    var p={goformId:"DHCP_SETTING",lanIp:f.lan_ipaddr,lanNetmask:f.lan_netmask,lanDhcpType:f.dhcpEnabled==="1"?"SERVER":"DISABLE",dhcp_reboot_flag:"1"};if(f.dhcpEnabled==="1"){p.dhcpStart=f.dhcpStart;p.dhcpEnd=f.dhcpEnd;p.dhcpLease=f.dhcpLease_hour;}
    await setAndNotify(p,"LAN 设置已提交，设备即将重启",false);
  }

  async function saveDns(form) {
    var f=formObject(form);if(f.dns_manual_enable==="1"&&!validIPv4(f.dhcpDns)){toast("请输入有效的 DNS IPv4 地址","warning");return;}
    await setAndNotify({goformId:"DNS_SETTING",dns_manual_enable:f.dns_manual_enable,dhcpDns:f.dhcpDns},"DNS 设置已应用");
  }

  async function saveDataLimit(form) {
    var f=formObject(form),size=Number(f.size),alert=Number(f.alert);if(!(size>0)||alert<1||alert>100){toast("请检查套餐额度与提醒阈值","warning");return;}
    var encoded=String(size);if(f.kind==="data"){var factor={MB:"1",GB:"1024",TB:"1048576"}[f.unit]||"1";encoded=size+"_"+factor;}
    await setAndNotify({goformId:"DATA_LIMIT_SETTING",data_volume_limit_switch:f.enabled,data_volume_limit_unit:f.kind,data_volume_limit_size:encoded,data_volume_alert_percent:String(alert)},"流量套餐已保存");
  }

  async function calibrateData(form) {
    var f=formObject(form),value=Number(f.value);if(value<0||!isFinite(value)){toast("请输入有效的校准数值","warning");return;}
    if(!(await confirmAction("校准用量","此操作会调整设备的月度统计基准，确认继续吗？",false,"校准")))return;
    var factor={MB:1,GB:1024,TB:1048576}[f.unit]||1;
    await setAndNotify({goformId:"FLOW_CALIBRATION_MANUAL",calibration_way:f.calibration_way,time:f.calibration_way==="time"?String(value):"0",data:f.calibration_way==="data"?String(Math.round(value*factor)):"0"},"用量校准已提交");
  }

  async function saveTime(form) {
    var f=formObject(form),date=String(f.date).split("-"),time=String(f.time).split(":");var tz=String(f.timezone_full).split("_");
    if(date.length<3||time.length<2){toast("请选择有效的日期与时间","warning");return;}
    await setAndNotify({goformId:"SNTP",manualsettime:f.manualsettime,sntp_server1_ip:f.sntp_server0,sntp_server2_ip:f.sntp_server1,sntp_server3_ip:f.sntp_server2,sntp_other_server0:"",sntp_other_server1:"",sntp_other_server2:"",timezone:tz[0],sntp_timezone_index:tz[1]||"0",DaylightEnabled:f.dst,time_year:date[0],time_month:date[1],time_day:date[2],time_hour:time[0],time_minute:time[1],sntp_second:time[2]||"00"},"时间设置已保存");
  }

  async function changePassword(form) {
    var f=formObject(form);if(f.newPassword!==f.confirmPassword){toast("两次输入的新密码不一致","warning");return;}if(String(f.newPassword).length<4||String(f.newPassword).length>20){toast("密码长度需要 4–20 位","warning");return;}
    var res=await setAndNotify({goformId:"CHANGE_PASSWORD",oldPassword:encode64(f.oldPassword),newPassword:encode64(f.newPassword)},"管理员密码已修改",false);
    if(okResult(res)){await sleep(500);renderLogin("密码已修改，请使用新密码登录");}
  }

  async function saveQuickBoot(form) {var f=formObject(form);await setAndNotify({goformId:"MGMT_CONTROL_POWER_ON_SPEED",mgmt_quicken_power_on:f.mgmt_quicken_power_on},"快速开机设置已保存");}

  async function saveImei(form) {
    var f=formObject(form);if(!/^\d{15}$/.test(f.imei)){toast("IMEI 必须为 15 位数字","warning");return;}
    if(!(await confirmAction("修改 IMEI","IMEI 修改需重启后生效。请确认输入准确并继续。",true,"修改")))return;
    await setAndNotify({goformId:"SET_IMEI_NUM",imei:f.imei},"IMEI 已写入，重启后生效");
  }

  async function toggleDeviceMode(on) {
    if(!(await confirmAction(on?"开启设备模式":"关闭设备模式","此操作需要重启设备后完全生效。",false,"继续")))return;
    await setAndNotify({goformId:"SET_DEVICE_MODE",debug_enable:on?"1":"0"},"设备模式设置已提交",false);
  }

  async function deviceAction(id,title,text,danger) {
    if(!(await confirmAction(title,text,danger,title)))return;
    await setAndNotify({goformId:id},title+"命令已提交",false);
  }

  async function executeAt(form) {
    var f=formObject(form),cmd=String(f.at_cmd||"").trim();if(!/^AT/i.test(cmd)){toast("AT 命令应以 AT 开头","warning");return;}
    busy(true,"正在执行 AT 命令…");try{var result=await atCommand(cmd);var out=q("#at-output");if(out){out.value+=(out.value?"\n\n":"")+"> "+cmd+"\n"+result;out.scrollTop=out.scrollHeight;}toast("命令执行完成","success");}catch(err){toast(err.message,"error");}finally{busy(false);}
  }

  function initTheme() {
    var saved=localStorage.getItem("argon-theme");var dark=saved?saved==="dark":window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",dark);
  }

  async function init() {
    initTheme();
    app.innerHTML='<main class="login-screen"><div class="busy-box"><span class="spinner"></span><span>正在连接设备…</span></div></main>';
    try{var res=await api.get("loginfo",{},false);if(res.loginfo==="ok")renderShell();else renderLogin("");}
    catch(err){renderLogin("暂时无法读取设备状态："+(err.message||"连接失败"));}
  }

  init();
})();
