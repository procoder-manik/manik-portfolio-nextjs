import { WIDGET_SRC } from './quick-contact';
import 'server-only';
import { Page, Landing, PitchSite } from './models';
import { SYSTEM_PAGES } from './system-pages';
import { siteUrl } from './utils';

/* The address visitors actually use. Behind the hosting proxy the server only knows itself as https://0.0.0.0:3000,
   so the host the visitor typed (forwarded by the proxy) is used, and the site address from settings when that is missing. */
export function publicOrigin(h) {
  const host = (h.get('x-forwarded-host') || h.get('host') || '').split(',')[0].trim();
  const proto = (h.get('x-forwarded-proto') || '').split(',')[0].trim() || 'https';
  if (host && !/^(0\.0\.0\.0|\[?::\]?|\[::1\])(:\d+)?$/.test(host)) return `${/^(localhost|127\.)/.test(host) ? 'http' : proto}://${host}`;
  return siteUrl();
}

/* Pitch websites (Admin > Pitch websites): one-page sites made for one prospect, shown at yoursite.com/<slug>.
   The page is the saved HTML exactly as written. Nothing of this site (header, footer, styles, scripts) is added, and the page runs
   in a browser sandbox, so its code cannot read this site's cookies or call the admin, and this site's code never touches it.
   The only addition is a small credit strip at the end, drawn inside its own shadow root so neither side's CSS can reach the other. */

/* Top-level addresses this site already uses. A pitch website can never take one of them. */
const RESERVED = new Set(['admin', 'api', 'account', 'apps', 'blog', 'case-studies', 'checkout', 'contact', 'faq', 'forms', 'help', 'invoice', 'order',
  'portfolio', 'pricing', 'resume', 'service-areas', 'services', 'media', 'og', 'seed', 'docs', '_next', 'feed.xml', 'sitemap.xml', 'robots.txt', 'llms.txt',
  'llms-full.txt', 'icon.svg', 'favicon.ico', 'support', 'help-center', 'helpcenter', 'knowledge-base', 'home']);

const fail = (msg) => { throw Object.assign(new Error(msg), { status: 400 }); };

/* Throws when the address is taken by this site or by another page, landing page or pitch website. */
export async function assertFreeAddress(slug, { kind, id } = {}) {
  const s = String(slug || '').trim();
  if (!s) fail('Give the website an address (URL slug).');
  if (kind === 'pitch-sites' && (RESERVED.has(s) || SYSTEM_PAGES.some((d) => d.slug === s))) fail(`The address /${s} is used by your own site. Pick another URL slug.`);
  const not = (k) => (kind === k && id ? { _id: { $ne: id } } : {});
  const [page, landing, pitch] = await Promise.all([
    kind === 'pages' ? null : Page.exists({ slug: s, trashedAt: null }),
    kind === 'landings' ? null : Landing.exists({ trashedAt: null, $or: [{ slug: s }, { aliases: s }] }),
    PitchSite.exists({ slug: s, trashedAt: null, ...not('pitch-sites') }),
  ]);
  if (page) fail(`The address /${s} belongs to one of your pages. Pick another URL slug.`);
  if (landing) fail(`The address /${s} belongs to one of your landing pages. Pick another URL slug.`);
  if (pitch) fail(`The address /${s} belongs to a pitch website. Pick another URL slug.`);
}

/* Link-preview fetchers and crawlers. They open the link when you paste it in a chat, which is not the client looking at it. */
export const isBot = (ua = '') => /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|slack|discord|linkedin|skype|embedly|vkshare|headless|lighthouse|curl|wget|python|node-fetch/i.test(ua);
export const deviceOf = (ua = '') => (/ipad|tablet/i.test(ua) ? 'Tablet' : /mobi|android|iphone/i.test(ua) ? 'Phone' : 'Computer');

const esc = (v = '') => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = String.fromCharCode(0x2028); const PS = String.fromCharCode(0x2029);
const BS = String.fromCharCode(92);
const json = (v) => JSON.stringify(v).replace(/</g, BS + 'u003c').split(LS).join(BS + 'u2028').split(PS).join(BS + 'u2029');

/* The credit strip and the floating "want this website?" card. Drawn in a closed shadow root: the page's CSS cannot restyle it and its CSS cannot leak out. */
function creditScript(cfg) {
  return `<script>(function(){var c=${json(cfg)};function e(s){return String(s==null?'':s).replace(/[&<>"']/g,function(x){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]})}
function go(ev){try{if(c.beacon&&navigator.sendBeacon)navigator.sendBeacon(c.beacon,'click')}catch(_){}if(c.ownLink&&window.mhContact&&ev){ev.preventDefault();window.mhContact.open()}}
var h=document.createElement('mh-credit');h.style.cssText='display:block!important;all:initial;display:block!important;position:relative;z-index:2147483000';document.body.appendChild(h);
var r=h.attachShadow?h.attachShadow({mode:'closed'}):h;
var css=':host{all:initial}*{box-sizing:border-box;margin:0;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}'
+'.s{background:#0b0d12;color:#c9ced8;padding:22px 20px calc(22px + env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;gap:12px 20px;align-items:center;justify-content:center;text-align:center;font-size:14px;line-height:1.5;border-top:1px solid rgba(255,255,255,.08)}'
+'.s b{color:#fff;font-weight:700}.s a.n{color:#fff;text-decoration:none;border-bottom:1px solid rgba(255,255,255,.35)}'
+'.b{display:inline-flex;align-items:center;gap:8px;background:'+c.accent+';color:#fff!important;text-decoration:none;font-weight:700;font-size:14px;padding:10px 18px;border-radius:999px;box-shadow:0 10px 24px -10px '+c.accent+';transition:transform .2s}.b:hover{transform:translateY(-2px)}'
+'.p{position:fixed;right:20px;bottom:20px;max-width:330px;background:rgba(11,13,18,.92);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#e6e9ef;border:1px solid rgba(255,255,255,.14);border-radius:18px;padding:16px 18px 16px 16px;box-shadow:0 24px 60px -18px rgba(0,0,0,.6);font-size:14px;line-height:1.45;opacity:0;transform:translateY(16px);pointer-events:none;transition:opacity .45s,transform .45s}'
+'.p.on{opacity:1;transform:none;pointer-events:auto}.p strong{display:block;color:#fff;font-size:15px;margin-bottom:4px}.p .b{margin-top:12px}'
+'.x{position:absolute;top:8px;right:10px;background:none;border:0;color:#9aa3b2;font-size:18px;line-height:1;cursor:pointer;padding:4px}'
+'@media(max-width:899px){.p{display:none}.s{padding-bottom:calc(92px + env(safe-area-inset-bottom))}}@media(prefers-reduced-motion:reduce){.p,.b{transition:none}}'+(c.lift?'.p{bottom:80px}':'');
var link='<a class="b" href="'+e(c.url)+'" target="_top" data-go>'+e(c.label)+' &rarr;</a>';
var html='<style>'+css+'</style><div class="s"><span>'+(c.client?'Website concept for <b>'+e(c.client)+'</b> &middot; ':'')+e(c.text)+' <a class="n" href="'+e(c.home)+'" target="_top">'+e(c.owner)+'</a></span>'+link+'</div>';
if(c.pill)html+='<div class="p" role="dialog" aria-label="'+e(c.ask)+'"><button class="x" type="button" aria-label="Close">&times;</button><strong>'+e(c.ask)+'</strong>'+e(c.sub)+'<br>'+link+'</div>';
r.innerHTML=html;
Array.prototype.forEach.call(r.querySelectorAll('[data-go]'),function(a){a.addEventListener('click',go)});
var p=r.querySelector('.p');if(p){var shut=false;r.querySelector('.x').addEventListener('click',function(){shut=true;p.classList.remove('on')});
var strip=r.querySelector('.s'),atEnd=false;if(window.IntersectionObserver&&strip)new IntersectionObserver(function(x){atEnd=x[0].isIntersecting;t()}).observe(strip);var t=function(){var d=document.documentElement,max=(d.scrollHeight-innerHeight)||1;if(!shut&&!atEnd&&scrollY/max>.3)p.classList.add('on');else p.classList.remove('on')};addEventListener('scroll',t,{passive:true});setTimeout(t,6000)}
})();</script>`;
}

/* Every design of a pitch website, in order: design 1 is the main HTML, then the extra ones that have HTML. */
export function designList(site) {
  const main = { key: site.mainKey || 'main', name: String(site.designName || '').trim() || 'Design 1', html: site.html || '' };
  const more = (site.designs || []).filter((d) => d && String(d.html || '').trim()).map((d, i) => ({ key: d.key || `d${i + 2}`, name: String(d.name || '').trim() || `Design ${i + 2}`, html: d.html }));
  return [main, ...more];
}

/* The design switcher, shown only when a website has two designs or more. A slim glass pill (bottom centre on computers, top centre
   on phones, where it tucks away while scrolling down) with previous / next, a menu of all designs, and "I like this one",
   which sends the chosen design to the owner. Drawn in a closed shadow root, like the credit strip, so the design is never restyled. */
function switcherScript(cfg) {
  return `<script>(function(){var c=${json(cfg)};if(window.__mhDesigns)return;window.__mhDesigns=1;
function e(s){return String(s==null?'':s).replace(/[&<>"']/g,function(x){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]})}
var n=c.designs.length,cur=c.cur,liked=c.liked;
function url(i){var u=new URL(location.href);if(i===0)u.searchParams.delete('d');else u.searchParams.set('d',String(i+1));return u.pathname+u.search}
function go(i){i=(i+n)%n;if(i===cur)return;bar.classList.add('busy');location.href=url(i)}
var h=document.createElement('mh-designs');h.style.cssText='all:initial;position:fixed;z-index:2147483600;inset:auto;display:block';document.body.appendChild(h);
var r=h.attachShadow?h.attachShadow({mode:'closed'}):h;
var A=c.accent;
var css=':host{all:initial}*{box-sizing:border-box;margin:0;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;-webkit-tap-highlight-color:transparent}'
+'button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}'
+'.bar{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:2px;height:42px;padding:0 4px;border-radius:999px;background:rgba(14,16,22,.78);backdrop-filter:blur(16px) saturate(1.4);-webkit-backdrop-filter:blur(16px) saturate(1.4);border:1px solid rgba(255,255,255,.14);box-shadow:0 12px 32px -12px rgba(0,0,0,.55);color:#f2f4f8;font-size:13px;line-height:1;transition:transform .35s cubic-bezier(.16,1,.3,1),opacity .35s;animation:in .5s cubic-bezier(.16,1,.3,1) both}'
+'@keyframes in{from{opacity:0;transform:translate(-50%,14px)}}'
+'.bar.busy{opacity:.55;pointer-events:none}'
+'.ar{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:#cfd4de;transition:background .2s,color .2s}.ar:hover{background:rgba(255,255,255,.1);color:#fff}'
+'.lb{display:flex;align-items:center;gap:8px;height:34px;padding:0 10px;border-radius:999px;white-space:nowrap;transition:background .2s}.lb:hover{background:rgba(255,255,255,.1)}'
+'.dots{display:flex;gap:4px}.dots i{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.3);transition:all .25s}.dots i.on{width:16px;border-radius:9px;background:#fff}'
+'.nm{max-width:150px;overflow:hidden;text-overflow:ellipsis;font-weight:600}.ct{color:#9aa3b2;font-variant-numeric:tabular-nums}'
+'.sep{width:1px;height:20px;background:rgba(255,255,255,.16);margin:0 3px}'
+'.lk{display:flex;align-items:center;gap:6px;height:34px;padding:0 13px 0 11px;border-radius:999px;font-weight:600;transition:background .2s,transform .2s}.lk:hover{background:rgba(255,255,255,.1)}.lk svg{transition:transform .25s}.lk:active svg{transform:scale(.85)}'
+'.lk.on{background:'+A+';color:#fff}.lk.on:hover{background:'+A+'}'
+'.menu{position:fixed;left:50%;bottom:calc(70px + env(safe-area-inset-bottom));transform:translate(-50%,8px);min-width:260px;max-width:calc(100vw - 24px);padding:6px;border-radius:18px;background:rgba(14,16,22,.94);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.14);box-shadow:0 24px 60px -20px rgba(0,0,0,.6);color:#f2f4f8;font-size:14px;opacity:0;pointer-events:none;transition:opacity .2s,transform .25s cubic-bezier(.16,1,.3,1)}'
+'.menu.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}'
+'.menu p{padding:8px 10px 6px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#8b93a3}'
+'.it{display:flex;width:100%;align-items:center;gap:10px;padding:10px;border-radius:12px;text-align:left;transition:background .15s}.it:hover,.it:focus-visible{background:rgba(255,255,255,.08);outline:0}'
+'.it .n{display:grid;place-items:center;width:24px;height:24px;border-radius:8px;background:rgba(255,255,255,.1);font-size:12px;font-weight:700;flex:none}.it.cur .n{background:#fff;color:#0e1016}'
+'.it .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.it .h{color:#ff6b8a;flex:none}.it .k{color:#8b93a3;font-size:12px;flex:none}'
+'.tip{position:fixed;left:50%;bottom:calc(70px + env(safe-area-inset-bottom));transform:translate(-50%,6px);padding:8px 12px;border-radius:10px;background:#fff;color:#0e1016;font-size:13px;font-weight:600;white-space:nowrap;box-shadow:0 10px 30px -10px rgba(0,0,0,.4);opacity:0;transition:opacity .3s,transform .3s;pointer-events:none}.tip.on{opacity:1;transform:translate(-50%,0)}'
+'.ov{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,10,16,.55);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);opacity:0;pointer-events:none;transition:opacity .25s}.ov.on{opacity:1;pointer-events:auto}'
+'.dlg{width:100%;max-width:400px;border-radius:22px;background:#fff;color:#141821;padding:22px;box-shadow:0 30px 80px -24px rgba(0,0,0,.6);transform:translateY(12px) scale(.98);transition:transform .3s cubic-bezier(.16,1,.3,1)}.ov.on .dlg{transform:none}'
+'.dlg h2{font-size:19px;line-height:1.25;font-weight:700;letter-spacing:-.01em;padding-right:28px}.dlg .sub{margin-top:6px;color:#5b6474;font-size:14px;line-height:1.5}'
+'.chip{display:inline-flex;align-items:center;gap:6px;margin-top:14px;padding:6px 11px;border-radius:999px;background:#f1f3f7;font-size:13px;font-weight:600}.chip b{color:'+A+'}.chip svg{color:#ff4d73}'
+'.dlg label{display:block;margin-top:14px;font-size:13px;font-weight:600;color:#2a303c}.dlg input,.dlg textarea{display:block;width:100%;margin-top:6px;padding:11px 13px;border-radius:12px;border:1px solid #d9dde5;background:#fff;color:#141821;font:inherit;font-size:15px;outline:0;transition:border-color .2s,box-shadow .2s}.dlg textarea{resize:vertical;min-height:78px}'
+'.dlg input:focus,.dlg textarea:focus{border-color:'+A+';box-shadow:0 0 0 3px '+A+'33}'
+'.row{display:flex;gap:8px;margin-top:18px}.send{flex:1;height:46px;border-radius:999px;background:'+A+';color:#fff;font-weight:700;font-size:15px;box-shadow:0 10px 24px -10px '+A+';transition:transform .2s,opacity .2s}.send:hover{transform:translateY(-1px)}.send[disabled]{opacity:.6;transform:none}'
+'.cn{height:46px;padding:0 18px;border-radius:999px;color:#5b6474;font-weight:600}.cn:hover{background:#f1f3f7}'
+'.x{position:absolute;top:14px;right:14px;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;color:#5b6474}.x:hover{background:#f1f3f7}.dlg{position:relative}'
+'.err{margin-top:10px;color:#c0262d;font-size:13px}.ok{text-align:center;padding:10px 4px 4px}.ok .big{width:56px;height:56px;margin:0 auto 12px;border-radius:50%;display:grid;place-items:center;background:'+A+';color:#fff}'
+'@media(max-width:700px){.bar{top:calc(10px + env(safe-area-inset-top));bottom:auto;height:40px;animation-name:inm}.bar.hide{transform:translate(-50%,-70px);opacity:0}@keyframes inm{from{opacity:0;transform:translate(-50%,-14px)}}'
+'.menu{top:calc(58px + env(safe-area-inset-top));bottom:auto;transform:translate(-50%,-8px)}.tip{top:calc(58px + env(safe-area-inset-top));bottom:auto;transform:translate(-50%,-6px)}'
+'.nm{max-width:96px}.dots{display:none}.lk span{display:none}.lk{padding:0 11px}'
+'.ov{align-items:flex-end;padding:0}.dlg{max-width:none;border-radius:24px 24px 0 0;padding:22px 20px calc(20px + env(safe-area-inset-bottom));transform:translateY(100%)}}'
+'@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}';
var heart=function(f){return '<svg width="16" height="16" viewBox="0 0 24 24" fill="'+(f?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>'};
var chev=function(d){return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(d?'m9 18 6-6-6-6':'m15 18-6-6 6-6')+'"/></svg>'};
var d=c.designs[cur],dots='';for(var i=0;i<n;i++)dots+='<i class="'+(i===cur?'on':'')+'"></i>';
var items='';for(var j=0;j<n;j++)items+='<button class="it'+(j===cur?' cur':'')+'" data-i="'+j+'" role="menuitem"><span class="n">'+(j+1)+'</span><span class="t">'+e(c.designs[j].name)+'</span>'+(j===liked?'<span class="h">'+heart(1)+'</span>':'')+(j===cur?'<span class="k">Viewing</span>':'')+'</button>';
r.innerHTML='<style>'+css+'</style>'
+'<div class="bar" role="toolbar" aria-label="Designs for '+e(c.client)+'">'
+'<button class="ar" data-go="-1" aria-label="Previous design">'+chev(0)+'</button>'
+'<button class="lb" aria-haspopup="menu" aria-expanded="false" aria-label="All designs, viewing '+e(d.name)+'"><span class="dots">'+dots+'</span><span class="nm">'+e(d.name)+'</span><span class="ct">'+(cur+1)+'/'+n+'</span></button>'
+'<button class="ar" data-go="1" aria-label="Next design">'+chev(1)+'</button>'
+'<span class="sep"></span>'
+'<button class="lk'+(liked===cur?' on':'')+'" aria-label="I like this design">'+heart(liked===cur)+'<span>'+(liked===cur?'Chosen':'I like this')+'</span></button>'
+'</div>'
+'<div class="menu" role="menu" aria-label="Designs"><p>'+n+' designs for '+e(c.client)+'</p>'+items+'</div>'
+'<div class="tip" aria-hidden="true">'+n+' designs made for you. Tap to switch.</div>'
+'<div class="ov" aria-hidden="true"><div class="dlg" role="dialog" aria-modal="true" aria-label="Send this design"></div></div>';
var bar=r.querySelector('.bar'),menu=r.querySelector('.menu'),lb=r.querySelector('.lb'),ov=r.querySelector('.ov'),dlg=r.querySelector('.dlg'),lk=r.querySelector('.lk');
function shut(){menu.classList.remove('on');lb.setAttribute('aria-expanded','false')}
lb.addEventListener('click',function(ev){ev.stopPropagation();var o=!menu.classList.contains('on');menu.classList.toggle('on',o);lb.setAttribute('aria-expanded',String(o));tip.classList.remove('on');if(o){var f=menu.querySelector('.it.cur');f&&f.focus()}});
Array.prototype.forEach.call(r.querySelectorAll('[data-go]'),function(b){b.addEventListener('click',function(){go(cur+Number(b.getAttribute('data-go')))})});
Array.prototype.forEach.call(r.querySelectorAll('.it'),function(b){b.addEventListener('click',function(){shut();go(Number(b.getAttribute('data-i')))})});
document.addEventListener('click',shut);r.addEventListener('click',function(ev){ev.stopPropagation()});
menu.addEventListener('keydown',function(ev){var l=[].slice.call(menu.querySelectorAll('.it')),k=l.indexOf(r.activeElement);if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ev.preventDefault();var t=l[(k+(ev.key==='ArrowDown'?1:-1)+l.length)%l.length];t&&t.focus()}});
addEventListener('keydown',function(ev){if(ev.key==='Escape'){shut();close()}});
var tip=r.querySelector('.tip');if(cur===0&&liked<0){setTimeout(function(){tip.classList.add('on')},1400);setTimeout(function(){tip.classList.remove('on')},6400)}
var last=scrollY;addEventListener('scroll',function(){var y=scrollY;if(innerWidth<=700&&!menu.classList.contains('on')){bar.classList.toggle('hide',y>last&&y>120)}last=y;tip.classList.remove('on')},{passive:true});
function close(){ov.classList.remove('on');ov.setAttribute('aria-hidden','true')}
ov.addEventListener('click',function(ev){if(ev.target===ov)close()});
function form(){var me=c.designs[cur];
dlg.innerHTML='<button class="x" aria-label="Close">&times;</button><h2>Send this design to '+e(c.owner)+'?</h2><p class="sub">'+e(c.owner)+' will know exactly which design you chose and get back to you about the next steps.</p>'
+'<span class="chip">'+heart(1)+'<b>'+e(me.name)+'</b>&nbsp;&middot; design '+(cur+1)+' of '+n+'</span>'
+'<label>Your name<input name="who" autocomplete="name" maxlength="80" value="'+e(c.who||'')+'" placeholder="Your name"></label>'
+'<label>Anything you would like changed? <span style="font-weight:400;color:#8b93a3">(optional)</span><textarea name="note" maxlength="1000" placeholder="For example: bigger photos, a different colour, add a booking button"></textarea></label>'
+'<div class="row"><button class="cn" type="button">Cancel</button><button class="send" type="button">Send my choice</button></div><p class="err" hidden></p>';
dlg.querySelector('.x').onclick=close;dlg.querySelector('.cn').onclick=close;
var send=dlg.querySelector('.send'),err=dlg.querySelector('.err');
send.onclick=function(){send.disabled=true;send.textContent='Sending...';err.hidden=true;
fetch(c.api,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({s:c.slug,d:cur,who:dlg.querySelector('[name=who]').value,note:dlg.querySelector('[name=note]').value})}).then(function(x){return x.json().then(function(j){if(!x.ok)throw new Error(j.error||'');return j})}).then(function(){
liked=cur;lk.classList.add('on');lk.innerHTML=heart(1)+'<span>Chosen</span>';
dlg.innerHTML='<button class="x" aria-label="Close">&times;</button><div class="ok"><div class="big">'+heart(1)+'</div><h2 style="padding:0">Sent. Thank you!</h2><p class="sub">'+e(c.owner)+' now knows you chose <b>'+e(me.name)+'</b> and will be in touch soon.</p><div class="row"><button class="send" type="button">Keep looking</button></div></div>';
dlg.querySelector('.x').onclick=close;dlg.querySelector('.send').onclick=close;
}).catch(function(x){send.disabled=false;send.textContent='Send my choice';err.textContent=x.message||'It did not send. Check your connection and try again.';err.hidden=false})};
}
lk.addEventListener('click',function(){shut();form();ov.classList.add('on');ov.setAttribute('aria-hidden','false');setTimeout(function(){var i=dlg.querySelector('input');if(i&&!i.value&&innerWidth>700)i.focus()},250)});
})();</script>`;
}

/* The page as it is sent: the saved HTML, a noindex tag, and the credit strip before </body>. */
export function buildPitchPage(site, owner, switcher = null) {
  const raw = String(site.html || '').trim() || `<!doctype html><html><head><meta charset="utf-8"><title>${esc(site.name)}</title></head><body></body></html>`;
  const c = site.credit || {};
  const home = owner.url.replace(/\/$/, '');
  const cfg = {
    client: site.client || site.name, owner: owner.name, home, accent: /^#[0-9a-f]{3,8}$/i.test(site.accent || '') ? site.accent : '#2563EB',
    text: c.text || 'Designed and developed by', label: c.ctaLabel || 'Get this website',
    ask: c.ctaText || 'Like this website?', sub: `It was made for ${site.client || site.name}. It can go live on your own domain, made even better.`,
    url: c.ctaUrl || `${home}/contact?ref=${encodeURIComponent(site.slug)}`, pill: c.pill !== false, beacon: `${home}/api/pitch-sites/click?s=${encodeURIComponent(site.slug)}`,
  };
  let html = raw;
  const robots = '<meta name="robots" content="noindex, nofollow">';
  html = /<head[^>]*>/i.test(html) ? html.replace(/<head([^>]*)>/i, (m) => `${m}\n${robots}`) : `${robots}\n${html}`;
  // The quick contact widget knows this website is what the visitor is looking at. Switch it off per website in Credit.
  let contact = '';
  if (owner.contact && !c.noContact) {
    const shown = switcher ? ` (${switcher.designs[switcher.cur]?.name})` : '';
    const w = { ...owner.contact, home, side: 'left', mobileBottom: 84, assistant: false, siteName: cfg.client + shown + " website, designed by " + owner.name, context: { type: 'pitch', name: cfg.client + shown, category: site.category || site.business || 'Website' } };
    contact = `<script>window.mhContactConfig=${JSON.stringify(w).replace(/</g, '\\u003c')};</script><script src="${home}${WIDGET_SRC}" defer></script>`;
  }
  const picker = switcher ? switcherScript({ ...switcher, accent: cfg.accent, client: cfg.client, owner: owner.name, slug: site.slug, api: `${home}/api/pitch-sites/like` }) : '';
  const add = (x) => (/<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, () => `${x}\n</body>`) : `${html}\n${x}`);
  if (c.show === false) return contact || picker ? add(contact + picker) : html;
  // With the design switcher at the bottom centre, the "Like this website?" card sits higher so the two never overlap.
  const script = creditScript({ ...cfg, ownLink: !c.ctaUrl, lift: Boolean(switcher) }) + contact + picker;
  return add(script);
}
