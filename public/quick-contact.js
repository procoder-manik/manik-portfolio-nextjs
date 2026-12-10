/* Quick contact: one widget for the portfolio and every pitch website.
   It knows which project, service or website the visitor is looking at and starts the conversation with that attached:
   WhatsApp, email, or a message saved in the admin (and emailed to the owner).

   Setup: window.mhContactConfig = { home, siteName, owner, email, wa, side, mobileBottom, assistant, context }
   Context on a page: <div data-inquiry-type="project" data-inquiry-name="..." data-inquiry-category="..." hidden></div>
   Plain JavaScript inside a shadow root, so the page's own styles and this widget never touch each other. */
(function () {
  var c = window.mhContactConfig;
  if (!c || window.mhContact || !document.body) return;

  var home = String(c.home || '').replace(/\/$/, '');
  var KIND = { project: 'Project', service: 'Service', pitch: 'Website design', product: 'Product', 'case-study': 'Case study', page: 'Page' };
  var options = null, ctx = null, step = 'menu', method = 'message', touched = { subject: false, message: false }, state = {};

  function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }

  /* What is the visitor looking at right now? Read when the widget opens, so it follows page changes. */
  function detect() {
    if (c.context && c.context.name) return c.context;
    var el = document.querySelector('[data-inquiry-name]');
    if (el) return { type: el.getAttribute('data-inquiry-type') || 'page', name: el.getAttribute('data-inquiry-name'), category: el.getAttribute('data-inquiry-category') || '' };
    var path = location.pathname.replace(/\/+$/, '');
    if (!path) return { type: '', name: '', category: '' };
    var h = document.querySelector('main h1, h1');
    return { type: 'page', name: h ? h.textContent.replace(/\s+/g, ' ').trim().slice(0, 100) : '', category: path.split('/')[1] || '' };
  }

  function subjectFor(x) { return x.name ? 'Inquiry about ' + x.name : 'Project inquiry'; }
  function messageFor(x) {
    var hi = 'Hi ' + (c.owner || 'Manik') + ', ';
    if (!x.name || x.type === 'page' || !x.type) return hi + 'I visited your website and would like to discuss a project. Could we talk about the details?';
    if (x.type === 'service') return hi + 'I was looking at your ' + x.name + ' service. I would like to discuss it for my business. Could we talk about the details?';
    if (x.type === 'pitch') return hi + 'I saw the website you designed for ' + x.name + '. I liked it and would like to talk about it. Could we discuss the details?';
    if (x.type === 'product') return hi + 'I was looking at ' + x.name + ' and have a question about it.';
    return hi + 'I visited your portfolio and really liked your ' + x.name + ' project. I would like to discuss a similar website for my business. Could we discuss the details?';
  }
  /* The details added under a WhatsApp or email message. */
  function footer() {
    var lines = [];
    if (state.item.name) lines.push((KIND[state.item.type] || 'About') + ': ' + state.item.name + (state.item.category ? ' (' + state.item.category + ')' : ''));
    lines.push('Page: ' + location.href.split('?card=1')[0]);
    lines.push('Seen on: ' + (c.siteName || location.hostname));
    return lines.join('\n');
  }

  var host = document.createElement('mh-contact');
  host.style.cssText = 'all:initial;position:fixed;z-index:2147483001';
  document.body.appendChild(host);
  var root = host.attachShadow({ mode: 'open' });
  var side = c.side === 'right' ? 'right' : 'left';
  // Phones: 14px from the bottom; pitch websites pass their own height.
  var mb = c.mobileBottom || 14;
  var css = ':host{all:initial}*{box-sizing:border-box;margin:0;padding:0;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,"Hind Siliguri",sans-serif}'
    + '.w{--bg:#fff;--ink:#0f1b3d;--body:#475569;--mut:#64748b;--line:#e4eaf3;--soft:#f5f8fd;color:var(--ink);font-size:14px;line-height:1.5}'
    + '.w.dark{--bg:#0e1630;--ink:#f1f5ff;--body:#c6cfe2;--mut:#8c99b6;--line:#24325c;--soft:#172244}'
    + '.tex{color:#fff;background-color:#2563eb;background-image:radial-gradient(circle at 90% -12%,rgba(255,255,255,.26) 0 26%,transparent 26.5%),radial-gradient(circle at 106% 46%,rgba(255,255,255,.13) 0 26%,transparent 26.5%),linear-gradient(125deg,#1d4ed8,#2563eb 45%,#0ea5e9 82%,#22d3ee)}'
    + '.fab{position:fixed;' + side + ':20px;bottom:20px;height:56px;min-width:56px;padding:0 18px;display:flex;align-items:center;justify-content:center;gap:9px;border:0;border-radius:999px;cursor:pointer;font-weight:700;font-size:14px;box-shadow:0 16px 34px -12px rgba(37,99,235,.75);transition:transform .2s}'
    + '.fab:hover{transform:translateY(-2px)}.fab svg{width:22px;height:22px}'
    + '.panel{position:fixed;' + side + ':20px;bottom:88px;width:370px;max-height:min(640px,calc(100vh - 110px));display:flex;flex-direction:column;overflow:hidden;background:var(--bg);border:1px solid var(--line);border-radius:24px;box-shadow:0 34px 80px -28px rgba(10,18,48,.55);animation:up .28s cubic-bezier(.16,1,.3,1)}'
    + '@keyframes up{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}'
    + '.head{padding:18px 18px 16px;display:flex;gap:12px;align-items:flex-start}.head h2{font-size:17px;font-weight:800;line-height:1.3;color:#fff}.head p{font-size:12.5px;opacity:.88;margin-top:2px}'
    + '.x,.back{border:0;cursor:pointer;color:#fff;background:rgba(255,255,255,.18);border-radius:999px;width:32px;height:32px;flex:none;font-size:19px;line-height:1}.x{margin-left:auto}'
    + '.body{padding:16px;overflow-y:auto;-webkit-overflow-scrolling:touch}'
    + '.about{display:flex;gap:10px;align-items:center;background:var(--soft);border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin-bottom:12px}.about span{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--mut);display:block}.about b{font-size:14px;color:var(--ink);word-break:break-word}'
    + '.opt{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:var(--bg);border:1px solid var(--line);border-radius:16px;padding:12px;margin-bottom:8px;cursor:pointer;color:var(--ink);transition:border-color .2s,transform .2s}'
    + '.opt:hover{border-color:#2563eb;transform:translateY(-1px)}.ico{width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;color:#fff;flex:none}.ico svg{width:20px;height:20px}.opt b{display:block;font-size:14.5px}.opt small{display:block;color:var(--mut);font-size:12px}'
    + '.link{display:block;width:100%;background:none;border:0;color:var(--mut);cursor:pointer;font-size:12.5px;text-decoration:underline;padding:8px}'
    + 'label{display:block;font-size:12px;font-weight:600;color:var(--body);margin:10px 0 4px}'
    + 'input,select,textarea{width:100%;border:1px solid var(--line);background:var(--bg);color:var(--ink);border-radius:12px;padding:10px 12px;font-size:14px;outline:none}input:focus,select:focus,textarea:focus{border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.16)}textarea{resize:vertical;min-height:104px}'
    + '.seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:var(--soft);border:1px solid var(--line);border-radius:999px;padding:4px}.seg button{border:0;background:none;color:var(--mut);cursor:pointer;border-radius:999px;padding:7px 4px;font-size:12.5px;font-weight:600}.seg button[aria-pressed=true]{background:var(--bg);color:var(--ink);box-shadow:0 2px 8px -3px rgba(15,27,61,.3)}'
    + '.go{display:flex;width:100%;justify-content:center;align-items:center;gap:8px;border:0;border-radius:999px;padding:13px;font-size:15px;font-weight:700;cursor:pointer;margin-top:14px;text-decoration:none}.go:disabled{opacity:.6;cursor:default}'
    + '.err{color:#dc2626;font-size:12.5px;margin-top:8px}.note{color:var(--mut);font-size:11.5px;margin-top:8px;text-align:center}.done{text-align:center;padding:22px 6px}.done .ico{margin:0 auto 12px;width:56px;height:56px;border-radius:999px;background:#059669}.done b{font-size:17px}.done p{color:var(--body);margin-top:6px}.hp{position:absolute;left:-9999px}'
    + '.ask{margin-top:6px;padding-top:12px;border-top:1px solid var(--line)}.ask label{margin:0 0 6px}.askrow{display:flex;gap:8px}.askrow input{border-radius:999px}.askrow button{width:44px;height:44px;flex:none;border:0;border-radius:999px;cursor:pointer;display:grid;place-items:center}.askrow button svg{width:18px;height:18px}'
    + '.dim{display:none}'
    + '@media(max-width:640px){.fab{touch-action:none;' + side + ':14px;bottom:calc(var(--mb,' + mb + 'px) + env(safe-area-inset-bottom));padding:0}.fab em{display:none}'
    + '.dim{display:block;position:fixed;inset:0;background:rgba(8,14,34,.5);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}'
    + '.panel{left:12px;right:12px;top:12px;bottom:12px;margin:auto 0;width:auto;height:fit-content;max-height:calc(100% - 24px);border-radius:24px}input,select,textarea{font-size:16px}.w.open .fab{display:none}}'
    + '@media print{.w{display:none}}@media(prefers-reduced-motion:reduce){.panel{animation:none}.fab,.opt{transition:none}}';

  var I = {
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-.7-.3-1.4-.7-2-1.2-.5-.5-1-1.1-1.4-1.8-.1-.2 0-.4.1-.5l.4-.4c.1-.2.2-.3.2-.5 0-.1 0-.3-.1-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.6.6-.9 1.3-.9 2.1.1.9.4 1.8 1 2.6 1.1 1.6 2.5 2.9 4.2 3.7.5.2.9.4 1.3.5.5.2 1.100.1 1.5.1.5-.1 1.500-.6 1.700-1.2.200-.600.200-1.100.100-1.200l-.4-.2Z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4Z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  };

  var style = document.createElement('style'); style.textContent = css; root.appendChild(style);
  var w = document.createElement('div'); w.className = 'w'; root.appendChild(w);
  /* Follow the page: above the installed app's bottom tab bar (html[data-appbar]), and out of the way while the phone menu is open (html[data-menu-open]). */
  function follow() { var d = document.documentElement; w.style.setProperty('--mb', (mb + (d.hasAttribute('data-appbar') ? 72 : 0)) + 'px'); host.style.display = (d.hasAttribute('data-menu-open') && !w.classList.contains('open')) || d.hasAttribute('data-chat-open') ? 'none' : ''; }
  follow(); if (window.MutationObserver) new MutationObserver(follow).observe(document.documentElement, { attributes: true, attributeFilter: ['data-appbar', 'data-menu-open', 'data-chat-open'] });
  var fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'fab tex'; fab.setAttribute('aria-label', 'Contact ' + (c.owner || 'Manik')); fab.setAttribute('aria-expanded', 'false');
  fab.innerHTML = I.chat + '<em style="font-style:normal">Contact me</em>';
  var panel = null;
  w.appendChild(fab);

  /* Phones: drag the button anywhere. It snaps to the nearest side, never sits on the app's tab bar, and remembers the spot. */
  var KEY = 'mh-fab-pos', phone = window.matchMedia ? window.matchMedia('(max-width:640px)') : { matches: false }, drag = null, moved = false;
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (x) { return null; } }
  function minBottom() { return mb + (document.documentElement.hasAttribute('data-appbar') ? 72 : 0); }
  function place() {
    var p = load(), f = fab.style;
    if (!p || !phone.matches) { f.left = f.right = f.top = f.bottom = ''; return; }
    var max = Math.max(minBottom(), window.innerHeight - 56 - 90);
    f.top = ''; f.left = p.side === 'left' ? '14px' : 'auto'; f.right = p.side === 'right' ? '14px' : 'auto';
    f.bottom = 'calc(' + Math.min(max, Math.max(minBottom(), p.bottom)) + 'px + env(safe-area-inset-bottom))';
  }
  fab.addEventListener('pointerdown', function (ev) {
    if (!phone.matches || ev.button > 0) return;
    var r = fab.getBoundingClientRect(); drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: ev.clientX - r.left, dy: ev.clientY - r.top }; moved = false; try { fab.setPointerCapture(ev.pointerId); } catch (x) {}
  });
  fab.addEventListener('pointermove', function (ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    if (!moved && Math.abs(ev.clientX - drag.x) + Math.abs(ev.clientY - drag.y) < 8) return;
    if (!moved) { moved = true; fab.style.transition = 'none'; }
    ev.preventDefault();
    var W = window.innerWidth, H = window.innerHeight;
    fab.style.right = 'auto'; fab.style.bottom = 'auto';
    fab.style.left = Math.min(W - 60, Math.max(4, ev.clientX - drag.dx)) + 'px';
    fab.style.top = Math.min(H - 60, Math.max(60, ev.clientY - drag.dy)) + 'px';
  });
  function drop(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    drag = null; if (!moved) return;
    var r = fab.getBoundingClientRect();
    try { localStorage.setItem(KEY, JSON.stringify({ side: r.left + 28 < window.innerWidth / 2 ? 'left' : 'right', bottom: Math.round(window.innerHeight - r.bottom) })); } catch (x) {}
    fab.style.transition = 'left .2s,right .2s,bottom .2s'; place();
    setTimeout(function () { fab.style.transition = ''; }, 250);
  }
  fab.addEventListener('pointerup', drop); fab.addEventListener('pointercancel', drop);
  // A drag is not a tap: stop the click that follows it from opening the panel.
  fab.addEventListener('click', function (ev) { if (moved) { moved = false; ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
  place(); window.addEventListener('resize', place);
  if (phone.addEventListener) phone.addEventListener('change', place);
  if (window.MutationObserver) new MutationObserver(place).observe(document.documentElement, { attributes: true, attributeFilter: ['data-appbar'] });

  function loadOptions() {
    if (options) return;
    options = { groups: [] };
    fetch(home + '/api/inquiry/options').then(function (r) { return r.json(); }).then(function (j) { options = j; if (step === 'form') fillSelect(); }).catch(function () {});
  }

  function open() {
    ctx = detect();
    state = { item: { type: ctx.type, name: ctx.name, category: ctx.category }, name: state.name || '', email: state.email || '', phone: state.phone || '' };
    state.subject = subjectFor(state.item); state.message = messageFor(state.item); touched = { subject: false, message: false };
    step = 'menu';
    if (!panel) { panel = document.createElement('div'); panel.className = 'panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Quick contact'); w.appendChild(panel); }
    w.classList.toggle('dark', document.documentElement.getAttribute('data-theme') === 'dark');
    w.classList.add('open'); fab.setAttribute('aria-expanded', 'true');
    if (!dim) { dim = document.createElement('div'); dim.className = 'dim'; dim.addEventListener('click', close); w.insertBefore(dim, panel); }
    fit();
    loadOptions(); render();
  }
  function close() { if (dim) { dim.remove(); dim = null; } if (panel) { panel.remove(); panel = null; } w.classList.remove('open'); fab.setAttribute('aria-expanded', 'false'); }

  /* Phones: center the popup in the part of the screen the keyboard leaves visible. */
  var dim = null, vv = window.visualViewport;
  function fit() {
    if (!panel) return;
    if (!vv || !phone.matches) { panel.style.top = panel.style.bottom = ''; return; }
    panel.style.top = (vv.offsetTop + 12) + 'px'; panel.style.bottom = Math.max(12, window.innerHeight - vv.height - vv.offsetTop + 12) + 'px';
  }
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }

  function head(title, sub, back) {
    return '<div class="head tex">' + (back ? '<button type="button" class="back" data-act="menu" aria-label="Back">&lsaquo;</button>' : '') + '<div><h2>' + e(title) + '</h2><p>' + e(sub) + '</p></div><button type="button" class="x" data-act="close" aria-label="Close">&times;</button></div>';
  }
  function aboutBox() {
    if (!state.item.name) return '';
    return '<div class="about"><div><span>' + e('You are viewing' + (state.item.category ? ' · ' + state.item.category : '')) + '</span><b>' + e(state.item.name) + '</b></div></div>';
  }
  function option(act, color, icon, title, sub) {
    return '<button type="button" class="opt" data-act="' + act + '"><span class="ico" style="background:' + color + '">' + icon + '</span><span><b>' + title + '</b><small>' + sub + '</small></span></button>';
  }

  function render() {
    if (!panel) return;
    if (step === 'menu') {
      panel.innerHTML = head('Talk to ' + (c.owner || 'Manik'), c.context ? 'The designer of this website. Pick how to get in touch.' : 'Pick how you want to get in touch.') + '<div class="body">' + aboutBox()
        + (c.wa ? option('whatsapp', '#25d366', I.wa, 'WhatsApp', 'Start a chat with your message ready') : '')
        + (c.email ? option('email', '#0ea5e9', I.mail, 'Email', 'Opens your email app, already filled in') : '')
        + option('message', '#2563eb', I.send, 'Send a message here', 'No app needed, I reply by email')
        + (c.assistant ? '<form class="ask" data-ask><label for="q-ask">Have a quick question? Chat with my assistant</label><div class="askrow"><input id="q-ask" maxlength="300" placeholder="Type your question" autocomplete="off"><button type="submit" class="tex" aria-label="Ask">' + I.send + '</button></div></form>' : '')
        + '</div>';
    } else if (step === 'form') {
      var m = method;
      panel.innerHTML = head(m === 'whatsapp' ? 'WhatsApp message' : m === 'email' ? 'Email inquiry' : 'Send a message', 'Check the details, change anything you like.', true)
        + '<form class="body" novalidate>'
        + '<label for="q-item">Selected project or service</label><select id="q-item"></select>'
        + '<label for="q-subject">Subject</label><input id="q-subject" maxlength="120" value="' + e(state.subject) + '">'
        + '<label for="q-msg">Message</label><textarea id="q-msg" maxlength="3000">' + e(state.message) + '</textarea>'
        + '<label>Contact method</label><div class="seg">' + [['whatsapp', 'WhatsApp'], ['email', 'Email'], ['message', 'Message box']].filter(function (x) { return x[0] === 'message' || (x[0] === 'whatsapp' ? c.wa : c.email); }).map(function (x) { return '<button type="button" data-method="' + x[0] + '" aria-pressed="' + (x[0] === m) + '">' + x[1] + '</button>'; }).join('') + '</div>'
        + (m === 'message' ? '<label for="q-name">Your name</label><input id="q-name" autocomplete="name" maxlength="100" value="' + e(state.name) + '"><label for="q-email">Your email</label><input id="q-email" type="email" autocomplete="email" maxlength="160" value="' + e(state.email) + '"><label for="q-phone">Phone or WhatsApp (optional)</label><input id="q-phone" autocomplete="tel" maxlength="40" value="' + e(state.phone) + '"><input class="hp" id="q-website" tabindex="-1" autocomplete="off" aria-hidden="true">' : '')
        + '<div class="err" role="alert"></div>'
        + '<button type="submit" class="go tex">' + (m === 'whatsapp' ? I.wa.replace('<svg', '<svg width="18" height="18"') + 'Open WhatsApp' : m === 'email' ? 'Open email' : 'Send message') + '</button>'
        + (m === 'message' ? '' : '<p class="note">The project and page link are added under your message.</p>')
        + '</form>';
      fillSelect();
    } else {
      panel.innerHTML = head('Message sent', 'Thank you.') + '<div class="body done"><div class="ico">' + I.check.replace('<svg', '<svg width="28" height="28"') + '</div><b>I have your message</b><p>I usually reply within one working day, to ' + e(state.email) + '.</p></div>';
    }
  }

  function fillSelect() {
    var sel = panel && panel.querySelector('#q-item'); if (!sel) return;
    var list = (options && options.groups) || [], found = false, flat = [];
    var html = list.map(function (g) {
      return '<optgroup label="' + e(g.label) + '">' + g.items.map(function (it) {
        var i = flat.push({ type: g.type, name: it.name, category: it.category }) - 1;
        var on = !found && it.name === state.item.name; if (on) found = true;
        return '<option value="' + i + '"' + (on ? ' selected' : '') + '>' + e(it.name) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
    var top = state.item.name && !found ? '<option value="current" selected>' + e(state.item.name) + '</option>' : '';
    sel.innerHTML = top + '<option value="none"' + (!state.item.name ? ' selected' : '') + '>Something else / general question</option>' + html;
    var current = state.item;
    sel.onchange = function () {
      state.item = sel.value === 'current' ? current : sel.value === 'none' ? { type: '', name: '', category: '' } : flat[Number(sel.value)];
      if (!touched.subject) { state.subject = subjectFor(state.item); panel.querySelector('#q-subject').value = state.subject; }
      if (!touched.message) { state.message = messageFor(state.item); panel.querySelector('#q-msg').value = state.message; }
    };
  }

  function track(name) { try { if (window.gtag) window.gtag('event', 'generate_lead', { method: name }); } catch (_) {} }

  function submit(form) {
    var err = panel.querySelector('.err'), btn = panel.querySelector('.go');
    err.textContent = '';
    if (!state.message.trim()) { err.textContent = 'Write a short message first.'; return; }
    if (method === 'whatsapp' || method === 'email') {
      var url = method === 'whatsapp'
        ? 'https://wa.me/' + c.wa + '?text=' + encodeURIComponent(state.message + '\n\n' + footer())
        : 'mailto:' + c.email + '?subject=' + encodeURIComponent(state.subject) + '&body=' + encodeURIComponent(state.message + '\n\n' + footer()).replace(/%0A/g, '%0D%0A');
      var a = document.createElement('a'); a.href = url; a.target = method === 'whatsapp' ? '_blank' : '_self'; a.rel = 'noopener';
      if (method === 'email' && c.context) a.target = '_blank';
      root.appendChild(a); a.click(); a.remove(); track(method); return;
    }
    if (!state.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email.trim())) { err.textContent = 'Add your name and a valid email so I can reply.'; return; }
    if (state.message.trim().length < 10) { err.textContent = 'Write at least 10 characters.'; return; }
    btn.disabled = true; btn.textContent = 'Sending…';
    var hp = form.querySelector('#q-website');
    // Sent as plain text so it also works from the sandboxed pitch websites without a preflight request.
    fetch(home + '/api/contact', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({
      name: state.name.trim(), email: state.email.trim(), phone: state.phone.trim(), subject: state.subject, message: state.message.trim(),
      service: state.item.name, category: state.item.category || KIND[state.item.type] || '', pageUrl: location.href, siteName: c.siteName, source: 'quick', website: hp ? hp.value : '',
    }) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Could not send.'); }); })
      .then(function () { step = 'done'; render(); track('message'); })
      .catch(function (x) { btn.disabled = false; btn.textContent = 'Send message'; err.textContent = (x.message || 'Could not send.') + ' You can use WhatsApp or email instead.'; });
  }

  fab.addEventListener('click', function () { if (panel) close(); else open(); });
  w.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target.closest('[data-act],[data-method]') : null; if (!t) return;
    var act = t.getAttribute('data-act'), m = t.getAttribute('data-method');
    if (m) { method = m; render(); return; }
    if (act === 'close') close();
    else if (act === 'menu') { step = 'menu'; render(); }
    else if (act === 'assistant') { close(); window.dispatchEvent(new CustomEvent('mh-open-chat')); }
    else if (act) { method = act; step = 'form'; render(); }
  });
  w.addEventListener('input', function (ev) {
    var id = ev.target.id, v = ev.target.value;
    if (id === 'q-subject') { state.subject = v; touched.subject = true; }
    else if (id === 'q-msg') { state.message = v; touched.message = true; }
    else if (id === 'q-name') state.name = v; else if (id === 'q-email') state.email = v; else if (id === 'q-phone') state.phone = v;
  });
  w.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (ev.target.hasAttribute('data-ask')) { var q = ev.target.querySelector('input').value.trim(); close(); window.dispatchEvent(new CustomEvent('mh-open-chat', { detail: { q: q } })); return; }
    submit(ev.target);
  });
  // Keys typed in the form never trigger the page's own shortcuts.
  w.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') close(); ev.stopPropagation(); });

  window.mhContact = { open: open, close: close };
})();
