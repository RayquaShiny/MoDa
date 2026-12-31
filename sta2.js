/* MoDa : STA II.
   - Serveurs persistants STAII1, STAII2… (24 joueurs max chacun), comme STA I.
   - La case 25 de l'Avent débloque le jeu complet le 25 décembre ; accès automatique pour tous le 26 décembre à 00 h 00 (Paris).
   - Les owners conservent leur accès immédiat.
   Dessiné avec Three.js (chargé à la demande depuis cdnjs, mis en cache par sw.js, comme Highway Builder). */

import { createAmbiance } from "./ambiance.js";

const THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r126/three.min.js";
let thP = null;
const loadThree = () => window.THREE ? Promise.resolve(window.THREE) : thP || (thP = new Promise((ok, ko) => {
  const s = document.createElement("script");
  s.src = THREE_URL; s.onload = () => ok(window.THREE);
  s.onerror = () => { thP = null; ko(new Error("three")); };
  document.head.appendChild(s);
}));

// Déblocage automatique de STA II : 26 décembre 2026 à 00 h 00, heure de Paris
const TARGET = Date.UTC(2026, 11, 26) - 3600000; // 26 décembre à 00 h 00, heure de Paris

const CSS = `
body[data-g=sta2] #cv,body[data-g=sta2] #pad,body[data-g=sta2] #gctl,body[data-g=sta2] #score{display:none!important}
#s2box{position:relative;display:block;width:100%;aspect-ratio:800/560;border-radius:var(--r);overflow:hidden;background:linear-gradient(180deg,#0b1634 0%,#1b2f5e 60%,#2d4a7c 100%);box-shadow:0 14px 40px #0006,inset 0 0 0 1px #ffffff33;-webkit-user-select:none;user-select:none;color:#fff;font-family:'Bricolage Grotesque',system-ui,sans-serif}
body.gm #s2box{border-radius:0}
#s2cv{position:absolute;inset:0;width:100%;height:100%;max-width:none;border-radius:0;display:block;touch-action:none;background:#9fc4e8}
#s2ui{position:absolute;inset:0;pointer-events:none;overflow:hidden}
#s2ui button{pointer-events:auto}
.s2tag{position:absolute;left:10px;top:8px;padding:4px 12px;border-radius:12px;background:#10192de0;border:1px solid #ffffff44;font-weight:800;font-size:clamp(12px,2.2vw,16px);text-shadow:0 1px 3px #000a}
.s2srv{position:absolute;right:10px;top:8px;padding:4px 12px;border-radius:12px;background:#10192de0;border:1px solid #ffffff44;font-weight:700;font-size:clamp(10px,1.9vw,14px);text-shadow:0 1px 3px #000a;pointer-events:none;z-index:2}
.s2srv.cd{top:auto;bottom:8px}
.s2lb{position:absolute;right:10px;top:74px;min-width:150px;max-width:230px;padding:6px 10px;border-radius:10px;background:#10192de8;border:1px solid #ffffff44;font-size:clamp(10px,1.8vw,13px);display:none;pointer-events:none;z-index:6}.s2lb b{display:block;color:#ffd24a;margin-bottom:2px}.s2lb div{display:flex;justify-content:space-between;gap:10px}.s2lb .me{color:#9be37a}
.s2credit{position:absolute;right:8px;bottom:3px;font-size:9px;line-height:1.2;opacity:.7;text-shadow:0 1px 3px #000;pointer-events:none}\n.s2tip{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);padding:2px 12px;border-radius:10px;background:#0a1424b0;border:1px solid #ffffff2a;font-size:clamp(10px,1.8vw,13px);white-space:nowrap;max-width:94%;overflow:hidden;text-overflow:ellipsis}
#s2joy{position:absolute;left:18px;bottom:26px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,#ffffff1a 0,#0006 72%);border:2px solid #ffffff77;box-shadow:0 6px 20px #0005,inset 0 0 18px #0006;pointer-events:auto;touch-action:none;display:none}
#s2knob{position:absolute;left:50%;top:50%;width:52px;height:52px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#c9d6e6);box-shadow:0 4px 12px #0007;transform:translate(-50%,-50%);pointer-events:none}
.s2load{white-space:pre-line;position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:16px;font-weight:800;font-size:clamp(16px,3vw,24px);background:#0b1634}
.s2cd{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2.4vw,18px);text-align:center;padding:12px}
.s2t{font-weight:800;font-size:clamp(34px,9vw,84px);line-height:1;letter-spacing:.02em;background:linear-gradient(180deg,#fff,#ffd978);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 4px 14px #ffb70055)}
.s2s{font-size:clamp(13px,2.6vw,22px);opacity:.92}
.s2n{display:flex;gap:clamp(6px,1.8vw,16px);justify-content:center}
.s2n>div{min-width:clamp(58px,15vw,118px);padding:clamp(6px,1.6vw,14px) 6px;border-radius:16px;background:linear-gradient(160deg,#ffffff24,#ffffff0d);border:1px solid #ffffff3a;box-shadow:0 8px 24px #0005}
.s2n b{display:block;font-size:clamp(24px,7vw,60px);line-height:1.05;font-variant-numeric:tabular-nums;color:#ffe9a8;text-shadow:0 0 18px #ffb70066}
.s2n span{font-size:clamp(10px,2vw,15px);opacity:.8;text-transform:uppercase;letter-spacing:.08em}
.s2f{font-size:clamp(11px,2.1vw,16px);opacity:.8}
.s2snow{position:absolute;top:-10px;width:var(--w);height:var(--w);border-radius:50%;background:#fff;opacity:.75;left:var(--x);animation:s2fall var(--d) linear var(--l) infinite;pointer-events:none}
@keyframes s2fall{to{transform:translate(var(--dx),calc(var(--bh,600px) + 20px))}}
.s2q{position:absolute;left:10px;top:44px;max-width:min(62%,340px);padding:7px 12px;border-radius:12px;background:#10192de0;border:1px solid #ffffff44;display:flex;flex-direction:column;gap:1px;font-size:clamp(11px,2vw,14px);text-shadow:0 1px 3px #000a;pointer-events:none}
.s2q b{font-size:clamp(12px,2.2vw,16px);color:#ffd978}
.s2q em{font-style:normal;opacity:.8}
.s2q em:empty{display:none}
.s2arr{position:absolute;left:50%;top:10px;width:46px;height:46px;margin-left:-23px;border-radius:50%;background:#10192db8;border:1px solid #ffffff44;display:flex;align-items:center;justify-content:center;pointer-events:none}
.s2arr i{display:block;width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:20px solid #ffd24a;filter:drop-shadow(0 0 4px #ffb700aa)}
.s2mon{position:absolute;right:10px;top:52px;padding:3px 10px;border-radius:10px;background:#10192de0;border:1px solid #ffffff44;font-weight:800;font-size:clamp(11px,2vw,14px);pointer-events:none}
.s2spd{position:absolute;right:48px;top:76px;padding:3px 10px;border-radius:10px;background:#10192de0;border:1px solid #ffffff44;font-weight:800;font-size:clamp(11px,2vw,14px);font-variant-numeric:tabular-nums;display:none;pointer-events:none}
.s2act{position:absolute;right:16px;bottom:34px;display:none;padding:12px 20px;border-radius:999px;border:0;background:#ffd24a;color:#1b1b1b;font-weight:800;font-size:clamp(13px,2.4vw,17px);box-shadow:0 6px 20px #0006;pointer-events:auto;cursor:pointer}
.s2dlg{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);width:min(94%,660px);padding:12px 18px 14px;border-radius:16px;background:#0a1424ee;border:1px solid #ffffff55;display:none;pointer-events:auto;cursor:pointer;box-shadow:0 10px 30px #0008}
.s2dlg b{display:block;color:#ffd978;font-size:clamp(12px,2.2vw,16px);margin-bottom:2px}
.s2dlg p{margin:0;font-size:clamp(13px,2.4vw,18px);line-height:1.35}
.s2dlg p.nar{font-style:italic;opacity:.92}
.s2dlg small{position:absolute;right:12px;bottom:6px;opacity:.7}
#s2ui.dlgOn .s2tip,#s2ui.dlgOn #s2joy,#s2ui.dlgOn .s2act,#s2ui.dlgOn .s2arr{display:none!important}
.s2ban{position:absolute;left:0;right:0;top:26%;text-align:center;opacity:0;pointer-events:none;display:flex;flex-direction:column;gap:4px;text-shadow:0 3px 12px #000c}
.s2ban b{font-size:clamp(14px,3vw,24px);letter-spacing:.2em;color:#ffd978}
.s2ban span{font-size:clamp(24px,6vw,52px);font-weight:800}
.s2ban.on{animation:s2ban 3.6s ease forwards}
@keyframes s2ban{0%{opacity:0;transform:translateY(10px)}12%,78%{opacity:1;transform:none}100%{opacity:0}}
#s2vig{position:absolute;inset:0;background:radial-gradient(ellipse at center,#0000 55%,#00061c66 100%);pointer-events:none}
#s2uw{position:absolute;inset:0;background:radial-gradient(ellipse at center,#1d7fa0aa 0%,#04283f 100%);opacity:0;pointer-events:none}#s2air{position:absolute;left:50%;top:22%;transform:translateX(-50%);padding:8px 16px;border-radius:12px;background:#000a;color:#bff;font:700 18px system-ui,sans-serif;display:none;pointer-events:none;text-align:center;white-space:nowrap}
#s2dmg{position:absolute;inset:0;background:radial-gradient(ellipse at center,#0000 35%,#ff1a1ad0 100%);opacity:0;pointer-events:none;transition:opacity .3s}
.s2tag,.s2srv,.s2q,.s2mon,.s2tip{backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);background:linear-gradient(160deg,#1a2a4acc,#0a1424d0);box-shadow:0 4px 14px #0005}
.s2t,.s2ban span,.s2st{font-family:'Pricedown Bl',Impact,'Bricolage Grotesque',sans-serif}
.s2ban span{letter-spacing:.06em;text-shadow:0 4px 0 #0009,0 0 24px #000}
.s2hp{position:absolute;left:50%;bottom:34px;transform:translateX(-50%);width:min(50%,300px);display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none}
.s2st{font-size:clamp(20px,4vw,30px);letter-spacing:.14em;color:#ffffff38;text-shadow:0 2px 6px #000a;min-height:1.1em}
.s2st b{color:#ffd24a;font-weight:400;text-shadow:0 0 12px #ffb300bb}
.s2st.fl{animation:s2fl .5s steps(2) infinite}
@keyframes s2fl{50%{opacity:.25}}
.s2bar{width:100%;height:11px;border-radius:8px;background:#0008;border:1px solid #ffffff55;overflow:hidden;box-shadow:0 2px 8px #0006}
.s2bar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#d9363e,#ff8a5c);transition:width .2s}
.s2wp{padding:2px 12px;border-radius:10px;font-size:clamp(11px,2vw,14px);font-weight:800;background:#0a1424d0;border:1px solid #ffffff3a;white-space:nowrap}
.s2note{position:absolute;left:50%;top:62px;transform:translateX(-50%);padding:4px 14px;border-radius:12px;background:#0a1424e8;border:1px solid #ffd97888;font-weight:800;font-size:clamp(11px,2vw,15px);opacity:0;transition:opacity .3s;pointer-events:none;white-space:nowrap}
#s2xh{position:absolute;left:50%;top:50%;width:0;height:0;display:none;pointer-events:none;--g:8px;--c:#fff}
#s2rad{position:absolute;right:10px;top:112px;width:clamp(86px,19vw,140px);aspect-ratio:1;border-radius:50%;border:2px solid #ffffff77;box-shadow:0 4px 16px #0007;pointer-events:none}
#s2fire,#s2swp{position:absolute;border-radius:50%;border:2px solid #ffffffaa;color:#fff;pointer-events:auto;touch-action:none;display:none;box-shadow:0 6px 18px #0007}
#s2fire{right:18px;bottom:96px;width:70px;height:70px;background:radial-gradient(circle at 35% 30%,#ff7a59,#b8242b);font-size:28px}
#s2swp{right:98px;bottom:104px;width:48px;height:48px;background:radial-gradient(circle at 35% 30%,#6aa8ff,#2447a8);font-size:20px}
#s2run,#s2hb{position:absolute;border-radius:50%;border:2px solid #ffffffaa;color:#fff;pointer-events:auto;touch-action:none;display:none;box-shadow:0 6px 18px #0007;-webkit-user-select:none;user-select:none}
#s2run{left:150px;bottom:44px;width:56px;height:56px;background:radial-gradient(circle at 35% 30%,#7fd6ff,#1f6fb0);font-size:24px}
@media (pointer:coarse){.s2wp::after{content:" ⟳";opacity:.8}}
#s2run.on,#s2hb.on{filter:brightness(1.35);transform:scale(.94)}
#s2hb{right:18px;bottom:96px;width:70px;height:70px;background:radial-gradient(circle at 35% 30%,#ffd24a,#c0392b);font-size:28px}
#s2ui.dlgOn #s2run,#s2ui.dlgOn #s2hb,#s2ui.dlgOn #s2fire,#s2ui.dlgOn #s2swp,#s2ui.dlgOn #s2xh,#s2ui.dlgOn .s2hp{display:none!important}
#s2phb{position:absolute;left:10px;top:118px;width:44px;height:44px;border-radius:14px;border:1px solid #ffffff66;background:linear-gradient(160deg,#1a2a4aee,#0a1424ee);color:#fff;font-size:22px;display:none;pointer-events:auto;cursor:pointer;box-shadow:0 4px 14px #0006;padding:0}
#s2phb.ring{animation:s2ring .5s ease-in-out infinite;border-color:#ffd24a}
#s2phb i,.phapp i{position:absolute;right:-5px;top:-5px;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:9px;background:#e5383b;font:800 11px/18px system-ui,sans-serif;text-align:center;font-style:normal;color:#fff}
#s2phb i:empty{display:none}
@keyframes s2ring{0%,100%{transform:rotate(0)}25%{transform:rotate(-14deg)}75%{transform:rotate(14deg)}}
#s2ph{position:absolute;right:10px;bottom:10px;width:250px;height:480px;box-sizing:border-box;transform-origin:100% 100%;border-radius:34px;padding:9px;background:linear-gradient(145deg,#2b2f3a,#0b0d12);box-shadow:0 18px 50px #000a,inset 0 0 0 2px #ffffff22;display:none;pointer-events:auto;z-index:5;color:#fff;font-family:system-ui,sans-serif}
.phs{position:relative;width:100%;height:100%;border-radius:26px;overflow:hidden;background:linear-gradient(170deg,#243b6b,#5b3a7a 60%,#d9695f);display:flex;flex-direction:column}
.phn{position:absolute;left:50%;top:6px;width:60px;height:14px;margin-left:-30px;border-radius:8px;background:#000}
.phb{display:flex;justify-content:space-between;padding:8px 18px 4px;font-size:12px;font-weight:800}
#phbody{flex:1;overflow:auto;padding:6px 14px 10px}
.phclk{text-align:center;margin:26px 0 22px;font-family:'Pricedown Bl',Impact,sans-serif;font-size:58px;line-height:1}
.phclk small{display:block;font:600 13px system-ui,sans-serif;opacity:.85;margin-top:4px;text-transform:capitalize}
.phapps{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 6px}
.phapp{position:relative;border:0;background:none;color:#fff;font:700 11px system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;gap:5px;cursor:pointer;padding:0}
.phapp span{width:54px;height:54px;border-radius:15px;display:flex;align-items:center;justify-content:center;font-size:27px;box-shadow:0 4px 12px #0005}
.phapp i{right:6px;top:-4px}
.pht{display:flex;align-items:center;gap:8px;font-weight:800;font-size:16px;margin:6px 0 10px}
.pht button{border:0;background:#ffffff2e;color:#fff;border-radius:10px;width:30px;height:30px;font-size:20px;line-height:1;cursor:pointer;padding:0}
.phmsg{background:#ffffff26;border-radius:14px 14px 14px 4px;padding:8px 11px;margin-bottom:9px;font-size:13px;line-height:1.3}
.phmsg b{display:block;color:#ffd978;font-size:12px;margin-bottom:2px}
.phmsg.new{outline:2px solid #ffd24a}
.phct{display:flex;align-items:center;justify-content:space-between;background:#ffffff1f;border-radius:12px;padding:8px 10px;margin-bottom:8px;font-size:14px}
.phct small{opacity:.75;font-size:11px}
.phct button{border:0;border-radius:999px;background:#34c759;color:#fff;font-weight:800;font-size:12px;padding:7px 12px;cursor:pointer}
.phbar{height:30px;display:flex;align-items:center;justify-content:center}
.phbar button{border:0;background:none;padding:8px 24px;cursor:pointer}
.phbar button i{display:block;width:90px;height:5px;border-radius:3px;background:#fff;opacity:.85}
#s2notif{position:absolute;left:50%;top:8px;transform:translate(-50%,-80px);padding:8px 16px;border-radius:14px;background:#0a1424f2;border:1px solid #ffd97888;font-weight:800;font-size:clamp(11px,2vw,15px);white-space:nowrap;pointer-events:none;z-index:6}
#s2notif.on{animation:s2nt 4.2s ease forwards}
@keyframes s2nt{0%{transform:translate(-50%,-80px)}8%,85%{transform:translate(-50%,0)}100%{transform:translate(-50%,-80px)}}
#s2ui.dlgOn #s2phb,#s2ui.dlgOn #s2ph{display:none!important}
/* ---- HUD v2 ---- */
#s2ui{--hud:linear-gradient(160deg,#16233fd9,#08101fe0);--gold:#ffd24a}
.s2tag,.s2srv,.s2q,.s2mon,.s2spd,.s2wp,.s2tip{background:var(--hud)}
.s2tag{padding:4px 12px 4px 10px;border-radius:10px;font-family:'Pricedown Bl',Impact,sans-serif;font-weight:400;letter-spacing:.08em;font-size:clamp(14px,2.6vw,20px);display:flex;align-items:center;gap:7px}
.s2tag:before{content:"";width:4px;height:1.1em;border-radius:2px;background:var(--gold);box-shadow:0 0 8px #ffb300aa}
.s2q{top:46px;max-width:min(64%,320px);padding:8px 12px 9px 14px;border-radius:12px;gap:3px;border-left:3px solid var(--gold)}
.s2q:before{content:"MISSION";font-size:9px;letter-spacing:.2em;color:#ffffff99;font-weight:800}
.s2q b{font-size:clamp(12px,2.2vw,15px)}
#s2qo{font-size:clamp(12px,2.2vw,15px);font-weight:700;line-height:1.25}
#s2qp{display:flex;gap:4px;margin:3px 0 1px}
#s2qp i{width:16px;height:4px;border-radius:2px;background:#ffffff33}
#s2qp i.d{background:var(--gold)}
#s2qp i.c{background:#fff;animation:s2pls 1.2s ease-in-out infinite}
@keyframes s2pls{50%{opacity:.35}}
.s2q em.dist{align-self:flex-start;padding:1px 9px;border-radius:8px;background:#ffffff1c;font-weight:800;color:#ffe9a8;opacity:1}
.s2q em.dist:before{content:"📍 ";font-size:.9em}
.s2mon{padding:4px 12px;border-radius:10px;color:#9be37a;font-family:'Pricedown Bl',Impact,sans-serif;font-weight:400;font-size:clamp(15px,2.8vw,22px);letter-spacing:.04em;text-shadow:0 0 12px #5fd13a66,0 2px 3px #000}
.s2mon.up{animation:s2mup .6s}
.s2mon.dn{animation:s2mup .6s;color:#ff7a7a}
@keyframes s2mup{30%{transform:scale(1.18);filter:brightness(1.4)}}
.s2pop{position:absolute;right:14px;top:74px;font-family:'Pricedown Bl',Impact,sans-serif;color:#9be37a;font-size:clamp(14px,2.6vw,20px);text-shadow:0 2px 4px #000;pointer-events:none;animation:s2pop 1.6s ease forwards}
.s2pop.neg{color:#ff7a7a}
@keyframes s2pop{0%{opacity:0;transform:translateY(8px)}15%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-14px)}}
#s2rad{border-color:#ffffff99;box-shadow:0 0 0 3px #0a1424cc,0 6px 18px #000a;pointer-events:auto;cursor:pointer;touch-action:none}
#s2rad.big{left:50%;right:auto;top:50%;transform:translate(-50%,-50%);width:auto;height:88%;max-width:94%;border-radius:18px;z-index:5}
#s2ui.dlgOn #s2rad.big{display:none}
.s2spd{right:10px;top:calc(120px + clamp(86px,19vw,140px));width:clamp(86px,19vw,140px);box-sizing:border-box;text-align:center;padding:4px 6px;border-radius:12px;font-family:'Pricedown Bl',Impact,sans-serif;font-weight:400;font-size:clamp(18px,3.6vw,28px)}
.s2hp{width:min(52%,320px);bottom:30px}
.s2bar{position:relative;height:16px;border-radius:9px;background:#000a;border:1px solid #ffffff66}
.s2bar i{background:linear-gradient(90deg,#c62832,#ff6a4f)}
.s2bar b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;letter-spacing:.06em;text-shadow:0 1px 2px #000}
.s2bar.low{animation:s2low .8s ease-in-out infinite}
@keyframes s2low{50%{box-shadow:0 0 14px #ff2a2aaa}}
.s2wp{padding:3px 14px;border-radius:999px;font-size:clamp(11px,2vw,14px)}
.s2act{border-radius:14px;background:linear-gradient(180deg,#ffe07a,#ffbf2a);box-shadow:0 6px 20px #0007,0 0 0 3px #ffffff55;animation:s2actp 1.4s ease-in-out infinite}
@keyframes s2actp{50%{transform:scale(1.05)}}
.s2dlg{border-radius:14px;border-left:4px solid var(--gold);background:linear-gradient(160deg,#122040f2,#070d1bf5)}
.s2dlg b{display:inline-block;padding:1px 10px;border-radius:8px;background:#ffd97826;letter-spacing:.06em;text-transform:uppercase;font-size:clamp(11px,2vw,13px)}
.s2tip{transition:opacity .6s}
#s2phb{left:calc(50% + min(26%,160px) + 10px);top:auto;bottom:38px}
/* ---- police Pricedown (pricedown.otf, déclarée dans index.html) sur tout le HUD ; le téléphone garde la police système, sauf son horloge ---- */
.s2q,.s2srv,.s2wp,.s2act,.s2dlg,.s2tip,.s2note,#s2notif,.s2s,.s2f,.s2n span,.s2n b,.s2load,.s2spd{font-family:'Pricedown Bl',Impact,'Bricolage Grotesque',sans-serif}
.s2q b,.s2dlg b{font-weight:400;letter-spacing:.08em}
#s2qo,.s2dlg p,.s2act,.s2wp,.s2srv,.s2tip,#s2notif{font-weight:400;letter-spacing:.03em}
.s2dlg p{font-size:clamp(14px,2.6vw,20px);line-height:1.3}
#s2qo{font-size:clamp(13px,2.4vw,17px)}
.s2stam{width:100%;height:4px;border-radius:3px;background:#0007;overflow:hidden}
.s2stam i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#3aa0ff,#8fd3ff)}
.s2spd{white-space:pre-line;line-height:1.1}
#s2shop{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);min-width:230px;max-width:90%;padding:12px 14px;border-radius:14px;background:var(--hud);border:1px solid #ffffff44;border-left:4px solid #ff9a3c;display:flex;flex-direction:column;gap:7px;pointer-events:auto;z-index:7;font-family:'Pricedown Bl',Impact,sans-serif;letter-spacing:.04em;box-shadow:0 10px 30px #0008}
#s2shop b{color:#ffd978;font-weight:400;font-size:clamp(15px,2.8vw,20px)}
#s2shop small{color:#9be37a;font-size:clamp(12px,2.2vw,15px)}
#s2shop button{display:flex;justify-content:space-between;gap:14px;border:0;border-radius:10px;padding:8px 12px;background:#ffffff1f;color:#fff;font:inherit;font-size:clamp(12px,2.2vw,15px);cursor:pointer;touch-action:manipulation}
#s2shop button em{font-style:normal;color:#9be37a}
#s2shop button:active{background:#ffffff3a}
#s2fade{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .3s;z-index:9}
#s2jump{position:absolute;z-index:4;border:1px solid #ffffff66;border-radius:50%;color:#fff;font:700 23px system-ui,sans-serif;box-shadow:0 4px 14px #0007;touch-action:manipulation;pointer-events:auto;width:52px;height:52px;padding:0}
#s2jump{right:18px;bottom:28px;width:62px;height:62px;background:linear-gradient(160deg,#5aaeff,#174b9b)}
.s2st:not(:has(b)){visibility:hidden}
.s2q{top:54px}
@media (pointer:coarse) and (min-width:600px){.s2srv:not(.cd){right:272px;top:12px}}
@media (pointer:coarse) and (max-height:500px){#s2rad:not(.big){top:90px;width:112px}}
@media (pointer:coarse){.s2act{right:100px;bottom:96px}}   /* à gauche des boutons saut / tir / frein */
@media (pointer:coarse){.s2spd{top:auto;bottom:18px}}   /* vitesse et état de la voiture, à la place du bouton saut */
#s2ui.dlgOn #s2jump{display:none!important}
`;

export function createSta2Client(env) {
  const $ = env.$;
  let cleanup = null, saver = null, amb = null;

  function enter() {
    if (cleanup) { try { cleanup(); } catch { } cleanup = null; }   // jamais deux parties en même temps (sinon fuite de contextes WebGL et de boucles)
    const me = env.getMe();
    const owner = !!(me && (me.owner || me.vip));   // owners et VIP : jeu complet tout de suite, sans compte à rebours
    let mpDiag = "";   // état du multijoueur, affiché à côté du nom du serveur
    const nowS = () => (env.serverNow ? env.serverNow() : Date.now());   // heure du serveur Firebase (changer l'heure du téléphone ne débloque rien)
    let unlocked = owner || nowS() >= TARGET;
    const gw = $("gw");
    if (!document.getElementById("s2style")) { const st = document.createElement("style"); st.id = "s2style"; st.textContent = CSS; document.head.appendChild(st); }
    const box = document.createElement("div"); box.id = "s2box"; gw.insertBefore(box, gw.firstChild);
    let stop = false, raf = 0, timer = 0, rendererRef = null, gameStarted = false;
    const offList = [];
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offList.push(() => t.removeEventListener(ev, fn, o)); };
    // étiquette du serveur (« Serveur STAII1 · 3 joueurs »), mise à jour régulièrement
    const srv = document.createElement("div"); srv.className = "s2srv";
    const srvTick = () => { const l = env.getLobby && env.getLobby(), n = l && l.players ? Object.keys(l.players).length : 1; const t = "Serveur " + (env.getCode() || "") + " · " + n + (n > 1 ? " joueurs" : " joueur") + mpDiag; if (srv.textContent !== t) srv.textContent = t; };
    srvTick(); const srvTimer = setInterval(srvTick, 2000); offList.push(() => clearInterval(srvTimer));
    cleanup = () => {
      stop = true; cancelAnimationFrame(raf); clearInterval(timer);
      offList.forEach(f => { try { f(); } catch { } });
      if (amb) { amb.dispose(); amb = null; }
      try { if (rendererRef) { rendererRef.dispose(); rendererRef.forceContextLoss(); } } catch { }
      box.remove();
    };
    $("ghelp").textContent = unlocked
      ? "STA II · histoire : ZQSD / flèches pour te déplacer · glisse (ou clic maintenu) pour tourner la caméra · E pour parler / interagir / conduire · T pour le téléphone · H pour klaxonner · M pour le son · C pour la carte · Maj pour courir · Espace : tirer (frein à main en voiture) · Q ou 1-5 : armes"
      : "STA II : ouvre la case 25 de l’Avent pour débloquer le jeu complet, ou attends le 26 décembre";
    if (unlocked) startGame(); else {
      startCountdown();
      if (me && me.uid && env.onValue && env.R) {
        const offUnlock = env.onValue(env.R(`users/${me.uid}/advent/d25`), snap => {
          if (!stop && snap.val() === 1) { unlocked = true; startGame(); }
        });
        offList.push(offUnlock);
      }
    }

    // ---------- compte à rebours (tous les joueurs) ----------
    function startCountdown() {
      box.innerHTML = '<div class="s2cd"><div class="s2t">STA II</div><div class="s2s" id="s2msg">STA II complet se débloque automatiquement le 26 décembre à 00 h 00</div>' +
        '<div class="s2n"><div><b id="s2d">--</b><span>jours</span></div><div><b id="s2h">--</b><span>heures</span></div><div><b id="s2m">--</b><span>minutes</span></div><div><b id="s2s2">--</b><span>secondes</span></div></div>' +
        '<div class="s2f">🎁 Déblocage automatique : samedi 26 décembre 2026 à 00 h 00</div></div>';
      const cd = box.firstChild; box.appendChild(srv); srv.classList.add("cd");
      for (let i = 0; i < 16; i++) {   // quelques flocons (animation CSS : aucun coût JavaScript)
        const f = document.createElement("i"); f.className = "s2snow";
        f.style.cssText = `--w:${(2 + Math.random() * 4).toFixed(1)}px;--x:${(Math.random() * 100).toFixed(1)}%;--d:${(7 + Math.random() * 7).toFixed(1)}s;--l:-${(Math.random() * 12).toFixed(1)}s;--dx:${((Math.random() - 0.5) * 60).toFixed(0)}px`;
        box.appendChild(f);
      }
      const setH = () => { const h = box.clientHeight || 400; box.style.setProperty("--bh", h + "px"); box.querySelectorAll(".s2snow").forEach(f => f.style.setProperty("--bh", h + "px")); };
      setH();
      const p2 = n => String(n).padStart(2, "0");
      const tick = () => {
        if (nowS() >= TARGET && !gameStarted) { clearInterval(timer); startGame(); return; }
        let diff = TARGET - nowS();
        const over = diff <= 0; if (over) diff = 0;
        const sec = Math.floor(diff / 1000), d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
        const set = (id, v) => { const el = cd.querySelector("#" + id); if (el && el.textContent !== v) el.textContent = v; };
        set("s2d", String(d)); set("s2h", p2(h)); set("s2m", p2(m)); set("s2s2", p2(s));
        const msg = cd.querySelector("#s2msg"), t = over ? "🎉 STA II est maintenant disponible pour tout le monde !" : "STA II complet se débloque automatiquement le 26 décembre à 00 h 00";
        if (msg && msg.textContent !== t) msg.textContent = t;
      };
      tick(); timer = setInterval(tick, 1000);
      const onRs = () => setH(); window.addEventListener("resize", onRs); offList.push(() => window.removeEventListener("resize", onRs));
    }

    // ---------- le vrai jeu complet : plaque grise + personnage en 3D ----------
    function startGame() {
      if (gameStarted || stop) return;
      gameStarted = true; clearInterval(timer);
      $("ghelp").textContent = "STA II · histoire : ZQSD / flèches pour te déplacer · glisse (ou clic maintenu) pour tourner la caméra · E pour parler / interagir / conduire · T pour le téléphone · H pour klaxonner · M pour le son · C pour la carte · Maj pour courir · Espace : tirer (frein à main en voiture) · Q ou 1-5 : armes";
      box.innerHTML = '<div class="s2load">Chargement de STA II…</div>';
      loadThree().then(THREE => { if (!stop) run(THREE); }).catch(() => {
        const l = box.querySelector(".s2load"); if (l) l.textContent = "⚠️ Impossible de charger la 3D : vérifie ta connexion puis relance le jeu.";
      });
    }

    function run(THREE) {
      box.innerHTML = ""; box.appendChild(srv); srv.classList.remove("cd");
      const canvas = document.createElement("canvas"); canvas.id = "s2cv"; box.appendChild(canvas);
      const ui = document.createElement("div"); ui.id = "s2ui"; box.appendChild(ui);
      let modelsReady = false;
      const loadingGate = document.createElement("div");
      loadingGate.className = "s2load";
      loadingGate.textContent = "Chargement des personnages 3D…\nVeuillez patienter avant d’entrer dans STA II.";
      box.appendChild(loadingGate);
      ui.innerHTML = '<div class="s2tag">STA II</div>' +
        '<div class="s2q"><b id="s2qt"></b><span id="s2qo"></span><div id="s2qp"></div><em id="s2qd"></em></div>' +
        '<div class="s2arr" id="s2arr"><i></i></div><div class="s2mon" id="s2mon">💵 0 $</div>' +
                '<div class="s2ban" id="s2ban"><b></b><span></span></div>' +
        '<button id="s2jump" aria-label="Sauter">⬆️</button><div class="s2tip">ZQSD / flèches : bouger · glisse : caméra · E : interagir · G : danser · L : classement · J : sauter</div><div class="s2credit">Personnages 3D : vinish.dev · CC BY 4.0</div>' +
        '<div class="s2dlg" id="s2dlg"><b></b><p></p><small></small></div>' +
        '<div class="s2spd" id="s2spd"></div><button class="s2act" id="s2act"></button><div id="s2joy"><div id="s2knob"></div></div>' +
        '<button id="s2phb" aria-label="Téléphone (T)">📱<i></i></button><div id="s2notif"></div>' +
        '<div id="s2ph"><div class="phs"><div class="phn"></div><div class="phb"><span id="phtime"></span><span>5G · 100 %</span></div><div id="phbody"></div><div class="phbar"><button data-ph="close" aria-label="Fermer"><i></i></button></div></div></div>';
      const q = id => ui.querySelector("#" + id);
      let jumpHeld = false, jumpBuf = 0, landT = 0, jumpT = 0;   // saut : touche tenue (= plus haut), appui juste avant l'atterrissage (mémorisé), écrasement à l'arrivée
      const startJump = () => {
        if (flying || drv || inside || dlg || busy || deadT > 0 || swimming || climb) return;
        if (jumpH <= 0.02 && jumpV <= 0) {
          jumpV = 6.9; landT = 0; jumpBuf = 0; jumpT = 0;
          const sp0 = Math.hypot(P.vx, P.vz); if (sp0 > 2.5) { P.vx *= 1.12; P.vz *= 1.12; }   // saut en courant : un peu d'élan en plus
          try { puff(P.x, 0.12 + stepH, P.z, 0.6, 0.3, 0xcfc8b8); } catch { }
        } else jumpBuf = 0.15;
      };
      const startDance = () => { if (!drv && !inside && !dlg && !busy && deadT <= 0 && !swimming && danceT <= 0) { danceT = 5; idleT = 0; P.vx = P.vz = 0; note("💃 Tu danses !"); } };
      const coarse = !!(window.matchMedia && matchMedia("(pointer:coarse)").matches);

      const small = Math.min(window.innerWidth, window.innerHeight) < 600;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
      rendererRef = renderer;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5));
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.autoUpdate = !small; let shTick = 0;
      const scene = new THREE.Scene();
      const SKY = 0xcfe0ef;
      scene.background = new THREE.Color(SKY);
      scene.fog = new THREE.Fog(0xd9e4ee, 70, 215);
      const cam = new THREE.PerspectiveCamera(62, 800 / 560, 0.1, 260);
      // ciel dégradé, soleil et nuages (le groupe suit la caméra)
      const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(0.35, "#ffd98a"); r.addColorStop(1, "#ff8a0000"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
      const sky = new THREE.Group(); scene.add(sky);
      { const c = document.createElement("canvas"); c.width = 8; c.height = 256; const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
        [[0, "#1d5fae"], [0.3, "#4a90d9"], [0.45, "#8cc0ee"], [0.5, "#cfe3f3"], [0.54, "#fbe7c6"], [0.62, "#f5d2a0"], [1, "#e8c08a"]].forEach(a => gr.addColorStop(a[0], a[1])); g.fillStyle = gr; g.fillRect(0, 0, 8, 256);
        sky.add(new THREE.Mesh(new THREE.SphereGeometry(230, 24, 16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.BackSide, fog: false, depthWrite: false })));
        const sn = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sn.position.set(-105, 195, 90); sn.scale.setScalar(90); sky.add(sn); }
      const cloudG = new THREE.Group(); sky.add(cloudG);
      { const ct = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "#ffffffee"); r.addColorStop(0.5, "#ffffff77"); r.addColorStop(1, "#ffffff00"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
        const cm = new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: 0.9, fog: false, depthWrite: false, color: 0xfff8ee });
        for (let n = 0; n < 14; n++) { const g = new THREE.Group(), a = n / 14 * 6.28 + Math.random() * 0.4, r = 100 + Math.random() * 50; g.position.set(Math.cos(a) * r, 52 + Math.random() * 36, Math.sin(a) * r);
          for (let k = 0; k < 7; k++) { const b = new THREE.Sprite(cm); const s = 16 + Math.random() * 16; b.scale.set(s * 1.6, s * 0.75, 1); b.position.set(k * 7 - 21 + Math.random() * 4, Math.random() * 4, Math.random() * 6); g.add(b); } cloudG.add(g); } }

      let haloM = null;   // halos des lampadaires (créés avec la ville)
      const hemi = new THREE.HemisphereLight(0xd4e6ff, 0x8f8068, 0.8); scene.add(hemi);
      const fill = new THREE.DirectionalLight(0xb8d0ff, 0.28); fill.position.set(18, 14, -16); scene.add(fill);   // lumière froide de contre-jour : plus de volume dans les ombres
      const sun = new THREE.DirectionalLight(0xffe8c4, 1.2); sun.position.set(-14, 26, 12); sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 90 });
      sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2.5;
      scene.add(sun, sun.target);

      const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
      let seed = 20261219;
      const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

      // ================= la ville : 4 × 4 blocs, rues de 8 m, immeubles solides =================
      const PITCH = 28, BLK = 20, NB = 4, HALF = NB * PITCH / 2, TILE = 8;
      const cc = i => (i - (NB - 1) / 2) * PITCH;
      const boxes = [];   // collisions : { x0, x1, z0, z1, h }
      const mkTexEarly = (draw) => {
        const c = document.createElement("canvas"); c.width = c.height = 256; draw(c.getContext("2d"));
        const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
      };
      const mkTex = mkTexEarly;
      // ---- l'île : asphalte au centre, plage de sable autour, falaise de roche, mer tout autour ----
      const ISL = HALF + 9;   // demi-côté jouable (la plage)
      const rrect = (h, r) => { const s = new THREE.Shape(); s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.quadraticCurveTo(h, -h, h, -h + r); s.lineTo(h, h - r); s.quadraticCurveTo(h, h, h - r, h); s.lineTo(-h + r, h); s.quadraticCurveTo(-h, h, -h, h - r); s.lineTo(-h, -h + r); s.quadraticCurveTo(-h, -h, -h + r, -h); return s; };
      const slabOf = (h, r, depth, top, topMat, sideMat2) => {
        const g = new THREE.ExtrudeGeometry(rrect(h, r), { depth, bevelEnabled: false, curveSegments: 10 });
        const m = new THREE.Mesh(g, [topMat, sideMat2]); m.rotation.x = -Math.PI / 2; m.position.y = top - depth; m.receiveShadow = true; scene.add(m); slabs.push(m); return m;
      };
      const slabs = [];
      // fond marin (sable sombre) + sable + asphalte
      slabOf(ISL + 7, 26, 3, -0.5, mat(0xc9b78a), mat(0x6f6a62));
      const noiseTex = (base, cols, rep, extra) => { const t = mkTexEarly(g => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); for (let n = 0; n < 1800; n++) { g.fillStyle = cols[n % cols.length]; g.globalAlpha = 0.3; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } g.globalAlpha = 1; if (extra) extra(g); }); t.repeat.set(rep, rep); return t; };
      const lam = (t) => new THREE.MeshLambertMaterial({ map: t });
      slabOf(ISL + 4, 22, 3, -0.06, lam(noiseTex("#e6d7a8", ["#f4eac6", "#d2c08a", "#fff6d8", "#c4b27c"], 1 / 10, g => {   // sable : rides douces
        g.globalAlpha = 0.18; g.strokeStyle = "#b8a56e"; g.lineWidth = 2; for (let y = 8; y < 256; y += 22) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 256; x += 32) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 3); g.stroke(); } g.globalAlpha = 1; })), mat(0xb7a574));
      slabOf(HALF + 3, 12, 3, 0, lam(noiseTex("#3a3e44", ["#4a4f57", "#2a2d32", "#575c64", "#33363b"], 1 / 14, g => {   // asphalte : fissures et pièces réparées
        g.strokeStyle = "#1f2226"; g.globalAlpha = 0.55; g.lineWidth = 1.5;
        for (let n = 0; n < 7; n++) { let x = Math.random() * 256, y = Math.random() * 256; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 40; y += (Math.random() - 0.3) * 30; g.lineTo(x, y); } g.stroke(); }
        g.globalAlpha = 0.35; g.fillStyle = "#2b2e33"; for (let n = 0; n < 3; n++) g.fillRect(Math.random() * 200, Math.random() * 200, 30 + Math.random() * 40, 18 + Math.random() * 24); g.globalAlpha = 1; })), mat(0x2a2d32));
      // la mer : grand plan bleu, texture de vagues qui défile doucement
      const waterTex = mkTexEarly(g => {
        const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, "#1f6fb0"); gr.addColorStop(0.5, "#2a86c4"); gr.addColorStop(1, "#1d63a4"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
        for (let n = 0; n < 90; n++) { g.strokeStyle = n % 4 ? "#59a9de" : "#a8d6f5"; g.globalAlpha = 0.3; g.lineWidth = 1.5 + Math.random() * 1.5; const x = Math.random() * 256, y = Math.random() * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 5, x + 22, y); g.quadraticCurveTo(x + 32, y + 4, x + 40, y); g.stroke(); }
        g.globalAlpha = 1;
      });
      waterTex.repeat.set(70, 70);
      const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ map: waterTex, color: 0xe0f0ff }));
      water.rotation.x = -Math.PI / 2; water.position.y = -0.55; water.receiveShadow = true; scene.add(water);
      // second calque de vagues (sens inverse, additif) : scintillements du soleil sur l'eau
      const waterTex2 = mkTexEarly(g => { g.clearRect(0, 0, 256, 256); for (let n = 0; n < 60; n++) { g.fillStyle = "#ffffff"; g.globalAlpha = 0.12 + Math.random() * 0.2; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 7, 1.5); } g.globalAlpha = 1; });
      waterTex2.repeat.set(45, 45);
      const water2 = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshBasicMaterial({ map: waterTex2, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true }));
      water2.rotation.x = -Math.PI / 2; water2.position.y = -0.52; scene.add(water2);
      // écume autour de la plage : deux anneaux qui respirent
      const foamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false });
      const foam = new THREE.Mesh(new THREE.ShapeGeometry(rrect(ISL + 8.6, 27)), foamMat);
      foam.rotation.x = -Math.PI / 2; foam.position.y = -0.5; scene.add(foam);
      const shallow = new THREE.Mesh(new THREE.ShapeGeometry(rrect(ISL + 12, 29)), new THREE.MeshBasicMaterial({ color: 0x6fd0e0, transparent: true, opacity: 0.22, depthWrite: false }));
      shallow.rotation.x = -Math.PI / 2; shallow.position.y = -0.53; scene.add(shallow);
      // la mer : on peut y nager ; en voiture on coule. Limite large autour de l'île pour le joueur et les voitures
      const SEAL = ISL + 80;
      // ---- extension est : grand pont et île Aurore ----
      const EX = 185, EH = 35, BW = 7;   // centre et demi-côté de la nouvelle île, demi-largeur du pont
      const onExt = (x, z, m) => (x >= HALF && x <= EX - EH + 1 && Math.abs(z) <= BW - m) || (Math.abs(x - EX) <= EH + 3 - m && Math.abs(z) <= EH + 3 - m);
      const toExt = (o, m) => {   // ramène sur le pont ou la nouvelle île
        if (o.x < EX - EH + m) { o.z = Math.max(-(BW - m), Math.min(BW - m, o.z)); return; }
        o.x = Math.min(EX + EH + 3 - m, o.x); o.z = Math.max(-(EH + 3 - m), Math.min(EH + 3 - m, o.z));
      };
      const inSea = (x, z, m) => { if (onExt(x, z, 0)) return false; const h = ISL + 7, r = 26, ax = Math.abs(x) - (h - r), az = Math.abs(z) - (h - r); return Math.hypot(Math.max(ax, 0), Math.max(az, 0)) + Math.min(Math.max(ax, az), 0) - r > (m || 0); };
      const clampSea = (o, mg) => {
        if (inside && (!o || o === P)) return;
        o = o || P; const R = 40, L = SEAL - (mg || 0.6);
        const XE = EX + EH + 35;   // la mer s'étend au-delà de la nouvelle île
        o.x = Math.max(-L, Math.min(XE, o.x)); o.z = Math.max(-L, Math.min(L, o.z));
        const cx = Math.max(-(L - R), Math.min(XE - R, o.x)), cz = Math.max(-(L - R), Math.min(L - R, o.z));
        const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz);
        if (d > R) { o.x = cx + dx / d * R; o.z = cz + dz / d * R; }
      };
      // limite de déplacement : rectangle arrondi (on reste sur l'île)
      const clampIsland = (o, mg) => {
        o = o || P; const R = 22, L = ISL - (mg || 0.6);
        if (onExt(o.x, o.z, mg || 0.6)) return;
        if (o.x > ISL + 7) return toExt(o, mg || 0.6);
        o.x = Math.max(-L, Math.min(L, o.x)); o.z = Math.max(-L, Math.min(L, o.z));
        const cx = Math.max(-(L - R), Math.min(L - R, o.x)), cz = Math.max(-(L - R), Math.min(L - R, o.z));
        const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz);
        if (d > R) { o.x = cx + dx / d * R; o.z = cz + dz / d * R; }
      };
      // limite à terre pour les policiers, les passants et les voitures non pilotées : toute l'île, plage et haut-fond compris,
      // jusqu'au bord de l'eau (même forme que inSea). Plus de mur invisible avant la plage.
      const clampLand = (o, mg) => {
        o = o || P; const m = mg || 0.6, R = 26 - m, ci = ISL + 7 - m - R;
        if (onExt(o.x, o.z, m)) return;
        if (o.x > ISL + 7) return toExt(o, m);
        const cx = Math.max(-ci, Math.min(ci, o.x)), cz = Math.max(-ci, Math.min(ci, o.z));
        const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz);
        if (d > R) { o.x = cx + dx / d * R; o.z = cz + dz / d * R; }
      };
      // palmiers et rochers sur la plage
      const BEACH_ROCKS = [];   // position des rochers (le doré donne une quête)
      let palmAt, rockAt;
      { const palm = palmAt = (x, z) => {
          const g = new THREE.Group(); g.position.set(x, 0, z);
          const lean = (rnd() - 0.5) * 0.3, tm0 = mat(0x8a6a43), tm1 = mat(0x6f522f);
          for (let s = 0; s < 6; s++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.2 - s * 0.017, 0.24 - s * 0.017, 0.8, 8), s % 2 ? tm0 : tm1); seg.position.set(Math.sin(lean) * s * 0.8, 0.4 + s * 0.8, 0); seg.rotation.z = -lean; seg.castShadow = true; g.add(seg); }
          const tx = Math.sin(lean) * 4.8, ty = 4.9;
          for (let n = 0; n < 9; n++) {   // palmes : longues feuilles courbées
            const a = n / 9 * Math.PI * 2 + rnd() * 0.3, lf = new THREE.Mesh(new THREE.ConeGeometry(0.42, 3.6, 5), mat(n % 3 ? 0x2f8f3c : 0x45b455)); lf.scale.z = 0.35;
            lf.position.set(tx + Math.cos(a) * 1.5, ty - 0.25, Math.sin(a) * 1.5); lf.rotation.set(Math.sin(a) * 1.15, -a + Math.PI / 2, -Math.cos(a) * 1.15); lf.castShadow = true; g.add(lf); }
          for (let n = 0; n < 3; n++) { const co = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), mat(0x5a3e22)); co.position.set(tx + Math.cos(n * 2.1) * 0.3, ty - 0.4, Math.sin(n * 2.1) * 0.3); g.add(co); }
          scene.add(g); boxes.push({ x0: x - 0.4, x1: x + 0.4, z0: z - 0.4, z1: z + 0.4, h: 5 });
        };
        const rock = (x, z, s, gold) => { const col = [0x7b7d82, 0x8c8a84, 0x6c7076][(rnd() * 3) | 0]; const r = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 1), gold ? new THREE.MeshPhongMaterial({ color: 0xffc21a, emissive: 0x4a3000, specular: 0xfff2b0, shininess: 70, flatShading: true }) : new THREE.MeshLambertMaterial({ color: col, flatShading: true })); r.position.set(x, s * 0.45, z); r.rotation.set(rnd() * 3, rnd() * 3, 0); r.scale.y = 0.7; r.castShadow = true; scene.add(r); boxes.push({ x0: x - s * 0.8, x1: x + s * 0.8, z0: z - s * 0.8, z1: z + s * 0.8, h: s * 1.2, top: s * 1.05 - 0.15, mesh: r }); { const bx = boxes[boxes.length - 1]; try { r.updateMatrixWorld(true); const hit = new THREE.Raycaster(new THREE.Vector3(x, 12, z), new THREE.Vector3(0, -1, 0)).intersectObject(r)[0]; if (hit) bx.top = hit.point.y - 0.15; } catch { } } };
        rockAt = rock;
        for (let n = 0; n < 26; n++) {   // le long des 4 côtés de la plage
          const side = n % 4, t = (rnd() - 0.5) * (HALF * 2 - 8), off = HALF + 4.2 + rnd() * 3;
          const x = side < 2 ? t : (side === 2 ? off : -off), z = side < 2 ? (side === 0 ? off : -off) : side === 2 && Math.abs(t) < 10 ? (t < 0 ? t - 10 : t + 10) : t;   // entrée du pont dégagée
          if (n % 3 === 0) { const sz = 0.7 + rnd() * 0.9, gd = n === 21; BEACH_ROCKS.push({ n, x, z, gold: gd }); rock(x, z, gd ? 2.4 : sz, gd); } else palm(x, z);   // n° 21 : le rocher doré
        }
      }

      const baseTex = {}, sideMats = {};
      const sideMat = (col, w, h) => {   // une tuile = 8 × 8 m = 2 × 2 fenêtres ; répétée selon la taille de la façade
        const k = col + "|" + w + "|" + h; if (sideMats[k]) return sideMats[k];
        if (!baseTex[col]) baseTex[col] = mkTex(g => {
          g.fillStyle = col; g.fillRect(0, 0, 256, 256);
          // grain du mur + salissures en haut des fenêtres
          for (let n = 0; n < 1400; n++) { g.fillStyle = n % 2 ? "#ffffff" : "#000000"; g.globalAlpha = 0.045; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
          g.globalAlpha = 1; { const sg = g.createLinearGradient(0, 0, 0, 256); sg.addColorStop(0, "#00000000"); sg.addColorStop(1, "#00000026"); g.fillStyle = sg; g.fillRect(0, 0, 256, 256); }
          for (let cy = 0; cy < 2; cy++) for (let cx = 0; cx < 2; cx++) {
            const x = cx * 128 + 22, y = cy * 128 + 26, lit = rnd() < 0.3;
            g.fillStyle = "#00000040"; g.fillRect(x - 7, y - 5, 94, 86);                    // ombre portée de l'encadrement
            g.fillStyle = "#e9e4da"; g.fillRect(x - 6, y - 8, 92, 8);                        // linteau
            g.fillStyle = "#cfc9bd"; g.fillRect(x - 5, y - 2, 4, 76); g.fillRect(x + 81, y - 2, 4, 76);   // montants
            { const gr = g.createLinearGradient(x, y, x, y + 72);
              if (lit) { gr.addColorStop(0, "#fff3c4"); gr.addColorStop(1, "#ffb94d"); } else { gr.addColorStop(0, "#9cc8ea"); gr.addColorStop(0.55, "#4f7ba3"); gr.addColorStop(1, "#1f3552"); }
              g.fillStyle = gr; g.fillRect(x, y, 80, 72);
              if (!lit) { g.fillStyle = "#ffffff3a"; g.beginPath(); g.moveTo(x, y + 72); g.lineTo(x + 34, y); g.lineTo(x + 52, y); g.lineTo(x + 18, y + 72); g.fill(); g.fillStyle = "#ffffff1c"; g.beginPath(); g.moveTo(x + 40, y + 72); g.lineTo(x + 66, y); g.lineTo(x + 72, y); g.lineTo(x + 46, y + 72); g.fill(); }
              else { g.fillStyle = "#00000022"; g.fillRect(x + 6, y + 40, 26, 32); g.fillStyle = "#ffffff55"; g.fillRect(x + 50, y + 6, 22, 3); }     // rideau / silhouette dans la lumière
              g.fillStyle = "#2a303c"; g.fillRect(x + 38, y, 4, 72); g.fillRect(x, y + 34, 80, 3);
              g.fillStyle = "#ece7dc"; g.fillRect(x - 9, y + 74, 98, 7); g.fillStyle = "#00000030"; g.fillRect(x - 9, y + 80, 98, 3); }   // rebord de fenêtre
            g.fillStyle = "#00000038"; g.fillRect(0, cy * 128 + 118, 256, 4); g.fillStyle = "#ffffff1a"; g.fillRect(0, cy * 128 + 122, 256, 2);   // plancher d'étage
          }
        });
        const t = baseTex[col].clone(); t.needsUpdate = true; t.repeat.set(w / TILE, h / TILE);
        return (sideMats[k] = new THREE.MeshLambertMaterial({ map: t }));
      };
      const roofMat = mat(0x6d7178), slabMat = lam(noiseTex("#a3a6ac", ["#b4b7bc", "#8e9197"], 5, g => { g.strokeStyle = "#7d8087"; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke(); })), parkMat = lam(noiseTex("#4f8f4b", ["#5da556", "#417c3e", "#6bb35f"], 5));
      const storeTex = mkTex(g => { g.fillStyle = "#252b36"; g.fillRect(0, 0, 256, 256); for (let n = 0; n < 2; n++) { const x = 14 + n * 124, gr = g.createLinearGradient(0, 40, 0, 220); gr.addColorStop(0, "#ffdf9a"); gr.addColorStop(1, "#c98a3c"); g.fillStyle = n ? gr : "#2d4a66"; g.fillRect(x, 40, 100, 180); g.fillStyle = "#ffffff22"; g.fillRect(x, 40, 100, 24); g.fillStyle = "#14181f"; g.fillRect(x + 48, 40, 4, 180); } });
      storeTex.repeat.set(4, 1); const storeMat = new THREE.MeshLambertMaterial({ map: storeTex }), AWN = [0xc0392b, 0x2e86c1, 0x27ae60, 0xd68910, 0x8e44ad];
      const building = (x, z, w, d, h, side) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, roofMat, roofMat, side, side]);
        m.position.set(x, h / 2 + 0.15, z); m.castShadow = m.receiveShadow = true; scene.add(m);
        boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h: h + 0.15 });
        const cor = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.5, d + 0.7), roofMat); cor.position.set(x, h + 0.4, z); cor.castShadow = true; scene.add(cor);
        const sf = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 3.4, d + 0.2), storeMat); sf.position.set(x, 1.85, z); scene.add(sf);
        const aw = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.2, d + 0.5), mat(AWN[hsh(Math.round(x), Math.round(z)) % AWN.length])); aw.position.set(x, 3.65, z); aw.castShadow = true; scene.add(aw);
        const add = (geo, mm, px, py, pz) => { const o = new THREE.Mesh(geo, mm); o.position.set(px, py, pz); o.castShadow = true; o.receiveShadow = true; scene.add(o); return o; };
        // socle en pierre + pilastres d'angle : la façade a du relief
        const stone = mat(0x8c8a84), trim = mat(0xd9d4c8);
        add(new THREE.BoxGeometry(w + 0.5, 0.7, d + 0.5), stone, x, 0.5, z);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.7, h, 0.7), trim, x + sx * (w / 2 + 0.05), h / 2 + 0.15, z + sz * (d / 2 + 0.05));
        for (let fy = TILE; fy < h - 1; fy += TILE) add(new THREE.BoxGeometry(w + 0.35, 0.28, d + 0.35), trim, x, fy + 0.15, z);   // corniches d'étage
        // toit : bordure, bouches de ventilation, climatiseurs, parfois un château d'eau
        const rr0 = rnd(), rm = mat(0x888d94), rd = mat(0x3d4047);
        add(new THREE.BoxGeometry(w - 0.6, 0.12, d - 0.6), rd, x, h + 0.62, z);
        for (let k = 0; k < 2 + ((rnd() * 3) | 0); k++) {
          const px = x + (rnd() - 0.5) * (w - 5), pz = z + (rnd() - 0.5) * (d - 5);
          if (k % 2) { const ac = add(new THREE.BoxGeometry(2.2, 1.2, 1.6), rm, px, h + 1.3, pz); add(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 10), rd, px, h + 1.95, pz); }
          else add(new THREE.CylinderGeometry(0.35, 0.45, 1.2, 8), rm, px, h + 1.2, pz);
        }
        if (h >= 16 && rr0 < 0.45) { const tx2 = x + (w / 4), tz2 = z - (d / 4);
          for (const [a, b] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) add(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 5), rd, tx2 + a, h + 1.7, tz2 + b);
          add(new THREE.CylinderGeometry(1.3, 1.3, 2, 14), mat(0x7a5a3a), tx2, h + 3.7, tz2); add(new THREE.ConeGeometry(1.5, 0.9, 14), rd, tx2, h + 5.1, tz2); }
        return m;
      };
      const PAL = ["#c9b99a", "#a9b4c2", "#c98f7a", "#8fa98f", "#b7a2c4", "#d6c27a"];
      const hsh = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return (h ^ (h >>> 16)) >>> 0; };
      const trunkMat = mat(0x6b4a2b), leafA = new THREE.MeshLambertMaterial({ color: 0x3f8a3f, flatShading: true }), leafB = new THREE.MeshLambertMaterial({ color: 0x55ad4f, flatShading: true }), leafC = new THREE.MeshLambertMaterial({ color: 0x2f7a46, flatShading: true }), curbMat = mat(0xcfcfcf);
      // ================= les deux parcs : « Parc de la Fontaine » (ouest) et « Parc de l'Est » (aire de jeux, terrain de basket) =================
      // Décor des parcs : pack « Tiny Treats – Pretty Park » (Isa Lousberg, CC0) → park-props.glb.
      // Les parcs sont d'abord construits avec les formes simples ci-dessous (secours, sans réseau) ; quand park-props.glb arrive,
      // applyParkModels() remplace arbres, bancs, lampadaires, poubelles, haies, buissons et la fontaine par les vrais modèles.
      // Pour ajouter un nouveau modèle : l'ajouter dans park-props.glb puis ajouter un parkSwaps.push({ grp, items, kind, x, z, ry, s }).
      const parkSwaps = [], parkGroups = [];
      const NOEL_END = Date.UTC(2027, 0, 30) - 3600000, sapins = {};   // fin de Noël : 30 janvier 2027 à 00 h 00 (Paris)
      const applyParkModels = (gltf, archiveModels = {}) => {
        const tpl = {};
        gltf.scene.traverse(o => { if (o.isMesh) tpl[o.name] = o; });
        // Variantes issues de l'intégralité des archives : les scènes conservent leurs matériaux PBR.
        const entries = Object.entries(archiveModels);
        const pool = test => entries.filter(([k]) => test(k)).map(([,v]) => v);
        // Style unique : tout le décor naturel vient du pack « Free Forest Nature Pack » (Flat_*), avec les bancs de sta2-assets/benches.
        // Les modèles Kenney (falaises, pierres, arbres…) et les variantes « hero », « Windswept » et « Mistletoe » sont exclus
        // pour ne pas mélanger plusieurs styles ni poser de blocs de falaise dans les parcs.
        const pools = {
          trees: pool(k => /^forest__Flat_Tree_(Park_(medium|large)_green|Oak_(medium|large)_green|Birch_(medium|large)_green|Simple_(medium|large)|Elm_green|Maple_red)$/.test(k)),
          conifers: pool(k => /^forest__Flat_Tree_(Pine|Spruce|Cypress)_(medium|large)$/.test(k)),
          bushes: pool(k => /^forest__Flat_Bush_(large|medium|small|Clumps_(large|medium|small)|with_Flowers)$/.test(k)),
          benches: pool(k => /^bench__/.test(k)),
          rocks: pool(k => /^forest__Flat_(Boulder_0[1-3]|Rock_0[1-6])$/.test(k)),
          flowers: pool(k => /^forest__Flat_Flowers_/.test(k)),
          grass: pool(k => /^forest__Flat_Grass_/.test(k)),
          mushrooms: [],
          logs: pool(k => /^forest__Flat_Fallen_Log/.test(k)),
          stumps: pool(k => /^forest__Flat_Tree_Stump/.test(k))
        };
        const choose = (arr, seed) => arr.length ? arr[Math.abs(Math.floor(seed)) % arr.length] : null;
        const archiveFor = (name, x, z) => {
          const seed = Math.round(x * 13 + z * 7);
          if (name === "tree") return choose(pools.trees, seed);
          if (name === "tree_large") return choose(pools.conifers.length ? pools.conifers : pools.trees, seed);
          if (name === "bush" || name === "bush_large") return choose(pools.bushes, seed);
          if (name === "bench") return choose(pools.benches, seed);
          if (name === "park_rock") return choose(pools.rocks, seed);
          if (name === "park_flower") return choose(pools.flowers, seed);
          if (name === "park_grass") return choose(pools.grass, seed);
          if (name === "park_mushroom") return choose(pools.mushrooms, seed);
          if (name === "park_log") return choose(pools.logs, seed);
          if (name === "park_stump") return choose(pools.stumps, seed);
          return null;
        };
        const put = (parent, name, x, y, z, ry, sx, sy, sz) => {
          const archived = archiveFor(name, x, z);
          // Les modèles des ZIP restent prioritaires. La fontaine d'origine de park-props.glb
          // est le seul secours conservé, pour retrouver son apparence sans réintroduire les autres props.
          const source = archived ? archived.scene : (name.startsWith("fountain") ? tpl[name] : null);
          if (!source) return null;
          {
            const root = source.clone(true), bounds = new THREE.Box3().setFromObject(root);
            const size = new THREE.Vector3(); bounds.getSize(size);
            const target = name === "fountain" ? 1.6 : name === "fountain_water" ? 0.935 : name === "fountain_leaves" ? 0.55 : name === "bench" ? 2.25 : name.startsWith("bush") ? (name === "bush_large" ? 1.8 : 1.35) : name === "park_rock" ? 0.8 : name === "park_flower" ? 0.75 : name === "park_grass" ? 0.9 : name === "park_mushroom" ? 0.45 : name === "park_log" ? 1.15 : name === "park_stump" ? 0.9 : 5.4;
            const isBush = name.startsWith("bush");
            const dimension = name === "bench" || isBush ? Math.max(size.x, size.z) : Math.max(0.001, size.y);
            const scale = isBush ? (name === "bush_large" ? 1.2 : 1.05) / Math.max(0.001, dimension) : target / Math.max(0.001, dimension) * (sx || 1);
            const center = new THREE.Vector3(); bounds.getCenter(center);
            const holder = new THREE.Group(); holder.position.set(x, y, z); holder.rotation.y = ry || 0; const maxW = name === "park_log" ? 1.8 : name === "park_grass" || name === "park_flower" ? 1.1 : 0;   // modèles plats : mis à l'échelle sur la hauteur, ils devenaient géants
            holder.scale.setScalar(maxW ? Math.min(scale, maxW * (sx || 1) / Math.max(0.001, size.x, size.z)) : scale);
            root.position.set(-center.x, -bounds.min.y, -center.z);
            root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
            holder.add(root);
            holder.userData.zipModel = true; parent.add(holder); return holder;
          }
          return null;
        };
        for (const e of parkSwaps) {
          if (e.kind === "fountain") {
            // La fontaine est un élément central du parc : la conserver si aucun modèle ZIP dédié n'existe.
            const replacements = ["fountain", "fountain_water"]
              .map(n => put(e.grp, n, e.x, 0.15, e.z, 0, e.s)).filter(Boolean);
            if (replacements.length) for (const o of e.items) e.grp.remove(o);
          } else if (e.kind === "hedge") {
            // Murets/haies : conserver les tronçons d'origine si le ZIP ne fournit pas de remplacement.
            const alongX = e.w >= e.d, len = alongX ? e.w : e.d, n = Math.max(1, Math.round(len / 2.2)), sl = len / n / 4;
            const replacements = [];
            for (let k = 0; k < n; k++) {
              const offset = (-len / 2) + (k + 0.5) * len / n;
              const model = put(e.grp, "hedge_straight_long", e.x + (alongX ? offset : 0), 0.15, e.z + (alongX ? 0 : offset), alongX ? 0 : Math.PI / 2, sl, 0.55, 0.55);
              if (model) replacements.push(model);
            }
            if (replacements.length) for (const o of e.items) e.grp.remove(o);
          } else {
            for (const o of e.items) e.grp.remove(o);
            put(e.grp, e.kind, e.x, 0.15, e.z, e.ry, e.s);
          }
        }
        // petites touches : touffes d'herbe, fleurs (une seule instance par modèle et par parc) et quelques oiseaux
        for (const pk of parkGroups) {
          let q = (pk.W ? 99991 : 44417) >>> 0; const rnd2 = () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296;
          const ok = (px, pz) => {
            if (Math.abs(px) < 2.1 || Math.abs(pz) < 2.1) return false;   // allées
            if (pk.W) return Math.hypot(px, pz) > 6.6 && Math.hypot(px - 6, pz + 6) > 3.2 && Math.hypot(px + 6.2, pz - 6) > 2.6;
            return Math.hypot(px, pz) > 5.4 && !(px < -1.5 && pz < -1) && !(px > 3 && pz > 3) && !(px < -4 && pz > 4);
          };
          // Les fleurs et touffes procédurales du pack park-props sont retirées : elles ne viennent pas des ZIP.
          // Décor naturel supplémentaire : rochers, fleurs, herbes, champignons, troncs et souches des packs.
          const detailKinds = ["park_flower", null, null, null, "park_flower", "park_log", null];
          const occ = pk.occ || [];
          for (let i = 0; i < 44; i++) {
            const kind = detailKinds[i % detailKinds.length];
            if (!kind || (kind === "park_log" && i % 2)) continue;
            const sc = 0.7 + rnd2() * 0.55, dr = (kind === "park_log" ? 0.7 : 0.4) * sc;   // rayon approximatif du décor
            let px = 0, pz = 0, found = false;
            for (let t = 0; t < 12 && !found; t++) {   // jusqu'à 12 essais pour trouver une place libre
              px = (rnd2() - 0.5) * 16.4; pz = (rnd2() - 0.5) * 16.4;
              found = ok(px, pz) && occ.every(([ox, oz, r]) => Math.hypot(px - ox, pz - oz) > r + dr);
            }
            if (!found) continue;
            occ.push([px, pz, dr]);
            put(pk.grp, kind, px, 0.16, pz, rnd2() * Math.PI * 2, sc);
          }
          for (const [bx, by, bz, br] of pk.birds) put(pk.grp, "bird", bx, by, bz, br, 1.5);
        }
      };
      const buildPark = (x, z, kind) => {
        const W = kind === "W";
        const pr = (() => { let q = (W ? 1234567 : 7654321) >>> 0; return () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296; })();   // hasard à part : ne change pas le reste de la ville
        const PM = buildPark.pm || (buildPark.pm = {
          path: mat(0xd9d0b8), curb: mat(0xbab29c), stripe: mat(0x62ac5a), hedge: new THREE.MeshLambertMaterial({ color: 0x2f6e3a, flatShading: true }),
          wood: mat(0x7a5632), woodL: mat(0x9a7b52), metal: mat(0x2c3138), white: mat(0xf0ece2), red: mat(0xc0392b), blue: mat(0x2e86c1), yellow: mat(0xe6b422), sand: mat(0xe2cf93),
          stone: mat(0xa9a699), water: new THREE.MeshLambertMaterial({ color: 0x58b4e6, transparent: true, opacity: 0.82, emissive: 0x0a3050 }),
          lamp: new THREE.MeshBasicMaterial({ color: 0xfff2b0 }), pinkA: new THREE.MeshLambertMaterial({ color: 0xf2a1c4, flatShading: true }), pinkB: new THREE.MeshLambertMaterial({ color: 0xe88bb3, flatShading: true }),
          fl: [0xff7aa8, 0xffe14a, 0xffffff, 0xff9a3c, 0xb98cff].map(c => mat(c))
        });
        const grp = new THREE.Group(); grp.position.set(x, 0, z); scene.add(grp);   // tout est placé par rapport au centre du parc
        const occ = [];   // registre d'occupation [x, z, rayon] : sert à décaler les massifs et à ne pas poser les petits décors sur les autres objets
        parkGroups.push({ grp, W, occ, birds: W ? [[4.9, 0.66, 4.9, 2.4], [-5.2, 0.15, -5.6, 0.8]] : [[-4.2, 0.66, 4.2, 3.9], [4.6, 0.15, 3.0, 5.2]] });   // oiseaux : un sur un banc, un au sol
        const add = (geo, m, px, py, pz, cast) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = cast !== false; o.receiveShadow = true; grp.add(o); return o; };
        const flat = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.rotation.x = -Math.PI / 2; o.position.set(px, py, pz); o.receiveShadow = true; grp.add(o); return o; };
        const solid = (lx, lz, w, d, h) => boxes.push({ x0: x + lx - w / 2, x1: x + lx + w / 2, z0: z + lz - d / 2, z1: z + lz + d / 2, h });
        const cylG = (r1, r2, h, n) => new THREE.CylinderGeometry(r1, r2, h, n || 10);
        const occupy = (ox, oz, r) => occ.push([ox, oz, r]);
        const occupyRect = (cx, cz, w2, d2) => { const along = w2 >= d2, len = along ? w2 : d2, r = (along ? d2 : w2) / 2 + 0.1, n = Math.max(1, Math.ceil(len / (r * 1.6))); for (let k = 0; k < n; k++) { const off = (-len / 2) + (k + 0.5) * len / n; occupy(cx + (along ? off : 0), cz + (along ? 0 : off), Math.max(r, len / n / 2)); } };
        // un massif est libre s'il ne touche ni allée, ni bord du parc, ni un objet déjà posé
        const rectFree = (cx, cz, w2, d2) => {
          if (Math.abs(cx) + w2 / 2 > 8.4 || Math.abs(cz) + d2 / 2 > 8.4) return false;
          if (Math.abs(cx) - w2 / 2 < 1.6 || Math.abs(cz) - d2 / 2 < 1.6) return false;
          for (const [ox, oz, r] of occ) { const dx = Math.max(Math.abs(cx - ox) - w2 / 2, 0), dz = Math.max(Math.abs(cz - oz) - d2 / 2, 0); if (Math.hypot(dx, dz) < r + 0.05) return false; }
          return true;
        };
        // cherche l'emplacement libre le plus proche (en réduisant ou en tournant le massif si besoin) ; sinon garde la place d'origine
        const bedSpot = (bx, bz, w2, d2) => {
          for (const k of [1, 0.8, 0.65]) for (const sw of [false, true]) {
            const ww = (sw ? d2 : w2) * k, dd = (sw ? w2 : d2) * k;
            if (rectFree(bx, bz, ww, dd)) return [bx, bz, ww, dd];
            for (let r = 0.25; r <= 6; r += 0.25) for (let a = 0; a < 32; a++) { const ang = a / 32 * Math.PI * 2, px = bx + Math.cos(ang) * r, pz = bz + Math.sin(ang) * r; if (rectFree(px, pz, ww, dd)) return [px, pz, ww, dd]; }
          }
          return [bx, bz, w2, d2];
        };

        // sol : bandes de tonte, allées en croix qui mènent aux 4 entrées, rond central
        for (let k = -2; k <= 2; k++) flat(new THREE.PlaneGeometry(BLK - 1, 2), PM.stripe, 0, 0.162, k * 4);
        flat(new THREE.PlaneGeometry(3, BLK), PM.path, 0, 0.17, 0); flat(new THREE.PlaneGeometry(BLK, 3), PM.path, 0, 0.172, 0);
        if (W) { flat(new THREE.RingGeometry(4.4, 6.1, 40), PM.path, 0, 0.174, 0); flat(new THREE.RingGeometry(6.1, 6.3, 40), PM.curb, 0, 0.176, 0); }
        else { flat(new THREE.CircleGeometry(4.6, 40), PM.path, 0, 0.174, 0); flat(new THREE.RingGeometry(4.6, 4.9, 40), PM.curb, 0, 0.176, 0); flat(new THREE.CircleGeometry(1.2, 24), PM.curb, 0, 0.178, 0); }

        // haies basses sur tout le pourtour (on peut les enjamber), piliers aux 4 entrées
        const hz = (cx, cz, w, d) => { const hb = add(new THREE.BoxGeometry(w, 0.8, d), PM.hedge, cx, 0.55, cz); solid(cx, cz, w, d, 0.95); parkSwaps.push({ grp, items: [hb], kind: "hedge", x: cx, z: cz, w, d }); };
        for (const sg of [-1, 1]) { for (const sd of [-1, 1]) { hz(sd * 5.75, sg * 9.3, 8.1, 0.9); hz(sg * 9.3, sd * 5.3, 0.9, 7.2); } }
        for (const [px, pz] of [[1.9, -9.3], [-1.9, -9.3], [1.9, 9.3], [-1.9, 9.3], [9.3, 1.9], [9.3, -1.9], [-9.3, 1.9], [-9.3, -1.9]]) {
          add(new THREE.BoxGeometry(0.55, 1.2, 0.55), PM.stone, px, 0.75, pz); add(new THREE.BoxGeometry(0.7, 0.14, 0.7), PM.white, px, 1.42, pz); solid(px, pz, 0.6, 0.6, 1.35);
        }

        // arbres : chêne, pin, cerisier
        const tree = (kd, tx, tz, sc) => {
          const s2 = sc || 1, f0 = grp.children.length;
          add(cylG(0.2 * s2, 0.32 * s2, 2.4 * s2, 7), trunkMat, tx, 1.3 * s2, tz);
          if (kd === "pine") { for (const [oy, rr, hh] of [[2.3, 1.7, 2.1], [3.4, 1.35, 1.9], [4.4, 0.95, 1.7]]) add(new THREE.ConeGeometry(rr * s2, hh * s2, 8), leafC, tx, oy * s2 + 0.6, tz); }
          else if (kd === "cherry") { for (const [ox, oy, oz, rr, mm] of [[0, 3.3, 0, 1.5, PM.pinkA], [0.9, 2.9, 0.3, 1.1, PM.pinkB], [-0.8, 3.0, -0.4, 1.2, PM.pinkA], [0.1, 4.0, 0.2, 0.95, PM.pinkB]]) add(new THREE.IcosahedronGeometry(rr * s2, 1), mm, tx + ox * s2, oy * s2, tz + oz * s2); }
          else { for (const [ox, oy, oz, rr, mm] of [[0, 3.6, 0, 1.7, leafA], [0.9, 3.1, 0.3, 1.2, leafB], [-0.8, 3.2, -0.4, 1.3, leafB], [0.1, 4.5, 0.2, 1.1, leafC]]) add(new THREE.IcosahedronGeometry(rr * s2, 1), mm, tx + ox * s2, oy * s2, tz + oz * s2); }
          if (kd !== "cherry") parkSwaps.push({ grp, items: grp.children.slice(f0), kind: kd === "pine" ? "tree_large" : "tree", x: tx, z: tz, ry: (hsh(Math.round(tx * 10), Math.round(tz * 10)) % 628) / 100, s: (kd === "pine" ? 1.1 : 1.3) * s2 });   // les cerisiers roses gardent leur forme simple
          solid(tx, tz, 0.8, 0.8, 4); occupy(tx, tz, 1.0 * s2 + 0.2);
        };
        const bush = (bx, bz, sc) => {
          const bb = add(new THREE.IcosahedronGeometry(0.4 * sc, 1), leafB, bx, 0.38 * sc + 0.15, bz); bb.scale.y = 0.75;
          { const big = hsh(Math.round(bx * 10), Math.round(bz * 10)) % 3 === 0; parkSwaps.push({ grp, items: [bb], kind: big ? "bush_large" : "bush", x: bx, z: bz, ry: (hsh(Math.round(bz * 10), Math.round(bx * 10)) % 628) / 100, s: (big ? 0.7 : 1.1) * sc }); }
          for (let f = 0; f < 3; f++) add(new THREE.SphereGeometry(0.08, 5, 4), PM.fl[(f + ((pr() * 5) | 0)) % 5], bx + (pr() - 0.5) * 0.6 * sc, 0.62 * sc + 0.15, bz + (pr() - 0.5) * 0.6 * sc, false);
          occupy(bx, bz, 0.6 * sc + 0.1);
        };
        const bench = (bx, bz, ry) => {
          const g = new THREE.Group(); g.position.set(bx, 0.15, bz); g.rotation.y = ry; grp.add(g);
          parkSwaps.push({ grp, items: [g], kind: "bench", x: bx, z: bz, ry, s: 0.95 });
          const pt = (w2, h2, d2, mm, px, py, pz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, d2), mm); o.position.set(px, py, pz); o.castShadow = true; g.add(o); };
          pt(1.8, 0.1, 0.5, PM.wood, 0, 0.5, 0); pt(1.8, 0.4, 0.08, PM.wood, 0, 0.85, -0.22); pt(0.1, 0.5, 0.45, PM.metal, -0.8, 0.25, 0); pt(0.1, 0.5, 0.45, PM.metal, 0.8, 0.25, 0);
          solid(bx, bz, 1.3, 1.3, 0.75); occupy(bx, bz, 1.2);
        };
        const lamp = (lx, lz) => { const f0 = grp.children.length; add(cylG(0.07, 0.1, 3.4, 8), PM.metal, lx, 1.85, lz); add(new THREE.SphereGeometry(0.3, 10, 8), PM.lamp, lx, 3.7, lz, false); add(new THREE.BoxGeometry(0.5, 0.1, 0.5), PM.metal, lx, 3.98, lz); parkSwaps.push({ grp, items: grp.children.slice(f0), kind: "street_lantern", x: lx, z: lz, ry: 0, s: 0.88 }); solid(lx, lz, 0.3, 0.3, 3.5); occupy(lx, lz, 0.5); };
        const bin = (bx, bz) => { const bo = add(cylG(0.3, 0.26, 0.8, 10), mat(0x3e5a46), bx, 0.55, bz); parkSwaps.push({ grp, items: [bo], kind: "trashcan", x: bx, z: bz, ry: 0, s: 0.75 }); solid(bx, bz, 0.6, 0.6, 0.95); occupy(bx, bz, 0.55); };
        const bed = (bx0, bz0, w0, d0) => {   // massif de fleurs avec bordure (décalé s'il tombait sur un banc, un arbre, une allée…)
          const [bx, bz, w2, d2] = bedSpot(bx0, bz0, w0 + 0.2, d0 + 0.2).map((v, i) => i < 2 ? v : v - 0.2); occupyRect(bx, bz, w2 + 0.2, d2 + 0.2);
          add(new THREE.BoxGeometry(w2, 0.22, d2), PM.curb, bx, 0.26, bz); add(new THREE.BoxGeometry(w2 - 0.3, 0.24, d2 - 0.3), mat(0x5a3d26), bx, 0.27, bz, false);
          for (let n = 0; n < Math.round(w2 * d2 * 2.2); n++) add(new THREE.SphereGeometry(0.1, 5, 4), PM.fl[n % 5], bx + (pr() - 0.5) * (w2 - 0.5), 0.5 + pr() * 0.12, bz + (pr() - 0.5) * (d2 - 0.5), false);
        };
        const sign = (sx, sz, ry, txt) => {
          const c = document.createElement("canvas"); c.width = 256; c.height = 96; const g = c.getContext("2d");
          g.fillStyle = "#1f4d34"; g.fillRect(0, 0, 256, 96); g.strokeStyle = "#e8e0c8"; g.lineWidth = 4; g.strokeRect(6, 6, 244, 84);
          g.fillStyle = "#f3eedd"; g.font = "bold 24px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 128, 50);
          const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
          const gp = new THREE.Group(); gp.position.set(sx, 0.15, sz); gp.rotation.y = ry; grp.add(gp);
          for (const px of [-0.9, 0.9]) { const po = new THREE.Mesh(cylG(0.06, 0.06, 1.7, 6), PM.metal); po.position.set(px, 0.85, 0); gp.add(po); }
          const bd = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 0.08), [PM.metal, PM.metal, PM.metal, PM.metal, new THREE.MeshLambertMaterial({ map: t }), PM.metal]); bd.position.set(0, 1.45, 0); bd.castShadow = true; gp.add(bd);
          solid(sx, sz, 2.2, 0.4, 1.9); occupyRect(sx, sz, 2.4, 1.0);
        };

        for (const [lx, lz] of [[6.4, 2.3], [-6.4, -2.3], [2.3, -6.4], [-2.3, 6.4]]) lamp(lx, lz);

        if (W) {
          // ---- PARC DE LA FONTAINE : grande fontaine à étages, couronne de fleurs, kiosque à musique, pique-nique ----
          solid(0, 0, 2.4, 2.4, 6); occupy(0, 0, 3.3);   // le grand sapin (sapin-noel.glb / sapin.glb) est au centre
          for (let n = 0; n < 20; n++) { const a = n / 20 * Math.PI * 2; bush(Math.cos(a) * 3.75, Math.sin(a) * 3.75, 0.9); }
          bench(4.9, 4.9, Math.atan2(-4.9, -4.9)); bench(-4.9, -4.9, Math.atan2(4.9, 4.9)); bench(4.9, -4.9, Math.atan2(-4.9, 4.9));
          // kiosque à musique (nord-est)
          const gx = 6.0, gz = -6.0;
          flat(new THREE.CircleGeometry(2.4, 14), PM.woodL, gx, 0.18, gz); occupy(gx, gz, 2.7);
          for (let n = 0; n < 6; n++) { const a = n / 6 * Math.PI * 2 + 0.52; add(cylG(0.09, 0.09, 2.9, 6), PM.white, gx + Math.cos(a) * 2.0, 1.6, gz + Math.sin(a) * 2.0); solid(gx + Math.cos(a) * 2.0, gz + Math.sin(a) * 2.0, 0.35, 0.35, 3.2); }
          add(cylG(2.3, 2.3, 0.16, 6), PM.white, gx, 3.1, gz); add(new THREE.ConeGeometry(2.9, 1.5, 6), PM.red, gx, 3.95, gz); add(new THREE.SphereGeometry(0.16, 8, 6), PM.yellow, gx, 4.8, gz, false);
          // pique-nique (sud-ouest)
          add(new THREE.BoxGeometry(2.0, 0.08, 0.95), PM.wood, -6.2, 0.95, 6.0); for (const dz of [-0.85, 0.85]) add(new THREE.BoxGeometry(2.0, 0.07, 0.35), PM.wood, -6.2, 0.58, 6.0 + dz);
          for (const dx of [-0.8, 0.8]) add(new THREE.BoxGeometry(0.1, 0.8, 1.7), PM.metal, -6.2 + dx, 0.55, 6.0); solid(-6.2, 6.0, 2.2, 2.0, 1.0); occupyRect(-6.2, 6.0, 2.4, 2.2); occupy(-3.7, 6.9, 1.4);
          flat(new THREE.PlaneGeometry(2.2, 1.7), PM.red, -3.7, 0.18, 6.9).rotation.z = 0.3;
          // arbres, massifs et mobilier
          tree("oak", -7.4, -7.2, 1.15); tree("oak", -5.0, -8.1, 0.95); tree("cherry", 7.6, 6.0, 1.05); tree("cherry", 5.3, 7.9, 0.9); tree("pine", -8.1, -3.0, 1.0); tree("pine", 8.1, -2.9, 1.0);
          tree("pine", -8.3, 3.4, 1.0); tree("oak", -3.4, 8.0, 1.0); tree("cherry", 8.2, 3.6, 0.95);
          bed(5.2, 3.6, 3, 1.4); bed(-3.8, -3.8, 1.4, 3); bin(2.9, 7.9); bin(-2.9, -7.9);
          sign(-3.4, -8.55, 0, "PARC DE LA FONTAINE");
        } else {
          // ---- PARC DE L'EST : place ronde (Vince), aire de jeux, terrain de basket, kiosque à glaces ----
          // aire de jeux (nord-ouest) : arbre, bascule
          tree("oak", -7.2, -7.2, 1.0); occupy(-7.2, -7.2, 2.7); occupyRect(-3.6, -8.0, 3.8, 1.2); occupyRect(-3.6, -4.4, 3.2, 0.8); occupy(0, 0, 4.7);
          { const pl = add(new THREE.BoxGeometry(0.35, 0.12, 3.0), PM.woodL, -3.6, 0.7, -4.4); pl.rotation.z = 0.0; add(new THREE.CylinderGeometry(0.01, 0.35, 0.5, 3), PM.metal, -3.6, 0.45, -4.4); pl.rotation.x = 0; pl.rotation.y = Math.PI / 2; pl.rotation.z = 0.12; }
          // décor autour de la place + arbres, massifs, mobilier
          for (let n = 0; n < 8; n++) { const a = n / 8 * Math.PI * 2 + 0.39; add(cylG(0.28, 0.22, 0.4, 8), PM.stone, Math.cos(a) * 5.2, 0.35, Math.sin(a) * 5.2); add(new THREE.SphereGeometry(0.26, 6, 5), leafB, Math.cos(a) * 5.2, 0.7, Math.sin(a) * 5.2); occupy(Math.cos(a) * 5.2, Math.sin(a) * 5.2, 0.5); }
          bench(-4.2, 4.2, Math.atan2(4.2, -4.2)); bench(4.2, -4.2, Math.atan2(-4.2, 4.2));
          tree("cherry", 7.9, -7.4, 1.05); tree("cherry", 5.4, -8.1, 0.9); tree("oak", 8.2, -3.6, 1.0); tree("pine", -8.2, 1.0 + 4.0, 1.0); tree("pine", -3.5, 8.3, 0.95); tree("oak", 8.3, 3.3, 0.95); tree("oak", -4.2, -2.9, 0.9 );
          bed(5.4, -4.9, 3.2, 1.5); bed(-3.3, 2.9, 1.5, 2.6); bin(2.9, -7.9); bin(-2.9, 7.9);
          sign(3.4, -8.55, 0, "PARC DE L'EST");
        }
      };
      const yardBags = []; let yardMask = null;
      const WH = { i: 3, j: 0 }, TW = { i: 0, j: 3 };
      for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
        const x = cc(i), z = cc(j), park = (i === 1 && j === 1) || (i === 3 && j === 2);
        const slab = new THREE.Mesh(new THREE.BoxGeometry(BLK, 0.3, BLK), park ? parkMat : slabMat);
        slab.receiveShadow = true; scene.add(slab);
        slab.position.set(x, 0, z);
        { const cb = new THREE.Mesh(new THREE.BoxGeometry(BLK + 0.5, 0.22, BLK + 0.5), curbMat); cb.position.set(x, -0.02, z); cb.receiveShadow = true; scene.add(cb); }   // bordure de trottoir claire
        if (park) {
          buildPark(x, z, i === 1 && j === 1 ? "W" : "E");
        } else {
          // mobilier de trottoir : bouche d'incendie, poubelle et bornes
          const hy = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.7, 8), mat(0xc0392b)); hy.position.set(x + 9.3, 0.5, z - 5 + rnd() * 3); hy.castShadow = true; scene.add(hy);
          const hc = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), mat(0xc0392b)); hc.position.set(hy.position.x, 0.88, hy.position.z); scene.add(hc);
          const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.27, 0.8, 10), mat(0x3e5a46)); bin.position.set(x - 9.3, 0.6, z + 4 - rnd() * 3); bin.castShadow = true; scene.add(bin);
          for (let k = -2; k <= 2; k++) { const bo = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.7, 8), mat(0x9aa0a8)); bo.position.set(x + k * 3.6, 0.52, z + 9.55); bo.castShadow = true; scene.add(bo); }
        }
        if (park) {
        } else if (i === WH.i && j === WH.j) {   // l'entrepôt (colis)
          const t = mkTex(g => { g.fillStyle = "#c77f2a"; g.fillRect(0, 0, 256, 256); for (let a = 0; a < 256; a += 16) { g.fillStyle = (a / 16) % 2 ? "#b3701f" : "#d89040"; g.fillRect(a, 0, 16, 256); } g.fillStyle = "#00000040"; g.fillRect(0, 0, 256, 6); });
          t.repeat.set(16 / TILE, 1);
          building(x, z, 16, 16, 8, new THREE.MeshLambertMaterial({ map: t }));
        } else if (i === 2 && j === 1) {   // commissariat
          building(x, z, 16, 16, 14, sideMat("#7f93b8", 16, 14));
        } else if (i === 0 && j === 2) {   // hôpital
          building(x, z, 16, 16, 12, sideMat("#e8ecef", 16, 12));
        } else if (i === TW.i && j === TW.j) {   // la Tour Mercier (livraison)
          building(x, z, 16, 16, 40, sideMat("#8fa6bf", 16, 40));
          const an = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 7, 5), mat(0xcc3333)); an.position.set(x, 44, z); scene.add(an);
        } else {
          const hh = TILE * (1 + hsh(i, j) % 4);   // 8, 16, 24 ou 32 m
          building(x, z, 16, 16, hh, sideMat(PAL[hsh(j, i + 7) % PAL.length], 16, hh));
        }
      }
      // ================= GRAND PONT ET ÎLE AURORE =================
      let skinBridge = null;   // remplace le pont simple par suspension-bridge.glb
      {
        const put = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, c.isMaterial ? c : mat(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
        const cube = (w, h, d, c, x, y, z) => put(new THREE.BoxGeometry(w, h, d), c, x, y, z);
        const solid = (w, h, d, c, x, z) => { cube(w, h, d, c, x, h / 2, z); boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h }); };
        const beam = (a, b, r, c) => { const v = b.clone().sub(a), m = put(new THREE.CylinderGeometry(r, r, v.length(), 6), c, 0, 0, 0); m.position.copy(a).addScaledVector(v, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); };
        const V = (x, y, z) => new THREE.Vector3(x, y, z), RED = 0xc4402f;
        const x0 = HALF, x1 = EX - EH, len = x1 - x0, sea = ISL + 7;
        const nScene = scene.children.length, nBox = boxes.length;
        cube(len, 1, BW * 2, 0x565d68, x0 + len / 2, -0.48, 0);                               // tablier
        for (const s of [-1, 1]) {
          solid(x1 - sea, 1.1, 0.3, RED, (sea + x1) / 2, s * (BW - 0.15));                     // garde-corps
          const top = [V(96, 34, s * 7.9), V(132, 34, s * 7.9)];
          for (const p of top) solid(1.8, 36, 1.8, RED, p.x, s * 7.9);                         // pylônes
          const line = [V(sea, 1, s * 7.2), top[0], V(114, 7, s * 7.2), top[1], V(x1, 1, s * 7.2)];
          for (let i = 0; i < 4; i++) beam(line[i], line[i + 1], 0.28, RED);                    // câbles porteurs
          for (let x = sea + 4; x < x1; x += 5) {
            const i = x < 96 ? 0 : x < 114 ? 1 : x < 132 ? 2 : 3, a = line[i], b = line[i + 1], y = a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x);
            if (y > 1.6) beam(V(x, 0, s * 7.2), V(x, y, s * 7.2), 0.07, 0xdddddd);             // suspentes
          }
        }
        for (const x of [96, 132]) { cube(1.4, 1.6, 17, RED, x, 32, 0); cube(5, 4, 19, 0x8b8d90, x, -3, 0); }
        const oldBridge = scene.children.slice(nScene), towerBoxes = boxes.slice(nBox).filter(b => b.h > 10);
        skinBridge = loader => loader.load("./suspension-bridge.glb", gltf => {
          if (stop) return;
          const model = gltf.scene;
          model.updateMatrixWorld(true);
          const meshes = []; model.traverse(o => { if (o.isMesh) meshes.push(o); });
          // Le tablier du modèle est bombé, à ~9 de haut : on relève son profil sur l'asphalte pour le poser à plat au sol.
          const prof = new Array(155).fill(-Infinity), v = new THREE.Vector3();
          for (const m of meshes) if (m.material.name === "Asphalt") {
            const p = m.geometry.attributes.position;
            for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); const k = Math.max(0, Math.min(154, Math.round(v.x + 77))); prof[k] = Math.max(prof[k], v.y); }
          }
          const known = prof.map((y, k) => [k, y]).filter(e => e[1] > -Infinity);
          if (!known.length) return;   // modèle inattendu : on garde le pont simple
          const deckY = x => {
            const k = x + 77; let j = known.findIndex(e => e[0] >= k);
            if (j < 0) return known[known.length - 1][1];
            if (j === 0) return known[0][1];
            const [a, ya] = known[j - 1], [b, yb] = known[j];
            return ya + (yb - ya) * (k - a) / (b - a);
          };
          const sx = len / 154, sy = 0.8, sz = 1.25, cx = x0 + len / 2;   // longueur = écart entre les îles
          for (const m of meshes) {
            const part = m.material.name;
            if (part === "Line_White") continue;   // remplacées par les pointillés jaunes de la ville
            // Le modèle entrelace ses sommets, ce que three r126 ne sait pas transformer : on recopie chaque attribut à part.
            const g = new THREE.BufferGeometry(); g.setIndex(m.geometry.index);
            for (const k of ["position", "normal", "uv"]) {
              const src = m.geometry.attributes[k]; if (!src) continue;
              const arr = new Float32Array(src.count * src.itemSize), get = ["getX", "getY", "getZ"];
              for (let i = 0; i < src.count; i++) for (let c = 0; c < src.itemSize; c++) arr[i * src.itemSize + c] = src[get[c]](i);
              g.setAttribute(k, new THREE.BufferAttribute(arr, src.itemSize));
            }
            g.applyMatrix4(m.matrixWorld); const p = g.attributes.position, nr = g.attributes.normal;
            for (let i = 0; i < p.count; i++) { const x = p.getX(i); const y = (p.getY(i) - deckY(x)) * sy + 0.03; p.setXYZ(i, cx + x * sx, part === "Concrete" && Math.abs(x) > 70 ? Math.min(y, -0.1) : y, p.getZ(i) * sz); }
            if (nr) for (let i = 0; i < nr.count; i++) { v.fromBufferAttribute(nr, i); v.set(v.x / sx, v.y / sy, v.z / sz).normalize(); nr.setXYZ(i, v.x, v.y, v.z); }
            else g.computeVertexNormals();
            g.computeBoundingBox(); g.computeBoundingSphere();
            // Les tangentes ne sont pas recopiées : sans ce réglage, tout le pont s'affiche en noir.
            if (m.material.vertexTangents) { m.material.vertexTangents = false; if (m.material.normalScale) m.material.normalScale.y *= -1; m.material.needsUpdate = true; }
            if (m.material.map) m.material.map.encoding = THREE.LinearEncoding;   // le rendu du jeu est linéaire : évite des couleurs trop sombres
            if (m.material.metalness > 0.3) m.material.metalness = 0.3;   // sans reflets, le métal serait noir
            let surface = m.material;
            if (part === "Asphalt") {   // même texture que les rues, à la même échelle (coordonnées du monde)
              const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[2 * i] = p.getX(i); uv[2 * i + 1] = -p.getZ(i); }
              g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); surface = slabs[2].material[0];
            }
            const mesh = new THREE.Mesh(g, surface); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
          }
          for (const o of oldBridge) scene.remove(o);
          towerBoxes.forEach((b, i) => {   // collisions déplacées sur les nouveaux pylônes
            const x = cx + (i % 2 ? 40 : -40) * sx, side = b.z0 + b.z1 > 0 ? 1 : -1;
            b.x0 = x - 1.5; b.x1 = x + 1.5; b.z0 = side > 0 ? 6.75 : -9; b.z1 = side > 0 ? 9 : -6.75;
          });
        }, undefined, err => console.warn("Pont GLB indisponible, pont simple conservé", err));
        // l'île : roche, sable, asphalte, puis les mêmes pâtés de maisons que la première île
        { const [bed, sand, road] = slabs.slice(0, 3);   // mêmes formes arrondies et mêmes matières que la grande île
          for (const [src, h, r, top] of [[bed, EH + 7, 18, -0.5], [sand, EH + 4, 14, -0.06], [road, 32, 5, 0]]) slabOf(h, r, 3, top, src.material[0], src.material[1]).position.x = EX;
          for (const [src, h, r] of [[foam, EH + 8.6, 19], [shallow, EH + 12, 21]]) { const f = new THREE.Mesh(new THREE.ShapeGeometry(rrect(h, r)), src.material); f.rotation.x = -Math.PI / 2; f.position.set(EX, src.position.y, 0); scene.add(f); }
          for (const [dx, dz, r] of [[-20, -36, 1.1], [3, -36, 0.8], [19, -35.5, 1.4], [36, -8, 0.9], [35.5, 9, 1.3], [-19, 36, 1], [1, 35.5, 0.7], [21, 36, 0.9]]) rockAt(EX + dx, dz, r);
        }
        for (let x = EX - 30; x <= EX + 30; x += 4) if (Math.abs(x - EX) > 5) cube(2, 0.02, 0.35, 0xe9d36a, x, 0.02, 0);
        for (let z = -30; z <= 30; z += 4) if (Math.abs(z) > 5) cube(0.35, 0.02, 2, 0xe9d36a, EX, 0.02, z);
        [[-14, -14, 24], [14, -14, 32], [14, 14, 16], [-14, 14, 0]].forEach(([dx, dz, h], n) => {
          const x = EX + dx, park = !h;
          cube(BLK, 0.3, BLK, park ? parkMat : slabMat, x, 0, dz);
          cube(BLK + 0.5, 0.22, BLK + 0.5, curbMat, x, -0.02, dz);
          if (park) {   // garage : atelier en brique, trois travées à rideaux, côté rue
            const BRICK = 0x9c4a35, DARK = 0x2b3038, METAL = 0x9aa3ad, YEL = 0xf2c230;
            cube(18, 0.04, 16, 0x777c82, x, 0.16, dz);                                              // dalle en béton
            for (const [w, d, gx, gz] of [[18, 0.6, 0, 8], [0.6, 16, -9, 0], [0.6, 16, 9, 0]]) {
              solid(w, 4.5, d, BRICK, x + gx, dz + gz); cube(w + 0.15, 0.9, d + 0.15, DARK, x + gx, 0.6, dz + gz); cube(w + 0.3, 0.25, d + 0.3, 0xe8e2d4, x + gx, 4.6, dz + gz);
            }
            cube(18.8, 0.35, 9, DARK, x, 4.9, dz + 4);                                              // toit sur le fond
            for (const gx of [-5, 0, 5]) cube(2.4, 0.5, 2, 0x8fd3ff, x + gx, 5.3, dz + 4);           // lanterneaux
            for (const gx of [-9, -3, 3, 9]) {                                                      // piliers rayés
              solid(0.6, 4.5, 0.6, DARK, x + gx, dz - 8);
              for (let k = 0; k < 3; k++) cube(0.66, 0.22, 0.66, YEL, x + gx, 0.35 + k * 0.45, dz - 8);
            }
            for (const gx of [-6, 0, 6]) {
              cube(5.4, 0.55, 0.55, METAL, x + gx, 3.9, dz - 8);                                    // coffre du rideau
              for (let k = 0; k < 3; k++) cube(5.4, 0.16, 0.08, 0xc3cad1, x + gx, 3.52 - k * 0.19, dz - 8);
              cube(1.6, 0.12, 0.3, 0xfff6c8, x + gx, 4.4, dz + 7.5);                                // néons
              for (const e of [-2, 2]) cube(0.14, 0.02, 7, YEL, x + gx + e, 0.19, dz - 2);           // places
            }
            cube(18.8, 1.3, 0.4, DARK, x, 4.85, dz - 8);                                            // enseigne
            { const c = document.createElement("canvas"); c.width = 1024; c.height = 96; const g = c.getContext("2d");
              g.fillStyle = "#2b3038"; g.fillRect(0, 0, 1024, 96); g.fillStyle = "#f2c230"; g.font = "800 64px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("GARAGE AURORE", 512, 50);
              const sg = put(new THREE.PlaneGeometry(12, 1.125), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }), x, 4.85, dz - 8.22); sg.rotation.y = Math.PI; sg.castShadow = false; }
            solid(4, 1, 1, 0x6b4a32, x - 6, dz + 7); cube(4, 1.6, 0.1, 0x3b5675, x - 6, 2.3, dz + 7.6);   // établi et panneau d'outils
            for (let k = 0; k < 5; k++) cube(0.15, 0.8 - (k % 2) * 0.25, 0.08, METAL, x - 7.4 + k * 0.7, 2.3, dz + 7.5);
            for (let k = 0; k < 4; k++) put(new THREE.TorusGeometry(0.45, 0.2, 8, 16), 0x17181b, x + 7.6, 0.4 + k * 0.38, dz + 6.6).rotation.x = Math.PI / 2;
            boxes.push({ x0: x + 7, x1: x + 8.2, z0: dz + 6, z1: dz + 7.2, h: 1.7 });
            solid(1.4, 1.3, 0.9, 0xc4402f, x + 4.5, dz + 7);                                         // servante à outils
            return;
          }
          building(x, dz, 16, 16, h, sideMat(PAL[(n * 2 + 1) % PAL.length], 16, h));
          put(new THREE.CylinderGeometry(0.17, 0.2, 0.7, 8), 0xc0392b, x + 9.3, 0.5, dz - 4);                       // bouche d'incendie
          put(new THREE.CylinderGeometry(0.32, 0.27, 0.8, 10), 0x3e5a46, x - 9.3, 0.6, dz + 3);                     // poubelle
          for (let k = -2; k <= 2; k++) put(new THREE.CylinderGeometry(0.12, 0.12, 0.7, 8), 0x9aa0a8, x + k * 3.6, 0.52, dz + 9.55);   // bornes
        });
        // jonction ville ↔ pont : le même asphalte et les mêmes pointillés d'un bout à l'autre
        for (const [a, ha, b, hb] of [[HALF - 3, 4, HALF + 5, 5.3], [EX - EH - 4, 5.3, EX - 24, 4]]) {
          const o = put(new THREE.ShapeGeometry(new THREE.Shape([[a, ha], [b, hb], [b, -hb], [a, -ha]].reverse().map(([px, py]) => new THREE.Vector2(px, py)))), slabs[2].material[0], 0, 0.045, 0);
          o.rotation.x = -Math.PI / 2; o.castShadow = false;
        }
        for (let x = HALF + 2; x < EX - 24; x += 4) cube(2, 0.02, 0.35, 0xe9d36a, x, 0.055, 0);
        for (const [dx, dz] of [[-28, -20], [-28, -10], [-28, 10], [-28, 20], [28, -16], [28, 0], [28, 16], [-12, -28], [6, -28], [-6, 28], [12, 28]]) palmAt(EX + dx * 1.25, dz * 1.25);
      }
      // marquage au sol : pointillés jaunes au milieu des rues (un seul InstancedMesh)
      const roadsC = [-PITCH, 0, PITCH], dashes = [];
      for (const r of roadsC) for (let t = -HALF + 2; t < HALF - 1; t += 4) { if (roadsC.some(o => Math.abs(t - o) < 6)) continue; dashes.push([r, t, 0], [t, r, 1]); }
      const dgeo = new THREE.PlaneGeometry(0.35, 2); dgeo.rotateX(-Math.PI / 2);
      const dm = new THREE.InstancedMesh(dgeo, new THREE.MeshBasicMaterial({ color: 0xe9d36a }), dashes.length);
      const dummy = new THREE.Object3D();
      dashes.forEach((d, n) => { dummy.position.set(d[0], 0.03, d[1]); dummy.rotation.set(0, d[2] ? Math.PI / 2 : 0, 0); dummy.updateMatrix(); dm.setMatrixAt(n, dummy.matrix); });
      dm.instanceMatrix.needsUpdate = true; dm.frustumCulled = false; scene.add(dm);

      // lampadaires (un InstancedMesh pour les mâts, un pour les ampoules) et passages piétons
      { const lp = [], poleM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.09, 5.2, 6), mat(0x2c3138), NB * NB * 4), bulbM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe2a0 }), NB * NB * 4);
        for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) for (const sx of [-1, 1]) for (const sz of [-1, 1]) lp.push([cc(i) + sx * 9.2, cc(j) + sz * 9.2]);
        lp.forEach((p, n) => { dummy.rotation.set(0, 0, 0); dummy.position.set(p[0], 2.75, p[1]); dummy.updateMatrix(); poleM.setMatrixAt(n, dummy.matrix); dummy.position.y = 5.35; dummy.updateMatrix(); bulbM.setMatrixAt(n, dummy.matrix); });
        poleM.castShadow = true; poleM.frustumCulled = bulbM.frustumCulled = false; scene.add(poleM, bulbM);
        haloM = new THREE.PointsMaterial({ map: glowTex, size: 4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
        { const hg = new THREE.BufferGeometry(); hg.setAttribute("position", new THREE.Float32BufferAttribute(lp.flatMap(p => [p[0], 5.35, p[1]]), 3)); const h = new THREE.Points(hg, haloM); h.frustumCulled = false; scene.add(h); }
        const cw = [], cg = new THREE.PlaneGeometry(2.4, 0.5); cg.rotateX(-Math.PI / 2);
        for (const a of roadsC) for (const b of roadsC) for (const sd of [-5.4, 5.4]) for (let k = -3; k <= 3; k++) { cw.push([a + sd, b + k, 0]); cw.push([a + k, b + sd, 1]); }
        const cm = new THREE.InstancedMesh(cg, new THREE.MeshBasicMaterial({ color: 0xe8e8e8 }), cw.length);
        cw.forEach((d, n) => { dummy.position.set(d[0], 0.035, d[1]); dummy.rotation.set(0, d[2] ? Math.PI / 2 : 0, 0); dummy.updateMatrix(); cm.setMatrixAt(n, dummy.matrix); }); cm.frustumCulled = false; scene.add(cm); }
      // panneaux (sprites dessinés en canvas) + portes des deux bâtiments de la quête
      const label = (text, col, sw) => {
        const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d");
        g.font = "800 56px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        const tw = Math.min(496, g.measureText(text).width + 56);
        g.fillStyle = "#0c1424d8"; g.fillRect(256 - tw / 2, 14, tw, 100); g.strokeStyle = col; g.lineWidth = 4; g.strokeRect(256 - tw / 2, 14, tw, 100);
        g.fillStyle = col; g.fillText(text, 256, 66);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
        sp.scale.set(sw, sw / 4, 1); return sp;
      };
      const prop = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; scene.add(o); return o; };
      const glow = c => new THREE.MeshLambertMaterial({ color: c, emissive: 0x332a10 });
      { const x = cc(WH.i), z = cc(WH.j) + 8.1;
        prop(new THREE.BoxGeometry(6, 5, 0.3), mat(0x23262c), x, 2.65, z);
          for (let k = 0; k < 9; k++) prop(new THREE.BoxGeometry(5.4, 0.38, 0.1), mat(0x6b717c), x, 0.55 + k * 0.52, z + 0.18);   // rideau métallique
          for (const d of [-2.9, 2.9]) prop(new THREE.BoxGeometry(0.3, 5, 0.45), mat(0xffc928), x + d, 2.65, z); prop(new THREE.BoxGeometry(6.8, 0.4, 0.4), glow(0xffc928), x, 5.3, z);
        const s = label("ENTREPÔT", "#ffc928", 8); s.position.set(x, 6.9, z + 0.4); scene.add(s); }
      { const x = cc(TW.i) + 8.1, z = cc(TW.j);
        prop(new THREE.BoxGeometry(0.3, 5, 4.4), mat(0x2a2f38), x, 2.65, z);   // encadrement
          const vitre = new THREE.MeshLambertMaterial({ color: 0x6fa8d0, emissive: 0x1c3a52 });
          for (const d of [-1, 1]) { prop(new THREE.BoxGeometry(0.1, 4.3, 1.85), vitre, x + 0.18, 2.35, z + d); prop(new THREE.BoxGeometry(0.12, 0.9, 0.1), mat(0xd8dde4), x + 0.28, 2, z + d * 0.22); } prop(new THREE.BoxGeometry(0.4, 0.4, 5.2), glow(0xffc928), x, 5.3, z);
        const s = label("TOUR MERCIER", "#9ad0ff", 9); s.position.set(x + 0.4, 7, z); scene.add(s); }

      { const s1 = label("COMMISSARIAT", "#7fb0ff", 9.5); s1.position.set(cc(2), 15.5, cc(1) + 8.6); scene.add(s1);
        const s2 = label("HÔPITAL", "#ff7a7a", 7); s2.position.set(cc(0), 13.5, cc(2) + 8.6); scene.add(s2); }
      // ================= personnages (boîtes simples, membres articulés) =================
      const smat = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.8 : r, metalness: 0 });
      // opt : { shirt, pants, skin, hair, shoes, cap (couleur ou null), hairStyle: "short"|"long"|"bald", beard, shades, belt }
      const makeChar = (o) => {
        const g = new THREE.Group(), root = new THREE.Group(); g.add(root); root.scale.setScalar(0.92 * (o.s || 1));
        const sM = smat(o.shirt), pM = smat(o.pants), kM = smat(o.skin, 0.6), hrM = smat(o.hair, 0.9), shM = smat(o.shoes || 0x1d1f24, 0.5), dk = smat(0x14161a, 0.4);
        const add = (geo, m, x, y, z, parent) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; (parent || root).add(mesh); return mesh; };
        const cyl = (rt, rb, h, seg) => new THREE.CylinderGeometry(rt, rb, h, seg || 12);
        const sph = (r, ws, hs, a, b) => new THREE.SphereGeometry(r, ws || 14, hs || 10, 0, Math.PI * 2, a || 0, b || Math.PI);
        // jambes : cuisse/mollet en un cylindre fuselé + chaussure ; pivot à la hanche
        const leg = (x) => { const p = new THREE.Group(); p.position.set(x, 0.9, 0); root.add(p);
          add(cyl(0.125, 0.1, 0.78), pM, 0, -0.42, 0, p); add(sph(0.125), pM, 0, -0.03, 0, p);
          const sh = add(new THREE.BoxGeometry(0.2, 0.12, 0.34), shM, 0, -0.84, 0.05, p); sh.geometry.translate(0, 0, 0.0);
          add(new THREE.BoxGeometry(0.2, 0.05, 0.36), smat(0xeeeeee, 0.9), 0, -0.9, 0.05, p); return p; };
        const legL = leg(-0.15), legR = leg(0.15);
        // buste : cylindre aplati (large d'épaules, plus étroit à la taille) + ceinture
        const torso = add(cyl(0.36, 0.28, 0.74, 16), sM, 0, 1.27, 0); torso.scale.z = 0.62;
        add(sph(0.36, 16, 8, 0, Math.PI / 2), sM, 0, 1.64, 0).scale.set(1, 0.35, 0.62);   // épaules arrondies
        const belt = add(cyl(0.29, 0.29, 0.07, 16), o.belt ? smat(o.belt, 0.5) : dk, 0, 0.93, 0); belt.scale.z = 0.62;
        add(cyl(0.07, 0.09, 0.14, 8), kM, 0, 1.72, 0);   // cou
        // bras : pivot à l'épaule, manche + avant-bras + main
        const arm = (x) => { const p = new THREE.Group(); p.position.set(x, 1.6, 0); root.add(p);
          add(sph(0.12), sM, 0, 0, 0, p); add(cyl(0.1, 0.085, 0.4), sM, 0, -0.22, 0, p);
          add(cyl(0.075, 0.065, 0.34), o.long ? sM : kM, 0, -0.56, 0, p); add(sph(0.08), kM, 0, -0.76, 0, p); return p; };
        const armL = arm(-0.45), armR = arm(0.45);
        // tête
        const head = new THREE.Group(); head.position.set(0, 1.97, 0); root.add(head);
        const skull = add(sph(0.25, 18, 14), kM, 0, 0, 0, head); skull.scale.set(0.95, 1.08, 1);
        add(sph(0.045, 8, 6), kM, 0, -0.02, 0.255, head).scale.set(1, 1, 1.1);                                   // nez
        for (const sx of [-1, 1]) { add(sph(0.045, 10, 8), smat(0xffffff, 0.3), sx * 0.09, 0.04, 0.215, head).scale.z = 0.5;
          add(sph(0.024, 8, 6), dk, sx * 0.09, 0.04, 0.238, head); add(new THREE.BoxGeometry(0.1, 0.018, 0.02), hrM, sx * 0.09, 0.11, 0.225, head); }   // yeux + sourcils
        add(new THREE.BoxGeometry(0.1, 0.018, 0.02), smat(0x8a3b3b, 0.6), 0, -0.1, 0.235, head);                  // bouche
        for (const sx of [-1, 1]) add(sph(0.05, 8, 6), kM, sx * 0.245, 0, 0, head);                                // oreilles
        if (o.hairStyle !== "bald") {
          const hair = add(sph(0.265, 18, 12, 0, Math.PI * 0.56), hrM, 0, 0.015, -0.01, head); hair.scale.set(0.97, 1.08, 1.03);
          if (o.hairStyle === "long") { add(cyl(0.22, 0.2, 0.34, 14), hrM, 0, -0.1, -0.1, head).scale.z = 0.7; }
          if (o.hairStyle === "bun") add(sph(0.12), hrM, 0, 0.3, -0.12, head);
          if (o.hairStyle === "afro") add(sph(0.36, 14, 10), hrM, 0, 0.1, -0.02, head);
        }
        if (o.beard) { const b = add(sph(0.2, 14, 8, Math.PI * 0.5, Math.PI * 0.42), hrM, 0, -0.04, 0.05, head); b.scale.set(1.03, 0.9, 1.02); }
        if (o.shades) { add(new THREE.BoxGeometry(0.4, 0.07, 0.05), dk, 0, 0.04, 0.225, head); }
        if (o.cap) { const cm = smat(o.cap, 0.7);
          const dome = add(sph(0.275, 18, 10, 0, Math.PI * 0.5), cm, 0, 0.06, -0.01, head); dome.scale.set(0.97, 0.95, 1.03);
          const brim = add(new THREE.CylinderGeometry(0.22, 0.22, 0.025, 16, 1, false, -Math.PI / 2, Math.PI), cm, 0, 0.065, 0.1, head); brim.scale.set(1.25, 1, 1.15); }
        scene.add(g);
        if (o.skirt) add(cyl(0.3, 0.42, 0.5, 16), smat(o.skirt, 0.8), 0, 0.72, 0).scale.z = 0.7;
        if (o.coat) add(cyl(0.37, 0.46, 0.9, 16), smat(o.coat, 0.85), 0, 0.78, 0).scale.z = 0.66;
        if (o.bag) add(new THREE.BoxGeometry(0.5, 0.6, 0.22), smat(o.bag, 0.8), 0, 1.3, -0.32);
        if (o.tie) add(new THREE.BoxGeometry(0.07, 0.4, 0.03), smat(o.tie, 0.6), 0, 1.35, 0.2);
        return { g, legL, legR, armL, armR, head, torso, part: (geo, m, x, y, z) => add(geo, m, x, y, z) };
      };
      // ================= le héros : modèle détaillé (blouson, jean, baskets, casquette, sac à dos, visage expressif) avec contour « cartoon » =================
      let hero_nb = false;
      const makeHero = () => {
        const g = new THREE.Group(), root = new THREE.Group(); g.add(root); root.scale.setScalar(0.96);
        const S = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m || 0 });
        const jk = S(0xf4731c, 0.5), cream = S(0xfdf3dc, 0.6), tee = S(0x1b1e27, 0.8), jean = S(0x2c4064, 0.85), cuff = S(0x5878a8, 0.85),
          skin = S(0xf3c6a4, 0.5), skinD = S(0xe3a98a, 0.55), blush = S(0xf29a8e, 0.6), hairM = S(0x3a2414, 0.45), hairH = S(0x70492a, 0.4), cap = S(0xffc928, 0.55), capB = S(0xe3a600, 0.6),
          dk = S(0x101218, 0.5), gold = S(0xffd24a, 0.25, 0.85), white = S(0xffffff, 0.3), shoe = S(0xeeeef4, 0.45), shoeA = S(0xf4731c, 0.45), sole = S(0xf6f2e8, 0.8),
          pack = S(0x2d323d, 0.7), packA = S(0xf4731c, 0.55), iris = S(0x2f8f5b, 0.25), eyeW = S(0xffffff, 0.15);
        const OUT = new THREE.MeshBasicMaterial({ color: 0x0b0d14, side: THREE.BackSide });
        const body = [];
        const add = (geo, m, x, y, z, parent, ol) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; (parent || root).add(o); if (!hero_nb) body.push(o);
          if (ol !== false) { const l = new THREE.Mesh(geo, OUT); l.scale.setScalar(1.06); o.add(l); } return o; };
        const cyl = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 20);
        const sph = (r, ws, hs, p0, p1) => new THREE.SphereGeometry(r, ws || 22, hs || 16, 0, Math.PI * 2, p0 || 0, p1 || Math.PI);
        const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
        // ---- jambes : jean avec revers, baskets blanches et orange ----
        const leg = (x) => { const p = new THREE.Group(); p.position.set(x, 0.9, 0); root.add(p);
          add(sph(0.145), jean, 0, -0.02, 0, p); add(cyl(0.14, 0.11, 0.78, 20), jean, 0, -0.42, 0, p);
          add(cyl(0.118, 0.122, 0.1, 20), cuff, 0, -0.76, 0, p);
          add(sph(0.13), shoe, 0, -0.85, 0.075, p).scale.set(1, 0.72, 1.85);
          add(sph(0.1), shoeA, 0, -0.865, 0.2, p).scale.set(1.05, 0.6, 0.95);
          add(bx(0.25, 0.06, 0.5), sole, 0, -0.92, 0.075, p);
          for (let k = 0; k < 3; k++) add(bx(0.13, 0.014, 0.025), white, 0, -0.775 - k * 0.012, 0.07 + k * 0.05, p, false);   // lacets
          add(bx(0.012, 0.07, 0.2), white, x < 0 ? -0.128 : 0.128, -0.86, 0.06, p, false);   // bande latérale
          return p; };
        const legL = leg(-0.15), legR = leg(0.15);
        // ---- buste : t-shirt sombre, blouson orange zippé, col et bord-côtes crème ----
        add(cyl(0.3, 0.3, 0.26, 22), jean, 0, 0.82, 0).scale.z = 0.68;
        const torso = add(cyl(0.375, 0.315, 0.76, 28), jk, 0, 1.27, 0); torso.scale.z = 0.66;
        add(sph(0.375, 28, 12, 0, Math.PI / 2), jk, 0, 1.65, 0).scale.set(1, 0.4, 0.66);
        add(cyl(0.325, 0.325, 0.1, 28), cream, 0, 0.9, 0).scale.z = 0.67;
        add(cyl(0.3, 0.3, 0.06, 24), dk, 0, 0.97, 0).scale.z = 0.67;
        add(bx(0.09, 0.07, 0.03), gold, 0, 0.97, 0.205, null, false);
        add(bx(0.2, 0.2, 0.025), tee, 0, 1.55, 0.232, null, false);
        add(bx(0.025, 0.55, 0.02), gold, 0.07, 1.22, 0.236, null, false);
        add(bx(0.024, 0.08, 0.02), gold, 0.07, 1.5, 0.238, null, false);
        add(bx(0.62, 0.035, 0.02), cream, 0, 1.34, 0.226, null, false); add(bx(0.56, 0.035, 0.02), cream, 0, 1.28, 0.229, null, false);
        { const bd = add(cyl(0.05, 0.05, 0.012, 16), gold, -0.17, 1.46, 0.236, null, false); bd.rotation.x = Math.PI / 2; }
        { const col = add(new THREE.TorusGeometry(0.19, 0.06, 12, 28), cream, 0, 1.72, 0); col.rotation.x = Math.PI / 2; col.scale.set(1, 0.85, 1); }
        add(cyl(0.08, 0.1, 0.18, 14), skin, 0, 1.77, 0);
        // ---- bras : manches orange, poignets crème, mains, montre dorée ----
        const arm = (x) => { const p = new THREE.Group(); p.position.set(x, 1.6, 0); root.add(p);
          add(sph(0.14), jk, 0, 0, 0, p); add(cyl(0.115, 0.095, 0.42, 18), jk, 0, -0.23, 0, p); add(sph(0.095), jk, 0, -0.43, 0, p);
          add(cyl(0.095, 0.08, 0.3, 18), jk, 0, -0.55, 0, p); add(cyl(0.083, 0.083, 0.075, 18), cream, 0, -0.7, 0, p);
          add(sph(0.083), skin, 0, -0.78, 0, p); add(sph(0.034, 10, 8), skin, x < 0 ? 0.06 : -0.06, -0.76, 0.045, p, false);
          if (x < 0) { const w = add(new THREE.TorusGeometry(0.082, 0.014, 8, 18), gold, 0, -0.65, 0, p, false); w.rotation.x = Math.PI / 2; add(cyl(0.03, 0.03, 0.012, 12), dk, -0.075, -0.65, 0, p, false).rotation.z = Math.PI / 2; }
          return p; };
        const armL = arm(-0.48), armR = arm(0.48);
        // ---- sac à dos + bretelles ----
        add(sph(0.3, 22, 16), pack, 0, 1.3, -0.33).scale.set(1, 1.15, 0.58);
        add(sph(0.17, 18, 12), packA, 0, 1.12, -0.46).scale.set(1, 0.8, 0.5);
        add(bx(0.1, 0.03, 0.04), gold, 0, 1.48, -0.48, null, false);
        for (const sx of [-1, 1]) { const st = add(bx(0.075, 0.62, 0.035), dk, sx * 0.2, 1.38, 0.236, null, false); st.rotation.z = sx * -0.06; }
        // ---- tête ----
        const head = new THREE.Group(); head.position.set(0, 1.99, 0); root.add(head);
        add(sph(0.26, 30, 22), skin, 0, 0, 0, head).scale.set(0.94, 1.06, 1.0);
        add(sph(0.2, 22, 14), skin, 0, -0.085, 0.02, head).scale.set(1, 0.8, 0.95);
        for (const sx of [-1, 1]) {
          add(sph(0.052, 10, 8), blush, sx * 0.145, -0.05, 0.195, head, false).scale.set(1, 0.7, 0.4);
          add(sph(0.062, 18, 14), eyeW, sx * 0.095, 0.035, 0.205, head, false).scale.set(1, 1.2, 0.5);
          add(sph(0.04, 14, 10), iris, sx * 0.095, 0.035, 0.231, head, false).scale.set(1, 1.1, 0.5);
          add(sph(0.021, 10, 8), dk, sx * 0.095, 0.035, 0.241, head, false);
          add(sph(0.013, 8, 6), white, sx * 0.095 + 0.014, 0.05, 0.249, head, false);
          const lid = add(bx(0.115, 0.016, 0.03), dk, sx * 0.095, 0.093, 0.222, head, false); lid.rotation.z = sx * -0.12;
          const br = add(bx(0.115, 0.024, 0.03), hairM, sx * 0.1, 0.135, 0.22, head, false); br.rotation.z = sx * -0.14;
          add(sph(0.056, 10, 8), skin, sx * 0.248, -0.005, 0.0, head).scale.set(0.5, 1, 0.8);
          add(sph(0.026, 8, 6), skinD, sx * 0.253, -0.005, 0.01, head, false);
        }
        add(sph(0.043, 12, 10), skin, 0, -0.025, 0.252, head, false).scale.set(0.9, 1, 1.05);
        { const m = add(new THREE.TorusGeometry(0.055, 0.0095, 6, 18, Math.PI), dk, 0, -0.065, 0.236, head, false); m.rotation.z = Math.PI; }
        add(bx(0.055, 0.012, 0.012), S(0xc9605a, 0.5), 0, -0.118, 0.238, head, false);
        // cheveux : nuque, côtés, mèches sous la casquette
        add(sph(0.272, 24, 16, 0, Math.PI * 0.62), hairM, 0, 0.02, -0.025, head).scale.set(0.97, 1.06, 1.04);
        add(cyl(0.255, 0.225, 0.24, 22), hairM, 0, -0.03, -0.075, head).scale.z = 0.8;
        for (const sx of [-1, 1]) { add(bx(0.045, 0.15, 0.06), hairM, sx * 0.238, 0.0, 0.06, head, false); add(bx(0.03, 0.12, 0.04), hairH, sx * 0.246, 0.01, 0.07, head, false); }
        for (let k = -2; k <= 2; k++) { const t = add(sph(0.055, 10, 8), k % 2 ? hairH : hairM, k * 0.075, 0.115 - Math.abs(k) * 0.012, 0.215 - Math.abs(k) * 0.025, head, false); t.scale.set(1, 0.7, 0.7); }
        for (let k = 0; k < 3; k++) { const t = add(new THREE.ConeGeometry(0.05, 0.22, 7), k === 1 ? hairH : hairM, (k - 1) * 0.1, 0.1 - Math.abs(k - 1) * 0.04, -0.3, head, false); t.rotation.x = -1.9; }
        // casquette jaune : dôme, bandeau, visière, bouton, écusson
        { const dome = add(sph(0.288, 30, 16, 0, Math.PI * 0.5), cap, 0, 0.075, -0.005, head); dome.scale.set(0.98, 0.96, 1.04);
          add(cyl(0.285, 0.288, 0.045, 30), capB, 0, 0.065, -0.005, head, false).scale.set(0.98, 1, 1.04);
          const br = add(new THREE.CylinderGeometry(0.235, 0.235, 0.028, 26, 1, false, -Math.PI / 2, Math.PI), capB, 0, 0.065, 0.1, head); br.scale.set(1.22, 1, 1.2); br.rotation.x = 0.1;
          add(sph(0.034, 10, 8), capB, 0, 0.365, -0.005, head, false);
          const lg = add(cyl(0.05, 0.05, 0.012, 18), white, 0, 0.2, 0.268, head, false); lg.rotation.x = Math.PI / 2 - 0.4; }
        scene.add(g);
        return { g, legL, legR, armL, armR, head, torso, part: (geo, m, x, y, z) => { hero_nb = true; const r = add(geo, m, x, y, z, null, false); hero_nb = false; return r; }, body };
      };
      const pl = makeHero(), player = pl.g;
      // Personnages humains GLB : modèles texturés et animés, partagés entre les PNJ.
      // Modèles GLB hébergés directement dans le dépôt MoDa (licence CC BY 4.0).
      // Les chemins relatifs évitent les erreurs réseau du serveur externe.
      // Le personnage procédural reste le secours si un fichier ne peut pas être chargé.
      let progressLoaded = Promise.resolve();
      const GLB = { mixer: null, acts: null, w: null };
      const MODEL_BASE = new URL("./", import.meta.url).href;
      const CHARACTER_MODELS = {
        "casual-man": MODEL_BASE + "casual-man.glb",
        "casual-woman": MODEL_BASE + "casual-woman.glb",
        "business-man": MODEL_BASE + "business-man.glb",
        "business-woman": MODEL_BASE + "business-woman.glb",
        "construction-worker": MODEL_BASE + "construction-worker.glb",
        "doctor": MODEL_BASE + "doctor.glb",
        "runner-woman": MODEL_BASE + "runner-woman.glb"
      };
      const modelCache = Object.create(null), modelTargets = [], modelActors = [];
      // Bibliothèque d'animations UAL : retargeting vers les rigs des sept personnages MoDa.
      let UAL_SOURCE = null, UAL_SOURCE_MESH = null;
      const UAL_CLIP_NAMES = ["Idle_Loop","Walk_Loop","Sprint_Loop","Dance_Loop","Jump_Start","Jump_Loop","Jump_Land","Interact","Sitting_Idle_Loop","Crouch_Idle_Loop","Swim_Fwd_Loop","Swim_Idle_Loop"];
      // SkeletonUtils.retargetClip (three r126) attend names = { os du PERSONNAGE MoDa : os du rig UAL } (cible -> source),
      // et hip = nom de l'os dans le rig UAL. Les personnages MoDa ont Hips/Spine/Chest/Neck sans clavicules.
      const UAL_BONE_MAP = {
        Hips:"pelvis", Spine:"spine_01", Chest:"spine_03", Neck:"neck_01", Head:"Head",
        UpperArm_L:"upperarm_l", LowerArm_L:"lowerarm_l", Hand_L:"hand_l",
        UpperArm_R:"upperarm_r", LowerArm_R:"lowerarm_r", Hand_R:"hand_r",
        UpperLeg_L:"thigh_l", LowerLeg_L:"calf_l", Foot_L:"foot_l",
        UpperLeg_R:"thigh_r", LowerLeg_R:"calf_r", Foot_R:"foot_r"
      };
      // Retargeting UAL -> rigs MoDa, calculé dans l'espace monde (indépendant des axes locaux et de la T-pose / A-pose).
      const makeUalRetargeter = (THREE) => {
        const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
        // Table cible -> source (les os de la cible sont insensibles à la casse / aux « _ »).
        // mode : "full" = delta complet depuis la pose de repos (tronc, tête) ; "swing" = aligne la direction de l'os sur celle de la source (bras, jambes) ;
        //        "leaf" = mouvement propre de l'os par rapport à son parent (mains, pieds).
        const SPEC = [
          ["Hips", "pelvis", "full"], ["Spine", "spine_01", "full"], ["Chest", "spine_03", "full"], ["Neck", "neck_01", "full"], ["Head", "Head", "leaf"],
          ["UpperArm_L", "upperarm_l", "swing", "LowerArm_L"], ["LowerArm_L", "lowerarm_l", "swing", "Hand_L"], ["Hand_L", "hand_l", "leaf"],
          ["UpperArm_R", "upperarm_r", "swing", "LowerArm_R"], ["LowerArm_R", "lowerarm_r", "swing", "Hand_R"], ["Hand_R", "hand_r", "leaf"],
          ["UpperLeg_L", "thigh_l", "swing", "LowerLeg_L"], ["LowerLeg_L", "calf_l", "swing", "Foot_L"], ["Foot_L", "foot_l", "leaf"],
          ["UpperLeg_R", "thigh_r", "swing", "LowerLeg_R"], ["LowerLeg_R", "calf_r", "swing", "Foot_R"], ["Foot_R", "foot_r", "leaf"]
        ];
        const norm = n => String(n).toLowerCase().replace(/[^a-z0-9]/g, "");
        const quatOf = m => { m.decompose(_p, _q, _s); return _q.clone(); };
        const posOf = m => new THREE.Vector3().setFromMatrixPosition(m);

        // Repos d'un squelette, dans l'espace du modèle : { bone: {q, pos} } d'après skeleton.boneInverses (indépendant de la pose actuelle).
        const restOf = (mesh, frame) => {
          mesh.updateMatrixWorld(true); frame.updateMatrixWorld(true);
          const frameInv = new THREE.Matrix4().copy(frame.matrixWorld).invert();
          const bindInv = new THREE.Matrix4().copy(mesh.bindMatrix).invert();
          const meshToFrame = new THREE.Matrix4().multiplyMatrices(frameInv, mesh.matrixWorld);
          const out = new Map();
          mesh.skeleton.bones.forEach((b, i) => {
            const w = new THREE.Matrix4().copy(mesh.skeleton.boneInverses[i]).invert();        // monde au moment du bind
            const inFrame = new THREE.Matrix4().multiplyMatrices(meshToFrame, new THREE.Matrix4().multiplyMatrices(bindInv, w));
            out.set(b, { q: quatOf(inFrame), pos: posOf(inFrame) });
          });
          return out;
        };

        const srcCache = new WeakMap();
        const prepare = (targetModel, targetMesh, srcRoot, srcMesh) => {
          const tRest = restOf(targetMesh, targetModel);
          let sRest = srcCache.get(srcMesh); if (!sRest) { sRest = restOf(srcMesh, srcRoot); srcCache.set(srcMesh, sRest); }
          const tBy = new Map(), sBy = new Map();
          targetMesh.skeleton.bones.forEach(b => tBy.set(norm(b.name), b));
          srcMesh.skeleton.bones.forEach(b => sBy.set(norm(b.name), b));
          const items = [], missing = [];
          for (const [tn, sn, mode, childName] of SPEC) {
            const t = tBy.get(norm(tn)), s = sBy.get(norm(sn));
            if (!t || !s) { missing.push(tn + (t ? "" : " (cible)") + (s ? "" : " (source)")); continue; }
            const it = { t, s, mode, tn };
            if (mode === "swing") { const ct = tBy.get(norm(childName)), cs = sBy.get(norm(SPEC.find(x => x[0] === childName)[1])); if (!ct || !cs) { it.mode = "full"; } else { it.ct = ct; it.cs = cs; } }
            items.push(it);
          }
          // Ordre : parents d'abord (ordre de profondeur dans la hiérarchie de la cible).
          const depth = b => { let d = 0; for (let o = b; o && o !== targetModel; o = o.parent) d++; return d; };
          items.sort((a, b) => depth(a.t) - depth(b.t));
          return { tRest, sRest, items, missing };
        };

        // Retourne un THREE.AnimationClip dont les pistes se nomment « Os.quaternion » (mixer sur le modèle entier).
        const retarget = (ctx, targetModel, targetMesh, srcRoot, srcMesh, srcClip, fps = 24) => {
          const { tRest, sRest, items } = ctx;
          const mixer = new THREE.AnimationMixer(srcRoot);
          const action = mixer.clipAction(srcClip); action.play();
          const frameInv = new THREE.Matrix4(), srcInv = new THREE.Matrix4();
          targetModel.updateMatrixWorld(true);
          const nF = Math.max(2, Math.round(srcClip.duration * fps) + 1);
          const times = new Float32Array(nF), vals = items.map(() => new Float32Array(nF * 4));
          // Orientation monde (dans le modèle) du parent hors-squelette (Armature…), constante.
          const armQ = new Map();
          items.forEach(it => { const p = it.t.parent; if (p && !p.isBone && !armQ.has(p)) { frameInv.copy(targetModel.matrixWorld).invert(); armQ.set(p, quatOf(new THREE.Matrix4().multiplyMatrices(frameInv, p.matrixWorld))); } });
          const newW = new Map();   // os cible -> quaternion monde recalculé pour l'image courante
          const worldOf = b => { if (newW.has(b)) return newW.get(b); const p = b.parent; const pq = p && p.isBone ? worldOf(p) : (armQ.get(p) || new THREE.Quaternion()); const r = tRest.get(b); const rp = p && p.isBone ? tRest.get(p).q : (armQ.get(p) || new THREE.Quaternion()); const q = pq.clone().multiply(rp.clone().invert()).multiply(r.q); newW.set(b, q); return q; };   // os non piloté : garde sa rotation locale de repos
          for (let f = 0; f < nF; f++) {
            const t = Math.min(srcClip.duration, f / fps); times[f] = t;
            mixer.setTime(t); srcRoot.updateMatrixWorld(true);
            srcInv.copy(srcRoot.matrixWorld).invert();
            const sQ = new Map(), sP = new Map();
            items.forEach(it => { _m.multiplyMatrices(srcInv, it.s.matrixWorld); sQ.set(it.s, quatOf(_m)); sP.set(it.s, posOf(_m)); });
            newW.clear();
            const delta = new Map();   // delta monde de chaque os piloté (pour les « leaf »)
            items.forEach((it, i) => {
              const tr = tRest.get(it.t), sr = sRest.get(it.s);
              let q;
              if (it.mode === "full") {
                q = sQ.get(it.s).clone().multiply(sr.q.clone().invert()).multiply(tr.q);
                delta.set(it.t, q.clone().multiply(tr.q.clone().invert()));
              } else if (it.mode === "swing") {
                const p = it.t.parent; const pq = p && p.isBone ? worldOf(p) : (armQ.get(p) || new THREE.Quaternion()); const rp = p && p.isBone ? tRest.get(p).q : (armQ.get(p) || new THREE.Quaternion());
                const q0 = pq.clone().multiply(rp.clone().invert()).multiply(tr.q);        // sans mouvement propre
                const restDirW = tRest.get(it.ct).pos.clone().sub(tr.pos).normalize();
                const restDirLocal = restDirW.clone().applyQuaternion(tr.q.clone().invert());
                const cur = restDirLocal.clone().applyQuaternion(q0).normalize();
                const want = sP.get(it.cs).clone().sub(sP.get(it.s)).normalize();
                q = new THREE.Quaternion().setFromUnitVectors(cur, want).multiply(q0);
                delta.set(it.t, q.clone().multiply(tr.q.clone().invert()));
              } else {   // leaf : suit son parent, plus son mouvement propre
                const par = it.t.parent; const pd = par && delta.get(par) ? delta.get(par) : new THREE.Quaternion();
                const srcPar = it.s.parent; const sd = (srcPar && sQ.has(srcPar) && sRest.get(srcPar)) ? sQ.get(srcPar).clone().multiply(sRest.get(srcPar).q.clone().invert()) : new THREE.Quaternion();
                const own = sQ.get(it.s).clone().multiply(sr.q.clone().invert());
                const rel = own.clone().multiply(sd.clone().invert());                       // mouvement propre dans le repère monde
                q = rel.multiply(pd).multiply(tr.q);
                delta.set(it.t, q.clone().multiply(tr.q.clone().invert()));
              }
              newW.set(it.t, q);
            });
            items.forEach((it, i) => {
              const p = it.t.parent; const pq = p && p.isBone ? worldOf(p) : (armQ.get(p) || new THREE.Quaternion());
              const local = pq.clone().invert().multiply(newW.get(it.t)).normalize();
              vals[i].set([local.x, local.y, local.z, local.w], f * 4);
            });
          }
          mixer.stopAllAction(); mixer.uncacheRoot(srcRoot);
          const tracks = items.map((it, i) => new THREE.QuaternionKeyframeTrack(it.t.name + ".quaternion", times, vals[i]));
          return new THREE.AnimationClip(srcClip.name, srcClip.duration, tracks);
        };
        return { prepare, retarget };
      };
      let UAL_SOURCE_ROOT = null, UAL_RT = null;
      const UAL_RETARGET_CACHE = Object.create(null);
      const retargetUalClips = (model, key) => {
        if (!UAL_SOURCE_MESH || !UAL_SOURCE_ROOT) { diagOnce("retarget : pas de squelette UAL"); return {}; }
        // La police (swat.glb) a son propre rig (Shoulder.L, Wrist.L…) et ses propres Idle/Walk/Run : on garde ses animations natives.
        if (key === "police") { diagOnce("police : animations natives conservées (rig différent)"); return {}; }
        if (UAL_RETARGET_CACHE[key]) return UAL_RETARGET_CACHE[key];
        let targetMesh = null;
        model.traverse(o => { if (!targetMesh && o.isSkinnedMesh) targetMesh = o; });
        if (!targetMesh) { diagOnce(key + " : aucun SkinnedMesh dans le modèle"); return {}; }
        if (!UAL_RT) UAL_RT = makeUalRetargeter(THREE);
        const out = {};
        try {
          const ctx = UAL_RT.prepare(model, targetMesh, UAL_SOURCE_ROOT, UAL_SOURCE_MESH);
          diagOnce(key + " : " + ctx.items.length + "/" + 17 + " os reliés" + (ctx.missing.length ? " ; manquants : " + ctx.missing.join(", ") : ""));
          if (ctx.items.length < 8) return {};
          for (const name of UAL_CLIP_NAMES) {
            const clip = UAL_SOURCE.animations.find(c => c.name === name);
            if (!clip) continue;
            try { out[name] = UAL_RT.retarget(ctx, model, targetMesh, UAL_SOURCE_ROOT, UAL_SOURCE_MESH, clip, 24); }
            catch (e) { console.warn("[STA II] Retarget animation impossible:", key, name, e); diagOnce(key + " : retarget " + name + " impossible (" + (e && e.message || e) + ")"); }
          }
          // Les mixers natifs ne doivent pas rester sur la pose du dernier échantillon source.
          UAL_SOURCE_ROOT.updateMatrixWorld(true);
        } catch (e) { console.warn("[STA II] Retarget UAL:", key, e); diagOnce(key + " : retarget impossible (" + (e && e.message || e) + ")"); return {}; }
        diagOnce(key + " : " + Object.keys(out).length + "/" + UAL_CLIP_NAMES.length + " clips UAL convertis");
        UAL_RETARGET_CACHE[key] = out;
        return out;
      };
      // Installe les clips UAL que le personnage soit chargé avant ou après la bibliothèque.
      const installUalAnimations = actor => {
        if (!actor || !UAL_SOURCE_MESH || actor.ualActs.Idle_Loop || stop) return 0;
        // cache conservé : les clips ne dépendent que du rig (clé), pas de l instance
        const clips = retargetUalClips(actor.model, actor.key);
        let installed = 0;
        for (const [name, clip] of Object.entries(clips)) {
          const action = actor.mixer.clipAction(clip);
          action.enabled = true; action.setEffectiveWeight(0); action.play();
          actor.ualActs[name] = action; actor.ualWeights[name] = 0; installed++;
        }
        if (installed) console.info("[STA II] Animations UAL installées :", actor.key, installed);
        return installed;
      };
      const blendUal = (actor, targets, dt) => {
        if (!actor || !actor.ualActs) return false;
        const k = Math.min(1, dt * 10);
        for (const name in actor.ualActs) {
          const action = actor.ualActs[name], weight = targets[name] || 0;
          actor.ualWeights[name] += (weight - actor.ualWeights[name]) * k;
          action.setEffectiveWeight(actor.ualWeights[name]);
        }
        return true;
      };
      // Les diagnostics restent dans la console : aucun HUD de debug ne s'affiche à l'écran.
      // ===== HUD DE DIAGNOSTIC TEMPORAIRE (animations) : pour le retirer, passer DIAG_ON à false (ou supprimer ce bloc) =====
      const DIAG_ON = false;
      const diagLines = []; let diagEl = null, diagLive = "";
      const diagRender = () => {
        if (!DIAG_ON) return;
        if (!diagEl) { diagEl = document.createElement("pre"); diagEl.style.cssText = "position:fixed;left:4px;top:4px;z-index:99999;width:min(94vw,560px);max-height:48vh;overflow:auto;margin:0;padding:5px 7px;border-radius:8px;background:#000c;color:#9f9;font:10px/1.25 monospace;white-space:pre-wrap;pointer-events:none"; document.body.appendChild(diagEl); }
        diagEl.textContent = "[DIAG STA II v398]\n" + diagLive + "\n---\n" + diagLines.slice(-14).join("\n");
        diagEl.scrollTop = diagEl.scrollHeight;
      };
      const diagSeen = new Set(), diagOnce = msg => { if (!diagSeen.has(msg)) { diagSeen.add(msg); modelDiag(msg); } };
      let diagPX = null, diagPZ = null;
      const modelDiag = msg => { console.info("[STA II] Modèles 3D :", msg); diagLines.push(String(msg)); if (diagLines.length > 30) diagLines.shift(); diagRender(); };
      if (DIAG_ON) setInterval(() => {   // état en direct du joueur
        try {
          const a = GLB.actor, f = n => (n === undefined ? "-" : (+n).toFixed(2));
          const sp = diagPX === null ? 0 : Math.hypot(P.x - diagPX, P.z - diagPZ) / 0.5; diagPX = P.x; diagPZ = P.z;
          const su = THREE.SkeletonUtils;
          diagLive = "UAL " + (UAL_SOURCE ? "chargée (" + UAL_SOURCE.animations.length + " clips, squelette " + (UAL_SOURCE_MESH ? UAL_SOURCE_MESH.skeleton.bones.length + " os" : "ABSENT") + ")" : "NON chargée") +
            " | retargetClip " + (su && su.retargetClip ? "OK" : "ABSENT") + "\njoueur : " + (a ? "modèle OK" : "pas de modèle 3D") + " | vitesse mesurée=" + sp.toFixed(1) +
            (a ? " | clips UAL=" + Object.keys(a.ualActs).length + " natifs=" + Object.keys(a.acts).join("/") + "\npoids natifs idle=" + f(GLB.w && GLB.w.idle) + " walk=" + f(GLB.w && GLB.w.walk) + " run=" + f(GLB.w && GLB.w.run) + " | temps mixer=" + (GLB.mixer ? GLB.mixer.time.toFixed(1) : "-") : "");
        } catch (e) { diagLive = "diag : " + e.message; }
        diagRender();
      }, 500);
      let modelDiagAttached = 0;
      const modelDiagErrors = [];
      const loadScript = (urls, ready) => new Promise((ok, ko) => {
        const list = Array.isArray(urls) ? urls : [urls];
        const attempt = i => {
          if (i >= list.length) { ko(new Error("Addons Three.js r126 introuvables ou non initialisés")); return; }
          const tag = document.createElement("script");
          tag.src = list[i]; tag.crossOrigin = "anonymous";
          const timer = setTimeout(() => { tag.remove(); attempt(i + 1); }, 10000);
          tag.onload = () => {
            clearTimeout(timer);
            if (!ready || ready()) ok();
            else { tag.remove(); attempt(i + 1); }
          };
          tag.onerror = () => { clearTimeout(timer); tag.remove(); attempt(i + 1); };
          document.head.appendChild(tag);
        };
        attempt(0);
      });
      // Point de prise commun à TOUTES les armes dans la main droite (celui qui est réglé pour le Colt) : décalage dans le repère de l'os de la main.
      const HAND_GRIP = [0.055, -0.13, 0.02];
      const attachCharacterModel = target => {
        const gl = modelCache[target.key], g = target.g;
        if (!gl || !g || g.userData.s2ModelLoaded || stop) return;
        let model;
        try { model = THREE.SkeletonUtils.clone(gl.scene); }
        catch (err) { modelDiagErrors.push(target.key + ": clone impossible (" + (err && err.message || err) + ")"); modelDiag("Erreur de clonage du modèle " + target.key); return; }
        model.scale.setScalar(target.scale || 1);
        model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
        const mixer = new THREE.AnimationMixer(model), acts = {};
        if (g === player) modelDiag(target.key + " (joueur) : clips natifs du GLB = [" + gl.animations.map(c => c.name).join(", ") + "]");
        gl.animations.forEach(clip => {
          const n = clip.name.toLowerCase().split(/[|:]/).pop().trim();
          if (n === "idle" || n === "walk" || n === "run") {
            acts[n] = mixer.clipAction(clip); acts[n].play(); acts[n].setEffectiveWeight(n === "idle" ? 1 : 0);
          }
        });
        const ualClips = retargetUalClips(model, target.key), ualActs = {}, ualWeights = {};
        for (const [name, clip] of Object.entries(ualClips)) {
          const action = mixer.clipAction(clip);
          action.enabled = true; action.setEffectiveWeight(0); action.play();
          ualActs[name] = action; ualWeights[name] = 0;
        }
        if (!acts.idle && !ualActs.Idle_Loop) {
          modelDiagErrors.push(target.key + ": aucune animation Idle compatible ; modèle affiché sans animation intégrée.");
          console.warn("[STA II] Modèle reçu sans animation Idle compatible ; affichage du modèle quand même :", target.key, gl.animations.map(c => c.name));
        }
        if (g === player) pl.body.forEach(part => { part.visible = false; });
        else g.children.forEach(child => { child.visible = false; });
        // Les armes suivent désormais l'os de la main droite du modèle animé, pas l'ancien bras procédural.
        const hand = model.getObjectByName('mixamorigRightHand') || model.getObjectByName('RightHand') || model.getObjectByName('rightHand') || model.getObjectByName('hand.R') || model.getObjectByName('Hand_R') || (() => { let found = null; model.traverse(o => { if (!found && o.isBone && /right.?hand|hand.?r/i.test(o.name)) found = o; }); return found; })();
        if (hand) {
          const weapons = [];
          g.traverse(o => { if (o.userData && o.userData.sta2Weapon) weapons.push(o); });
          for (const weapon of weapons) { weapon.parent.remove(weapon); hand.add(weapon); weapon.position.set(HAND_GRIP[0], HAND_GRIP[1], HAND_GRIP[2]); weapon.rotation.set(Math.PI / 2, 0, 0); }
        }
        g.add(model);
        const findBone = names => {
          for (const name of names) { const bone = model.getObjectByName(name); if (bone && bone.isBone) return bone; }
          let found = null;
          model.traverse(o => { if (!found && o.isBone && names.some(n => o.name.toLowerCase() === n.toLowerCase())) found = o; });
          return found;
        };
        const findAimBone = (exact, pattern) => {
          const direct = findBone(exact);
          if (direct) return direct;
          let found = null;
          model.traverse(o => {
            if (!found && o.isBone && pattern.test(o.name.replace(/[. -]/g, "_"))) found = o;
          });
          return found;
        };
        // Le rig Casual Man utilise UpperArm_R / LowerArm_R / UpperArm_L.
        const aimBones = {
          right: findAimBone(["mixamorigRightArm", "RightArm", "right_arm", "upperarm.R", "upper_arm.R", "UpperArm_R"], /^(upperarm|arm)_?r$/i),
          forearm: findAimBone(["mixamorigRightForeArm", "RightForeArm", "right_forearm", "lowerarm.R", "forearm.R", "LowerArm_R"], /^(lowerarm|forearm)_?r$/i),
          left: findAimBone(["mixamorigLeftArm", "LeftArm", "left_arm", "upperarm.L", "upper_arm.L", "UpperArm_L"], /^(upperarm|arm)_?l$/i)
        };
        if (g === player && !aimBones.right) {
          modelDiagErrors.push("Bras du joueur : os UpperArm_R introuvable dans le rig.");
          console.warn("[STA II] Os du bras droit introuvable. Os disponibles :", (() => { const a=[]; model.traverse(o=>{if(o.isBone)a.push(o.name);}); return a; })());
        }
        const climbBones = { right: findBone(["mixamorigRightArm","RightArm","UpperArm_R"]), rightFore: findBone(["mixamorigRightForeArm","RightForeArm","LowerArm_R"]), left: findBone(["mixamorigLeftArm","LeftArm","UpperArm_L"]), leftFore: findBone(["mixamorigLeftForeArm","LeftForeArm","LowerArm_L"]), rightLeg: findBone(["mixamorigRightUpLeg","RightUpLeg","UpperLeg_R"]), leftLeg: findBone(["mixamorigLeftUpLeg","LeftUpLeg","UpperLeg_L"]), spine: findBone(["mixamorigSpine","Spine","spine"]), hips: findBone(["mixamorigHips","Hips","hips"]), rightKnee: findBone(["mixamorigRightLeg","RightLeg","LowerLeg_R"]), leftKnee: findBone(["mixamorigLeftLeg","LeftLeg","LowerLeg_L"]), chest: findBone(["mixamorigSpine2","Spine2","spine.002"]), head: findBone(["mixamorigHead","Head","head"]), rightHand: findBone(["mixamorigRightHand","RightHand","Hand_R","HandR"]), leftHand: findBone(["mixamorigLeftHand","LeftHand","Hand_L","HandL"]), rightFoot: findBone(["mixamorigRightFoot","RightFoot","Foot_R","FootR"]), leftFoot: findBone(["mixamorigLeftFoot","LeftFoot","Foot_L","FootL"]) };
        const climbBase = {};
        for (const [name, bone] of Object.entries(climbBones)) if (bone) climbBase[name] = bone.quaternion.clone();
        const actor = { g, key: target.key, model, mixer, acts, w: { idle: 1, walk: 0, run: 0 }, ualActs, ualWeights, speed: 0, aimBones, climbBones, climbBase, aimWeight: 0, aimTarget: 0, aimSupport: 0 };
        if (climbBones.rightFoot) { g.updateMatrixWorld(true); actor.ankle = Math.max(0.04, Math.min(0.2, climbBones.rightFoot.getWorldPosition(new THREE.Vector3()).y - g.getWorldPosition(new THREE.Vector3()).y)); }
        actor.legRef = new Map();
        try {
          model.updateMatrixWorld(true);
          const qm = model.getWorldQuaternion(new THREE.Quaternion()).invert(), V3 = () => new THREE.Vector3();
          const relInv = bone => bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(qm).invert();
          for (const [a, b] of [[climbBones.rightLeg, climbBones.rightKnee], [climbBones.rightKnee, climbBones.rightFoot], [climbBones.leftLeg, climbBones.leftKnee], [climbBones.leftKnee, climbBones.leftFoot]]) {
            if (!a || !b) continue;
            const axis = b.getWorldPosition(V3()).sub(a.getWorldPosition(V3())).applyQuaternion(qm).normalize();
            const ref = new THREE.Vector3(0, 0, 1).addScaledVector(axis, -axis.z);        // devant du genou au repos
            if (ref.lengthSq() > 1e-3) actor.legRef.set(a, ref.normalize().applyQuaternion(relInv(a)));
          }
          for (const f of [climbBones.rightFoot, climbBones.leftFoot]) if (f) actor.legRef.set(f, new THREE.Vector3(0, 0, 1).applyQuaternion(relInv(f)));   // pointe du pied au repos
        } catch (e) { actor.legRef = new Map(); }
        installUalAnimations(actor);
        g.userData.s2ModelLoaded = true; g.userData.s2Actor = actor; modelDiagAttached++;
        if (g === player) { GLB.mixer = mixer; GLB.acts = acts; GLB.w = actor.w; GLB.actor = actor; }
        else modelActors.push(actor);
      };
      const registerCharacter = (g, key, scale) => {
        const target = { g, key, scale: scale || 1 }; modelTargets.push(target);
        if (modelCache[key]) attachCharacterModel(target);
      };
      const poseModelAim = (actor, target, support, dt) => {
        if (!actor || !actor.aimBones) return;
        actor.aimWeight += ((target ? 1 : 0) - actor.aimWeight) * Math.min(1, dt * 12);
        const w = actor.aimWeight;
        if (actor.aimBones.right) actor.aimBones.right.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.95 * w, 0, 0)));
        if (actor.aimBones.forearm) actor.aimBones.forearm.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.45 * w, 0, 0)));
        if (actor.aimBones.left && support) actor.aimBones.left.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.45 * w, 0)));
      };
      // Escalade en IK : les mains et les pieds visent de vrais points sur le rebord (en coordonnées monde),
      // donc le résultat ne dépend pas des axes locaux du rig.
      const climbRamp = (t, a, b) => { const v = Math.max(0, Math.min(1, (t - a) / (b - a))); return v * v * (3 - 2 * v); };
      // Courbe lisse (Hermite monotone) passant par des clés [t, valeur] : pas d'arrêt net à chaque étape.
      const climbCurve = (keys, t) => {
        const n = keys.length, sl = i => (keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]);
        const tan = i => { if (i === 0 || i === n - 1) return 0; const a = sl(i - 1), b = sl(i); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
        let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
        const h = keys[i + 1][0] - keys[i][0], u = Math.max(0, Math.min(1, (t - keys[i][0]) / h)), u2 = u * u, u3 = u2 * u;
        return (2 * u3 - 3 * u2 + 1) * keys[i][1] + (u3 - 2 * u2 + u) * h * tan(i) + (-2 * u3 + 3 * u2) * keys[i + 1][1] + (u3 - u2) * h * tan(i + 1);
      };
      // Remet les os comme avant l'IK (le mixer ne réécrit pas les pistes restées constantes).
      const restoreClimbPose = actor => {
        if (!actor || !actor.ikSaved) return;
        for (const [bone, q] of actor.ikSaved) bone.quaternion.copy(q);
        actor.ikSaved = null;
      };
      const poseModelClimb = (actor, c, rad) => {
        if (!actor || !actor.climbBones) return;
        const B = actor.climbBones, t = c.t, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
        actor.ikSaved = Object.values(B).filter(Boolean).map(b => [b, b.quaternion.clone()]);
        actor.g.updateMatrixWorld(true);
        const pos = o => o.getWorldPosition(V());
        const up = new THREE.Vector3(0, 1, 0), fwd = new THREE.Vector3(c.nx, 0, c.nz), right = new THREE.Vector3(-c.nz, 0, c.nx);
        // Rebord : face de l'obstacle, à la hauteur où les pieds finiront.
        const edge = new THREE.Vector3(c.fx, c.ledgeW, c.fz);
        const at = (d, side, y) => edge.clone().addScaledVector(fwd, d).addScaledVector(right, side).addScaledVector(up, y);
        const setWorld = (bone, q) => { bone.quaternion.copy(bone.parent.getWorldQuaternion(Q()).invert().multiply(q)); bone.updateMatrixWorld(true); };
        const turn = (bone, angle) => { if (bone) setWorld(bone, Q().setFromAxisAngle(right.clone().negate(), angle).multiply(bone.getWorldQuaternion(Q()))); };
        // Oriente « bone » pour que son enfant pointe vers « goal ».
        const aim = (bone, child, goal) => {
          const o = pos(bone), a = pos(child).sub(o).normalize(), b = goal.clone().sub(o).normalize();
          setWorld(bone, Q().setFromUnitVectors(a, b).multiply(bone.getWorldQuaternion(Q())));
        };
        const under = (o, root) => { for (let p = o.parent; p; p = p.parent) if (p === root) return true; return false; };
        // Empêche la jambe de vriller : le devant du genou garde la direction « pole » autour de l'axe de l'os.
        const twist = (bone, child, want) => {
          const ref = actor.legRef && actor.legRef.get(bone); if (!ref) return;
          const ax = pos(child).sub(pos(bone)).normalize(), wq = bone.getWorldQuaternion(Q());
          const r = ref.clone().applyQuaternion(wq).addScaledVector(ax, -ref.clone().applyQuaternion(wq).dot(ax)), p = want.clone().addScaledVector(ax, -want.dot(ax));
          if (r.lengthSq() < 1e-6 || p.lengthSq() < 1e-6) return;
          r.normalize(); p.normalize();
          setWorld(bone, Q().setFromAxisAngle(ax, Math.atan2(ax.dot(r.clone().cross(p)), r.dot(p))).multiply(wq));
        };
        // Pied : la pointe regarde dans le sens de la marche, sans roulis.
        const flatFoot = foot => {
          const ref = actor.legRef && actor.legRef.get(foot); if (!ref) return;
          const wq = foot.getWorldQuaternion(Q()), cur = ref.clone().applyQuaternion(wq);
          setWorld(foot, Q().setFromUnitVectors(cur.normalize(), fwd).multiply(wq));
        };
        // IK à deux os (épaule-coude-main ou hanche-genou-pied) ; « pole » indique où pointe le coude ou le genou.
        const reach = (a, b, end, goal, pole, w, leg) => {
          if (!a || !b || !end || !under(b, a) || !under(end, b) || w < 0.001) return;
          const qa = a.quaternion.clone(), qb = b.quaternion.clone(), qe = end.quaternion.clone();
          const A = pos(a), J = pos(b), la = A.distanceTo(J), lb = J.distanceTo(pos(end));
          const dir = goal.clone().sub(A), d = Math.max(Math.abs(la - lb) + 0.01, Math.min(la + lb - 0.01, dir.length()));
          dir.normalize();
          const side = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (side.lengthSq() < 1e-4) side.copy(right).addScaledVector(dir, -right.dot(dir)); side.normalize();
          const cos = Math.max(-1, Math.min(1, (la * la + d * d - lb * lb) / (2 * la * d)));
          const joint = A.clone().addScaledVector(dir, la * cos).addScaledVector(side, la * Math.sqrt(1 - cos * cos));
          aim(a, b, joint);
          if (leg) twist(a, b, pole);
          aim(b, end, A.clone().addScaledVector(dir, d));
          if (leg) { twist(b, end, pole); flatFoot(end); }
          a.quaternion.copy(qa.slerp(a.quaternion.clone(), w)); b.quaternion.copy(qb.slerp(b.quaternion.clone(), w)); if (leg) end.quaternion.copy(qe.slerp(end.quaternion.clone(), w));
          a.updateMatrixWorld(true);
        };
        // Buste penché vers l'avant pendant le passage du poids sur le rebord ; la tête reste droite.
        const lean = c.vault ? climbCurve([[0, 0], [0.38, 0.45], [0.65, 0.35], [1, 0]], t)
          : climbCurve([[0, 0], [0.2, 0.05], [0.45, 0.22], [0.72, 0.7], [1, 0]], t);
        turn(B.spine, lean * 0.6); turn(B.chest, lean * 0.4); turn(B.head, -lean * 0.65);
        // Mains : posées sur le dessus (inutiles sur un tout petit caillou).
        const L = c.ty - c.sy;
        const hw = c.vault ? (L > 0.85 ? climbRamp(t, 0.08, 0.3) * (1 - climbRamp(t, 0.55, 0.78)) : 0)
          : climbRamp(t, 0, c.mid ? 0.24 : 0.17) * (1 - climbRamp(t, c.mid ? 0.64 : 0.7, 0.88));
        for (const [s, a, b, e] of [[1, B.right, B.rightFore, B.rightHand], [-1, B.left, B.leftFore, B.leftHand]]) {
          const pole = right.clone().multiplyScalar(s).addScaledVector(fwd, -0.5).addScaledVector(up, -0.3);
          reach(a, b, e, at(0.08, s * 0.24, 0.05), pole, hw);
        }
        // Jambes : prise contre la paroi, puis un pied monte sur le rebord, puis l'autre.
        const legs = [
          [1, B.rightLeg, B.rightKnee, B.rightFoot, c.vault ? [0.06, 0.4] : c.mid ? [0.42, 0.66] : [0.52, 0.74], 0.2, 0.5],
          [-1, B.leftLeg, B.leftKnee, B.leftFoot, c.vault ? [0.48, 0.84] : c.mid ? [0.66, 0.9] : [0.73, 0.94], 0.45, 0.25]
        ];
        const ankle = actor.ankle || 0.1;
        for (const [s, a, b, e, win, depth, wallY] of legs) {
          if (!e) continue;
          let from = pos(e), w = climbRamp(t, win[0], win[0] + 0.08);
          if (!c.vault) {
            const onWall = climbRamp(t, 0.12, 0.26);
            const wall = at(-0.08, s * 0.14, 0); wall.y = Math.min(edge.y - 0.2, actor.g.position.y + wallY);
            from.lerp(wall, onWall); w = Math.max(w, onWall);
          }
          const k = climbRamp(t, win[0], win[1]), top = at(depth, s * 0.14, ankle + c.topOff);
          const goal = from.clone().lerp(top, k * k);           // le pied monte d'abord, avance ensuite
          goal.y = from.y + (top.y - from.y) * (1 - (1 - k) * (1 - k)) + Math.sin(Math.PI * k) * 0.14;
          reach(a, b, e, goal, fwd.clone().addScaledVector(right, s * 0.25), w * (1 - climbRamp(t, 0.9, 1)), true);
        }
      };
      // Saut : impulsion (jambes qui poussent, bras qui balancent) → montée groupée → sommet (genoux repliés) →
      // descente (jambes qui cherchent le sol) → réception amortie (moins profonde si on court).
      const poseModelJump = (actor, dt, st) => {
        if (!actor || !actor.climbBones || !actor.climbBase) return;
        const b = actor.climbBones, base = actor.climbBase, k = Math.min(1, dt * 16), cl = v => Math.max(0, Math.min(1, v));
        const sm = v => { v = cl(v); return v * v * (3 - 2 * v); };
        const rising = st.vy > 0.5;
        actor.ju = (actor.ju || 0) + ((rising ? 1 : 0) - (actor.ju || 0)) * k;
        actor.jc = (actor.jc || 0) + (st.land - (actor.jc || 0)) * k;
        actor.jw = (actor.jw || 0) + (((st.air || st.land > 0.02) ? 1 : 0) - (actor.jw || 0)) * Math.min(1, dt * 14);
        const w = actor.jw; if (w < 0.01) return;
        const ju = actor.ju, sf = st.sf;
        const cr = cl(actor.jc * 1.25) * (1 - 0.5 * sf);                       // en courant on ne s'accroupit qu'à moitié
        const push = st.air ? sm(1 - st.jt / 0.14) : 0;                         // 0,14 s d'impulsion au décollage
        const apex = st.air ? 1 - cl(Math.abs(st.vy) / 3.5) : 0;                // sommet : on se groupe
        const reach = st.air && st.vy < 0 ? cl((-st.vy - 2.5) / 6) : 0;         // fin de chute : les jambes cherchent le sol
        const lerp = (a, c) => a * (1 - cr) + c * cr;
        const set = (name, x, y, z) => {
          const bone = b[name], rest = base[name]; if (!bone || !rest) return;
          bone.quaternion.slerp(rest.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))), w);
        };
        const arm = lerp(-0.45 - 0.95 * ju + 0.85 * push - 0.2 * reach, -0.8);
        set("right", arm, 0, lerp(-0.28 - 0.14 * apex, -0.1)); set("left", arm, 0, lerp(0.28 + 0.14 * apex, 0.1));
        set("rightFore", lerp(-0.25 - 0.2 * ju + 0.2 * push, -0.3), 0, 0); set("leftFore", lerp(-0.25 - 0.2 * ju + 0.2 * push, -0.3), 0, 0);
        const rl = -0.3 - 0.5 * ju - 0.35 * sf - 0.18 * apex - 0.25 * reach, rk = (0.5 + 0.55 * ju + 0.4 * sf + 0.35 * apex) * (1 - 0.5 * reach);
        const ll = 0.3 - 0.55 * ju + 0.22 * sf - 0.1 * apex - 0.15 * reach, lk = (0.9 - 0.2 * ju + 0.2 * apex) * (1 - 0.5 * reach);
        set("rightLeg", lerp(rl * (1 - push) + 0.05 * push, -0.62), 0, 0); set("rightKnee", lerp(rk * (1 - push) + 0.05 * push, 1.1), 0, 0);
        set("leftLeg", lerp(ll * (1 - push) + 0.05 * push, -0.55), 0, 0); set("leftKnee", lerp(lk * (1 - push) + 0.05 * push, 1.05), 0, 0);
        set("spine", lerp(0.04 + 0.16 * sf - 0.1 * ju - 0.06 * push, 0.26), 0, 0);
        set("chest", lerp(0.02 * sf, 0.1), 0, 0); set("hips", lerp(0.06 * sf + 0.08 * apex, 0.28), 0.1 * sf * (rising ? 1 : 0) * (1 - cr), 0);
        set("head", lerp(-0.12 * ju - 0.1 * push, -0.12), 0, 0);
      };
      // ===== Jeu d'acteur des cinématiques : gestes posés sur le squelette des modèles 3D, par-dessus l'animation =====
      // Directions de bras dans le repère du personnage : [vers l'extérieur, vers le haut, vers l'avant] ; bras puis avant-bras.
      const G = (R, L) => ({ R, L });
      const both = (u, f) => G([u, f], [u, f]);
      const GEST = {
        open: both([.35, -.9, .2], [.45, -.05, .9]),
        explain: G([[.2, -.9, .35], [.05, .15, 1]], null),
        point: G([[.15, -.35, .95], [0, .05, 1]], null),
        chop: G([[.3, -.75, .5], [-.1, .4, .9]], null),
        chest: G([[.35, -.9, .25], [-.8, .45, .35]], null),
        shrug: both([.5, -.85, .1], [.7, .2, .65]),
        crossed: G([[.2, -.9, .35], [-.95, .22, .3]], [[.2, -.9, .35], [-.95, .08, .35]]),
        hips: both([.75, -.65, -.1], [-.6, -.7, .2]),
        behind: both([.2, -.95, -.25], [-.6, -.7, -.35]),
        chin: G([[.15, -.75, .65], [-.35, .9, .15]], [[.2, -.9, .3], [-.95, 0, .3]]),
        hands: both([.75, .55, .1], [.1, 1, .1]),
        phone: G([[.55, -.65, .45], [-.6, .8, 0]], null),
        bend: both([.2, -.6, .75], [0, -.7, .7]),
        idle: G(null, null)
      };
      const restoreActPose = a => { if (!a || !a.actSaved) return; for (const [b, q] of a.actSaved) b.quaternion.copy(q); a.actSaved = null; };
      // choix du geste d'après le texte de la réplique ; il change toutes les 2,4 s
      const talkGesture = (text, beat) => {
        const t = (text || "").toLowerCase();
        let l = ["explain", "open", "chest", "chop"];
        if (/\?/.test(t)) l = ["shrug", "open", "explain"];
        else if (/!|jamais|pas |non\b|dernière|maintenant/.test(t)) l = ["chop", "point", "open"];
        else if (/\b(tu|toi|te|vous)\b/.test(t)) l = ["point", "explain", "open"];
        else if (/\b(je|moi|mon|ma|mes)\b/.test(t)) l = ["chest", "explain", "open"];
        return l[beat % l.length];
      };
      const poseModelAct = (actor, dt) => {
        const A = actor.act, B = actor.climbBones; if (!B) return;
        actor.actW = (actor.actW || 0) + ((A ? 1 : 0) - (actor.actW || 0)) * Math.min(1, dt * 5);
        const w = actor.actW; if (!A || w < 0.01) return;
        actor.actT = (actor.actT || 0) + dt;
        if (actor.actLine !== A.line) { actor.actLine = A.line; actor.actLT = 0; } else actor.actLT += dt;
        if (actor.actSeed === undefined) actor.actSeed = Math.floor(Math.random() * 97);
        const T = actor.actT + actor.actSeed, beat = Math.floor(actor.actLT / 2.4), k = Math.min(1, dt * 7), moving = A.moving;
        let name = "idle";
        if (A.pose && GEST[A.pose]) name = A.pose;
        else if (!moving && A.talk) name = talkGesture(A.line, beat + actor.actSeed);
        else if (!moving) name = ["crossed", "hips", "idle", "behind", "chin", "idle"][(actor.actSeed + Math.floor(actor.actLT / 5)) % 6];
        const g = GEST[name];
        const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
        actor.actSaved = Object.values(B).filter(Boolean).map(b => [b, b.quaternion.clone()]);
        actor.g.updateMatrixWorld(true);
        const gq = actor.g.getWorldQuaternion(Q()), fwd = V().set(0, 0, 1).applyQuaternion(gq), right = V().set(-1, 0, 0).applyQuaternion(gq), up = V().set(0, 1, 0);
        const setWorld = (bone, q) => { bone.quaternion.copy(bone.parent.getWorldQuaternion(Q()).invert().multiply(q)); bone.updateMatrixWorld(true); };
        const spin = (bone, axis, angle) => { if (bone) setWorld(bone, Q().setFromAxisAngle(axis, angle * w).multiply(bone.getWorldQuaternion(Q()))); };
        // regard vers l'interlocuteur
        let yaw = 0;
        if (A.tx !== undefined) {
          const p = actor.g.getWorldPosition(V()), dir = V().set(A.tx - p.x, 0, A.tz - p.z);
          if (dir.lengthSq() > 0.04) yaw = Math.max(-0.9, Math.min(0.9, Math.atan2(-dir.dot(right), dir.dot(fwd))));
        }
        actor.actYaw = (actor.actYaw || 0) + (yaw - (actor.actYaw || 0)) * k;
        // buste : s'avance en parlant, transfert de poids à l'arrêt
        const side = V().copy(right).negate();   // axe pour pencher vers l'avant
        const leanTo = moving ? 0 : A.pose === "bend" ? 0.5 : A.talk ? (name === "point" || name === "chop" ? 0.16 : 0.06) : -0.02;
        actor.actLean = (actor.actLean || 0) + (leanTo - (actor.actLean || 0)) * Math.min(1, dt * 4);
        spin(B.spine, side, actor.actLean);
        if (!moving) { spin(B.spine, fwd, Math.sin(T * 0.7) * 0.035); spin(B.chest, up, actor.actYaw * 0.3 + (A.talk ? Math.sin(T * 1.9) * 0.07 : 0)); }
        // tête : hochements, « non » de la tête, écoute
        const no = A.talk && /\b(non|jamais|pas)\b/i.test(A.line || "") && actor.actLT < 1.4;
        spin(B.head, up, actor.actYaw * 0.6 + (no ? Math.sin(T * 11) * 0.2 : Math.sin(T * 0.6) * 0.05));
        spin(B.head, side, A.talk ? Math.sin(T * 5.2) * 0.08 : Math.max(0, Math.sin(T * 1.7)) ** 6 * 0.18);
        // bras
        const boneChild = b => b && b.children.find(c => c.isBone);
        actor.actArm = actor.actArm || {};
        for (const [key, s, a, b, e] of [["R", 1, B.right, B.rightFore, B.rightHand || boneChild(B.rightFore)], ["L", -1, B.left, B.leftFore, B.leftHand || boneChild(B.leftFore)]]) {
          if (!a || !b || !e) continue;
          const st = actor.actArm[key] || (actor.actArm[key] = { w: 0, u: V().set(0, -1, 0), f: V().set(0, -1, 0) });
          const pose = g[key] && !(moving && !A.pose) ? g[key] : null;
          st.w += ((pose ? 1 : 0) - st.w) * k;
          if (pose) {
            const beatUp = A.talk && !A.pose ? Math.sin(T * 6.5 + s) * 0.16 : 0;
            const world = (v, dy) => V().copy(right).multiplyScalar(v[0] * s).addScaledVector(up, v[1] + dy).addScaledVector(fwd, v[2]).normalize();
            st.u.lerp(world(pose[0], 0), k).normalize(); st.f.lerp(world(pose[1], beatUp), k).normalize();
          }
          if (st.w * w < 0.01) continue;
          const aim = (bone, child, dir) => {
            const cur = child.getWorldPosition(V()).sub(bone.getWorldPosition(V())).normalize();
            const q = Q().setFromUnitVectors(cur, dir), part = Q().slerp(q, st.w * w);
            setWorld(bone, part.multiply(bone.getWorldQuaternion(Q())));
          };
          aim(a, b, st.u); aim(b, e, st.f);
        }
      };
      const updateCharacterModels = dt => {
        for (const actor of modelActors) {
          restoreActPose(actor);
          const o = actor.g.parent && actor.g.parent !== scene ? actor.g.parent : actor.g;
          // près du joueur OU de la caméra : une cinématique peut filmer un lieu éloigné du joueur
          const near = (o.position.x - P.x) ** 2 + (o.position.z - P.z) ** 2 < 4900 || (o.position.x - cam.position.x) ** 2 + (o.position.z - cam.position.z) ** 2 < 4900;
          actor.model.visible = near;
          if (!near || !actor.g.visible || !o.visible) continue;
          const sp = actor.speed || 0, f = Math.min(1, sp / 5.2);
          const target = { idle: sp < 0.25 ? 1 : 0, walk: sp >= 0.25 && f < 0.72 ? 1 : 0, run: f >= 0.72 ? 1 : 0 };
          const k = Math.min(1, dt * 8);
          if (actor.ualActs && actor.ualActs.Idle_Loop) {
            for (const n in actor.acts) actor.acts[n].setEffectiveWeight(0);
            blendUal(actor, { Idle_Loop: target.idle, Walk_Loop: target.walk, Sprint_Loop: target.run }, dt);
            if (actor.ualActs.Walk_Loop) actor.ualActs.Walk_Loop.timeScale = Math.max(0.75, Math.min(1.5, sp / 1.7));
            if (actor.ualActs.Sprint_Loop) actor.ualActs.Sprint_Loop.timeScale = Math.max(0.8, Math.min(1.6, sp / 4.5));
          } else {
            for (const n in actor.w) {
              actor.w[n] += (target[n] - actor.w[n]) * k;
              if (actor.acts[n]) actor.acts[n].setEffectiveWeight(actor.w[n]);
            }
            if (actor.acts.walk) actor.acts.walk.timeScale = Math.max(0.75, Math.min(1.25, sp / 1.7));
            if (actor.acts.run) actor.acts.run.timeScale = Math.max(0.8, Math.min(1.4, sp / 4.5));
          }
          actor.mixer.update(dt);
          poseModelAim(actor, actor.aimTarget, actor.aimSupport, dt);
          poseModelAct(actor, dt);
        }
      };
      const characterModelsReady = (async () => {
        try {
          modelDiag("Chargement des bibliothèques Three.js…");
          // Le moteur STA II utilise Three.js r126 : les addons doivent correspondre exactement à cette version.
          if (!THREE.GLTFLoader) await loadScript([
            "https://cdn.jsdelivr.net/npm/three@0.126.0/examples/js/loaders/GLTFLoader.js",
            "https://unpkg.com/three@0.126.0/examples/js/loaders/GLTFLoader.js"
          ], () => !!THREE.GLTFLoader);
          if (!THREE.SkeletonUtils) await loadScript([
            "https://cdn.jsdelivr.net/npm/three@0.126.0/examples/js/utils/SkeletonUtils.js",
            "https://unpkg.com/three@0.126.0/examples/js/utils/SkeletonUtils.js"
          ], () => !!(THREE.SkeletonUtils && THREE.SkeletonUtils.clone));
          if (!THREE.GLTFLoader || !THREE.SkeletonUtils) throw new Error("GLTFLoader/SkeletonUtils r126 indisponible");
          modelDiag("Bibliothèques prêtes. Chargement des personnages et de leurs animations…");
          const loader = new THREE.GLTFLoader();
          if (skinBridge) skinBridge(loader);
          // Tous les modèles GLB des trois archives sont chargés ; les variantes compatibles sont distribuées dans les deux parcs.
          const parkAssetFiles = {
  "forest__Flat_Bush_Clumps_large": "./sta2-assets/forest/Free Forest Nature Pack/Bushes/Flat_Bush_Clumps_large.glb",
  "forest__Flat_Bush_Clumps_medium": "./sta2-assets/forest/Free Forest Nature Pack/Bushes/Flat_Bush_Clumps_medium.glb",
  "forest__Flat_Bush_Clumps_small": "./sta2-assets/forest/Free Forest Nature Pack/Bushes/Flat_Bush_Clumps_small.glb",
  "forest__Flat_Bush_large": "./sta2-assets/forest/Free Forest Nature Pack/Bushes/Flat_Bush_large.glb",
  "forest__Flat_Bush_medium": "./sta2-assets/forest/Free Forest Nature Pack/Bushes/Flat_Bush_medium.glb",
  "forest__Flat_Bush_small": "./sta2-assets/forest/Free Forest Nature Pack/Bushes/Flat_Bush_small.glb",
  "forest__Flat_Bush_with_Flowers": "./sta2-assets/forest/Free Forest Nature Pack/Bushes/Flat_Bush_with_Flowers.glb",
  "forest__Flat_Fallen_Log": "./sta2-assets/forest/Free Forest Nature Pack/Extras/Flat_Fallen_Log.glb",
  "forest__Flat_Flowers_red": "./sta2-assets/forest/Free Forest Nature Pack/Extras/Flat_Flowers_red.glb",
  "forest__Flat_Forest_Ground": "./sta2-assets/forest/Free Forest Nature Pack/Extras/Flat_Forest_Ground.glb",
  "forest__Flat_Tree_Stump": "./sta2-assets/forest/Free Forest Nature Pack/Extras/Flat_Tree_Stump.glb",
  "forest__Flat_Grass_large": "./sta2-assets/forest/Free Forest Nature Pack/Grass/Flat_Grass_large.glb",
  "forest__Flat_Grass_medium": "./sta2-assets/forest/Free Forest Nature Pack/Grass/Flat_Grass_medium.glb",
  "forest__Flat_Grass_small": "./sta2-assets/forest/Free Forest Nature Pack/Grass/Flat_Grass_small.glb",
  "forest__Flat_Mushroom_Brown_large": "./sta2-assets/forest/Free Forest Nature Pack/Mushrooms/Flat_Mushroom_Brown_large.glb",
  "forest__Flat_Mushroom_Brown_medium": "./sta2-assets/forest/Free Forest Nature Pack/Mushrooms/Flat_Mushroom_Brown_medium.glb",
  "forest__Flat_Mushroom_Brown_small": "./sta2-assets/forest/Free Forest Nature Pack/Mushrooms/Flat_Mushroom_Brown_small.glb",
  "forest__Flat_Mushroom_Red_large": "./sta2-assets/forest/Free Forest Nature Pack/Mushrooms/Flat_Mushroom_Red_large.glb",
  "forest__Flat_Mushroom_Red_small": "./sta2-assets/forest/Free Forest Nature Pack/Mushrooms/Flat_Mushroom_Red_small.glb",
  "forest__Flat_Boulder_01": "./sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Boulder_01.glb",
  "forest__Flat_Boulder_02": "./sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Boulder_02.glb",
  "forest__Flat_Boulder_03": "./sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Boulder_03.glb",
  "forest__Flat_Rock_01": "./sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_01.glb",
  "forest__Flat_Rock_02": "./sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_02.glb",
  "forest__Flat_Rock_03": "./sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_03.glb",
  "forest__Flat_Rock_04": "./sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_04.glb",
  "forest__Flat_Rock_05": "./sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_05.glb",
  "forest__Flat_Rock_06": "./sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_06.glb",
  "forest__Flat_Rock_07": "./sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_07.glb",
  "forest__Flat_Rock_08": "./sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_08.glb",
  "forest__Flat_Rock_09": "./sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_09.glb",
  "forest__Flat_Rock_10": "./sta2-assets/forest/Free Forest Nature Pack/Rocks/Flat_Rock_10.glb",
  "forest__Flat_Tree_Birch_hero_green": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Birch/Flat_Tree_Birch_hero_green.glb",
  "forest__Flat_Tree_Birch_large_green": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Birch/Flat_Tree_Birch_large_green.glb",
  "forest__Flat_Tree_Birch_medium_green": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Birch/Flat_Tree_Birch_medium_green.glb",
  "forest__Flat_Tree_Birch_small_green": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Birch/Flat_Tree_Birch_small_green.glb",
  "forest__Flat_Tree_Cypress_large": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Cypress/Flat_Tree_Cypress_large.glb",
  "forest__Flat_Tree_Cypress_medium": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Cypress/Flat_Tree_Cypress_medium.glb",
  "forest__Flat_Tree_Cypress_small": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Cypress/Flat_Tree_Cypress_small.glb",
  "forest__Flat_Tree_Oak_hero_green": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Oak/Flat_Tree_Oak_hero_green.glb",
  "forest__Flat_Tree_Oak_large_green": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Oak/Flat_Tree_Oak_large_green.glb",
  "forest__Flat_Tree_Oak_medium_green": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Oak/Flat_Tree_Oak_medium_green.glb",
  "forest__Flat_Tree_Oak_small_green": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Oak/Flat_Tree_Oak_small_green.glb",
  "forest__Flat_Tree_Elm_green": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Other /Flat_Tree_Elm_green.glb",
  "forest__Flat_Tree_Maple_red": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Other /Flat_Tree_Maple_red.glb",
  "forest__Flat_Tree_Windswept_dark_green": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Other /Flat_Tree_Windswept_dark_green.glb",
  "forest__Flat_Tree_with_Mistletoe": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Other /Flat_Tree_with_Mistletoe.glb",
  "forest__Flat_Tree_Park_large_green": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Park Trees/Flat_Tree_Park_large_green.glb",
  "forest__Flat_Tree_Park_medium_green": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Park Trees/Flat_Tree_Park_medium_green.glb",
  "forest__Flat_Tree_Park_small_green": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Park Trees/Flat_Tree_Park_small_green.glb",
  "forest__Flat_Tree_Pine_hero": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Pine/Flat_Tree_Pine_hero.glb",
  "forest__Flat_Tree_Pine_large": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Pine/Flat_Tree_Pine_large.glb",
  "forest__Flat_Tree_Pine_medium": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Pine/Flat_Tree_Pine_medium.glb",
  "forest__Flat_Tree_Pine_small": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Pine/Flat_Tree_Pine_small.glb",
  "forest__Flat_Tree_Simple_large": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Simple Trees/Flat_Tree_Simple_large.glb",
  "forest__Flat_Tree_Simple_medium": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Simple Trees/Flat_Tree_Simple_medium.glb",
  "forest__Flat_Tree_Simple_small": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Simple Trees/Flat_Tree_Simple_small.glb",
  "forest__Flat_Tree_Spruce_large": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Spruce/Flat_Tree_Spruce_large.glb",
  "forest__Flat_Tree_Spruce_medium": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Spruce/Flat_Tree_Spruce_medium.glb",
  "forest__Flat_Tree_Spruce_small": "./sta2-assets/forest/Free Forest Nature Pack/Trees/Spruce/Flat_Tree_Spruce_small.glb",
  "bench__Bench3_Bolts_Dmg": "./sta2-assets/benches/Bench3_Bolts_Dmg.glb",
  "bench__Bench3_Handles_Dmg": "./sta2-assets/benches/Bench3_Handles_Dmg.glb",
  "bench__bench1": "./sta2-assets/benches/bench1.glb",
  "bench__bench2_bolts": "./sta2-assets/benches/bench2_bolts.glb",
  "bench__bench2_handles": "./sta2-assets/benches/bench2_handles.glb",
  "kenney__bed": "./sta2-assets/kenney/Models/GLTF format/bed.glb",
  "kenney__bed_floor": "./sta2-assets/kenney/Models/GLTF format/bed_floor.glb",
  "kenney__bridge_center_stone": "./sta2-assets/kenney/Models/GLTF format/bridge_center_stone.glb",
  "kenney__bridge_center_stoneRound": "./sta2-assets/kenney/Models/GLTF format/bridge_center_stoneRound.glb",
  "kenney__bridge_center_wood": "./sta2-assets/kenney/Models/GLTF format/bridge_center_wood.glb",
  "kenney__bridge_center_woodRound": "./sta2-assets/kenney/Models/GLTF format/bridge_center_woodRound.glb",
  "kenney__bridge_side_stone": "./sta2-assets/kenney/Models/GLTF format/bridge_side_stone.glb",
  "kenney__bridge_side_stoneRound": "./sta2-assets/kenney/Models/GLTF format/bridge_side_stoneRound.glb",
  "kenney__bridge_side_wood": "./sta2-assets/kenney/Models/GLTF format/bridge_side_wood.glb",
  "kenney__bridge_side_woodRound": "./sta2-assets/kenney/Models/GLTF format/bridge_side_woodRound.glb",
  "kenney__bridge_stone": "./sta2-assets/kenney/Models/GLTF format/bridge_stone.glb",
  "kenney__bridge_stoneNarrow": "./sta2-assets/kenney/Models/GLTF format/bridge_stoneNarrow.glb",
  "kenney__bridge_stoneRound": "./sta2-assets/kenney/Models/GLTF format/bridge_stoneRound.glb",
  "kenney__bridge_stoneRoundNarrow": "./sta2-assets/kenney/Models/GLTF format/bridge_stoneRoundNarrow.glb",
  "kenney__bridge_wood": "./sta2-assets/kenney/Models/GLTF format/bridge_wood.glb",
  "kenney__bridge_woodNarrow": "./sta2-assets/kenney/Models/GLTF format/bridge_woodNarrow.glb",
  "kenney__bridge_woodRound": "./sta2-assets/kenney/Models/GLTF format/bridge_woodRound.glb",
  "kenney__bridge_woodRoundNarrow": "./sta2-assets/kenney/Models/GLTF format/bridge_woodRoundNarrow.glb",
  "kenney__cactus_short": "./sta2-assets/kenney/Models/GLTF format/cactus_short.glb",
  "kenney__cactus_tall": "./sta2-assets/kenney/Models/GLTF format/cactus_tall.glb",
  "kenney__campfire_bricks": "./sta2-assets/kenney/Models/GLTF format/campfire_bricks.glb",
  "kenney__campfire_logs": "./sta2-assets/kenney/Models/GLTF format/campfire_logs.glb",
  "kenney__campfire_planks": "./sta2-assets/kenney/Models/GLTF format/campfire_planks.glb",
  "kenney__campfire_stones": "./sta2-assets/kenney/Models/GLTF format/campfire_stones.glb",
  "kenney__canoe": "./sta2-assets/kenney/Models/GLTF format/canoe.glb",
  "kenney__canoe_paddle": "./sta2-assets/kenney/Models/GLTF format/canoe_paddle.glb",
  "kenney__cliff_blockCave_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_blockCave_rock.glb",
  "kenney__cliff_blockCave_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_blockCave_stone.glb",
  "kenney__cliff_blockDiagonal_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_blockDiagonal_rock.glb",
  "kenney__cliff_blockDiagonal_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_blockDiagonal_stone.glb",
  "kenney__cliff_blockHalf_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_blockHalf_rock.glb",
  "kenney__cliff_blockHalf_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_blockHalf_stone.glb",
  "kenney__cliff_blockQuarter_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_blockQuarter_rock.glb",
  "kenney__cliff_blockQuarter_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_blockQuarter_stone.glb",
  "kenney__cliff_blockSlopeHalfWalls_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_blockSlopeHalfWalls_rock.glb",
  "kenney__cliff_blockSlopeHalfWalls_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_blockSlopeHalfWalls_stone.glb",
  "kenney__cliff_blockSlopeWalls_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_blockSlopeWalls_rock.glb",
  "kenney__cliff_blockSlopeWalls_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_blockSlopeWalls_stone.glb",
  "kenney__cliff_blockSlope_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_blockSlope_rock.glb",
  "kenney__cliff_blockSlope_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_blockSlope_stone.glb",
  "kenney__cliff_block_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_block_rock.glb",
  "kenney__cliff_block_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_block_stone.glb",
  "kenney__cliff_cave_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_cave_rock.glb",
  "kenney__cliff_cave_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_cave_stone.glb",
  "kenney__cliff_cornerInnerLarge_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_cornerInnerLarge_rock.glb",
  "kenney__cliff_cornerInnerLarge_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_cornerInnerLarge_stone.glb",
  "kenney__cliff_cornerInnerTop_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_cornerInnerTop_rock.glb",
  "kenney__cliff_cornerInnerTop_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_cornerInnerTop_stone.glb",
  "kenney__cliff_cornerInner_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_cornerInner_rock.glb",
  "kenney__cliff_cornerInner_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_cornerInner_stone.glb",
  "kenney__cliff_cornerLarge_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_cornerLarge_rock.glb",
  "kenney__cliff_cornerLarge_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_cornerLarge_stone.glb",
  "kenney__cliff_cornerTop_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_cornerTop_rock.glb",
  "kenney__cliff_cornerTop_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_cornerTop_stone.glb",
  "kenney__cliff_corner_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_corner_rock.glb",
  "kenney__cliff_corner_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_corner_stone.glb",
  "kenney__cliff_diagonal_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_diagonal_rock.glb",
  "kenney__cliff_diagonal_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_diagonal_stone.glb",
  "kenney__cliff_halfCornerInner_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_halfCornerInner_rock.glb",
  "kenney__cliff_halfCornerInner_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_halfCornerInner_stone.glb",
  "kenney__cliff_halfCorner_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_halfCorner_rock.glb",
  "kenney__cliff_halfCorner_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_halfCorner_stone.glb",
  "kenney__cliff_half_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_half_rock.glb",
  "kenney__cliff_half_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_half_stone.glb",
  "kenney__cliff_large_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_large_rock.glb",
  "kenney__cliff_large_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_large_stone.glb",
  "kenney__cliff_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_rock.glb",
  "kenney__cliff_stepsCornerInner_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_stepsCornerInner_rock.glb",
  "kenney__cliff_stepsCornerInner_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_stepsCornerInner_stone.glb",
  "kenney__cliff_stepsCorner_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_stepsCorner_rock.glb",
  "kenney__cliff_stepsCorner_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_stepsCorner_stone.glb",
  "kenney__cliff_steps_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_steps_rock.glb",
  "kenney__cliff_steps_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_steps_stone.glb",
  "kenney__cliff_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_stone.glb",
  "kenney__cliff_topDiagonal_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_topDiagonal_rock.glb",
  "kenney__cliff_topDiagonal_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_topDiagonal_stone.glb",
  "kenney__cliff_top_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_top_rock.glb",
  "kenney__cliff_top_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_top_stone.glb",
  "kenney__cliff_waterfallTop_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_waterfallTop_rock.glb",
  "kenney__cliff_waterfallTop_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_waterfallTop_stone.glb",
  "kenney__cliff_waterfall_rock": "./sta2-assets/kenney/Models/GLTF format/cliff_waterfall_rock.glb",
  "kenney__cliff_waterfall_stone": "./sta2-assets/kenney/Models/GLTF format/cliff_waterfall_stone.glb",
  "kenney__crop_carrot": "./sta2-assets/kenney/Models/GLTF format/crop_carrot.glb",
  "kenney__crop_melon": "./sta2-assets/kenney/Models/GLTF format/crop_melon.glb",
  "kenney__crop_pumpkin": "./sta2-assets/kenney/Models/GLTF format/crop_pumpkin.glb",
  "kenney__crop_turnip": "./sta2-assets/kenney/Models/GLTF format/crop_turnip.glb",
  "kenney__crops_bambooStageA": "./sta2-assets/kenney/Models/GLTF format/crops_bambooStageA.glb",
  "kenney__crops_bambooStageB": "./sta2-assets/kenney/Models/GLTF format/crops_bambooStageB.glb",
  "kenney__crops_cornStageA": "./sta2-assets/kenney/Models/GLTF format/crops_cornStageA.glb",
  "kenney__crops_cornStageB": "./sta2-assets/kenney/Models/GLTF format/crops_cornStageB.glb",
  "kenney__crops_cornStageC": "./sta2-assets/kenney/Models/GLTF format/crops_cornStageC.glb",
  "kenney__crops_cornStageD": "./sta2-assets/kenney/Models/GLTF format/crops_cornStageD.glb",
  "kenney__crops_dirtDoubleRow": "./sta2-assets/kenney/Models/GLTF format/crops_dirtDoubleRow.glb",
  "kenney__crops_dirtDoubleRowCorner": "./sta2-assets/kenney/Models/GLTF format/crops_dirtDoubleRowCorner.glb",
  "kenney__crops_dirtDoubleRowEnd": "./sta2-assets/kenney/Models/GLTF format/crops_dirtDoubleRowEnd.glb",
  "kenney__crops_dirtRow": "./sta2-assets/kenney/Models/GLTF format/crops_dirtRow.glb",
  "kenney__crops_dirtRowCorner": "./sta2-assets/kenney/Models/GLTF format/crops_dirtRowCorner.glb",
  "kenney__crops_dirtRowEnd": "./sta2-assets/kenney/Models/GLTF format/crops_dirtRowEnd.glb",
  "kenney__crops_dirtSingle": "./sta2-assets/kenney/Models/GLTF format/crops_dirtSingle.glb",
  "kenney__crops_leafsStageA": "./sta2-assets/kenney/Models/GLTF format/crops_leafsStageA.glb",
  "kenney__crops_leafsStageB": "./sta2-assets/kenney/Models/GLTF format/crops_leafsStageB.glb",
  "kenney__crops_wheatStageA": "./sta2-assets/kenney/Models/GLTF format/crops_wheatStageA.glb",
  "kenney__crops_wheatStageB": "./sta2-assets/kenney/Models/GLTF format/crops_wheatStageB.glb",
  "kenney__fence_bend": "./sta2-assets/kenney/Models/GLTF format/fence_bend.glb",
  "kenney__fence_bendCenter": "./sta2-assets/kenney/Models/GLTF format/fence_bendCenter.glb",
  "kenney__fence_corner": "./sta2-assets/kenney/Models/GLTF format/fence_corner.glb",
  "kenney__fence_gate": "./sta2-assets/kenney/Models/GLTF format/fence_gate.glb",
  "kenney__fence_planks": "./sta2-assets/kenney/Models/GLTF format/fence_planks.glb",
  "kenney__fence_planksDouble": "./sta2-assets/kenney/Models/GLTF format/fence_planksDouble.glb",
  "kenney__fence_simple": "./sta2-assets/kenney/Models/GLTF format/fence_simple.glb",
  "kenney__fence_simpleCenter": "./sta2-assets/kenney/Models/GLTF format/fence_simpleCenter.glb",
  "kenney__fence_simpleDiagonal": "./sta2-assets/kenney/Models/GLTF format/fence_simpleDiagonal.glb",
  "kenney__fence_simpleDiagonalCenter": "./sta2-assets/kenney/Models/GLTF format/fence_simpleDiagonalCenter.glb",
  "kenney__fence_simpleHigh": "./sta2-assets/kenney/Models/GLTF format/fence_simpleHigh.glb",
  "kenney__fence_simpleLow": "./sta2-assets/kenney/Models/GLTF format/fence_simpleLow.glb",
  "kenney__flower_purpleA": "./sta2-assets/kenney/Models/GLTF format/flower_purpleA.glb",
  "kenney__flower_purpleB": "./sta2-assets/kenney/Models/GLTF format/flower_purpleB.glb",
  "kenney__flower_purpleC": "./sta2-assets/kenney/Models/GLTF format/flower_purpleC.glb",
  "kenney__flower_redA": "./sta2-assets/kenney/Models/GLTF format/flower_redA.glb",
  "kenney__flower_redB": "./sta2-assets/kenney/Models/GLTF format/flower_redB.glb",
  "kenney__flower_redC": "./sta2-assets/kenney/Models/GLTF format/flower_redC.glb",
  "kenney__flower_yellowA": "./sta2-assets/kenney/Models/GLTF format/flower_yellowA.glb",
  "kenney__flower_yellowB": "./sta2-assets/kenney/Models/GLTF format/flower_yellowB.glb",
  "kenney__flower_yellowC": "./sta2-assets/kenney/Models/GLTF format/flower_yellowC.glb",
  "kenney__grass": "./sta2-assets/kenney/Models/GLTF format/grass.glb",
  "kenney__grass_large": "./sta2-assets/kenney/Models/GLTF format/grass_large.glb",
  "kenney__grass_leafs": "./sta2-assets/kenney/Models/GLTF format/grass_leafs.glb",
  "kenney__grass_leafsLarge": "./sta2-assets/kenney/Models/GLTF format/grass_leafsLarge.glb",
  "kenney__ground_grass": "./sta2-assets/kenney/Models/GLTF format/ground_grass.glb",
  "kenney__ground_pathBend": "./sta2-assets/kenney/Models/GLTF format/ground_pathBend.glb",
  "kenney__ground_pathBendBank": "./sta2-assets/kenney/Models/GLTF format/ground_pathBendBank.glb",
  "kenney__ground_pathCorner": "./sta2-assets/kenney/Models/GLTF format/ground_pathCorner.glb",
  "kenney__ground_pathCornerSmall": "./sta2-assets/kenney/Models/GLTF format/ground_pathCornerSmall.glb",
  "kenney__ground_pathCross": "./sta2-assets/kenney/Models/GLTF format/ground_pathCross.glb",
  "kenney__ground_pathEnd": "./sta2-assets/kenney/Models/GLTF format/ground_pathEnd.glb",
  "kenney__ground_pathEndClosed": "./sta2-assets/kenney/Models/GLTF format/ground_pathEndClosed.glb",
  "kenney__ground_pathOpen": "./sta2-assets/kenney/Models/GLTF format/ground_pathOpen.glb",
  "kenney__ground_pathRocks": "./sta2-assets/kenney/Models/GLTF format/ground_pathRocks.glb",
  "kenney__ground_pathSide": "./sta2-assets/kenney/Models/GLTF format/ground_pathSide.glb",
  "kenney__ground_pathSideOpen": "./sta2-assets/kenney/Models/GLTF format/ground_pathSideOpen.glb",
  "kenney__ground_pathSplit": "./sta2-assets/kenney/Models/GLTF format/ground_pathSplit.glb",
  "kenney__ground_pathStraight": "./sta2-assets/kenney/Models/GLTF format/ground_pathStraight.glb",
  "kenney__ground_pathTile": "./sta2-assets/kenney/Models/GLTF format/ground_pathTile.glb",
  "kenney__ground_riverBend": "./sta2-assets/kenney/Models/GLTF format/ground_riverBend.glb",
  "kenney__ground_riverBendBank": "./sta2-assets/kenney/Models/GLTF format/ground_riverBendBank.glb",
  "kenney__ground_riverCorner": "./sta2-assets/kenney/Models/GLTF format/ground_riverCorner.glb",
  "kenney__ground_riverCornerSmall": "./sta2-assets/kenney/Models/GLTF format/ground_riverCornerSmall.glb",
  "kenney__ground_riverCross": "./sta2-assets/kenney/Models/GLTF format/ground_riverCross.glb",
  "kenney__ground_riverEnd": "./sta2-assets/kenney/Models/GLTF format/ground_riverEnd.glb",
  "kenney__ground_riverEndClosed": "./sta2-assets/kenney/Models/GLTF format/ground_riverEndClosed.glb",
  "kenney__ground_riverOpen": "./sta2-assets/kenney/Models/GLTF format/ground_riverOpen.glb",
  "kenney__ground_riverRocks": "./sta2-assets/kenney/Models/GLTF format/ground_riverRocks.glb",
  "kenney__ground_riverSide": "./sta2-assets/kenney/Models/GLTF format/ground_riverSide.glb",
  "kenney__ground_riverSideOpen": "./sta2-assets/kenney/Models/GLTF format/ground_riverSideOpen.glb",
  "kenney__ground_riverSplit": "./sta2-assets/kenney/Models/GLTF format/ground_riverSplit.glb",
  "kenney__ground_riverStraight": "./sta2-assets/kenney/Models/GLTF format/ground_riverStraight.glb",
  "kenney__ground_riverTile": "./sta2-assets/kenney/Models/GLTF format/ground_riverTile.glb",
  "kenney__hanging_moss": "./sta2-assets/kenney/Models/GLTF format/hanging_moss.glb",
  "kenney__lily_large": "./sta2-assets/kenney/Models/GLTF format/lily_large.glb",
  "kenney__lily_small": "./sta2-assets/kenney/Models/GLTF format/lily_small.glb",
  "kenney__log": "./sta2-assets/kenney/Models/GLTF format/log.glb",
  "kenney__log_large": "./sta2-assets/kenney/Models/GLTF format/log_large.glb",
  "kenney__log_stack": "./sta2-assets/kenney/Models/GLTF format/log_stack.glb",
  "kenney__log_stackLarge": "./sta2-assets/kenney/Models/GLTF format/log_stackLarge.glb",
  "kenney__mushroom_red": "./sta2-assets/kenney/Models/GLTF format/mushroom_red.glb",
  "kenney__mushroom_redGroup": "./sta2-assets/kenney/Models/GLTF format/mushroom_redGroup.glb",
  "kenney__mushroom_redTall": "./sta2-assets/kenney/Models/GLTF format/mushroom_redTall.glb",
  "kenney__mushroom_tan": "./sta2-assets/kenney/Models/GLTF format/mushroom_tan.glb",
  "kenney__mushroom_tanGroup": "./sta2-assets/kenney/Models/GLTF format/mushroom_tanGroup.glb",
  "kenney__mushroom_tanTall": "./sta2-assets/kenney/Models/GLTF format/mushroom_tanTall.glb",
  "kenney__path_stone": "./sta2-assets/kenney/Models/GLTF format/path_stone.glb",
  "kenney__path_stoneCircle": "./sta2-assets/kenney/Models/GLTF format/path_stoneCircle.glb",
  "kenney__path_stoneCorner": "./sta2-assets/kenney/Models/GLTF format/path_stoneCorner.glb",
  "kenney__path_stoneEnd": "./sta2-assets/kenney/Models/GLTF format/path_stoneEnd.glb",
  "kenney__path_wood": "./sta2-assets/kenney/Models/GLTF format/path_wood.glb",
  "kenney__path_woodCorner": "./sta2-assets/kenney/Models/GLTF format/path_woodCorner.glb",
  "kenney__path_woodEnd": "./sta2-assets/kenney/Models/GLTF format/path_woodEnd.glb",
  "kenney__plant_bush": "./sta2-assets/kenney/Models/GLTF format/plant_bush.glb",
  "kenney__plant_bushDetailed": "./sta2-assets/kenney/Models/GLTF format/plant_bushDetailed.glb",
  "kenney__plant_bushLarge": "./sta2-assets/kenney/Models/GLTF format/plant_bushLarge.glb",
  "kenney__plant_bushLargeTriangle": "./sta2-assets/kenney/Models/GLTF format/plant_bushLargeTriangle.glb",
  "kenney__plant_bushSmall": "./sta2-assets/kenney/Models/GLTF format/plant_bushSmall.glb",
  "kenney__plant_bushTriangle": "./sta2-assets/kenney/Models/GLTF format/plant_bushTriangle.glb",
  "kenney__plant_flatShort": "./sta2-assets/kenney/Models/GLTF format/plant_flatShort.glb",
  "kenney__plant_flatTall": "./sta2-assets/kenney/Models/GLTF format/plant_flatTall.glb",
  "kenney__platform_beach": "./sta2-assets/kenney/Models/GLTF format/platform_beach.glb",
  "kenney__platform_grass": "./sta2-assets/kenney/Models/GLTF format/platform_grass.glb",
  "kenney__platform_stone": "./sta2-assets/kenney/Models/GLTF format/platform_stone.glb",
  "kenney__pot_large": "./sta2-assets/kenney/Models/GLTF format/pot_large.glb",
  "kenney__pot_small": "./sta2-assets/kenney/Models/GLTF format/pot_small.glb",
  "kenney__rock_largeA": "./sta2-assets/kenney/Models/GLTF format/rock_largeA.glb",
  "kenney__rock_largeB": "./sta2-assets/kenney/Models/GLTF format/rock_largeB.glb",
  "kenney__rock_largeC": "./sta2-assets/kenney/Models/GLTF format/rock_largeC.glb",
  "kenney__rock_largeD": "./sta2-assets/kenney/Models/GLTF format/rock_largeD.glb",
  "kenney__rock_largeE": "./sta2-assets/kenney/Models/GLTF format/rock_largeE.glb",
  "kenney__rock_largeF": "./sta2-assets/kenney/Models/GLTF format/rock_largeF.glb",
  "kenney__rock_smallA": "./sta2-assets/kenney/Models/GLTF format/rock_smallA.glb",
  "kenney__rock_smallB": "./sta2-assets/kenney/Models/GLTF format/rock_smallB.glb",
  "kenney__rock_smallC": "./sta2-assets/kenney/Models/GLTF format/rock_smallC.glb",
  "kenney__rock_smallD": "./sta2-assets/kenney/Models/GLTF format/rock_smallD.glb",
  "kenney__rock_smallE": "./sta2-assets/kenney/Models/GLTF format/rock_smallE.glb",
  "kenney__rock_smallF": "./sta2-assets/kenney/Models/GLTF format/rock_smallF.glb",
  "kenney__rock_smallFlatA": "./sta2-assets/kenney/Models/GLTF format/rock_smallFlatA.glb",
  "kenney__rock_smallFlatB": "./sta2-assets/kenney/Models/GLTF format/rock_smallFlatB.glb",
  "kenney__rock_smallFlatC": "./sta2-assets/kenney/Models/GLTF format/rock_smallFlatC.glb",
  "kenney__rock_smallG": "./sta2-assets/kenney/Models/GLTF format/rock_smallG.glb",
  "kenney__rock_smallH": "./sta2-assets/kenney/Models/GLTF format/rock_smallH.glb",
  "kenney__rock_smallI": "./sta2-assets/kenney/Models/GLTF format/rock_smallI.glb",
  "kenney__rock_smallTopA": "./sta2-assets/kenney/Models/GLTF format/rock_smallTopA.glb",
  "kenney__rock_smallTopB": "./sta2-assets/kenney/Models/GLTF format/rock_smallTopB.glb",
  "kenney__rock_tallA": "./sta2-assets/kenney/Models/GLTF format/rock_tallA.glb",
  "kenney__rock_tallB": "./sta2-assets/kenney/Models/GLTF format/rock_tallB.glb",
  "kenney__rock_tallC": "./sta2-assets/kenney/Models/GLTF format/rock_tallC.glb",
  "kenney__rock_tallD": "./sta2-assets/kenney/Models/GLTF format/rock_tallD.glb",
  "kenney__rock_tallE": "./sta2-assets/kenney/Models/GLTF format/rock_tallE.glb",
  "kenney__rock_tallF": "./sta2-assets/kenney/Models/GLTF format/rock_tallF.glb",
  "kenney__rock_tallG": "./sta2-assets/kenney/Models/GLTF format/rock_tallG.glb",
  "kenney__rock_tallH": "./sta2-assets/kenney/Models/GLTF format/rock_tallH.glb",
  "kenney__rock_tallI": "./sta2-assets/kenney/Models/GLTF format/rock_tallI.glb",
  "kenney__rock_tallJ": "./sta2-assets/kenney/Models/GLTF format/rock_tallJ.glb",
  "kenney__sign": "./sta2-assets/kenney/Models/GLTF format/sign.glb",
  "kenney__statue_block": "./sta2-assets/kenney/Models/GLTF format/statue_block.glb",
  "kenney__statue_column": "./sta2-assets/kenney/Models/GLTF format/statue_column.glb",
  "kenney__statue_columnDamaged": "./sta2-assets/kenney/Models/GLTF format/statue_columnDamaged.glb",
  "kenney__statue_head": "./sta2-assets/kenney/Models/GLTF format/statue_head.glb",
  "kenney__statue_obelisk": "./sta2-assets/kenney/Models/GLTF format/statue_obelisk.glb",
  "kenney__statue_ring": "./sta2-assets/kenney/Models/GLTF format/statue_ring.glb",
  "kenney__stone_largeA": "./sta2-assets/kenney/Models/GLTF format/stone_largeA.glb",
  "kenney__stone_largeB": "./sta2-assets/kenney/Models/GLTF format/stone_largeB.glb",
  "kenney__stone_largeC": "./sta2-assets/kenney/Models/GLTF format/stone_largeC.glb",
  "kenney__stone_largeD": "./sta2-assets/kenney/Models/GLTF format/stone_largeD.glb",
  "kenney__stone_largeE": "./sta2-assets/kenney/Models/GLTF format/stone_largeE.glb",
  "kenney__stone_largeF": "./sta2-assets/kenney/Models/GLTF format/stone_largeF.glb",
  "kenney__stone_smallA": "./sta2-assets/kenney/Models/GLTF format/stone_smallA.glb",
  "kenney__stone_smallB": "./sta2-assets/kenney/Models/GLTF format/stone_smallB.glb",
  "kenney__stone_smallC": "./sta2-assets/kenney/Models/GLTF format/stone_smallC.glb",
  "kenney__stone_smallD": "./sta2-assets/kenney/Models/GLTF format/stone_smallD.glb",
  "kenney__stone_smallE": "./sta2-assets/kenney/Models/GLTF format/stone_smallE.glb",
  "kenney__stone_smallF": "./sta2-assets/kenney/Models/GLTF format/stone_smallF.glb",
  "kenney__stone_smallFlatA": "./sta2-assets/kenney/Models/GLTF format/stone_smallFlatA.glb",
  "kenney__stone_smallFlatB": "./sta2-assets/kenney/Models/GLTF format/stone_smallFlatB.glb",
  "kenney__stone_smallFlatC": "./sta2-assets/kenney/Models/GLTF format/stone_smallFlatC.glb",
  "kenney__stone_smallG": "./sta2-assets/kenney/Models/GLTF format/stone_smallG.glb",
  "kenney__stone_smallH": "./sta2-assets/kenney/Models/GLTF format/stone_smallH.glb",
  "kenney__stone_smallI": "./sta2-assets/kenney/Models/GLTF format/stone_smallI.glb",
  "kenney__stone_smallTopA": "./sta2-assets/kenney/Models/GLTF format/stone_smallTopA.glb",
  "kenney__stone_smallTopB": "./sta2-assets/kenney/Models/GLTF format/stone_smallTopB.glb",
  "kenney__stone_tallA": "./sta2-assets/kenney/Models/GLTF format/stone_tallA.glb",
  "kenney__stone_tallB": "./sta2-assets/kenney/Models/GLTF format/stone_tallB.glb",
  "kenney__stone_tallC": "./sta2-assets/kenney/Models/GLTF format/stone_tallC.glb",
  "kenney__stone_tallD": "./sta2-assets/kenney/Models/GLTF format/stone_tallD.glb",
  "kenney__stone_tallE": "./sta2-assets/kenney/Models/GLTF format/stone_tallE.glb",
  "kenney__stone_tallF": "./sta2-assets/kenney/Models/GLTF format/stone_tallF.glb",
  "kenney__stone_tallG": "./sta2-assets/kenney/Models/GLTF format/stone_tallG.glb",
  "kenney__stone_tallH": "./sta2-assets/kenney/Models/GLTF format/stone_tallH.glb",
  "kenney__stone_tallI": "./sta2-assets/kenney/Models/GLTF format/stone_tallI.glb",
  "kenney__stone_tallJ": "./sta2-assets/kenney/Models/GLTF format/stone_tallJ.glb",
  "kenney__stump_old": "./sta2-assets/kenney/Models/GLTF format/stump_old.glb",
  "kenney__stump_oldTall": "./sta2-assets/kenney/Models/GLTF format/stump_oldTall.glb",
  "kenney__stump_round": "./sta2-assets/kenney/Models/GLTF format/stump_round.glb",
  "kenney__stump_roundDetailed": "./sta2-assets/kenney/Models/GLTF format/stump_roundDetailed.glb",
  "kenney__stump_square": "./sta2-assets/kenney/Models/GLTF format/stump_square.glb",
  "kenney__stump_squareDetailed": "./sta2-assets/kenney/Models/GLTF format/stump_squareDetailed.glb",
  "kenney__stump_squareDetailedWide": "./sta2-assets/kenney/Models/GLTF format/stump_squareDetailedWide.glb",
  "kenney__tent_detailedClosed": "./sta2-assets/kenney/Models/GLTF format/tent_detailedClosed.glb",
  "kenney__tent_detailedOpen": "./sta2-assets/kenney/Models/GLTF format/tent_detailedOpen.glb",
  "kenney__tent_smallClosed": "./sta2-assets/kenney/Models/GLTF format/tent_smallClosed.glb",
  "kenney__tent_smallOpen": "./sta2-assets/kenney/Models/GLTF format/tent_smallOpen.glb",
  "kenney__tree_blocks": "./sta2-assets/kenney/Models/GLTF format/tree_blocks.glb",
  "kenney__tree_blocks_dark": "./sta2-assets/kenney/Models/GLTF format/tree_blocks_dark.glb",
  "kenney__tree_blocks_fall": "./sta2-assets/kenney/Models/GLTF format/tree_blocks_fall.glb",
  "kenney__tree_cone": "./sta2-assets/kenney/Models/GLTF format/tree_cone.glb",
  "kenney__tree_cone_dark": "./sta2-assets/kenney/Models/GLTF format/tree_cone_dark.glb",
  "kenney__tree_cone_fall": "./sta2-assets/kenney/Models/GLTF format/tree_cone_fall.glb",
  "kenney__tree_default": "./sta2-assets/kenney/Models/GLTF format/tree_default.glb",
  "kenney__tree_default_dark": "./sta2-assets/kenney/Models/GLTF format/tree_default_dark.glb",
  "kenney__tree_default_fall": "./sta2-assets/kenney/Models/GLTF format/tree_default_fall.glb",
  "kenney__tree_detailed": "./sta2-assets/kenney/Models/GLTF format/tree_detailed.glb",
  "kenney__tree_detailed_dark": "./sta2-assets/kenney/Models/GLTF format/tree_detailed_dark.glb",
  "kenney__tree_detailed_fall": "./sta2-assets/kenney/Models/GLTF format/tree_detailed_fall.glb",
  "kenney__tree_fat": "./sta2-assets/kenney/Models/GLTF format/tree_fat.glb",
  "kenney__tree_fat_darkh": "./sta2-assets/kenney/Models/GLTF format/tree_fat_darkh.glb",
  "kenney__tree_fat_fall": "./sta2-assets/kenney/Models/GLTF format/tree_fat_fall.glb",
  "kenney__tree_oak": "./sta2-assets/kenney/Models/GLTF format/tree_oak.glb",
  "kenney__tree_oak_dark": "./sta2-assets/kenney/Models/GLTF format/tree_oak_dark.glb",
  "kenney__tree_oak_fall": "./sta2-assets/kenney/Models/GLTF format/tree_oak_fall.glb",
  "kenney__tree_palm": "./sta2-assets/kenney/Models/GLTF format/tree_palm.glb",
  "kenney__tree_palmBend": "./sta2-assets/kenney/Models/GLTF format/tree_palmBend.glb",
  "kenney__tree_palmDetailedShort": "./sta2-assets/kenney/Models/GLTF format/tree_palmDetailedShort.glb",
  "kenney__tree_palmDetailedTall": "./sta2-assets/kenney/Models/GLTF format/tree_palmDetailedTall.glb",
  "kenney__tree_palmShort": "./sta2-assets/kenney/Models/GLTF format/tree_palmShort.glb",
  "kenney__tree_palmTall": "./sta2-assets/kenney/Models/GLTF format/tree_palmTall.glb",
  "kenney__tree_pineDefaultA": "./sta2-assets/kenney/Models/GLTF format/tree_pineDefaultA.glb",
  "kenney__tree_pineDefaultB": "./sta2-assets/kenney/Models/GLTF format/tree_pineDefaultB.glb",
  "kenney__tree_pineGroundA": "./sta2-assets/kenney/Models/GLTF format/tree_pineGroundA.glb",
  "kenney__tree_pineGroundB": "./sta2-assets/kenney/Models/GLTF format/tree_pineGroundB.glb",
  "kenney__tree_pineRoundA": "./sta2-assets/kenney/Models/GLTF format/tree_pineRoundA.glb",
  "kenney__tree_pineRoundB": "./sta2-assets/kenney/Models/GLTF format/tree_pineRoundB.glb",
  "kenney__tree_pineRoundC": "./sta2-assets/kenney/Models/GLTF format/tree_pineRoundC.glb",
  "kenney__tree_pineRoundD": "./sta2-assets/kenney/Models/GLTF format/tree_pineRoundD.glb",
  "kenney__tree_pineRoundE": "./sta2-assets/kenney/Models/GLTF format/tree_pineRoundE.glb",
  "kenney__tree_pineRoundF": "./sta2-assets/kenney/Models/GLTF format/tree_pineRoundF.glb",
  "kenney__tree_pineSmallA": "./sta2-assets/kenney/Models/GLTF format/tree_pineSmallA.glb",
  "kenney__tree_pineSmallB": "./sta2-assets/kenney/Models/GLTF format/tree_pineSmallB.glb",
  "kenney__tree_pineSmallC": "./sta2-assets/kenney/Models/GLTF format/tree_pineSmallC.glb",
  "kenney__tree_pineSmallD": "./sta2-assets/kenney/Models/GLTF format/tree_pineSmallD.glb",
  "kenney__tree_pineTallA": "./sta2-assets/kenney/Models/GLTF format/tree_pineTallA.glb",
  "kenney__tree_pineTallA_detailed": "./sta2-assets/kenney/Models/GLTF format/tree_pineTallA_detailed.glb",
  "kenney__tree_pineTallB": "./sta2-assets/kenney/Models/GLTF format/tree_pineTallB.glb",
  "kenney__tree_pineTallB_detailed": "./sta2-assets/kenney/Models/GLTF format/tree_pineTallB_detailed.glb",
  "kenney__tree_pineTallC": "./sta2-assets/kenney/Models/GLTF format/tree_pineTallC.glb",
  "kenney__tree_pineTallC_detailed": "./sta2-assets/kenney/Models/GLTF format/tree_pineTallC_detailed.glb",
  "kenney__tree_pineTallD": "./sta2-assets/kenney/Models/GLTF format/tree_pineTallD.glb",
  "kenney__tree_pineTallD_detailed": "./sta2-assets/kenney/Models/GLTF format/tree_pineTallD_detailed.glb",
  "kenney__tree_plateau": "./sta2-assets/kenney/Models/GLTF format/tree_plateau.glb",
  "kenney__tree_plateau_dark": "./sta2-assets/kenney/Models/GLTF format/tree_plateau_dark.glb",
  "kenney__tree_plateau_fall": "./sta2-assets/kenney/Models/GLTF format/tree_plateau_fall.glb",
  "kenney__tree_simple": "./sta2-assets/kenney/Models/GLTF format/tree_simple.glb",
  "kenney__tree_simple_dark": "./sta2-assets/kenney/Models/GLTF format/tree_simple_dark.glb",
  "kenney__tree_simple_fall": "./sta2-assets/kenney/Models/GLTF format/tree_simple_fall.glb",
  "kenney__tree_small": "./sta2-assets/kenney/Models/GLTF format/tree_small.glb",
  "kenney__tree_small_dark": "./sta2-assets/kenney/Models/GLTF format/tree_small_dark.glb",
  "kenney__tree_small_fall": "./sta2-assets/kenney/Models/GLTF format/tree_small_fall.glb",
  "kenney__tree_tall": "./sta2-assets/kenney/Models/GLTF format/tree_tall.glb",
  "kenney__tree_tall_dark": "./sta2-assets/kenney/Models/GLTF format/tree_tall_dark.glb",
  "kenney__tree_tall_fall": "./sta2-assets/kenney/Models/GLTF format/tree_tall_fall.glb",
  "kenney__tree_thin": "./sta2-assets/kenney/Models/GLTF format/tree_thin.glb",
  "kenney__tree_thin_dark": "./sta2-assets/kenney/Models/GLTF format/tree_thin_dark.glb",
  "kenney__tree_thin_fall": "./sta2-assets/kenney/Models/GLTF format/tree_thin_fall.glb"
};
          const UAL_URL = "./sta2-assets/animations/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb";
          const animationLibraryPromise = new Promise(resolve => {
            let settled = false, tries = 0;
            const finish = value => { if (!settled) { settled = true; clearTimeout(timer); resolve(value); } };
            const timer = setTimeout(() => { modelDiag("UAL : délai dépassé (60 s), animations non chargées"); console.warn("[STA II] Délai UAL dépassé : animations natives conservées."); finish(null); }, 60000);
            const attempt = () => loader.load(tries ? encodeURI(UAL_URL) : UAL_URL, gl => finish(gl), undefined, err => {
              console.warn("[STA II] Bibliothèque UAL indisponible (essai " + (tries + 1) + ")", err);
              if (++tries < 2 && !settled) setTimeout(attempt, 600);
              else { modelDiag("UAL : fichier introuvable ou illisible (" + UAL_URL + ")"); finish(null); }
            });
            attempt();
          });
          const characterModelsPromise = Promise.all(Object.entries(CHARACTER_MODELS).map(([key, url]) => new Promise(resolve => {
            let settled = false, timedOut = false;
            const finish = () => { if (!settled) { settled = true; resolve(); } };
            const timer = setTimeout(() => { timedOut = true; modelDiagErrors.push(key + ": délai dépassé après 40 s"); finish(); }, 40000);
            loader.load(url, gl => { clearTimeout(timer); modelCache[key] = gl; if (timedOut && !stop) modelTargets.forEach(attachCharacterModel); finish(); }, undefined, err => {
              clearTimeout(timer);
              const xhr = err && err.target;
              const status = xhr && typeof xhr.status === "number" ? xhr.status : null;
              const type = err && err.type ? err.type : "événement d'erreur sans type";
              const responseURL = xhr && xhr.responseURL ? xhr.responseURL : url;
              const detail = "type=" + type + (status !== null ? " / HTTP=" + status : "") + " / enLigne=" + navigator.onLine + " / URL=" + responseURL;
              modelDiagErrors.push(key + ": " + detail);
              console.error("[STA II] Modèle 3D impossible à charger:", key, url, { event: err, status, responseURL, online: navigator.onLine });
              finish();
            });
          })));
          // Seuls les modèles réellement utilisés par applyParkModels() sont téléchargés (les ~350 autres, falaises, ponts, tentes…,
          // saturaient le réseau et faisaient expirer la bibliothèque d'animations).
          const PARK_NEEDED = /^(forest__Flat_Tree_(Park_(medium|large)_green|Oak_(medium|large)_green|Birch_(medium|large)_green|Simple_(medium|large)|Elm_green|Maple_red|(Pine|Spruce|Cypress)_(medium|large))|forest__Flat_Bush_(large|medium|small|Clumps_(large|medium|small)|with_Flowers)|bench__.+|forest__Flat_(Boulder_0[1-3]|Rock_0[1-6])|forest__Flat_Flowers_.+|forest__Flat_Grass_.+|forest__Flat_Fallen_Log.*|forest__Flat_Tree_Stump.*)$/;
          // Chaque ressource possède un délai maximal : un GLB bloqué par le réseau
          // ne doit jamais empêcher l'ouverture de STA II.
          const loadParkAsset = (url, key) => new Promise(resolve => {
            let settled = false;
            const finish = value => { if (!settled) { settled = true; clearTimeout(timer); resolve(value); } };
            const timer = setTimeout(() => {
              console.warn("[STA II] Délai dépassé pour le modèle de parc :", key, url);
              finish(null);
            }, 30000);
            loader.load(url, gl => finish(gl), undefined, err => {
              console.warn("[STA II] Modèle de parc indisponible:", key, url, err);
              finish(null);
            });
          });
          const parkAssetsPromise = Promise.all(Object.entries(parkAssetFiles).filter(([key]) => PARK_NEEDED.test(key)).map(async ([key, url]) => [
            key, await loadParkAsset(url, key)
          ])).then(entries => Object.fromEntries(entries.filter(([, gl]) => !!gl)));
          // Le décor est intégré au chargement global, mais les fichiers réseau bloqués
          // sont ignorés après 12 s afin de ne jamais conserver l'écran de chargement à l'infini.
          const parkModelsReady = Promise.all([
            loadParkAsset("./park-props.glb", "park-props"),
            parkAssetsPromise
          ]).then(([gl, archiveModels]) => {
            if (stop) return;
            if (gl) {
              try { applyParkModels(gl, archiveModels); }
              catch (e) { console.error("[STA II] Décor des parcs:", e); }
            }
          });
          // Les personnages ne doivent jamais attendre la bibliothèque UAL :
          // si le gros fichier d'animations est lent ou bloqué, les modèles natifs s'affichent quand même.
          await characterModelsPromise;
          if (stop) return;
          modelTargets.forEach(attachCharacterModel);
          // Attendre aussi TOUS les modèles des parcs avant de retirer l'écran de chargement.
          await parkModelsReady;
          if (stop) return;
          // La bibliothèque UAL est facultative et se charge en parallèle, sans bloquer les personnages.
          animationLibraryPromise.then(animationLibrary => {
            if (!animationLibrary || stop) return;
            UAL_SOURCE = animationLibrary;
            UAL_SOURCE_MESH = null;
            const ualRoot = UAL_SOURCE.scene || UAL_SOURCE.scenes && UAL_SOURCE.scenes[0] || UAL_SOURCE;   // le résultat de GLTFLoader est { scene, animations… } : on parcourt la scène
            if (ualRoot.updateMatrixWorld) ualRoot.updateMatrixWorld(true);
            UAL_SOURCE_ROOT = ualRoot;
            ualRoot.traverse(o => { if (!UAL_SOURCE_MESH && o.isSkinnedMesh) UAL_SOURCE_MESH = o; });
            if (!UAL_SOURCE_MESH) { modelDiag("Bibliothèque UAL chargée, mais aucun squelette source trouvé."); return; }
            let installed = 0;
            for (const target of modelTargets) {
              const actor = target.g && target.g.userData && target.g.userData.s2Actor;
              installed += installUalAnimations(actor);
            }
            modelDiag("Bibliothèque UAL chargée : " + UAL_SOURCE.animations.length + " animations ; " + installed + " clips installés sur les personnages.");
          }).catch(err => { console.warn("[STA II] Bibliothèque UAL ignorée :", err); modelDiag("UAL ERREUR : " + (err && err.message || err)); });
          // grand sapin du parc (Kenney Holiday Kit, CC0) : le même modèle, décoré jusqu'à la fin de Noël
          for (const [key, url] of [["noel", "./sapin-noel.glb"], ["normal", "./sapin.glb"]]) loader.load(url, gl => {
            if (stop) return;
            const t = gl.scene; t.position.set(cc(1), 0.15, cc(1)); t.scale.setScalar(3.4);
            t.traverse(o => { if (o.isMesh) o.castShadow = true; });
            t.visible = (key === "noel") === (nowS() < NOEL_END); sapins[key] = t; scene.add(t);
          }, undefined, err => console.warn("[STA II] sapin indisponible :", url, err));
          loader.load("./swat.glb", gl => { if (stop) return; modelCache.police = gl; modelTargets.forEach(attachCharacterModel); }, undefined, () => {});   // absent : les policiers gardent leur apparence actuelle
          // Remplace uniquement le premier pistolet du joueur par le GLB ajouté à la racine du dépôt.
          // Les autres armes et les armes des PNJ restent inchangées.
          await new Promise(resolve => {
            let settled = false;
            const finish = () => { if (!settled) { settled = true; resolve(); } };
            const timeout = setTimeout(finish, 20000);
            loader.load("./lowpoly_rigged_colt_1911%202.glb", gltf => {
              clearTimeout(timeout);
              try {
                let hand = player.getObjectByName("mixamorigRightHand") || player.getObjectByName("RightHand") || player.getObjectByName("rightHand") || player.getObjectByName("hand.R") || player.getObjectByName("Hand_R");
                if (!hand) player.traverse(o => { if (!hand && o.isBone && /right.?hand|hand.?r/i.test(o.name)) hand = o; });
                if (!hand) throw new Error("Os de la main droite introuvable");
                coltPickupTemplate = gltf.scene.clone(true);
                try { refreshWallGuns(); } catch (e) { }   // l'armurerie affiche aussi le nouveau Colt
                // Met à jour aussi le pickup déjà créé si le GLB arrive après l'initialisation de la scène.
                if (typeof picks !== "undefined") {
                  for (const pick of picks) {
                    if (pick.t !== 1 || !pick.it) continue;
                    // Le modèle de secours n'a pas forcément de nom : vider entièrement
                    // le groupe du pickup garantit qu'il ne reste jamais visible sous le GLB.
                    while (pick.it.children.length) {
                      const old = pick.it.children[0];
                      pick.it.remove(old);
                    }
                    const groundColt = coltPickupTemplate.clone(true);
                    groundColt.name = "STA2_Colt_Ground_Pickup";
                    // Normalise la taille à partir des dimensions réelles du GLB :
                    // les unités du modèle peuvent être beaucoup plus petites que celles du jeu.
                    groundColt.updateMatrixWorld(true);
                    const coltBox = new THREE.Box3().setFromObject(groundColt);
                    const coltSize = new THREE.Vector3();
                    coltBox.getSize(coltSize);
                    const maxDim = Math.max(coltSize.x, coltSize.y, coltSize.z);
                    if (Number.isFinite(maxDim) && maxDim > 0.0001) {
                      groundColt.scale.setScalar(2.2 / maxDim);
                      groundColt.updateMatrixWorld(true);
                      const centeredBox = new THREE.Box3().setFromObject(groundColt);
                      const center = new THREE.Vector3();
                      centeredBox.getCenter(center);
                      groundColt.position.sub(center);
                    } else {
                      groundColt.scale.setScalar(2.6);
                    }
                    groundColt.rotation.set(-Math.PI / 2, 0, 0);
                    groundColt.position.y += 0.12;
                    groundColt.traverse(o => {
                      if (o.isMesh) {
                        o.visible = true;
                        if (o.material) {
                          const mats = Array.isArray(o.material) ? o.material : [o.material];
                          mats.forEach(m => { m.visible = true; m.needsUpdate = true; });
                        }
                      }
                    });
                    pick.it.add(groundColt);
                  }
                }
                const colt = gltf.scene;
                colt.name = "STA2_Player_Colt";
                colt.scale.setScalar(0.55);
                colt.position.set(HAND_GRIP[0], HAND_GRIP[1], HAND_GRIP[2]);
                colt.rotation.set(Math.PI / 2, 0, 0);
                hand.add(colt);
                playerColt = colt;
                if (myGuns[1]) { myGuns[1].visible = false; }
                playerColt.visible = cur === 1;
                console.info("[STA II] Colt GLB chargé et attaché à la main droite du joueur.");
              } catch (e) {
                console.warn("[STA II] Colt GLB chargé mais non attaché ; pistolet de secours conservé.", e);
              }
              finish();
            }, undefined, err => {
              clearTimeout(timeout);
              console.warn("[STA II] Colt GLB indisponible ; pistolet de secours conservé.", err);
              finish();
            });
          });
          // Armes 2, 3 et 4 : si un GLB manque, l'arme de secours (gadget SF) reste en place.
          await Promise.all(Object.keys(GUN_GLB).map(k => new Promise(resolve => {
            const t = +k, timeout = setTimeout(resolve, 20000);
            loader.load("./" + GUN_GLB[t].f, gltf => {
              clearTimeout(timeout);
              try { applyGlbGun(t, gltf.scene); console.info("[STA II] " + GUN_GLB[t].f + " chargé."); }
              catch (e) { console.warn("[STA II] " + GUN_GLB[t].f + " chargé mais non appliqué ; arme de secours conservée.", e); }
              resolve();
            }, undefined, err => { clearTimeout(timeout); console.warn("[STA II] " + GUN_GLB[t].f + " indisponible ; arme de secours conservée.", err); resolve(); });
          })));
          const loaded = Object.keys(modelCache).length, total = Object.keys(CHARACTER_MODELS).length;
          const errors = modelDiagErrors.slice(0, 4).join("\n");
          modelDiag("Modèles téléchargés : " + loaded + "/" + total + "\nPersonnages remplacés : " + modelDiagAttached + "/" + modelTargets.length + (errors ? "\nDétails :\n" + errors : (loaded === total ? "\nAucune erreur de chargement détectée." : "\nCertains modèles n'ont pas répondu.")));
          console.info("[STA II] Modèles 3D chargés :", loaded + "/" + total, "personnages remplacés :", modelDiagAttached + "/" + modelTargets.length);
        } catch (err) {
          const detail = err && (err.message || err.stack) || String(err);
          modelDiagErrors.push(detail);
          modelDiag("ÉCHEC : " + detail + "\nLes personnages de secours restent actifs.");
          console.error("[STA II] Chargement des personnages 3D échoué :", err);
        }
      })().then(() => progressLoaded).then(() => {
        if (stop) return;
        modelsReady = true;
        loadingGate.remove();
      });
      registerCharacter(player, "casual-man", 1);
      const pack = pl.part(new THREE.BoxGeometry(0.5, 0.4, 0.5), smat(0xb98a4e), 0, 1.25, 0.5); pack.visible = false;   // le colis porté
      const MARCO = { x: 5, z: 5 };
      const mc = makeChar({ shirt: 0x2e7d6b, pants: 0x3a3a46, skin: 0xc68642, hair: 0x1c1512, hairStyle: "short", beard: true, shades: true, belt: 0x6b4a2b, shoes: 0x3a2a1c }); registerCharacter(mc.g, "business-man", 1); mc.g.position.set(MARCO.x, 0.15, MARCO.z);
      const ml = label("MARCO", "#ffffff", 2.6); ml.position.set(MARCO.x, 2.6, MARCO.z); scene.add(ml);
      const VINCE = { x: cc(3) + 2, z: cc(2) + 2 };   // au milieu du parc de l'est
      const vc = makeChar({ shirt: 0xb5443a, pants: 0x2a2f45, skin: 0xe0ac69, hair: 0x2a1a10, hairStyle: "short", shoes: 0x222222 }); registerCharacter(vc.g, "construction-worker", 1); vc.g.position.set(VINCE.x, 0.15, VINCE.z); vc.g.rotation.y = Math.PI;
      const bkl = label("BANQUE", "#ffd24a", 3.4); bkl.position.set(cc(3), 6, cc(3) - 10.4); scene.add(bkl);
      const vl = label("VINCE", "#ffffff", 2.6); vl.position.set(VINCE.x, 2.6, VINCE.z); scene.add(vl);
      const P = { x: 1, z: 1, ry: Math.PI / 4, vx: 0, vz: 0, ph: 0 };

      // marqueur d'objectif : faisceau + anneau au sol
      const mk = new THREE.Group();
      const beamM = new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 18, 20, 1, true), beamM); beam.position.y = 9; mk.add(beam);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.7, 32), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.2; mk.add(ring); scene.add(mk);

      // ================= mode histoire : chapitre 1, une seule quête =================
      const BK = { i: 3, j: 3 };
      const POS = { bk: { x: cc(BK.i), z: cc(BK.j) - 10.4 }, vince: { x: VINCE.x, z: VINCE.z }, marco: { x: MARCO.x, z: MARCO.z }, wh: { x: cc(WH.i), z: cc(WH.j) + 10.4 }, tw: { x: cc(TW.i) + 10.4, z: cc(TW.j) }, hosp: { x: cc(0), z: cc(2) + 10.4 }, pd: { x: cc(2), z: cc(1) + 10.4 } };
      const SKEY = "moda.sta2.story." + ((me && me.uid) || "x");
      const MAXSTEP = 42, MSGIDS = ["m1", "m2", "m3", "m4", "m5", "m6", "m7", "m8", "m9", "m10"];
      const normStory = v => {
        const msgs = (Array.isArray(v.msgs) ? v.msgs : Object.values(v.msgs || {})).filter(m => m && MSGIDS.includes(m.id)).map(m => ({ id: m.id, read: !!m.read }));
        let step = Math.max(0, Math.min(MAXSTEP, +v.step | 0));
        if (step === 10 && msgs.some(m => m.id === "m3" && m.read)) step = 11;
        if (step === 24) step = 23; if (step === 36) step = 35;   // poursuite / livraison interrompues : on reprend au début de l'étape   // anciennes sauvegardes : le message de Marco est déjà lu
        return { step, money: +v.money || 0, phone: !!v.phone || step >= 5, msgs };
      };
      let story = { step: 0, money: 0, phone: false, msgs: [] }, saved = null;
      try { const v = JSON.parse(localStorage.getItem(SKEY) || "null"); if (v && typeof v.step === "number") { saved = v; story = normStory(v); } } catch { }
      let extra = saved ? { own: saved.own, ammo: saved.ammo, px: saved.px, pz: saved.pz } : null;
      const restorePos = e => { if (e && Number.isFinite(+e.px) && Number.isFinite(+e.pz) && ((Math.abs(+e.px) < ISL + 6 && Math.abs(+e.pz) < ISL + 6) || onExt(+e.px, +e.pz, 0))) { P.x = +e.px; P.z = +e.pz; } };
      restorePos(extra);
      const kept = env.kept ? env.kept() : null, keptPos = () => { if (kept) { P.x = kept.x; P.z = kept.z; P.ry = kept.ry; } };
      keptPos(); if (env.keep) env.keep(() => ({ x: P.x, z: P.z, ry: P.ry }));
      // ================= SAISON 2 « LES CENDRES » : état de la progression (le décor, les cinématiques et les missions sont plus bas) =================
      const ARC_UNLOCK = 42;   // étape de la saison 1 à atteindre pour voir apparaître Kessler (42 = saison 1 terminée ; mets 0 pour tester tout de suite)
      const ARC_N = 5, ARC_T = ["🧥 L'homme au manteau gris", "🚗 Le chauffeur", "🚓 Le convoi", "🩺 Le docteur", "🔥 Cendres"];
      const KES = { x: -54, z: 22 };   // point de rendez-vous de Kessler (ouest de la ville)
      const arcDec = n => ({ n: Math.max(0, Math.min(ARC_N, Math.floor(n / 100))), ph: Math.max(0, n % 100) });
      let arc = saved && Number.isFinite(+saved.arcv) ? arcDec(+saved.arcv) : { n: 0, ph: 0 };   // n = chapitre, ph = étape (0 = on attend Kessler)
      const arcEnc = () => arc.n * 100 + arc.ph;
      const arcOn = () => arc.ph > 0 && arc.n < ARC_N;   // une mission de Kessler est en cours
      const arcRT = { obj: "", tgt: null, hub: null, cam: null, tick: null };   // branché plus bas
      const getExtra = () => { try { return { own: own.slice(), ammo: ammo.slice() }; } catch { return extra ? { own: extra.own, ammo: extra.ammo } : {}; } };
      const payload = () => { const e = getExtra(); return { step: story.step, money: story.money, phone: story.phone, msgs: story.msgs.map(m => ({ id: m.id, read: !!m.read })), arcv: arcEnc(), own: e.own || null, ammo: e.ammo || null, px: Math.round((inside ? inside.out.x : P.x) * 10) / 10, pz: Math.round((inside ? inside.out.z : P.z) * 10) / 10, t: Date.now() }; };
      const uid = me && me.uid;
      let dbT = 0;
      const saveDb = () => {
        clearTimeout(dbT);
        if (!uid || !env.set || !env.R) return Promise.resolve();
        return Promise.resolve(env.set(env.R("users/" + uid + "/sta2story"), payload())).catch(e => { console.warn("[STA II] sauvegarde en ligne refusée (règles Firebase ?)", e); });
      };
      const saveNow = () => { try { localStorage.setItem(SKEY, JSON.stringify(payload())); } catch { } return saveDb(); };
      const saveStory = () => { try { localStorage.setItem(SKEY, JSON.stringify(payload())); } catch { } clearTimeout(dbT); dbT = setTimeout(saveDb, 1500); };
      saver = saveNow;
      { const id = setInterval(() => { if (!stop && modelsReady) saveStory(); }, 20000); offList.push(() => clearInterval(id)); }
      on(window, "pagehide", () => { saveNow(); });
      on(document, "visibilitychange", () => { if (document.hidden) saveNow(); });
      offList.push(() => { saveNow(); });
      // la progression est aussi stockée sur le compte : on reprend au bon endroit même depuis un autre appareil
      if (uid && env.get && env.R) {
        const better = (a, b) => a.step > b.step || (a.step === b.step && (+a.t || 0) > (+b.t || 0));
        progressLoaded = Promise.race([env.get(env.R("users/" + uid + "/sta2story")).then(n => (n && n.val && n.val()) ? n : env.get(env.R("users/" + uid + "/sta2"))), new Promise((_, ko) => setTimeout(ko, 6000))]).then(snap => {
          const v = snap && snap.val && snap.val();
          if (stop || !v || typeof v.step !== "number") return;
          if (+v.arcv > arcEnc()) { arc = arcDec(+v.arcv); hud(); }
          if (better(v, { step: story.step, t: saved ? +saved.t || 0 : 0 })) { story = normStory(v); extra = { own: v.own, ammo: v.ammo, px: v.px, pz: v.pz }; restorePos(extra); keptPos(); applyExtra(); hud(); resumeMsgs(); }
        }).catch(() => { });
      }
      const chTitle = () => (arcOn() || (arcRT.hub && arcRT.hub())) ? ARC_T[arc.n] : story.step <= 3 ? "📦 Livraison urgente" : story.step <= 6 ? "📞 Premier contact" : story.step <= 10 ? "🏦 Le casse" : story.step <= 14 ? "🚗 Voiture de collection" : story.step <= 18 ? "🏥 Le témoin" : story.step <= 22 ? "🗂️ Dossier brûlant" : story.step <= 26 ? "🏃 Le coureur" : story.step <= 30 ? "💼 Les mallettes" : story.step <= 34 ? "🏁 Contre la montre" : story.step <= 38 ? "📦 Colis fragile" : "🏛️ Le coup final";
      const ENDMSG = { 10: ["m3", "Marco"], 14: ["m4", "Vince"], 18: ["m5", "Marco"], 22: ["m6", "Marco"], 26: ["m7", "Vince"], 30: ["m8", "Marco"], 34: ["m9", "Vince"], 38: ["m10", "Marco"] };
      let job = null;   // livraison express (petit boulot libre)
      let side = null;  // quête secondaire en cours
      let runT = 0, caseGot = 0, race = null, cargo = null, RN = null; const cases = [];   // chapitres 7 à 10 : coureur, mallettes, course, colis fragile
      const CPS = [[28, 0], [56, -28], [28, -56], [-28, -56], [-56, 0], [-28, 28], [28, 28], [5, 5]];   // points de passage de la course (intersections)
      const RACE_T = 75, CARGO_T = 110, RUN_T = 80;
      let inside = null, busy = false;   // intérieur de bâtiment où l'on se trouve ; fondu enchaîné en cours
      const objective = () => {
        if (inside) return inside.taken ? "Sors du bâtiment" : inside.obj;
        if (arcOn()) return arcRT.obj;
        if (arcRT.hub && arcRT.hub()) return "Parle à Kessler, à l'ouest de la ville (K sur la carte)";
        if (side) return side.q.pts[side.i].o;
        if (job) return "Livraison express : colis à la Tour Mercier";
        const s = story.step;
        if (s === 4) return !story.phone ? "Parle à Marco" : story.msgs.length ? "Lis le message de Marco sur ton téléphone (T)" : "Ton téléphone va sonner…";
        if (s === 6) return story.msgs.some(m => m.id === "m2") ? "Lis le message de Vince sur ton téléphone (T)" : "Ton téléphone va sonner…";
        const OB2 = { 23: "Trouve le coureur (flèche jaune)", 25: "Rapporte le sac à Marco", 28: "Sème la police (0 étoile)", 29: "Rapporte les mallettes à Vince, au parc", 31: "Parle à Marco", 33: "Retourne voir Marco", 35: "Va chercher le colis fragile à l'entrepôt", 37: "Retrouve Vince au parc de l'est", 39: "Force le coffre de la Tour Mercier", 40: "Sème la police (0 étoile)", 41: "Retrouve Marco", 42: "Saison terminée ✔" };
        if (s === 24) return "Rattrape le coureur ! ⏱️ " + Math.max(0, Math.ceil(runT)) + " s";
        if (s === 27) return "Récupère les mallettes (" + caseGot + "/3)";
        if (s === 32) return race && race.run ? "Course : point " + (race.i + 1) + "/" + CPS.length + " · ⏱️ " + Math.max(0, Math.ceil(race.t)) + " s" : "Prends une voiture pour lancer la course !";
        if (s === 36) return "Colis fragile : voiture, Tour Mercier · ⏱️ " + (cargo ? Math.max(0, Math.ceil(cargo.t)) : 0) + " s";
        if (OB2[s] !== undefined && !ENDMSG[s]) return OB2[s];
        const e = ENDMSG[s]; if (e) return story.msgs.some(m => m.id === e[0]) ? "Lis le message de " + e[1] + " sur ton téléphone (T)" : "Ton téléphone va sonner…";
        if (s === 13) return drv === cars[0] ? "Livre la voiture rouge à l'entrepôt" : "Remonte dans la voiture rouge";
        return ["Parle à Marco", "Récupère le colis à l'entrepôt", "Livre le colis à la Tour Mercier", "Retourne voir Marco", "", "Retrouve Vince au parc de l'est", "", "Vole la sacoche à la banque", "Sème la police (0 étoile)", "Rapporte la sacoche à Vince, au parc", "",
          "Parle à Marco", "Vole la voiture rouge", "", "", "Va voir le témoin à l'hôpital", "Sème la police (0 étoile)", "Retrouve Vince au parc de l'est", "", "Vole le dossier au commissariat", "Sème la police (0 étoile)", "Rapporte le dossier à Marco", "Saison terminée ✔"][s];
      };
      const setT = (el, t) => { if (el.textContent !== t) el.textContent = t; };
      let lastMoney = null, lastDots = "";
      const CHS = [[0, 3], [4, 6], [7, 10], [11, 14], [15, 18], [19, 22], [23, 26], [27, 30], [31, 34], [35, 38], [39, 42]], CEND = [99, 99, 10, 14, 18, 22, 26, 30, 34, 38, 42];
      const hud = () => {
        setT(q("s2qt"), chTitle()); setT(q("s2qo"), objective());
        setT(q("s2qd"), story.step === 42 && arc.n >= ARC_N ? "Fin de la saison 2 · passe sur l'île Aurore" : "");
        setT(q("s2mon"), "$" + story.money.toLocaleString("fr-FR"));
        { const mon = q("s2mon"), qdE = q("s2qd"); qdE.className = "";
          if (lastMoney !== null && story.money !== lastMoney) {
            const d = story.money - lastMoney;
            mon.classList.remove("up", "dn"); void mon.offsetWidth; mon.classList.add(d > 0 ? "up" : "dn");
            const pp = document.createElement("div"); pp.className = "s2pop" + (d < 0 ? " neg" : ""); pp.textContent = (d > 0 ? "+" : "−") + Math.abs(d).toLocaleString("fr-FR") + " $"; ui.appendChild(pp); setTimeout(() => pp.remove(), 1700);
          }
          lastMoney = story.money;
          const fini = story.step === 42 && arc.n >= ARC_N && !side && !job && !inside;
          q("s2qp").style.display = fini ? "none" : "";
          if (fini) { setT(q("s2qt"), "🔥 Les Cendres"); setT(q("s2qo"), "Saisons 1 et 2 terminées ✔"); setT(q("s2qd"), "À suivre…"); }
          const c = Math.max(0, CHS.findIndex(r => story.step <= r[1])), a = CHS[c][0], n = CHS[c][1] - a + 1, cur = story.step - a;
          let dots = ""; for (let i = 0; i < n; i++) dots += '<i class="' + (story.step >= CEND[c] || i < cur ? "d" : i === cur ? "c" : "") + '"></i>';
          if (dots !== lastDots) { lastDots = dots; q("s2qp").innerHTML = dots; } } pack.visible = story.step === 2 || story.step === 8 || story.step === 9 || story.step === 20 || story.step === 21 || story.step === 25 || story.step === 36 || !!(inside && inside.carry);
        const u = story.msgs.filter(m => !m.read).length;
        phb.style.display = story.phone ? "block" : "none"; setT(phBadge, u ? String(u) : ""); phb.classList.toggle("ring", u > 0 && !phOpen);
        vc.g.visible = vl.visible = story.step >= 5; saveStory();
      };
      const ban = q("s2ban");
      const banner = (a, b) => { ban.firstChild.textContent = a; ban.lastChild.textContent = b; ban.classList.remove("on"); void ban.offsetWidth; ban.classList.add("on"); };
      let dlg = null; const dEl = q("s2dlg"), dN = dEl.querySelector("b"), dP = dEl.querySelector("p"), dS = dEl.querySelector("small");
      const showLine = () => { const l = dlg.lines[dlg.i]; dN.style.display = l[0] ? "" : "none"; setT(dN, l[0]); setT(dP, l[1]); dP.className = l[0] ? "" : "nar"; setT(dS, dlg.i < dlg.lines.length - 1 ? "▶" : "✔"); };
      const say = (lines, done) => { dlg = { lines, i: 0, done }; showLine(); dEl.style.display = "block"; ui.classList.add("dlgOn"); };
      const next = () => {
        if (!dlg) return;
        if (++dlg.i < dlg.lines.length) return showLine();
        const d = dlg.done; dlg = null; dEl.style.display = "none"; ui.classList.remove("dlgOn"); if (d) d();
      };
      const go = s => { story.step = s; saveStory(); hud(); };
      const givePhone = () => s1say([["Marco", "Tiens, prends ça. Un téléphone neuf : mon numéro est déjà dedans."],
        ["", "Marco te tend un téléphone."],
        ["Marco", "Je t'écrirai quand j'aurai du boulot. Appuie sur T (ou sur l'icône 📱) pour l'ouvrir. Ne le perds pas."]],
        () => { story.phone = true; go(4); banner("📱 Téléphone obtenu", coarse ? "Touche l'icône 📱" : "Appuie sur T"); schedule("m1"); });
      const ACT = {
        marco() {
          const s = story.step;
          if (s === 0) s1say([["Marco", "Eh, toi ! Tu tombes bien. J'ai un petit service à te demander."],
            ["Marco", "Un colis m'attend à l'entrepôt, tout au bout de la ville. Je ne peux pas aller le chercher moi-même : on me surveille."],
            ["Marco", "Apporte-le ensuite à la Tour Mercier. Pas de questions, pas de détour."],
            ["Marco", "Je te donne 500 $ à ton retour. Allez, file ! Suis la flèche pour trouver ton chemin."]], () => go(1));
          else if (s === 1) s1say([["Marco", "Le colis t'attend à l'entrepôt. Suis la flèche et ne traîne pas !"]]);
          else if (s === 2) s1say([["Marco", "Tu l'as ? Parfait. Maintenant, direction la Tour Mercier, vite !"]]);
          else if (s === 3) s1say([["Marco", "Alors, tout s'est bien passé ? Je savais que je pouvais compter sur toi."],
            ["Marco", "Voilà tes 500 $. Tu les as bien mérités."],
            ["Marco", "Attends, avant que tu partes… j'ai quelque chose pour toi."]],
            () => { story.money += 500; go(4); banner("🏁 Chapitre 1 terminé", "+500 $"); givePhone(); });
          else if (!story.phone) givePhone();
          else if (s === 4) s1say([["Marco", "Regarde ton téléphone : je viens de t'écrire."]]);
          else if (s === 5) s1say([["Marco", "Vince t'attend au parc de l'est. Suis la flèche, il n'aime pas attendre."]]);
          else if (s === 11) s1say([["Marco", "Te voilà. Ce que tu as fait à la banque a fait du bruit… et attiré des clients."],
            ["Marco", "Un collectionneur veut une voiture précise : la rouge, garée près de la rue de l'ouest. Il paie très cher."],
            ["Marco", "Vole-la et conduis-la jusqu'à l'entrepôt. Si la police te voit, ne t'arrête pas."],
            ["Marco", "Elle est sur ta carte. Fais vite, et ne l'abîme pas trop !"]], () => go(12));
          else if (s === 12 || s === 13) s1say([["Marco", "La voiture rouge, à l'entrepôt. Qu'est-ce que tu attends ?"]]);
          else if (s === 21) s1say([["Marco", "Tu as le dossier ? Donne !"], ["", "Marco feuillette les pages, un sourire aux lèvres, puis les glisse dans un briquet… et les brûle."],
            ["Marco", "Plus aucune preuve contre nous. Voilà ta part : 5 000 $. Tu as été parfait."],
            ["Marco", "On a fait du chemin, toi et moi. Reste dans le coin : la suite sera encore plus grosse."]],
            () => { story.money += 5000; go(22); banner("🏁 Chapitre 6 terminé", "+5 000 $"); schedule("m6"); });
          else if (s === 22 || s === 26 || s === 30 || s === 34 || s === 38) s1say([["Marco", "Regarde ton téléphone : je t'écris dès que j'ai du nouveau."]]);
          else if (s === 23 || s === 24) s1say([["Marco", "Le coureur ! Il a ma sacoche. Suis la flèche et ne le laisse pas filer."]]);
          else if (s === 25) s1say([["Marco", "Ma sacoche ! Et le voleur ne sera plus un problème."], ["Marco", "Voilà 3 000 $. Vince a sûrement du travail pour toi."]],
            () => { story.money += 3000; go(26); banner("🏁 Chapitre 7 terminé", "+3 000 $"); schedule("m7"); });
          else if (s === 27 || s === 28 || s === 29) s1say([["Marco", "Vince t'a écrit : c'est lui qui s'occupe des mallettes."]]);
          else if (s === 31) s1say([["Marco", "Un client veut voir si tu conduis aussi bien que tu cours. Une course contre la montre."],
            ["Marco", "Prends n'importe quelle voiture : le chrono démarre dès que tu es au volant. 8 points de passage, 75 secondes."],
            ["Marco", "Suis la flèche jaune. Si le temps est écoulé, reviens me voir et on recommence."]], () => { race = null; go(32); banner("🏁 COURSE", "Prends une voiture !"); });
          else if (s === 32) s1say([["Marco", "Qu'est-ce que tu attends ? Prends une voiture et suis la flèche !"]]);
          else if (s === 33) s1say([["Marco", "Pas mal du tout ! Mon client est impressionné."], ["Marco", "Voilà 4 000 $. Vince t'écrira pour la suite."]],
            () => { story.money += 4000; go(34); banner("🏁 Chapitre 9 terminé", "+4 000 $"); schedule("m9"); });
          else if (s === 35 || s === 36 || s === 37) s1say([["Marco", "Vince s'occupe du colis fragile. Va le voir."]]);
          else if (s === 39 || s === 40) s1say([["Marco", "La Tour Mercier, le coffre derrière la réception. Fais vite et sème les flics."]]);
          else if (s === 41) s1say([["Marco", "Tu as réussi… Mercier ne s'en remettra pas."], ["Marco", "Tout ce qu'il y avait dans le coffre est à nous. Ta part : 10 000 $."],
            ["Marco", "Tu es devenu quelqu'un d'important dans cette ville. Je ne l'oublierai pas."]], () => { story.money += 10000; go(42); banner("🏁 Chapitre 11 terminé", "+10 000 $"); s1finale(); });
          else if (s === 42) s1say([["Marco", "La saison est finie… mais ne pars pas trop loin. Il y aura une suite."]]);
          else s1say([["Marco", "Reviens me voir plus tard, je prépare la suite…"]]);
        },
        bk() {
          s1say([["", "Tu te glisses par la porte de service. Le coffre est entrouvert, la sacoche est là."], ["", "Tu l'attrapes… et l'alarme se déclenche ! Les flics arrivent : sème-les !"]],
            () => { heat = Math.max(heat, 3); go(8); banner("ALARME", "Sème la police"); });
        },
        vince() {
          if (story.step === 9) return s1say([["Vince", "Tu l'as ! Et tu as semé les flics ? Impressionnant."], ["Vince", "Voilà tes 1 500 $, tu les as largement mérités."], ["Vince", "Marco avait raison sur toi. Je te recontacte bientôt."]],
            () => { story.money += 1500; go(10); banner("🏁 Chapitre 3 terminé", "+1 500 $"); schedule("m3"); });
          if (story.step === 17) return s1say([["Vince", "Alors ? Le témoin ?"], ["", "Tu lui racontes la scène. Vince hoche la tête, rassuré."],
            ["Vince", "Parfait, il ne dira rien. Voilà 2 500 $. Marco aura sûrement besoin de toi pour la suite."]],
            () => { story.money += 2500; go(18); banner("🏁 Chapitre 5 terminé", "+2 500 $"); schedule("m5"); });
          if (story.step === 29) return s1say([["Vince", "Les trois mallettes ! Et la police ne t'a pas suivi ?"], ["Vince", "Parfait. Voilà 3 500 $ pour ton travail."]],
            () => { story.money += 3500; go(30); banner("🏁 Chapitre 8 terminé", "+3 500 $"); schedule("m8"); });
          if (story.step === 37) return s1say([["Vince", "Le colis est arrivé intact ? Tu ne t'es pas fait remarquer ?"], ["Vince", "Excellent. Voilà 4 500 $. Marco aura un dernier coup à te proposer."]],
            () => { story.money += 4500; go(38); banner("🏁 Chapitre 10 terminé", "+4 500 $"); schedule("m10"); });
          if (story.step === 27 || story.step === 28) return s1say([["Vince", "Les mallettes d'abord ! Trois, planquées dans la ville."]]);
          if (story.step === 35 || story.step === 36) return s1say([["Vince", "Le colis fragile, à l'entrepôt. Ne l'abîme pas !"]]);
          if (story.step === 15 || story.step === 16) return s1say([["Vince", "Le témoin d'abord ! Il est à l'hôpital, suis la flèche."]]);
          if (story.step !== 5) return s1say([["Vince", story.step === 8 ? "Qu'est-ce que tu fais là ? Sème les flics d'abord !" : "Pas encore de boulot pour toi. Je t'écris dès que ça bouge."]]);
          s1say([["Vince", "Toi, tu dois être le nouveau. Marco m'a parlé de toi."],
            ["Vince", "Je n'ai rien sous la main pour l'instant, mais ça ne va pas tarder. Prends ça pour le dérangement."],
            ["Vince", "Je t'ai ajouté à mon répertoire, et toi au tien. Garde ton téléphone chargé."]],
            () => { story.money += 300; go(6); banner("🏁 Chapitre 2 terminé", "+300 $"); schedule("m2"); });
        },
        hosp() {
          s1say([["", "Tu entres dans la chambre. Le témoin du braquage est là, un bandage sur le bras."], ["Témoin", "Qui… qui êtes-vous ? Je n'ai rien vu, je vous le jure !"],
            ["", "Tu te penches vers lui. Il pâlit et promet de tout oublier. Mais une infirmière a tout vu et appelle la police !"]],
            () => { heat = Math.max(heat, 3); go(16); banner("ALARME", "Sème la police"); });
        },
        pd() {
          s1say([["", "Tu te faufiles dans le commissariat par la porte de derrière. La salle des preuves est au bout du couloir."], ["", "Tu attrapes le dossier marqué « Banque » et… l'alarme générale retentit !"]],
            () => { heat = Math.max(heat, 4); go(20); banner("ALERTE GÉNÉRALE", "Sème la police"); });
        },
        car() { if (nearCar >= 0) enterCar(cars[nearCar]); },
        wh() { s1say([["", "Tu entres dans l'entrepôt et attrapes le colis posé sur l'établi. Il est plus lourd que prévu…"], ["", "Direction la Tour Mercier !"]], () => go(2)); },
        tw() { s1say([["Réceptionniste", "Un colis pour la Tour Mercier ? Donnez, je préviens monsieur Mercier tout de suite."], ["", "Tu poses le colis sur le comptoir. Retourne voir Marco pour ta récompense."]], () => go(3)); }
      };
      const storyTgt = () => {
        if (inside) return inside.taken ? inside.exitPos : inside.tpos;
        if (arcOn()) return arcRT.tgt ? arcRT.tgt() : null;
        const s = story.step;
        if (s === 1) return POS.wh; if (s === 2) return POS.tw; if (s === 5 || s === 9 || s === 17) return POS.vince; if (s === 7) return POS.bk;
        if (s === 23 || s === 24) return RN && !RN.off ? { x: RN.x, z: RN.z } : null;
        if (s === 25 || s === 31 || s === 33 || s === 41) return POS.marco;
        if (s === 29 || s === 37) return POS.vince;
        if (s === 27) { let b = null, bd = 1e9; for (const c of cases) if (!c.got) { const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < bd) { bd = d; b = c; } } return b ? { x: b.x, z: b.z } : null; }
        if (s === 32) return race && race.i < CPS.length ? { x: CPS[race.i][0], z: CPS[race.i][1] } : { x: CPS[0][0], z: CPS[0][1] };
        if (s === 35) return POS.wh; if (s === 36 || s === 39) return POS.tw;
        if (s === 12) return { x: cars[0].x, z: cars[0].z };
        if (s === 13) return drv === cars[0] ? POS.wh : { x: cars[0].x, z: cars[0].z };
        if (s === 15) return POS.hosp; if (s === 19) return POS.pd;
        if (s === 0 || s === 3 || s === 11 || s === 21 || (s === 4 && !story.phone)) return POS.marco;
        return null;
      };
      let near = null, nearKey = null; const actB = q("s2act");
      const doAct = () => { if (deadT > 0 || busy) return; if (dlg) return next(); if (disg.on) return note("Enlève ton costume de caillou d'abord (R ou appli Caillou du 📱)"); if (drv) return exitCar(); if (near) ACT[near](); };
      // Les boutons réagissent dès le toucher (pointerdown) et non au « click » : un click est perdu dès qu'un 2e doigt est posé
      // (joystick, tir) ou que le bouton disparaît / change entre le toucher et le relâchement.
      const tap = (el, fn) => { on(el, "pointerdown", e => { e.preventDefault(); e.stopPropagation(); fn(e); }); on(el, "click", e => e.preventDefault()); };
      tap(actB, () => doAct());
      tap(dEl, () => next());
      tap(q("s2jump"), () => { jumpHeld = true; startJump(); });
      for (const ev of ["pointerup", "pointercancel", "pointerleave"]) on(q("s2jump"), ev, () => { jumpHeld = false; });
      // ================= téléphone : donné par Marco à la fin du chapitre 1, puis chapitre 2 =================
      const phb = q("s2phb"), phEl = q("s2ph"), phBody = q("phbody"), phTime = q("phtime"), phBadge = phb.querySelector("i");
      const MSGS = {
        m1: { from: "Marco", t: "C'est Marco. Beau boulot pour la livraison. J'ai un autre contact pour toi : Vince. Il t'attend au parc de l'est, au milieu des allées. Ne le fais pas attendre." },
        m2: { from: "Vince", t: "C'est Vince. J'ai du boulot, et du gros : le gardien de la banque oublie toujours la porte de service. Va prendre la sacoche, sème les flics et ramène-la-moi au parc. 1 500 $ pour toi." },
        m3: { from: "Marco", t: "J'ai entendu parler de ton coup à la banque. Tu m'impressionnes. Passe me voir : j'ai un vrai boulot pour toi, et il roule." },
        m4: { from: "Vince", t: "C'est Vince. Marco m'a dit pour la voiture, joli travail. Autre problème : un témoin du braquage est à l'hôpital. Va le voir et fais-lui comprendre de se taire. Je te paie 2 500 $." },
        m6: { from: "Marco", t: "Un coureur m'a volé une sacoche pleine de billets et se balade en ville. Retrouve-le, rattrape-le, et rapporte-moi mon sac. Il court vite : sprinte (Maj) et ne le lâche pas. 3 000 $ à la clé." },
        m7: { from: "Vince", t: "C'est Vince. Trois mallettes de la banque sont planquées dans la ville. Récupère-les, la police risque de s'en mêler. Ramène-les-moi au parc : 3 500 $." },
        m8: { from: "Marco", t: "J'ai un client qui veut tester ton pilotage. Une course contre la montre, 4 000 $ si tu passes tous les points à temps. Viens me voir." },
        m9: { from: "Vince", t: "Un colis fragile attend à l'entrepôt. Livre-le à la Tour Mercier en voiture, sans abîmer le véhicule, et reviens me voir. 4 500 $." },
        m10: { from: "Marco", t: "Dernière affaire : le coffre de la Tour Mercier. Force-le, sème la police et reviens me voir. 10 000 $. Ce sera notre plus gros coup." },
        m5: { from: "Marco", t: "Vince m'a dit pour l'hôpital. Dernière chose : la police garde un dossier sur nous au commissariat. Va le récupérer, sème-les et ramène-le moi. 5 000 $ à la clé." }
      };
      const CALLS = {
        marco: ["« Je n'ai pas le temps de causer. Regarde tes messages. »", "« Pas au téléphone, c'est trop risqué. Je t'écris. »"],
        vince: ["« Pas encore de boulot, patience. Je t'écris quand ça bouge. »", "« Tu me rappelles plus tard, je suis occupé. »"]
      };
      const unread = () => story.msgs.filter(m => !m.read).length;
      let phOpen = false, phView = "home", phCall = "";
      const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
      const parisT = () => new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
      const phScale = () => { const h = box.clientHeight || 400, w = box.clientWidth || 600; phEl.style.transform = "scale(" + Math.max(0.45, Math.min(1, (h - 20) / 480, (w - 20) / 250)).toFixed(3) + ")"; };
      const phRender = () => {
        const t = parisT(); setT(phTime, t);
        let h = "";
        if (phView === "home") {
          const dt = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" }), u = unread();
          h = '<div class="phclk">' + t + '<small>' + dt + '</small></div><div class="phapps">' +
            '<button class="phapp" data-ph="msgs"><span style="background:linear-gradient(160deg,#4cd964,#1f9d3a)">💬</span>Messages' + (u ? '<i>' + u + '</i>' : '') + '</button>' +
            '<button class="phapp" data-ph="contacts"><span style="background:linear-gradient(160deg,#6aa8ff,#2447a8)">👤</span>Contacts</button>' +
            '<button class="phapp" data-ph="missions"><span style="background:linear-gradient(160deg,#ffd24a,#d98a00)">📍</span>Mission</button>' +
            (hasRock() ? '<button class="phapp" data-ph="rock"><span style="background:linear-gradient(160deg,#b9bcc2,#585c64)' + (disg.on ? ';box-shadow:0 0 0 3px #ffd24a,0 4px 12px #0005' : '') + '">🪨</span>' + (disg.on ? 'Retirer' : 'Caillou') + '</button>' : '') + '</div>';
        } else if (phView === "msgs") {
          h = '<div class="pht"><button data-ph="home">‹</button>Messages</div>';
          const list = story.msgs.slice().reverse();
          h += list.length ? list.map(m => '<div class="phmsg' + (m.fresh ? ' new' : '') + '"><b>' + MSGS[m.id].from + '</b>' + esc(MSGS[m.id].t) + '</div>').join("") : '<div class="phmsg">Aucun message pour l\'instant.</div>';
        } else if (phView === "contacts") {
          h = '<div class="pht"><button data-ph="home">‹</button>Contacts</div>';
          const cs = [["marco", "Marco", "Livraisons"]]; if (story.step >= 5) cs.push(["vince", "Vince", "Contact du parc"]);
          h += cs.map(c => '<div class="phct"><div><b>' + c[1] + '</b><br><small>' + c[2] + '</small></div><button data-ph="call:' + c[0] + '">Appeler</button></div>').join("");
          if (phCall) h += '<div class="phmsg">' + esc(phCall) + '</div>';
        } else {
          h = '<div class="pht"><button data-ph="home">‹</button>Mission</div><div class="phmsg"><b>' + esc(chTitle()) + '</b>' + esc(objective()) + '</div>';
          if (story.step >= 42) h += '<div class="phmsg">La suite arrive bientôt…</div>';
        }
        phBody.innerHTML = h;
      };
      const phShow = v => {
        if (!story.phone) v = false;
        phOpen = v; phEl.style.display = v ? "block" : "none"; phb.classList.remove("ring");
        if (v) { phView = "home"; phCall = ""; phScale(); phRender(); }
        hud();
      };
      const togglePhone = () => { if (dlg || deadT > 0 || !story.phone) return; phShow(!phOpen); };
      const pushMsg = id => {
        if (stop || story.msgs.some(m => m.id === id)) return;
        story.msgs.push({ id, read: false, fresh: true }); hud();
        if (navigator.vibrate) { try { navigator.vibrate([120, 60, 120]); } catch { } }
        const nt = q("s2notif"); nt.textContent = "📱 Nouveau message · " + MSGS[id].from; nt.classList.remove("on"); void nt.offsetWidth; nt.classList.add("on");
        if (phOpen) phRender();
      };
      const openMsgs = () => {
        phView = "msgs"; phRender();
        const hadM1 = story.msgs.some(m => m.id === "m1" && !m.read), hadM2 = story.msgs.some(m => m.id === "m2" && !m.read), hadM3 = story.msgs.some(m => m.id === "m3" && !m.read), hadM4 = story.msgs.some(m => m.id === "m4" && !m.read), hadM5 = story.msgs.some(m => m.id === "m5" && !m.read);
        const newly = story.msgs.filter(m => !m.read).map(m => m.id);
        story.msgs.forEach(m => { m.read = true; setTimeout(() => { m.fresh = false; }, 4000); });
        saveStory(); hud();
        if (hadM1 && story.step === 4) { go(5); banner("CHAPITRE 2", "Premier contact"); s1open(5); }
        if (hadM2 && story.step === 6) { go(7); banner("CHAPITRE 3", "Le casse"); s1open(7); }
        if (hadM3 && story.step === 10) { go(11); banner("CHAPITRE 4", "Voiture de collection"); s1open(11); }
        if (hadM4 && story.step === 14) { go(15); banner("CHAPITRE 5", "Le témoin"); s1open(15); }
        if (hadM5 && story.step === 18) { go(19); banner("CHAPITRE 6", "Dossier brûlant"); s1open(19); }
        for (const [id, from, to, a, b] of [["m6", 22, 23, "CHAPITRE 7", "Le coureur"], ["m7", 26, 27, "CHAPITRE 8", "Les mallettes"], ["m8", 30, 31, "CHAPITRE 9", "Contre la montre"], ["m9", 34, 35, "CHAPITRE 10", "Colis fragile"], ["m10", 38, 39, "CHAPITRE 11", "Le coup final"]])
          if (newly.includes(id) && story.step === from) { go(to); banner(a, b); s1open(to); }
      };
      tap(phEl, e => {
        const b = e.target.closest("[data-ph]"); if (!b) return;
        const a = b.dataset.ph;
        if (a === "close") return phShow(false);
        if (a === "msgs") return openMsgs();
        if (a === "rock") { phShow(false); return toggleDisguise(); }   // appli Caillou : on ferme le téléphone puis on enfile / retire le costume
        if (a.indexOf("call:") === 0) { const l = CALLS[a.slice(5)]; phCall = (a.slice(5) === "marco" ? "Marco" : "Vince") + " : " + l[Math.floor(Math.random() * l.length)]; return phRender(); }
        phView = a; phCall = ""; phRender();
      });
      tap(phb, () => togglePhone());
      on(window, "resize", phScale);
      { const id = setInterval(() => { if (phOpen && phView === "home") phRender(); }, 5000); offList.push(() => clearInterval(id)); }
      // si le joueur a quitté avant l'arrivée d'un message, il arrive à la reconnexion
      // délai entre deux missions : le message suivant arrive après MSG_WAIT, même si l'on quitte et revient
      const MSG_WAIT = 90000;   // en millisecondes : augmente pour attendre plus
      const DKEY = SKEY + ".due";
      let dueT = 0; offList.push(() => clearTimeout(dueT));
      const schedule = id => {
        if (story.msgs.some(m => m.id === id)) return;
        let d = null; try { d = JSON.parse(localStorage.getItem(DKEY) || "null"); } catch { }
        if (!d || d.id !== id) { d = { id, at: Date.now() + MSG_WAIT }; try { localStorage.setItem(DKEY, JSON.stringify(d)); } catch { } }
        clearTimeout(dueT);
        dueT = setTimeout(() => pushMsg(id), Math.max(4000, Math.min(MSG_WAIT, d.at - Date.now())));
      };
      const resumeMsgs = () => {
      if (story.phone && story.step === 4 && !story.msgs.some(m => m.id === "m1")) schedule("m1");
      if (story.step === 6 && !story.msgs.some(m => m.id === "m2")) schedule("m2");
      if (story.step === 6 && story.msgs.some(m => m.id === "m2" && m.read)) story.step = 7;   // ancienne sauvegarde : message déjà lu
      if (story.step === 10 && !story.msgs.some(m => m.id === "m3")) schedule("m3");
      if (story.step === 14 && !story.msgs.some(m => m.id === "m4")) schedule("m4");
      if (story.step === 18 && !story.msgs.some(m => m.id === "m5")) schedule("m5");
      for (const k in ENDMSG) if (+k >= 22 && story.step === +k && !story.msgs.some(m => m.id === ENDMSG[k][0])) schedule(ENDMSG[k][0]);

      };
      resumeMsgs();

      if (story.step === 0) setTimeout(() => { if (!stop) banner("CHAPITRE 1", "Livraison urgente"); }, 600);

      // ---------- commandes ----------
      let aim0 = false, yaw = Math.PI / 4 + Math.PI, pitch = 0.3, camD = 4.6; const DIST = 4.6;
      const keys = {}, joy = { x: 0, y: 0 };
      let jumpH = 0, jumpV = 0, stepH = 0, stepV = 0, fallFrom = 0, stepDt = 1 / 60, danceT = 0, idleT = 0;
      // Escalade automatique façon GTA : accrochage puis hissage progressif.
      let climb = null, camBump = 0, climbFx = 0;
      const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "");
      on(window, "keydown", e => {
        if (typing(e)) return;
        if (/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)) { keys[e.code] = true; e.preventDefault(); }
        else if ((e.code === "KeyE" || e.code === "Enter") && !e.repeat) { e.preventDefault(); doAct(); }
        else if (e.code === "KeyT" && !e.repeat) { e.preventDefault(); togglePhone(); }
        else if (e.code === "KeyJ" && !e.repeat) { e.preventDefault(); jumpHeld = true; startJump(); }
        else if (e.code === "KeyG" && !e.repeat) { e.preventDefault(); startDance(); }
      });
      on(window, "keyup", e => { keys[e.code] = false; if (e.code === "KeyJ") jumpHeld = false; });
      on(window, "keydown", e => { if (!typing(e) && (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "Space")) keys[e.code] = true; });
      on(window, "blur", () => { fireDown = false; fireEdge = false; for (const k in keys) keys[k] = false; lookId = -1; joyId = -1; joy.x = joy.y = 0; });

      let lookId = -1, lx = 0, ly = 0;
      on(canvas, "contextmenu", e => e.preventDefault());
      on(canvas, "pointerdown", e => { e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { } if (lookId < 0) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; } });
      on(canvas, "pointermove", e => { if (e.pointerId !== lookId) return; if (Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly) > 10) lock = null; yaw -= (e.clientX - lx) * 0.006; pitch = Math.max(-0.2, Math.min(1.1, pitch + (e.clientY - ly) * 0.004)); lx = e.clientX; ly = e.clientY; });
      const lookEnd = e => { if (e.pointerId === lookId) lookId = -1; };
      on(canvas, "pointerup", lookEnd); on(canvas, "pointercancel", lookEnd); on(canvas, "lostpointercapture", lookEnd);
      on(canvas, "wheel", e => e.preventDefault(), { passive: false });

      const joyEl = ui.querySelector("#s2joy"), knob = ui.querySelector("#s2knob");
      if (coarse) joyEl.style.display = "block";
      let joyId = -1;
      const joyMove = e => {
        const r = joyEl.getBoundingClientRect(), R = r.width / 2; let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R); const l = Math.hypot(dx, dy);
        if (l > R) { dx = dx / l * R; dy = dy / l * R; }
        joy.x = dx / R; joy.y = -dy / R; knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      };
      const joyEnd = e => { if (e.pointerId !== joyId) return; joyId = -1; joy.x = joy.y = 0; knob.style.transform = "translate(-50%,-50%)"; };
      on(joyEl, "pointerdown", e => { e.preventDefault(); joyId = e.pointerId; try { joyEl.setPointerCapture(e.pointerId); } catch { } joyMove(e); });
      on(joyEl, "pointermove", e => { if (e.pointerId === joyId) joyMove(e); });
      on(joyEl, "pointerup", joyEnd); on(joyEl, "pointercancel", joyEnd);

      const RAD = 0.42;
      // ================= voitures conduisibles =================
      const CAR_R = 1.0, CAR_OFF = 1.15, MAXV = 24, REV = 7;
      let carModelTemplate = null;
      const carsWaiting = [];   // voitures créées avant la fin du chargement du modèle
      const applyCarModel = (group, color) => {
        if (group.userData.glbCar) return;
        if (!carModelTemplate) { carsWaiting.push([group, color]); return; }
        const model = carModelTemplate.clone(true);
        model.traverse(o => {
          if (!o.isMesh) return;
          const tint = m => {
            const copy = m.clone();
            if (copy.color) copy.color.setHex(color);
            return copy;
          };
          o.material = Array.isArray(o.material) ? o.material.map(tint) : tint(o.material);
          o.castShadow = true; o.receiveShadow = true;
        });
        model.scale.setScalar(2.27);
        model.position.y = 0.698;
        (group.userData.parts || group.children).forEach(child => { child.visible = !!child.userData.sta2Wheel; });   // seulement la carrosserie de secours
        const bb = new THREE.Box3().setFromObject(model), size = bb.getSize(new THREE.Vector3()), mid = bb.getCenter(new THREE.Vector3());
        if (size.z > size.x) group.children.forEach(c => { if (c.userData.sta2Wheel) { c.position.x = mid.x + Math.sign(c.position.x) * (size.x / 2 - 0.2); c.position.z = mid.z + Math.sign(c.position.z) * size.z * 0.31; } });
        group.add(model);
        group.userData.glbCar = true;
      };
      const makeCar = (col) => {
        const g = new THREE.Group();
        const body = smat(col, 0.3); body.metalness = 0.35;
        const glass = new THREE.MeshStandardMaterial({ color: 0x1b2a3a, roughness: 0.12, metalness: 0.5, transparent: true, opacity: 0.4 });
        const dk = smat(0x15171b, 0.6), tire = smat(0x111214, 0.95), rim = smat(0xc9ced6, 0.3);
        const hl = new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffe9a0, emissiveIntensity: 0.9 });
        const tl = new THREE.MeshStandardMaterial({ color: 0xff3030, emissive: 0xaa0000, emissiveIntensity: 0.9 });
        const add = (geo, m, x, y, z, parent) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; (parent || g).add(o); return o; };
        const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
        add(bx(1.9, 0.55, 4.3), body, 0, 0.62, 0);
        add(bx(1.7, 0.18, 1.3), body, 0, 0.95, 1.3);                  // capot
        add(bx(1.62, 0.5, 2.2), glass, 0, 1.17, -0.25);               // habitacle vitré
        add(bx(1.68, 0.08, 1.9), body, 0, 1.46, -0.3);                // toit
        add(bx(1.95, 0.22, 0.2), dk, 0, 0.42, 2.15); add(bx(1.95, 0.22, 0.2), dk, 0, 0.42, -2.15);   // pare-chocs
        for (const [pz, ph] of [[0.78, 0.5], [-1.05, 0.5]]) for (const sx of [-1, 1]) add(bx(0.06, ph, 0.07), body, sx * 0.83, 1.15, pz - 0.0);   // montants de vitres
        add(bx(1.6, 0.34, 0.07), glass, 0, 1.07, 1.02).rotation.x = -0.55;   // pare-brise incliné
        add(bx(1.6, 0.3, 0.07), glass, 0, 1.08, -1.5).rotation.x = 0.5;     // lunette arrière
        add(bx(1.2, 0.2, 0.06), dk, 0, 0.58, 2.2);                           // calandre
        add(bx(0.5, 0.1, 0.05), smat(0xe8e8e8, 0.4), 0, 0.4, 2.26); add(bx(0.5, 0.1, 0.05), smat(0xe8e8e8, 0.4), 0, 0.42, -2.26);   // plaques
        for (const sx of [-1, 1]) { add(bx(0.2, 0.1, 0.18), body, sx * 1.0, 1.0, 0.95); add(bx(0.02, 0.5, 0.012), dk, sx * 0.96, 0.66, 0.1); add(bx(0.02, 0.5, 0.012), dk, sx * 0.96, 0.66, -0.9); add(bx(0.1, 0.03, 0.18), rim, sx * 0.97, 0.78, 0.35); }   // rétroviseurs, joints de portes, poignées
        add(bx(2.0, 0.06, 4.4), smat(0x0a0a0c, 0.9), 0, 0.28, 0).receiveShadow = true;   // dessous sombre : plus d'ancrage au sol
        for (const sx of [-1, 1]) { add(bx(0.42, 0.16, 0.06), hl, sx * 0.62, 0.72, 2.16); add(bx(0.42, 0.14, 0.06), tl, sx * 0.62, 0.74, -2.16); }
        const wheel = (x, z) => {
          const p = new THREE.Group(); p.userData.sta2Wheel = true; p.position.set(x, 0.38, z); g.add(p);
          const spin = new THREE.Group(); p.add(spin);
          const t = add(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 16), tire, 0, 0, 0, spin); t.rotation.z = Math.PI / 2;
          const r = add(new THREE.CylinderGeometry(0.22, 0.22, 0.28, 10), rim, 0, 0, 0, spin); r.rotation.z = Math.PI / 2;
          add(bx(0.3, 0.07, 0.34), dk, 0, 0, 0, spin);
          return { p, spin };
        };
        const w = { fl: wheel(-0.95, 1.35), fr: wheel(0.95, 1.35), rl: wheel(-0.95, -1.35), rr: wheel(0.95, -1.35) };
        g.userData.parts = g.children.slice();
        applyCarModel(g, col);
        scene.add(g);
        return { g, w, col };
      };
      const carSpecs = [[-26, -42, 0, 0xc0392b], [2, -14, Math.PI, 0x2f6fd6], [30, 14, 0, 0xeeeeee], [-2, 42, Math.PI, 0xf1c40f],
        [-42, 26, Math.PI / 2, 0x22262c], [14, 2, -Math.PI / 2, 0x2e9e5b], [-14, -30, Math.PI / 2, 0x8e44ad], [55.5, -14, 0, 0xe67e22]];
      const cars = carSpecs.map(([x, z, h, col]) => { const c = makeCar(col); const o = { x, z, h, v: 0, steer: 0, m: c }; c.g.position.set(x, 0, z); c.g.rotation.y = h; return o; });
      cars.forEach((c, i) => { c.home = [carSpecs[i][0], carSpecs[i][1], carSpecs[i][2]]; });
      // Le modèle GLB partagé est cloné par voiture ; chaque clone reçoit sa propre peinture.
      characterModelsReady.then(() => {
        if (stop || !THREE.GLTFLoader) return;
        const loader = new THREE.GLTFLoader();
        loader.load("./realistic-modern-car%202.glb", gltf => {
          if (stop) return;
          carModelTemplate = gltf.scene;
          carsWaiting.splice(0).forEach(([group, color]) => applyCarModel(group, color));   // toutes, y compris celles des autres joueurs
          console.info("[STA II] Modèle de voiture GLB chargé ; peintures indépendantes activées.");
        }, undefined, err => console.warn("[STA II] Modèle de voiture GLB indisponible, voitures de secours conservées.", err));
      });

      // ================= jet-ski : la mer devient jouable =================
      const makeJet = (col) => {
        const g = new THREE.Group(), body = smat(col, 0.35), wh = smat(0xf2f4f8, 0.4), dk = smat(0x15171b, 0.6);
        const glass = new THREE.MeshStandardMaterial({ color: 0x9ad0ff, roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.45 });
        const add = (geo, m, x, y, z, rx) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (rx) o.rotation.x = rx; o.castShadow = true; g.add(o); return o; };
        add(new THREE.BoxGeometry(1.0, 0.42, 2.7), wh, 0, 0.3, 0);
        add(new THREE.BoxGeometry(0.92, 0.28, 2.3), body, 0, 0.6, -0.15);
        add(new THREE.BoxGeometry(0.78, 0.28, 1.0), wh, 0, 0.42, 1.5, -0.3);
        add(new THREE.BoxGeometry(0.5, 0.16, 1.1), dk, 0, 0.82, -0.6);
        add(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6), dk, 0, 0.95, 0.55);
        add(new THREE.BoxGeometry(0.8, 0.06, 0.06), dk, 0, 1.2, 0.55);
        add(new THREE.BoxGeometry(0.5, 0.3, 0.05), glass, 0, 1.12, 0.85, -0.55);
        add(new THREE.BoxGeometry(0.34, 0.3, 0.3), dk, 0, 0.35, -1.45);
        scene.add(g);
        const dm = () => ({ p: new THREE.Group(), spin: new THREE.Group() });
        const res = { g, w: { fl: dm(), fr: dm(), rl: dm(), rr: dm() }, col }; if (jetTemplate) skinJet(res); return res;
      };
      // Si un fichier jetski.glb est posé à côté de sta2.js, il remplace le modèle simple (sinon on garde la version dessinée en code).
      let jetTemplate = null;
      const skinJet = (m) => {
        if (!jetTemplate || m.skinned || m.ship) return; m.skinned = true;
        const g = m.g, kids = g.children.slice(); kids.forEach(k => { k.visible = false; });
        const inst = jetTemplate.clone(true), box = new THREE.Box3().setFromObject(inst), sz = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
        const along = sz.x > sz.z;                                   // l'axe horizontal le plus long devient l'avant (+Z)
        const len = Math.max(sz.x, sz.z) || 1, k = 3.0 / len, wrap = new THREE.Group();
        inst.position.set(-ctr.x, -box.min.y, -ctr.z); wrap.add(inst); wrap.scale.setScalar(k); if (along) wrap.rotation.y = JET_YAW;
        inst.traverse(o => { if (o.isMesh) { o.castShadow = true; } }); g.add(wrap);
      };
      const JET_YAW = Math.PI / 2;   // à ajuster (±π/2 ou π) si ton modèle regarde du mauvais côté
      characterModelsReady.then(() => {
        if (stop || !THREE.GLTFLoader) return;
        new THREE.GLTFLoader().load("./jetski.glb", gltf => { if (stop) return; jetTemplate = gltf.scene; cars.forEach(c => { if (c.boat) skinJet(c.m); }); Object.values(MP.av || {}).forEach(a => { if (a.vm2) skinJet(a.vm2); }); console.info("[STA II] Modèle de jet-ski GLB chargé."); },
          undefined, () => console.info("[STA II] jetski.glb absent : jet-ski simple conservé."));
      });
      const BMAX = 26;
      const jetSpecs = [[78, 14, Math.PI / 2, 0x1fa8e0], [-78, -14, -Math.PI / 2, 0xff6a2a], [14, 78, Math.PI, 0xe8d22a], [-14, -78, 0, 0x6ad04a]];
      jetSpecs.forEach(([x, z, h, col]) => { const m = makeJet(col); m.g.position.set(x, -0.12, z); m.g.rotation.y = h; const o = { x, z, h, v: 0, steer: 0, m, boat: true, hp: 100, home: [x, z, h], wy: -0.12 }; cars.push(o); });
      const driveBoat = (c, jx, jy, dt) => {
        const v0 = Math.abs(c.v); c.dmgT = (c.dmgT || 0) - dt;
        let a = 0;
        if (jy > 0.1) a = c.v < 0 ? 20 : 16 * jy * (1 - Math.max(0, c.v) / BMAX);
        else if (jy < -0.1) a = c.v > 0.5 ? -18 : (c.v > -6 ? 7 * jy : 0);
        c.v += a * dt; c.v -= c.v * (Math.abs(jy) > 0.1 ? 0.16 : 0.8) * dt;
        c.steer += (jx - c.steer) * Math.min(1, dt * 5);
        c.h -= c.steer * 1.3 * Math.min(1, Math.abs(c.v) / 6) * (c.v < 0 ? -1 : 1) * dt;
        const nx = c.x + Math.sin(c.h) * c.v * dt, nz = c.z + Math.cos(c.h) * c.v * dt;
        let hit = false;
        const bm = c.m.ship ? 2.6 : 1.5;
        if (inSea(nx, nz, bm)) { c.x = nx; c.z = nz; }
        else { hit = true; if (inSea(nx, c.z, bm)) c.x = nx; else if (inSea(c.x, nz, bm)) c.z = nz; c.v *= Math.max(0, 1 - dt * 8); }
        const cx0 = c.x, cz0 = c.z; clampSea(c, 3); if (Math.abs(c.x - cx0) + Math.abs(c.z - cz0) > 1e-4) { hit = true; c.v *= Math.max(0, 1 - dt * 6); }
        if (hit && v0 > 12 && c.dmgT <= 0) { c.dmgT = 0.6; c.hp -= (v0 - 10) * 0.8; if (c === drv) hurt((v0 - 10) * 0.2); if (c.hp <= 0) explode(c); }
        const f = Math.min(1, Math.abs(c.v) / 14);
        c.pt = -0.07 * f + 0.015 * Math.sin(tm * 2.3); c.rl = -c.steer * 0.32 * f + 0.03 * Math.sin(tm * 1.7); c.wy = -0.12 + 0.05 * Math.sin(tm * 3.1) + 0.05 * f;
        if (Math.abs(c.v) > 2 && ((c.bub = (c.bub || 0) - dt) <= 0)) { c.bub = Math.max(0.04, 0.16 - f * 0.12); try { const back = c.m.ship ? 3.8 : 1.6; puff(c.x - Math.sin(c.h) * back, 0.1, c.z - Math.cos(c.h) * back, 0.9 + f * 1.2, 0.55, 0xeaffff); } catch { } }
      };
      const boatIdle = () => { for (const c of cars) if (c.boat && c !== drv && !c.dead) { const w = -0.12 + 0.045 * Math.sin(tm * 1.9 + c.x), r = 0.03 * Math.sin(tm * 1.3 + c.z); if (Math.abs(w - (c.wy || 0)) > 0.002 || Math.abs(r - (c.rl || 0)) > 0.002) { c.wy = w; c.rl = r; c.pt = 0; syncCar(c, 0); } } };
      // Modèles facultatifs : helico.glb et bateau.glb à côté de sta2.js (sinon on garde les formes dessinées en code).
      const SHIP_LEN = 7, SEAT = { x: 0.62, y: 1.1, z: -0.62 };   // siège du pilote dans bateau.glb, à l'échelle SHIP_LEN
      const HELI_YAW = 0, SHIP_YAW = 0;   // à régler (±Math.PI / 2 ou Math.PI) si un modèle regarde du mauvais côté
      const skinModel = (g, file, len, yaw, rotor, tail, done) => {
        characterModelsReady.then(() => {
          if (stop || !THREE.GLTFLoader) return;
          // un chargement par véhicule : les animations et squelettes restent indépendants
          new THREE.GLTFLoader().load(file, gltf => {
            if (stop) return;
            const m = gltf.scene, wrap = new THREE.Group(), turn = new THREE.Group();
            turn.rotation.y = yaw; turn.add(m); wrap.add(turn);
            const box = new THREE.Box3().setFromObject(wrap), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
            const k = len / (Math.max(sz.x, sz.z) || 1);
            wrap.scale.setScalar(k); wrap.position.set(-c.x * k, -box.min.y * k, -c.z * k);
            m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
            g.children.forEach(o => { o.visible = false; });
            if (g.userData.wheel) g.userData.wheel.visible = true;
            let mixer = null;
            if (gltf.animations.length) { mixer = new THREE.AnimationMixer(m); gltf.animations.forEach(a => mixer.clipAction(a).play()); }
            else if (rotor) { rotor.visible = true; rotor.position.y = sz.y * k + 0.05; }   // modèle sans animation : on garde notre hélice
            g.add(wrap); if (done) done(mixer);
          }, undefined, () => console.info("[STA II] " + file + " absent : modèle simple conservé."));
        });
      };
      const makeShip = () => {
        const g = new THREE.Group(), col = 0xf2f4f8, wh = smat(col, 0.4), red = smat(0xc0392b, 0.4), wood = smat(0x9a6b3f, 0.8), gl = smat(0x2b4a66, 0.2);
        const add = (w, h, d, m, x, y, z, ry) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); if (ry) o.rotation.y = ry; o.castShadow = true; g.add(o); };
        add(2.4, 0.5, 4.6, red, 0, 0.25, -0.3); add(2.5, 0.35, 4.7, wh, 0, 0.62, -0.3); add(1.75, 0.5, 1.75, wh, 0, 0.45, 2.0, Math.PI / 4);
        add(2.1, 0.08, 4.3, wood, 0, 0.84, -0.3); add(1.5, 0.9, 1.3, wh, 0, 1.33, 0.5); add(1.56, 0.34, 1.36, gl, 0, 1.55, 0.5); add(1.7, 0.1, 1.6, red, 0, 1.84, 0.5);
        scene.add(g);
        const dm = () => ({ p: new THREE.Group(), spin: new THREE.Group() });
        skinModel(g, "./bateau.glb", SHIP_LEN, SHIP_YAW);
        const wheel = new THREE.Group(), dk2 = smat(0x15171b, 0.5);   // volant devant le siège du pilote (le modèle n'en a pas)
        wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 20), dk2), new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.03), dk2));
        wheel.position.set(SEAT.x, SEAT.y + 0.35, SEAT.z + 0.62); wheel.rotation.x = 0.35;
        g.add(wheel); g.userData.wheel = wheel;
        return { g, w: { fl: dm(), fr: dm(), rl: dm(), rr: dm() }, col, ship: true };
      };
      let ship = null;
      const spawnShip = () => { if (ship) return ship; const x = EX - EH - 8, z = 15, h = 0, m = makeShip(); m.g.position.set(x, -0.12, z); m.g.rotation.y = h; ship = { x, z, h, v: 0, steer: 0, m, boat: true, hp: 100, home: [x, z, h], wy: -0.12 }; cars.push(ship); return ship; };
      // ---------- hélicoptère ----------
      const heli = { x: 0, z: 22, y: 0, h: Math.PI / 2, v: 0, g: new THREE.Group() };
      let flying = false;
      { let r = 40; while (r < 120 && !inSea(-r, heli.z, -1)) r++; heli.x = -(r - 7); }   // sur la plage ouest
      const buildHeli = (g) => {
        const red = smat(0xd33b2c, 0.35), dk = smat(0x1b1e24, 0.6), gl = smat(0x7fb8e8, 0.15);
        const add = (w, h, d, m, x, y, z, par) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; (par || g).add(o); return o; };
        add(1.8, 1.4, 2.6, red, 0, 1.3, 0.2); add(1.6, 0.9, 0.7, gl, 0, 1.45, 1.75); add(0.4, 0.4, 3.2, red, 0, 1.55, -2.6); add(0.12, 1.1, 0.6, red, 0, 2.0, -4.1);
        for (const sx of [-0.85, 0.85]) { add(0.12, 0.12, 3, dk, sx, 0.08, 0.2); add(0.1, 0.6, 0.1, dk, sx, 0.4, 0.9); add(0.1, 0.6, 0.1, dk, sx, 0.4, -0.5); }
        add(0.2, 0.4, 0.2, dk, 0, 2.2, 0.2);
        const rotor = new THREE.Group(); rotor.position.set(0, 2.45, 0.2); add(6.4, 0.06, 0.26, dk, 0, 0, 0, rotor); add(0.26, 0.06, 6.4, dk, 0, 0, 0, rotor); g.add(rotor);
        const tail = new THREE.Group(); tail.position.set(0.3, 1.75, -4.1); add(0.05, 1.3, 0.14, dk, 0, 0, 0, tail); add(0.05, 0.14, 1.3, dk, 0, 0, 0, tail); g.add(tail);
        g.rotation.order = "YXZ"; g.children.forEach(o => o.position.multiplyScalar(1.6)); g.children.forEach(o => o.scale.multiplyScalar(1.6)); scene.add(g);
        const parts = { rotor, tail, mixer: null };
        skinModel(g, "./helico.glb", 11, HELI_YAW, rotor, tail, mx => { parts.mixer = mx; if (g === heli.g) heli.mixer = mx; });
        return parts;
      };
      Object.assign(heli, buildHeli(heli.g));
      heli.g.position.set(heli.x, 0, heli.z); heli.g.rotation.y = heli.h;
      const heliBlocked = (x, z, y) => boxes.some(b => y < b.h - 0.05 && x > b.x0 - 3 && x < b.x1 + 3 && z > b.z0 - 3 && z < b.z1 + 3);
    // hauteur du toit sous l'hélico (0 = pas de toit) : les poteaux étroits ne comptent pas
const roofUnder = (x, z, y) => boxes.reduce((m, b) => b.x1 - b.x0 >= 3 && b.z1 - b.z0 >= 3 && b.h > 2 && b.h <= y + 0.5 && x > b.x0 - 1.2 && x < b.x1 + 1.2 && z > b.z0 - 1.2 && z < b.z1 + 1.2 ? Math.max(m, b.h) : m, 0);
const heliTick = (jx, jy, dt) => {
        heli.rotor.rotation.y += 22 * dt; heli.tail.rotation.x += 30 * dt; if (heli.mixer) heli.mixer.update(dt);
        const lift = (keys.Space ? 1 : 0) - (keys.ShiftLeft || keys.ShiftRight ? 1 : 0);
        const floor = Math.max(inSea(heli.x, heli.z, 0.5) ? 2 : 0, roofUnder(heli.x, heli.z, heli.y));
        const ny = Math.max(floor, Math.min(65, heli.y + lift * 9 * dt));
        if (!(ny < heli.y && heliBlocked(heli.x, heli.z, ny))) heli.y = ny;
        const air = heli.y > roofUnder(heli.x, heli.z, heli.y) + 0.4;
        heli.v += ((air ? jy * 20 : 0) - heli.v) * Math.min(1, dt * 1.4);
        if (air) heli.h -= jx * 1.7 * dt;
        const o = { x: heli.x + Math.sin(heli.h) * heli.v * dt, z: heli.z + Math.cos(heli.h) * heli.v * dt }; clampSea(o, 3);
        if (air && !heliBlocked(o.x, o.z, heli.y) && !(heli.y < 2 && inSea(o.x, o.z, 0.5))) { heli.x = o.x; heli.z = o.z; } else heli.v = 0;
        heli.g.position.set(heli.x, heli.y, heli.z); heli.g.rotation.set(air ? heli.v * 0.008 : 0, heli.h, air ? jx * 0.12 : 0);
        P.x = heli.x; P.z = heli.z; P.vx = P.vz = 0;
        if (lookId < 0) yaw += ang(yaw, heli.h + Math.PI) * Math.min(1, dt * 2.5);
        spd.style.display = "block"; setT(spd, "🚁 " + Math.round(heli.y) + " m\n" + Math.round(Math.abs(heli.v) * 3.6) + " km/h");
      };
      // pilote : assis au volant dans le bateau, debout sur le jet-ski
      const seatDriver = (dt) => {
        if (!drv || !drv.boat || deadT > 0) return;
        const g = drv.m.g, isShip = !!drv.m.ship, a = GLB.actor, B = a && a.climbBones; g.updateMatrixWorld(true);
        const hipsAt = new THREE.Vector3(SEAT.x, SEAT.y + 0.12, SEAT.z).applyMatrix4(g.matrixWorld);
        if (isShip) player.position.set(SEAT.x, SEAT.y - 0.74, SEAT.z).applyMatrix4(g.matrixWorld);
        else player.position.set(0, 0.39, -0.95).applyMatrix4(g.matrixWorld);
        player.quaternion.copy(g.quaternion);
        pl.legL.rotation.x = pl.legR.rotation.x = isShip ? -1.5 : 0; pl.armL.rotation.x = pl.armR.rotation.x = -1.2;
        if (!GLB.mixer) return;
        const clip = isShip && a.ualActs && a.ualActs.Sitting_Idle_Loop ? "Sitting_Idle_Loop" : "Idle_Loop";
        if (a.ualActs && a.ualActs.Idle_Loop) { for (const n in GLB.acts) GLB.acts[n].setEffectiveWeight(0); for (const n in a.ualActs) { const w = n === clip ? 1 : 0; a.ualWeights[n] = w; a.ualActs[n].setEffectiveWeight(w); } }
        else for (const n in GLB.w) { GLB.w[n] = n === "idle" ? 1 : 0; if (GLB.acts[n]) GLB.acts[n].setEffectiveWeight(GLB.w[n]); }
        amb.restore(); restoreClimbPose(a); GLB.mixer.update(dt);
        if (!isShip || !B) return;
        player.updateMatrixWorld(true);
        // on cale le bassin exactement sur le siège, quel que soit le personnage
        let hips = null; a.model.traverse(o => { if (!hips && o.isBone && /hips|pelvis/i.test(o.name)) hips = o; });
        if (hips) { player.position.add(hipsAt.sub(hips.getWorldPosition(new THREE.Vector3()))); player.updateMatrixWorld(true); }
        // mains sur le volant
        const saved = [];
        const aimBone = (bone, child, target) => {
          if (!bone || !child) return; saved.push([bone, bone.quaternion.clone()]);
          const from = child.getWorldPosition(new THREE.Vector3()).sub(bone.getWorldPosition(new THREE.Vector3())).normalize(), to = target.clone().sub(bone.getWorldPosition(new THREE.Vector3())).normalize();
          const q = new THREE.Quaternion().setFromUnitVectors(from, to).multiply(bone.getWorldQuaternion(new THREE.Quaternion()));
          bone.quaternion.copy(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)); bone.updateMatrixWorld(true);
        };
        for (const [up, fore, sx] of [[B.right, B.rightFore, -1], [B.left, B.leftFore, 1]]) {
          if (!up || !fore) continue;
          const hand = fore.children.find(o => o.isBone); if (!hand) continue;
          const grip = new THREE.Vector3(SEAT.x + sx * 0.2, SEAT.y + 0.35, SEAT.z + 0.6).applyMatrix4(g.matrixWorld);
          aimBone(up, fore, grip.clone().add(new THREE.Vector3(0, -0.25, 0))); aimBone(fore, hand, grip);
        }
        a.ikSaved = saved;
      };
      const heliStop = () => { flying = false; heli.v = 0; spd.style.display = "none"; player.visible = true; };
      // hélico abandonné en vol : il redescend tout seul et se pose (sur le sol, l'eau ou un toit)
      const heliIdle = (dt) => {
        if (flying || heli.y <= 0 || !heli.g.visible) return;
        const floor = Math.max(inSea(heli.x, heli.z, 0.5) ? 2 : 0, roofUnder(heli.x, heli.z, heli.y)), ny = Math.max(floor, heli.y - 7 * dt);
        if (heliBlocked(heli.x, heli.z, ny)) return;
        heli.y = ny; heli.rotor.rotation.y += 14 * dt; heli.g.position.y = ny; heli.g.rotation.set(0, heli.h, 0);
      };
      // parachute (quand on saute de l'hélico)
      let para = false;
      const chute = new THREE.Group();
      { const top = new THREE.Mesh(new THREE.SphereGeometry(1.7, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), new THREE.MeshLambertMaterial({ color: 0xff6a2a, side: THREE.DoubleSide })); top.position.y = 2.3; chute.add(top);
        const pts = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * 1.5, 3.3, Math.sin(a) * 1.5), new THREE.Vector3(0, 1.3, 0)); }
        chute.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xeeeeee }))); chute.visible = false; scene.add(chute); }

      let drv = null, nearCar = -1;
      let swimming = false, pY = 0, air = 10, swimHead = 1.0, swimTgt = -0.48, swimMoving = false, swimSnap = true;
      hud();

      // ================= multijoueur : les autres joueurs du même serveur (Firebase Realtime DB) =================
      // Chaque joueur publie sa position dans sta2players/<serveur>/<uid> (≈4 fois par seconde) et lit celle des autres.
      // Les entrées plus vieilles que 12 s sont ignorées (onglet fermé sans nettoyage).
      const MPM = ["casual-man", "casual-woman", "business-man", "business-woman", "construction-worker", "doctor", "runner-woman"];
      const mpUid = me && me.uid, mpCode = String(env.getCode() || "STAII1").replace(/[.#$\[\]\/]/g, "_");
      const mpPath = "sta2players/" + mpCode, mpOK = !!(mpUid && env.set && env.R && env.onValue);
      const mpHash = (t) => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; };
      const lobbyName = (u) => { try { const l = env.getLobby && env.getLobby(), p = l && l.players && l.players[u]; if (typeof p === "string") return p; if (p && typeof p === "object") return p.name || p.username || p.pseudo || p.displayName || ""; } catch { } return ""; };
      const cleanName = (t) => String(t || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 18);
      const myName = cleanName(me && (me.name || me.username || me.pseudo || me.displayName || me.nick || me.nickname)) || cleanName(lobbyName(mpUid)) || ("Joueur" + String(mpUid || "").slice(0, 3));
      const MP = { data: {}, av: {}, pubT: 0, hbT: 0, lx: 1e9, lz: 1e9, lry: 0, lbT: 0, lbOn: false, warned: false };
      const mpAng = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
      const disposeSprite = (sp) => { if (!sp) return; scene.remove(sp); try { sp.material.map.dispose(); sp.material.dispose(); } catch { } };
      const mkRemote = (u, d) => {
        const ch = makeChar(pedOpts()); registerCharacter(ch.g, MPM[(d.m | 0) % MPM.length] || "casual-man", 1); ch.g.visible = false;
        const a = { u, ch, g: ch.g, x: +d.x || 0, z: +d.z || 0, ry: +d.ry || 0, ph: 0, sp: 0, name: "", lab: null, veh: 0, y: 0, vm: null, vm2: null, vm3: null, vm4: null };
        MP.av[u] = a; return a;
      };
      const mpVeh = (a, kind, col) => {   // silhouette de véhicule quand le joueur conduit
        if (kind === 2) { if (!a.vm2) a.vm2 = makeJet(col || 0x1fa8e0); return a.vm2.g; }
        if (kind === 3) { if (!a.vm3) a.vm3 = makeShip(); return a.vm3.g; }
        if (kind === 4) { if (!a.vm4) { const g = new THREE.Group(); a.vm4 = Object.assign(buildHeli(g), { g }); } return a.vm4.g; }
        if (kind === 5) { if (!a.vm5) { a.vm5 = { g: makeRock(a.u) }; scene.add(a.vm5.g); } return a.vm5.g; }
        if (!a.vm) a.vm = makeCar(col || 0x2f6fd6); return a.vm.g;
      };
      const lbEl = document.createElement("div"); lbEl.className = "s2lb"; ui.appendChild(lbEl);
      on(window, "keydown", e => { if (typing(e) || e.repeat || !mpOK) return; if (e.code === "KeyL") { MP.lbOn = !MP.lbOn; lbEl.style.display = MP.lbOn ? "block" : "none"; MP.lbT = 99; } });
      const mpRemove = () => { if (mpOK) { try { Promise.resolve(env.set(env.R(mpPath + "/" + mpUid), null)).catch(() => { }); } catch { } } };
      if (mpOK) {
        try {
          const offMp = env.onValue(env.R(mpPath), snap => { try { MP.data = snap.val() || {}; } catch { MP.data = {}; } });
          if (typeof offMp === "function") offList.push(offMp);
        } catch (e) { console.warn("[STA II] multijoueur indisponible", e); }
        offList.push(mpRemove);
        on(window, "pagehide", mpRemove);
      }
      // ---------- tirs entre joueurs : sta2hits/<serveur>/<cible>/<tireur> = dégâts cumulés infligés ----------
      const mpHitPath = "sta2hits/" + mpCode, mpSess = Math.floor(Math.random() * 1e9);
      const mpOut = {}, mpDirty = new Set();
      let mpIn = {}, mpBase = null, mpShield = 0;
      if (mpOK) {
        try {
          const offHit = env.onValue(env.R(mpHitPath + "/" + mpUid), snap => { mpIn = snap.val() || {}; if (!mpBase) mpBase = { ...mpIn }; });
          if (typeof offHit === "function") offList.push(offHit);
        } catch (e) { console.warn("[STA II] tirs entre joueurs indisponibles", e); }
      }
      const mpHit = (id, dmg) => { mpOut[id] = (mpOut[id] || 0) + dmg; mpDirty.add(id); };
      const mpCombat = (now) => {
        for (const id of mpDirty) {
          try { Promise.resolve(env.set(env.R(mpHitPath + "/" + id + "/" + mpUid), { s: mpSess, n: Math.round(mpOut[id] * 10) / 10, t: now })).catch(e => { console.warn("[STA II] tir refusé (règles Firebase : sta2hits ?)", e); note("⚠ Tir refusé par Firebase"); }); } catch { }
        }
        mpDirty.clear();
        if (deadT > 0) mpShield = now + 3000;   // 3 s de protection après la réapparition
        if (!mpBase) return;
        for (const id in mpIn) {
          const v = mpIn[id], old = mpBase[id]; if (!v) continue;
          const dmg = Math.min(200, (+v.n || 0) - (old && old.s === v.s ? +old.n || 0 : 0));
          mpBase[id] = v;
          if (!(dmg > 0) || deadT > 0 || inside || flying || now < mpShield) continue;
          const a = MP.av[id];
          if (a) tracer(a.x, 1.4, a.z, P.x, 1.2, P.z);
          hurt(dmg);
          note((deadT > 0 ? "💀 Tué par " : "🔫 Touché par ") + ((a && a.name) || "un joueur"));
        }
      };
      // joueur visé par un rayon (o, v), plus proche que maxT
      const mpRay = (o, v, maxT) => {
        let best = null, t = maxT;
        if (inside) return null;
        for (const id in MP.av) {
          const q = MP.av[id]; if (!q.on || q.veh === 4) continue;
          const cx = q.x - o.x, cy = (q.veh === 1 ? 0.9 : q.veh === 5 ? 0.7 : 1.1) - o.y, cz = q.z - o.z, tt = cx * v.x + cy * v.y + cz * v.z; if (tt < 1 || tt > t) continue;
          const px = cx - v.x * tt, py = cy - v.y * tt, pz = cz - v.z * tt; if (px * px + py * py + pz * pz < (q.veh === 1 ? 2.6 : q.veh === 5 ? 1.1 : 0.7)) { t = tt; best = { id, q, t }; }
        }
        return best;
      };
      const mpPublish = (dt) => {
        if (!mpOK) return;
        MP.pubT += dt; MP.hbT += dt;
        const x = P.x, z = P.z, ry = flying ? heli.h : drv ? drv.h : P.ry, moved = (flying && Math.abs(heli.y - (MP.ly || 0)) > 0.3) || Math.hypot(x - MP.lx, z - MP.lz) > 0.04 || Math.abs(mpAng(MP.lry, ry)) > 0.03;
        if (!(MP.pubT >= 0.25 && (moved || (deadT > 0 ? 1 : 0) + (disg.on ? 2 : 0) !== MP.ld || MP.hbT >= 3 || MP.pubT >= 50))) return;
        const sp = Math.min(30, Math.hypot(x - MP.lx, z - MP.lz) / Math.max(0.05, Math.min(MP.pubT, 1)));
        MP.pubT = 0; MP.hbT = 0; MP.lx = x; MP.lz = z; MP.lry = ry; MP.ly = heli.y; MP.ld = (deadT > 0 ? 1 : 0) + (disg.on ? 2 : 0);
        const o = { n: myName, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, ry: Math.round(ry * 100) / 100, s: Math.round(sp * 10) / 10, m: mpHash(String(mpUid)) % MPM.length, v: disg.on ? 5 : flying ? 4 : drv ? (drv.boat ? (drv.m.ship ? 3 : 2) : 1) : 0, ...(flying ? { y: Math.round(heli.y * 10) / 10 } : {}), vc: drv && drv.m ? drv.m.col | 0 : 0, i: inside ? 1 : 0, d: deadT > 0 ? 1 : 0, mo: Math.round(story.money) || 0, t: nowS() };
        try { Promise.resolve(env.set(env.R(mpPath + "/" + mpUid), o)).catch(e => { if (!MP.warned) { MP.warned = true; console.warn("[STA II] multijoueur : écriture refusée (règles Firebase : sta2players/$code/$uid ?)", e); } }); } catch { }
      };
      // Fraîcheur mesurée avec NOTRE horloge (dernier changement reçu) : un appareil mal réglé reste visible.
      const mpSeen = {};
      const mpAlive = (u, d, now) => {
        const t = +d.t || 0; let s = mpSeen[u];
        if (!s) s = mpSeen[u] = { t, at: Math.abs(now - t) < 12000 ? now : -1e15 };
        else if (s.t !== t) { s.t = t; s.at = now; }
        return now - s.at < 12000;
      };
      const mpTick = (dt) => {
        if (!mpOK) return;
        mpPublish(dt);
        const now = nowS(), data = MP.data || {};
        mpCombat(now);
        for (const u in data) {
          if (u === mpUid) continue; const d = data[u]; if (!d || typeof d !== "object") continue;
          const alive = mpAlive(u, d, now), fresh = alive && !d.i && !d.d;
          let a = MP.av[u];
          if (a) a.on = fresh;
          if (!fresh) { if (a && a.g.visible) { a.g.visible = false; if (a.lab) a.lab.visible = false; if (a.vm) a.vm.g.visible = false; if (a.vm2) a.vm2.g.visible = false; if (a.vm3) a.vm3.g.visible = false; if (a.vm4) a.vm4.g.visible = false; if (a.vm5) a.vm5.g.visible = false; } continue; }
          if (!a) { if (Object.keys(MP.av).length >= 30) continue; a = mkRemote(u, d); a.x = +d.x || 0; a.z = +d.z || 0; a.on = true; }
          const tx = +d.x || 0, tz = +d.z || 0, tr = +d.ry || 0;
          if (!a.g.visible || Math.hypot(tx - a.x, tz - a.z) > 30) { a.x = tx; a.z = tz; a.ry = tr; }
          const px = a.x, pz = a.z, k = Math.min(1, dt * 7);
          a.x += (tx - a.x) * k; a.z += (tz - a.z) * k; a.ry += mpAng(a.ry, tr) * Math.min(1, dt * 8);
          const sp = Math.min(8, Math.hypot(a.x - px, a.z - pz) / Math.max(dt, 1e-3)); a.sp += (sp - a.sp) * Math.min(1, dt * 6);
          const veh = d.v | 0, sea = inSea(a.x, a.z, 0.5);
          if (veh !== a.veh) { a.veh = veh; if (a.vm) a.vm.g.visible = false; if (a.vm2) a.vm2.g.visible = false; if (a.vm3) a.vm3.g.visible = false; if (a.vm4) a.vm4.g.visible = false; if (a.vm5) a.vm5.g.visible = false; }
          a.g.visible = veh !== 1 && veh !== 4 && veh !== 5;
          a.y += ((veh === 4 ? +d.y || 0 : 0) - a.y) * Math.min(1, dt * 7);
          if (veh === 4 && a.vm4) { a.vm4.rotor.rotation.y += 22 * dt; a.vm4.tail.rotation.x += 30 * dt; if (a.vm4.mixer) a.vm4.mixer.update(dt); }
          if (veh) { const vg = mpVeh(a, veh, d.vc); vg.visible = true; vg.rotation.order = "YXZ"; vg.position.set(a.x, veh === 2 || veh === 3 ? -0.1 : a.y, a.z); vg.rotation.set(0, a.ry, 0);
            if (veh === 5) vg.position.y = 0.15;
            if (veh === 2 || veh === 3) { vg.updateMatrixWorld(true); a.g.position.set(0, veh === 3 ? 0.9 : 0.39, veh === 3 ? -1.6 : -0.95).applyMatrix4(vg.matrixWorld); a.g.rotation.y = a.ry; const act = a.g.userData.s2Actor; if (act) act.speed = 0; a.ch.legL.rotation.x = a.ch.legR.rotation.x = 0; }
          }
          else {
            a.ph += a.sp * dt * 1.6; const sw = Math.sin(a.ph) * Math.min(1, a.sp / 4) * 0.8, c = a.ch;
            const act = a.g.userData.s2Actor; if (act) act.speed = a.sp;
            c.legL.rotation.x = sw; c.legR.rotation.x = -sw; c.armL.rotation.x = -sw; c.armR.rotation.x = sw;
            a.g.position.set(a.x, sea ? -0.45 : 0.15, a.z); a.g.rotation.y = a.ry;
          }
          const nm = cleanName(d.n) || lobbyName(u) || "Joueur";
          if (nm !== a.name || !a.lab) { disposeSprite(a.lab); a.name = nm; a.lab = label(nm, "#9ad0ff", 3.2); scene.add(a.lab); }
          const far = Math.hypot(a.x - P.x, a.z - P.z); a.lab.visible = far < 90 && veh !== 5;   // caché sous son caillou : ni nom ni flèche
          a.lab.position.set(a.x, veh === 4 ? a.y + 3.6 : veh ? 2.4 : (sea ? 1.9 : 2.5), a.z);
          a.money = +d.mo || 0;
        }
        for (const u in MP.av) if (!data[u]) { const a = MP.av[u]; a.on = false; a.g.visible = false; if (a.lab) a.lab.visible = false; if (a.vm) a.vm.g.visible = false; if (a.vm2) a.vm2.g.visible = false; if (a.vm3) a.vm3.g.visible = false; if (a.vm4) a.vm4.g.visible = false; if (a.vm5) a.vm5.g.visible = false; }
        {   // diagnostic
          let tot = 0, on_ = 0, vis = 0;
          for (const u in data) { const d = data[u]; if (u === mpUid || !d) continue; tot++; if (mpAlive(u, d, now)) { on_++; if (!d.i && !d.d) vis++; } }
          mpDiag = MP.warned ? " · ⚠ écriture Firebase refusée" : " · reçus " + tot + ", actifs " + on_ + ", visibles " + vis;
        }
        // classement de l'argent (touche L)
        if (MP.lbOn && (MP.lbT += dt) > 1) {
          MP.lbT = 0; const rows = [{ n: myName, m: story.money, me: 1 }];
          for (const u in data) { if (u === mpUid) continue; const d = data[u]; if (d && mpAlive(u, d, now)) rows.push({ n: cleanName(d.n) || "Joueur", m: +d.mo || 0 }); }
          rows.sort((p, q) => q.m - p.m); lbEl.textContent = "";
          const h = document.createElement("b"); h.textContent = "🏆 Classement · " + mpCode; lbEl.appendChild(h);
          rows.slice(0, 8).forEach((r, i) => { const row = document.createElement("div"); if (r.me) row.className = "me"; const a = document.createElement("span"), b = document.createElement("span"); a.textContent = (i + 1) + ". " + r.n; b.textContent = "$" + Math.round(r.m).toLocaleString("fr-FR"); row.appendChild(a); row.appendChild(b); lbEl.appendChild(row); });
        }
      };
      const syncCar = (c, dt) => {
        c.m.g.rotation.order = "YXZ"; c.m.g.position.set(c.x, c.wy || 0, c.z); c.m.g.rotation.set(c.pt || 0, c.h, c.rl || 0);
        const sa = -c.steer * 0.5; c.m.w.fl.p.rotation.y = sa; c.m.w.fr.p.rotation.y = sa;
        const sp = c.v * dt / 0.38; for (const k in c.m.w) c.m.w[k].spin.rotation.x += sp;
      };
      const clamp1 = (v, a, b) => Math.max(a, Math.min(b, v));
      const circleVsBoxes = (px, pz, r) => {
        let ox = 0, oz = 0;
        for (const b of boxes) {
          const x = px + ox, z = pz + oz, cx = clamp1(x, b.x0, b.x1), cz = clamp1(z, b.z0, b.z1), dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          if (d2 > 1e-8) { const d = Math.sqrt(d2); ox += dx / d * (r - d); oz += dz / d * (r - d); }
          else { const l = x - b.x0, rr = b.x1 - x, t = z - b.z0, bt = b.z1 - z, mn = Math.min(l, rr, t, bt); if (mn === l) ox -= l + r; else if (mn === rr) ox += rr + r; else if (mn === t) oz -= t + r; else oz += bt + r; }
        }
        return [ox, oz];
      };
      const driveCar = (c, jx, jy, dt) => {
        const v0 = Math.abs(c.v); c.dmgT = (c.dmgT || 0) - dt; const hb = c === drv && keys.Space && !c.fl && !c.sink;   // frein à main
        let a = 0;
        if (jy > 0.1) a = c.v < 0 ? 30 : 15 * jy * (1 - Math.max(0, c.v) / MAXV);
        else if (jy < -0.1) a = c.v > 0.5 ? -30 : (c.v > -REV ? 9 * jy : 0);
        c.v += a * dt;
        c.v -= c.v * (Math.abs(jy) > 0.1 ? 0.12 : 1.1) * dt;
        if (Math.abs(jy) <= 0.1) c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 3 * dt);
        if (hb) c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 20 * dt);
        c.steer += (jx - c.steer) * Math.min(1, dt * 7);
        const lim = (hb ? 0.95 : 0.62) / (1 + Math.abs(c.v) / 9);
        c.h -= (c.v / 2.7) * Math.tan(c.steer * lim) * dt;
        c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt;
        let hit = false;
        for (let it = 0; it < 3; it++) for (const s of [CAR_OFF, -CAR_OFF]) {
          const px = c.x + Math.sin(c.h) * s, pz = c.z + Math.cos(c.h) * s;
          let [ox, oz] = circleVsBoxes(px, pz, CAR_R);
          for (const o of cars) {
            if (o === c || o.dead || Math.abs(o.x - c.x) > 7 || Math.abs(o.z - c.z) > 7) continue;
            for (const s2 of [CAR_OFF, -CAR_OFF]) {
              const qx = o.x + Math.sin(o.h) * s2, qz = o.z + Math.cos(o.h) * s2, dx = px + ox - qx, dz = pz + oz - qz, d = Math.hypot(dx, dz);
              if (d < CAR_R * 2 && d > 1e-6) { ox += dx / d * (CAR_R * 2 - d); oz += dz / d * (CAR_R * 2 - d); }
            }
          }
          if (ox || oz) { c.x += ox; c.z += oz; hit = true; }
        }
        const cx0 = c.x, cz0 = c.z; (c === drv ? clampSea : clampLand)(c, 3); if (Math.abs(c.x - cx0) + Math.abs(c.z - cz0) > 1e-4) hit = true;
        if (hit) { if (v0 > 7 && c.dmgT <= 0) { c.dmgT = 0.45; dmgCar(c, (v0 - 5) * 1.6); if (c === drv) hurt((v0 - 5) * 0.35); } c.v *= Math.max(0, 1 - dt * 6); }
      };
      const enterCar = (c) => { if (c.sink || c.fl || c.dead) return; if (c.civ) { if (Math.abs(c.v) > 4) return note("Trop rapide !"); return ejectDriver(c); } if (c.pol) { c.ai = false; addW(1.2); } drv = c; swimming = para = false; pY = 0; player.visible = !!c.boat; climb = null; jumpH = jumpV = landT = danceT = idleT = 0; stepH = 0; P.vx = P.vz = 0; near = null; };
      const exitCar = () => {
        const c = drv, sx = Math.sin(c.h), sz = Math.cos(c.h), rx2 = -sz, rz2 = sx;
        const tries = [[rx2, rz2], [-rx2, -rz2], [-sx, -sz], [sx, sz]];
        let best = null;
        for (const d of c.boat ? [2.6, 4, 5.5, 7] : [2.2]) {
          for (const [ux, uz] of tries) {
            const px = c.x + ux * d, pz = c.z + uz * d, [ox, oz] = circleVsBoxes(px, pz, RAD);
            if (Math.abs(ox) + Math.abs(oz) < 1e-6 && !inSea(px, pz, -1)) { best = [px, pz]; break; }
          }
          if (best) break;
        }
        if (!best) best = [c.x + rx2 * 2.2, c.z + rz2 * 2.2];
        P.x = best[0]; P.z = best[1]; P.ry = c.h; P.vx = P.vz = 0; c.v = 0; c.steer = 0; drv = null; near = null; player.visible = true; player.rotation.set(0, c.h, 0);
        pY = -Math.min((c.sink || 0) + (c.fy || 0), 40);
        clampSea(); resolve(); clampSea();
      };
      // Forme réelle de l'obstacle : on tire des rayons pour trouver le vrai dessus et la vraie face (rochers ronds…).
      const probeRay = new THREE.Raycaster();
      const probeClimb = (b, c) => {
        const end = RAD + 0.14;
        c.fx = c.tx - c.nx * end; c.fz = c.tz - c.nz * end; c.ledgeW = 0.15 + c.ty;
        if (b.mesh) {
          try {
            b.mesh.updateMatrixWorld(true);
            probeRay.set(new THREE.Vector3(c.tx, c.ledgeW + 3, c.tz), new THREE.Vector3(0, -1, 0)); probeRay.far = 8;
            const down = probeRay.intersectObject(b.mesh, true)[0];
            if (down) {
              c.ledgeW = down.point.y;
              for (const dy of [0.1, 0.35, 0.6]) {
                probeRay.set(new THREE.Vector3(c.tx - c.nx * 3, c.ledgeW - dy, c.tz - c.nz * 3), new THREE.Vector3(c.nx, 0, c.nz)); probeRay.far = 6;
                const side = probeRay.intersectObject(b.mesh, true)[0];
                if (side) { c.fx = side.point.x; c.fz = side.point.z; break; }
              }
            }
          } catch { }
        }
        c.endD = Math.max(0.3, (c.tx - c.fx) * c.nx + (c.tz - c.fz) * c.nz);
        c.topOff = 0.15 + c.ty - c.ledgeW;
      };
      // Trajectoire du corps (position + hauteur) à l'instant t de l'escalade.
      const climbTrack = (c, t) => {
        const L = c.ty - c.sy, end = c.endD, d0 = (c.sx - c.fx) * c.nx + (c.sz - c.fz) * c.nz;
        let dk, yk;
        if (c.vault) {          // grande enjambée : un pied sur le support, on pousse dessus, l'autre suit
          dk = [[0, d0], [0.35, -0.26], [0.72, 0.14], [1, end]];
          yk = [[0, 0], [0.16, -0.07], [0.42, L * 0.22], [0.75, L * 0.9], [1, L]];
        } else if (c.mid) {     // mains sur le rebord, petite impulsion, un genou puis l'autre
          dk = [[0, d0], [0.22, -0.32], [0.55, -0.27], [0.78, 0.05], [1, end]];
          yk = [[0, 0], [0.16, -0.09], [0.52, L - 0.62], [0.76, L - 0.3], [1, L]];
        } else {                // saut d'accroche, traction, pied sur le rebord, on se redresse
          const hang = Math.max(0, L - 1.7);
          dk = [[0, d0], [0.18, -0.32], [0.55, -0.27], [0.76, -0.02], [1, end]];
          yk = [[0, 0], [0.1, -0.1], [0.24, hang + 0.1], [0.32, hang + 0.04], [0.6, L - 0.8], [0.76, L - 0.4], [1, L]];
        }
        const d = climbCurve(dk, t), k = climbRamp(t, 0, 0.25);
        const lat = c.nx ? c.sz + (c.tz - c.sz) * k : c.sx + (c.tx - c.sx) * k;
        return { x: c.nx ? c.fx + c.nx * d : lat, z: c.nz ? c.fz + c.nz * d : lat, y: c.sy + climbCurve(yk, t) };
      };
      // ---------- collisions (cercle contre rectangles) ----------
      const resolve = () => {
        // Déclenchement à l'approche d'une face : uniquement les rebords franchissables.
        if (!climb && !drv && !swimming && Math.hypot(P.vx, P.vz) > 1.15) {   // à pied ou en plein saut (saut + escalade)
          const vx = P.vx / Math.hypot(P.vx, P.vz), vz = P.vz / Math.hypot(P.vx, P.vz);
          for (const b of boxes) {
            const bTop = b.top !== undefined ? b.top : b.h + 0.12, relG = bTop - stepH, rel = bTop - (stepH + jumpH);   // rel : ce qu'il reste à grimper depuis les pieds (en l'air compris)
            if ((b.h > 2.0 && !b.cl) || relG < 0.6 || rel < (jumpH > 0.05 ? 0.35 : 0.6) || rel > 2.1) continue;
            const alongX = Math.abs(vx) >= Math.abs(vz);
            const cross = alongX ? P.z : P.x;
            const cMin = alongX ? b.z0 : b.x0, cMax = alongX ? b.z1 : b.x1;
            if (Math.abs(alongX ? vx : vz) < 0.82) continue;            // il faut courir franchement vers la face (pas la frôler en biais)
            const mg = Math.min(RAD * 0.9, (cMax - cMin) * 0.3);          // et pas par un coin : on le contourne
            if (cross < cMin + mg || cross > cMax - mg) continue;
            const face = alongX ? (vx > 0 ? b.x0 : b.x1) : (vz > 0 ? b.z0 : b.z1);
            const gap = alongX ? (vx > 0 ? face - P.x : P.x - face) : (vz > 0 ? face - P.z : P.z - face);
            if (gap < -RAD * 0.25 || gap > RAD + 0.38) continue;
            const tx = alongX ? face + Math.sign(vx) * (RAD + 0.14) : Math.max(b.x0 + RAD * 0.6, Math.min(b.x1 - RAD * 0.6, P.x));
            const tz = alongX ? Math.max(b.z0 + RAD * 0.6, Math.min(b.z1 - RAD * 0.6, P.z)) : face + Math.sign(vz) * (RAD + 0.14);
            const blocked = boxes.some(o => o !== b && tx > o.x0 - RAD * 0.65 && tx < o.x1 + RAD * 0.65 && tz > o.z0 - RAD * 0.65 && tz < o.z1 + RAD * 0.65 && (o.top !== undefined ? o.top : o.h + 0.12) >= bTop - 0.05);
            if (blocked) continue;
            const vault = rel < 1.05, mid = !vault && rel < 1.5, spd = Math.hypot(P.vx, P.vz);
            climb = { box: b, sx: P.x, sz: P.z, sy: stepH + jumpH, tx, tz, ty: b.top !== undefined ? b.top : b.h + 0.12, y: stepH + jumpH, t: 0, vault, mid, nx: alongX ? Math.sign(vx) : 0, nz: alongX ? 0 : Math.sign(vz), spd,
              duration: vault ? Math.max(0.62, Math.min(0.8, 0.45 + rel * 0.33)) : mid ? 1.0 + (rel - 1.05) * 0.3 : Math.max(1.3, Math.min(1.6, 0.8 + rel * 0.4)) };
            climbFx = 0; probeClimb(b, climb);
            jumpH = 0; jumpV = 0; jumpT = 0;      // le saut se fond dans l'escalade
            P.vx = P.vz = 0;
            break;
          }
        }
        let supported = 0;
        for (const b of boxes) {
                    const insideX = P.x > b.x0 - RAD * 0.35 && P.x < b.x1 + RAD * 0.35;
          const insideZ = P.z > b.z0 - RAD * 0.35 && P.z < b.z1 + RAD * 0.35;
          const bt = b.top !== undefined ? b.top : b.h + 0.12;
          if (insideX && insideZ && bt <= stepH + jumpH + 0.4) { supported = Math.max(supported, bt); if (b.h > 2.0 && !b.cl && jumpH > 0 && bt > stepH) { jumpH = Math.max(0, stepH + jumpH - bt); stepH = bt; if (!jumpH) { jumpV = 0; para = false; } } }   // trop haut pour être « avalé » : on doit l'escalader (ou sauter assez haut)
        }
        if (climb) supported = Math.max(supported, climb.sy);
  // dégâts de chute à l'atterrissage (depuis le point le plus haut)
  if (!(jumpH > 0)) P.bigFall = false;
  if (drv || para || climb) P.peak = 0;
  else if (jumpH > 0) P.peak = Math.max(P.peak || 0, stepH + jumpH);
  else if (P.peak) { const drop = P.peak - stepH; P.peak = 0; if (drop > 3.5 && !swimming) hurt(Math.min(60, Math.round((drop - 3.5) * 8))); }
        if (!climb) {
          if (supported >= stepH) { stepH = supported; stepV = 0; }
    else if (!drv && !swimming && !inside && !para && stepH + jumpH - supported > 3.5) {   // grande chute : une seule gravité, comme un long saut
      jumpH += stepH - supported; stepH = supported; stepV = 0; P.bigFall = true;   // la caméra suit la chute
    }
          else {                                                     // on tombe d'un rebord : la chute accélère
            if (stepV === 0) { fallFrom = stepH; stepV = 3; } stepV = Math.min(26, stepV + 40 * stepDt); const was = stepH; stepH = Math.max(supported, stepH - stepV * stepDt);
            if (stepH <= supported) { const drop = fallFrom - supported; if (drop > 3.5 && !swimming && !drv) { try { hurt(Math.min(60, Math.round((drop - 3.5) * 8))); } catch { } camBump = Math.max(camBump, 0.2); } if (was > 2 && stepV > 6) { camBump = Math.max(camBump, 0.12); landT = Math.max(landT, 0.4); } stepV = 0; }
          }
        }
        for (let it = 0; it < 2; it++) for (const b of boxes) {
          if (climb && b === climb.box) continue;
          if ((b.h <= 2.0 || b.cl) ? stepH >= (b.top !== undefined ? b.top - 0.01 : b.h) : stepH + jumpH >= b.h - 0.3) {
            const onX = P.x > b.x0 - RAD * 0.35 && P.x < b.x1 + RAD * 0.35;
            const onZ = P.z > b.z0 - RAD * 0.35 && P.z < b.z1 + RAD * 0.35;
            if (onX && onZ) continue;
          }
          const cx = Math.max(b.x0, Math.min(b.x1, P.x)), cz = Math.max(b.z0, Math.min(b.z1, P.z)), dx = P.x - cx, dz = P.z - cz, d2 = dx * dx + dz * dz;
          if (d2 >= RAD * RAD) continue;
          if (d2 > 1e-8) { const d = Math.sqrt(d2); P.x += dx / d * (RAD - d); P.z += dz / d * (RAD - d); }
          else { const l = P.x - b.x0, r = b.x1 - P.x, t = P.z - b.z0, bt = b.z1 - P.z, m = Math.min(l, r, t, bt); if (m === l) P.x = b.x0 - RAD; else if (m === r) P.x = b.x1 + RAD; else if (m === t) P.z = b.z0 - RAD; else P.z = b.z1 + RAD; }
        }
        for (const c of cars) if (!c.dead) for (const s of [CAR_OFF, -CAR_OFF]) {
          const dx = P.x - (c.x + Math.sin(c.h) * s), dz = P.z - (c.z + Math.cos(c.h) * s), d = Math.hypot(dx, dz), R = CAR_R + RAD;
          if (d < R && d > 1e-6) { P.x += dx / d * (R - d); P.z += dz / d * (R - d); }
        }
      };

      // ================= armes, police et niveau de recherche =================
      const WP = [
        { n: "Poings", ic: "👊", dmg: 25, rt: 0.42, mel: 1, ht: 0.02 },
        { n: "Pistolet", ic: "", dmg: 24, rt: 0.3, sp: 0.012, rg: 80, am: 36, ht: 0.05 },
        { n: "Pistolet-mitrailleur", ic: "", dmg: 11, rt: 0.085, sp: 0.045, rg: 60, am: 90, auto: 1, ht: 0.03 },
        { n: "Fusil à pompe", ic: "💥", dmg: 13, rt: 0.85, sp: 0.09, pel: 7, rg: 32, am: 16, ht: 0.15 },
        { n: "Fusil d'assaut", ic: "🎯", dmg: 19, rt: 0.12, sp: 0.022, rg: 110, am: 60, auto: 1, ht: 0.06 }];
      const own = [true, false, false, false, false], ammo = [0, 0, 0, 0, 0];
      let armor = 0, stam = 1, stamLock = false;   // gilet pare-balles et endurance (course)
      let hp = 100, heat = 0, wanted = 0, cur = 0, cool = 0, lost = 0, deadT = 0, deadKind = "", bust = 0, calmT = 0, spawnT = 2, aimT = 0, fireDown = false, fireEdge = false, hurtT = 0, noteT = 0, nearCop = false;
      const vD = new THREE.Vector3(), v3 = new THREE.Vector3();
      // --- tir façon GTA : visée, verrouillage, chargeurs, recul, roue des armes ---
      const MAG = [0, 12, 30, 6, 30], RLT = [0, 1.1, 1.6, 2.2, 1.9], clip = MAG.slice();
      let aimHeld = false, aimTog = false, lock = null, bloom = 0, kick = 0, rld = 0, relW = 0, markT = 0;
      ui.insertAdjacentHTML("afterbegin", '<div id="s2vig"></div><div id="s2dmg"></div>');
      ui.insertAdjacentHTML("beforeend", '<div id="s2uw"></div><div id="s2air"></div><div id="s2xh"></div><div class="s2note" id="s2note"></div><canvas id="s2rad" width="140" height="140"></canvas>' +
        '<div class="s2hp"><div class="s2st" id="s2st"></div><div class="s2bar"><i id="s2hpf"></i><b id="s2hpn"></b></div><div class="s2stam"><i id="s2staf"></i></div><div class="s2wp" id="s2wp"></div></div><button id="s2swp">🔄</button><button id="s2fire" aria-label="Tirer"><svg viewBox="0 0 24 24" width="36" height="36" fill="#fff" aria-hidden="true"><path d="M2 6h19l1 2v4h-8l-1 3h-3l-1 6H4l2-9-4-2z"/></svg></button><button id="s2run">🏃</button><button id="s2hb">🛑</button>');
      const xh = q("s2xh"), noteEl = q("s2note"), dmgEl = q("s2dmg"), stEl = q("s2st"), hpf = q("s2hpf"), hpn = q("s2hpn"), hpBar = hpf.parentNode, wpEl = q("s2wp"), rad = q("s2rad"), rc = rad.getContext("2d"), fireB = q("s2fire");
      const uwEl = q("s2uw"), airEl = q("s2air"), staf = q("s2staf");
      const note = (t) => { noteEl.textContent = t; noteEl.style.opacity = 1; noteT = 2.4; };
      const runB = q("s2run"), hbB = q("s2hb");
      const liftB = [["▲", "Space", "34%"], ["▼", "ShiftLeft", "48%"]].map(([t, code, top]) => { const b = document.createElement("button"); b.textContent = t; b.dataset.code = code; b.style.cssText = "position:absolute;right:16px;top:" + top + ";width:56px;height:56px;border-radius:50%;border:2px solid #fff8;background:#10192dcc;color:#fff;font-size:22px;touch-action:none;display:none"; ui.appendChild(b); return b; });
      if (coarse) { fireB.style.display = "block"; }   // mobile : course automatique (joystick à fond) et arme changée en touchant son nom
      // boutons tactiles : courir (maintenu) et frein à main (maintenu, en voiture) = mêmes touches que Maj et Espace
      const hold = (el, code) => { const set = v => { keys[code] = v; el.classList.toggle("on", v); };
        on(el, "pointerdown", e => { e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch { } set(true); });
        for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) on(el, ev, () => set(false)); };
      liftB.forEach(b => hold(b, b.dataset.code));
      hold(runB, "ShiftLeft"); hold(hbB, "Space");

      // --- gadgets fictifs de science-fiction, tenus dans la main droite ---
      const gunMesh = (t) => {
        const g = new THREE.Group();
        const shell = smat(t === 1 ? 0x26364b : t === 2 ? 0x35413d : t === 3 ? 0x34304b : 0x3e3540, 0.38);
        const dark = smat(0x171d28, 0.32), metal = smat(0x8b9aaa, 0.28);
        const accentColor = [0x000000, 0x42d9ff, 0x7dff9b, 0xb48cff, 0xffb45c][t] || 0x42d9ff;
        const accent = new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.15 });
        const b = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m || shell); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
        const orb = (r, x, y, z, m) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
        // Corps compact, poignée stylisée et noyau lumineux : chaque modèle a sa silhouette.
        if (t === 1) {
          b(0.16, 0.14, 0.34, 0, 0, 0.12); b(0.10, 0.18, 0.12, 0, -0.14, 0.02, dark);
          b(0.11, 0.05, 0.16, 0, 0.10, 0.12, metal); orb(0.055, 0, 0.015, 0.31, accent);
          b(0.19, 0.035, 0.08, 0, -0.005, -0.02, accent);
        } else if (t === 2) {
          b(0.19, 0.17, 0.42, 0, 0, 0.16); b(0.12, 0.20, 0.14, 0, -0.16, 0.02, dark);
          b(0.25, 0.06, 0.17, 0, 0.12, 0.10, metal); b(0.10, 0.10, 0.12, 0, 0.015, 0.42, dark);
          orb(0.07, 0, 0.02, 0.36, accent); b(0.24, 0.035, 0.10, 0, -0.015, -0.08, accent);
        } else if (t === 3) {
          b(0.17, 0.16, 0.58, 0, 0, 0.23); b(0.12, 0.19, 0.16, 0, -0.15, 0.03, dark);
          b(0.11, 0.08, 0.34, 0, 0.12, 0.28, metal); b(0.25, 0.045, 0.18, 0, -0.005, 0.18, accent);
          orb(0.065, 0, 0.01, 0.57, accent); b(0.08, 0.07, 0.16, 0, 0.02, -0.13, dark);
        } else {
          b(0.25, 0.20, 0.48, 0, 0, 0.18); b(0.14, 0.22, 0.17, 0, -0.17, 0.00, dark);
          b(0.34, 0.09, 0.23, 0, 0.12, 0.15, metal); b(0.16, 0.10, 0.18, 0, 0.01, 0.48, dark);
          orb(0.095, 0, 0.02, 0.42, accent); b(0.30, 0.045, 0.12, 0, -0.015, -0.09, accent);
          for (const s of [-1, 1]) { b(0.055, 0.13, 0.23, s * 0.17, 0.015, 0.16, accent); }
        }
        return g;
      };
      const holdGun = (ch, t) => { const g = gunMesh(t); g.userData.sta2Weapon = true; g.position.set(0, -0.86, 0.02); g.rotation.x = Math.PI / 2; ch.armR.add(g); return g; };
      const myGuns = [null, 1, 2, 3, 4].map(t => t ? holdGun(pl, t) : null);
      let playerColt = null;
      let coltPickupTemplate = null;
      // --- armes 2, 3 et 4 : modèles GLB (Quaternius, CC0) à la racine du dépôt ---
      // Convention du jeu pour une arme : canon vers +Z, dessus vers +Y, poignée près de l'origine.
      // Les GLB ont le canon vers +X : on les tourne de -90° autour de Y et on les met à l'échelle (len = longueur voulue).
      const GUN_GLB = {
        // gx = où la main tient l'arme, en fraction de la longueur depuis l'arrière (0 = crosse, 1 = bouche du canon)
        // gy = hauteur de la prise, en fraction de la hauteur depuis le bas. Calculé sur la taille réelle du modèle.
        2: { f: "smg.glb", len: 0.60, gx: 0.30, gy: 0.42 },
        3: { f: "shotgun.glb", len: 0.85, gx: 0.26, gy: 0.46 },
        4: { f: "assault-rifle.glb", len: 0.85, gx: 0.33, gy: 0.42 }
      };
      const gunGlbTpl = {};
      const buildGlbGun = (t, pickup) => {
        const d = GUN_GLB[t], tpl = gunGlbTpl[t];
        if (!d || !tpl) return null;
        const m = tpl.clone(true);
        m.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(m), size = new THREE.Vector3(), ctr = new THREE.Vector3();
        box.getSize(size); box.getCenter(ctr);
        if (!(size.x > 0.0001)) return null;
        const inner = new THREE.Group(); inner.add(m);
        if (pickup) inner.position.set(-ctr.x, -ctr.y, -ctr.z);
        else inner.position.set(-(box.min.x + d.gx * size.x), -(box.min.y + d.gy * size.y), -ctr.z);   // la poignée du modèle tombe pile sur la main
        const out = new THREE.Group(); out.rotation.y = -Math.PI / 2; out.scale.setScalar(d.len / size.x); out.add(inner);
        const root = new THREE.Group(); root.add(out);
        root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
        return root;
      };
      // --- armurerie : le mur est construit avant la fin du chargement des GLB, on le remplit donc à nouveau quand ils arrivent ---
      const wallGuns = [];
      const displayGun = (t) => {
        if (t === 1 && coltPickupTemplate) {
          const m = coltPickupTemplate.clone(true); m.updateMatrixWorld(true);
          const b = new THREE.Box3().setFromObject(m), sz = new THREE.Vector3(), c = new THREE.Vector3(); b.getSize(sz); b.getCenter(c);
          const md = Math.max(sz.x, sz.y, sz.z);
          if (md > 0.0001) { m.position.sub(c); const inner = new THREE.Group(); inner.add(m); inner.scale.setScalar(0.62 / md); const root = new THREE.Group(); root.add(inner); root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); return root; }
        }
        return buildGlbGun(t, true) || gunMesh(t);
      };
      const fillWallGun = (w) => { while (w.h.children.length) w.h.remove(w.h.children[0]); const gm = displayGun(w.t); gm.scale.setScalar(2.2); gm.position.z = -0.6; w.h.add(gm); };
      const refreshWallGuns = () => wallGuns.forEach(fillWallGun);
      // Applique un GLB d'arme chargé : remplace l'arme en main du joueur et les pastilles déjà posées au sol.
      const applyGlbGun = (t, scene3) => {
        scene3.traverse(o => {
          if (!o.isMesh || !o.material) return;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(mt => {
            if (mt.metalness !== undefined) mt.metalness = Math.min(mt.metalness, 0.25);   // sans métal à 100 %, l'arme n'est plus noire
            if (mt.color && Math.max(mt.color.r, mt.color.g, mt.color.b) < 0.08) mt.color.setRGB(0.05 + mt.color.r * 2.5, 0.05 + mt.color.g * 2.5, 0.055 + mt.color.b * 2.5);
            mt.needsUpdate = true;
          });
        });
        gunGlbTpl[t] = scene3;
        const hg = myGuns[t];
        if (hg) { const g2 = buildGlbGun(t, false); if (g2) { while (hg.children.length) hg.remove(hg.children[0]); hg.add(g2); } }
        if (typeof picks !== "undefined") for (const pick of picks) {
          if (pick.t !== t || !pick.it) continue;
          const gm = buildGlbGun(t, true); if (!gm) continue;
          while (pick.it.children.length) pick.it.remove(pick.it.children[0]);
          gm.scale.setScalar(2.6); gm.position.z = -0.6; pick.it.add(gm);
        }
        refreshWallGuns();   // met aussi à jour le mur d'armes de l'Ammu-Nation
      };
      const selW = (i) => { if (!own[i]) return; if (i !== cur) rld = 0; cur = i; myGuns.forEach((g, j) => { if (g) g.visible = j === i && !(j === 1 && playerColt); }); if (playerColt) playerColt.visible = i === 1; };
      const cyc = (d) => { let i = cur; for (let n = 0; n < 5; n++) { i = (i + d + 5) % 5; if (own[i]) return selW(i); } };
      selW(0);
      const applyExtra = () => {
        if (!extra) return;
        for (let i = 1; i < 5; i++) { own[i] = !!(extra.own && extra.own[i]); ammo[i] = own[i] ? Math.max(0, +(extra.ammo && extra.ammo[i]) || 0) : 0; }
        for (let i = 4; i >= 0; i--) if (own[i]) { selW(i); break; }
      };
      applyExtra();

      const gfx = document.createElement("style");
      xh.innerHTML = "<i class='d'></i><i class='t' style='--a:0deg'></i><i class='t' style='--a:90deg'></i><i class='t' style='--a:180deg'></i><i class='t' style='--a:270deg'></i><i class='r'></i><i class='h'></i><i class='x' style='--a:45deg'></i><i class='x' style='--a:135deg'></i><i class='x' style='--a:225deg'></i><i class='x' style='--a:315deg'></i>";
      gfx.textContent = "#s2xh i{position:absolute;display:block;box-sizing:border-box;left:0;top:0}#s2xh .d{width:4px;height:4px;margin:-2px;border-radius:50%;background:var(--c);box-shadow:0 0 0 1px #000a}#s2xh .t,#s2xh .x{width:2px;height:8px;margin:-4px -1px;background:var(--c);box-shadow:0 0 0 1px #000a;transform:rotate(var(--a)) translateY(calc(-4px - var(--g)))}#s2xh .r,#s2xh .h{display:none;border-radius:50%}#s2xh .r{width:calc(var(--g)*2);height:calc(var(--g)*2);margin:calc(var(--g)*-1);border:2px solid var(--c);filter:drop-shadow(0 0 1px #000)}#s2xh.shot .r{display:block}#s2xh.shot .t{display:none}#s2xh.foe{--c:#ff3b30}#s2xh .h{width:58px;height:58px;margin:-29px;background:conic-gradient(var(--hc) var(--hp),#0008 0);-webkit-mask:radial-gradient(circle,#0000 24px,#000 25px);mask:radial-gradient(circle,#0000 24px,#000 25px)}#s2xh.lock .h{display:block}#s2xh .x{display:none;height:10px;margin-top:-5px;transform:rotate(var(--a)) translateY(-11px)}#s2xh.hit .x{display:block;background:#fff}#s2xh.kill .x{display:block;background:#ff2a1a;height:14px}#s2aim{position:absolute;right:100px;bottom:34px;width:54px;height:54px;border-radius:50%;border:2px solid #ffffffaa;background:#10151fcc;color:#fff;font-size:24px;pointer-events:auto;touch-action:none}#s2wheel{position:absolute;inset:0;display:none;background:#0008;pointer-events:auto;z-index:30}#s2wheel button{position:absolute;width:92px;height:92px;margin:-46px;border-radius:50%;border:3px solid #ffffff55;background:#10151fe6;color:#fff;font:700 11px sans-serif}#s2wheel button.on{border-color:#ffd24a}#s2wheel button:disabled{opacity:.3}";
      if (coarse) gfx.textContent += ".s2tip{display:none!important}";
      ui.appendChild(gfx);
      const wheel = document.createElement("div"); wheel.id = "s2wheel"; ui.appendChild(wheel);
      const aimB = document.createElement("button"); aimB.id = "s2aim"; aimB.textContent = "🎯"; if (coarse) ui.appendChild(aimB);
      const flash = new THREE.PointLight(0xffc860, 0, 9); scene.add(flash);
      const closeWheel = () => { wheel.style.display = "none"; };
      const openWheel = () => {
        setFire(false); wheel.textContent = "";
        WP.forEach((w, i) => {
          const b = document.createElement("button"), a = i / 5 * Math.PI * 2 - Math.PI / 2;
          b.style.left = "calc(50% + " + Math.cos(a) * 118 + "px)"; b.style.top = "calc(50% + " + Math.sin(a) * 118 + "px)";
          b.textContent = w.ic + " " + w.n + (i && own[i] ? " " + ammo[i] : ""); b.disabled = !own[i]; if (i === cur) b.className = "on";
          const pick = e => { e.preventDefault(); e.stopPropagation(); selW(i); closeWheel(); };
          b.onpointerdown = pick; b.onpointerenter = () => { if (!coarse && own[i]) { selW(i); for (const o of wheel.children) o.className = o === b ? "on" : ""; } };
          wheel.appendChild(b);
        });
        wheel.style.display = "block";
      };
      const reload = () => { if (!cur || rld > 0 || clip[cur] >= Math.min(MAG[cur], ammo[cur])) return; rld = RLT[cur]; relW = cur; note("Rechargement…"); };
      // cible la plus proche du centre de l'écran, sans mur devant ; les policiers passent en premier
      const findLock = () => {
        cam.getWorldDirection(vD);
        let best = null, score = 0.9;
        for (const k of cops.concat(peds)) {
          if (!k.on || k.dead) continue;
          const x = k.x - cam.position.x, y = 1.2 - cam.position.y, z = k.z - cam.position.z, d = Math.hypot(x, y, z);
          if (d > Math.min(WP[cur].rg, 45)) continue;
          const dot = (x * vD.x + y * vD.y + z * vD.z) / d;
          if (dot < 0.9 || rayBoxes(cam.position, v3.set(x / d, y / d, z / d), d) < d - 0.5) continue;
          const sc = dot + (k.ped ? 0 : 0.05);
          if (sc > score) { score = sc; best = k; }
        }
        return best;
      };
      // --- effets : traînées de balles, éclairs de bouche ---
      const fx = [], tGeo = new THREE.BoxGeometry(0.035, 0.035, 1), tMat = new THREE.MeshBasicMaterial({ color: 0xffe9a0, fog: false }), cMat = new THREE.MeshBasicMaterial({ color: 0xff9a70, fog: false });
      const pMats = {}, puff = (x, y, z, s, life, col) => { const k = col || 0xffffff; const m = pMats[k] || (pMats[k] = new THREE.SpriteMaterial({ map: glowTex, color: k, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.scale.setScalar(s); scene.add(sp); fx.push({ m: sp, l: life, L: life, s }); };
      const tracer = (ax, ay, az, bx, by, bz, mm) => { const m = new THREE.Mesh(tGeo, mm || tMat); m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); m.scale.z = Math.hypot(bx - ax, by - ay, bz - az); m.lookAt(bx, by, bz); scene.add(m); fx.push({ m, l: 0.07, L: 0.07, t: 1 }); };

      // --- navigation : rues = grille 5 × 5, plus court chemin (BFS) quand un immeuble gêne ---
      const RL = [-56, -28, 0, 28, 56];
      const XL = [...RL, EX - 28, EX, EX + 28];
      const vNode = (i, j) => i >= 0 && j >= 0 && (i < 5 ? j < 5 : i < 8 && j >= 1 && j <= 3);
      const vEdge = (i, j, a, b) => vNode(a, b) && !(Math.min(i, a) === 4 && Math.max(i, a) === 5 && j !== 2);   // un seul passage : le pont
      const near1 = (L, v) => L.reduce((b, x, i) => Math.abs(x - v) < Math.abs(L[b] - v) ? i : b, 0);
      const nI = v => near1(XL, v), nJ = (v, i) => i > 4 ? Math.max(1, Math.min(3, near1(RL, v))) : near1(RL, v);
      const rndNode = island => island ? [5 + (Math.random() * 3) | 0, 1 + (Math.random() * 3) | 0] : [(Math.random() * 5) | 0, (Math.random() * 5) | 0];
      const segHit = (x0, z0, x1, z1, b, m) => {
        let t0 = 0, t1 = 1; const dx = x1 - x0, dz = z1 - z0;
        for (const [p, qq, lo, hi] of [[dx, x0, b.x0 - m, b.x1 + m], [dz, z0, b.z0 - m, b.z1 + m]]) {
          if (Math.abs(p) < 1e-9) { if (qq < lo || qq > hi) return false; continue; }
          let a = (lo - qq) / p, c = (hi - qq) / p; if (a > c) { const t = a; a = c; c = t; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return false;
        } return true;
      };
      const clear = (x0, z0, x1, z1) => { for (const b of boxes) if (b.h >= 2 && segHit(x0, z0, x1, z1, b, 0.35)) return false; return true; };
      const nav = (x, z, tx, tz) => {
        if (clear(x, z, tx, tz)) return [tx, tz];
        const a = nI(x), b = nJ(z, a), c = nI(tx), d = nJ(tz, c); if (a === c && b === d) return [tx, tz];
        const prev = {}, K = (i, j) => i * 5 + j, Q = [[a, b]]; prev[K(a, b)] = -1;
        while (Q.length) { const [i, j] = Q.shift(); if (i === c && j === d) break; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + di, nj = j + dj; if (!vEdge(i, j, ni, nj) || prev[K(ni, nj)] !== undefined) continue; prev[K(ni, nj)] = K(i, j); Q.push([ni, nj]); } }
        let st = K(c, d); if (prev[st] === undefined) return [tx, tz];
        while (prev[st] !== K(a, b) && prev[st] !== -1) st = prev[st];
        return [XL[(st / 5) | 0], RL[st % 5]];
      };
      const spawnPt = () => { let best = [30, 30], bd = 0; for (let n = 0; n < 14; n++) { const x = RL[(Math.random() * 5) | 0] + (Math.random() - 0.5) * 3, z = RL[(Math.random() * 5) | 0] + (Math.random() - 0.5) * 3, d = Math.hypot(x - P.x, z - P.z); if (d > 38 && d < 80) return [x, z]; if (d > bd) { bd = d; best = [x, z]; } } return best; };

      // --- policiers à pied ---
      const cops = [];
      const placeCop = (x, z, patrol, rifle) => {
        let k = cops.find(o => !o.on && !o.patrol);
        if (!k) { if (cops.length >= 11) return null;
          const c = makeChar({ shirt: 0x2a4a9a, pants: 0x16203a, skin: [0xf0bd98, 0xc68642, 0x8d5524][cops.length % 3], hair: 0x22160f, cap: 0x16203a, shades: true, belt: 0x000000, hairStyle: "short", long: true, tie: 0x0a0a0a, s: 1.02 });
          k = { c, gp: holdGun(c, 1), gr: holdGun(c, 4), id: cops.length * 1.7, ph: 0, ry: 0 }; cops.push(k); registerCharacter(c.g, "police", 1); }
        Object.assign(k, { on: true, dead: false, hp: rifle ? 90 : 60, x, z, fall: 0, look: 0, los: false, sh: 1, patrol: !!patrol, rifle: !!rifle, hx: x, hz: z, nt: [x, z] });
        k.gp.visible = !rifle; k.gr.visible = !!rifle; k.c.g.visible = true; k.c.g.rotation.x = 0; k.c.g.position.set(x, 0.15, z); return k;
      };
      

      // --- voitures de police (pool) ---
      const pcars = [];
      const mkPolice = () => {
        const m = makeCar(0xf1f3f6), o = { x: 900, z: 900, h: 0, v: 0, steer: 0, m, pol: true, on: false, ai: false, drop: false, stk: 0, rev: 0 };
        const bx = (w, h, d, mm, x, y, z) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mm); e.position.set(x, y, z); m.g.add(e); return e; };
        bx(1.93, 0.22, 2.4, smat(0x14161c, 0.5), 0, 0.64, 0.1); bx(1, 0.1, 0.32, smat(0x14161c, 0.5), 0, 1.55, -0.3);
        o.rm = new THREE.MeshBasicMaterial({ color: 0xff2a2a }); o.bm = new THREE.MeshBasicMaterial({ color: 0x2a6bff });
        bx(0.46, 0.12, 0.3, o.rm, -0.25, 1.62, -0.3); bx(0.46, 0.12, 0.3, o.bm, 0.25, 1.62, -0.3);
        m.g.visible = false; m.g.position.set(900, 0, 900); cars.push(o); pcars.push(o); return o;
      };
      const park = (c) => { c.on = false; c.ai = false; c.m.g.visible = false; c.x = c.z = 900; c.v = 0; c.m.g.position.set(900, 0, 900); };
      const aiCar = (c, dt) => {
        c.nl = (c.nl || 0) - dt; if (c.nl <= 0 || !c.nt) { c.nl = 0.3; c.nt = nav(c.x, c.z, disg.hidden ? disg.lx : P.x, disg.hidden ? disg.lz : P.z); }
        const err = ang(c.h, Math.atan2(c.nt[0] - c.x, c.nt[1] - c.z)), d = Math.hypot((disg.hidden ? disg.lx : P.x) - c.x, (disg.hidden ? disg.lz : P.z) - c.z);
        let jx = clamp1(-err * 2.2, -1, 1), jy = Math.abs(err) > 1.9 ? 0.4 : 1;
        if (c.v > 15 || (Math.abs(err) > 0.7 && c.v > 8)) jy = 0;
        if (d < 8 && !drv) jy = c.v > 4 ? -0.6 : 0;
        if (Math.abs(c.v) < 1.2 && jy > 0) c.stk += dt; else c.stk = Math.max(0, c.stk - dt);
        if (c.stk > 1.2) { c.rev = 1.1; c.stk = 0; }
        if (c.rev > 0) { c.rev -= dt; jy = -0.9; jx = -jx; }
        driveCar(c, jx, jy, dt);
      };

      // --- voitures dans l'eau : flottaison → envahissement → naufrage → épave ---
      // 1) elle flotte FLOAT_T s (moteur noyé : peu de puissance, direction molle) : on peut encore reculer vers la rive ou sortir ;
      // 2) l'eau envahit l'habitacle : elle s'enfonce lentement, le nez en avant ; 3) elle repose au fond, puis disparaît.
      const FLOAT_T = 4, SEABED = 7, SINK_V = 2.6;
      const resetWater = (c) => { c.fl = 0; c.wt = 0; c.fy = 0; c.sink = 0; c.sv = 0; c.rest = 0; c.pt = 0; c.rl = 0; c.wy = 0; };
      const recycleCar = (c) => {
        resetWater(c); c.v = 0; c.steer = 0;
        if (c.home) { c.x = c.home[0]; c.z = c.home[1]; c.h = c.home[2]; }
        else if (pcars.includes(c)) { park(c); return; }
        else { const sp = spawnPt(); c.x = sp[0]; c.z = sp[1]; c.h = 0; }   // voiture volée : retour dans une rue
        syncCar(c, 0);
      };
      const splash = (c, power) => {
        try {
          for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; puff(c.x + Math.cos(a) * 1.6, 0.1, c.z + Math.sin(a) * 1.6, 1.4 + power, 0.55, 0xdff6ff); }
          puff(c.x, 0.4, c.z, 3 + power * 1.5, 0.45, 0xffffff);
        } catch { }
      };
      const startFloat = (c) => {
        if (c.fl || c.sink) return;
        const sp = Math.abs(c.v); c.fl = 1; c.wt = 0; c.fy = 0; c.sv = 0; c.rest = 0;
        splash(c, Math.min(2, sp / 8)); c.v *= sp > 12 ? 0.5 : 0.75;
        if (c === drv) { air = 10; note("🌊 Dans l'eau ! Recule vite ou sors (E)"); }
      };
      const endFloat = (c) => { resetWater(c); syncCar(c, 0); };
      // conduite à flot : très peu de puissance, direction molle, forte résistance de l'eau
      const floatCar = (c, jx, jy, dt) => {
        const a = jy > 0.1 ? 6 * jy : jy < -0.1 ? 5 * jy : 0;
        c.v += a * dt; c.v -= c.v * 1.5 * dt; c.v = clamp1(c.v, -4, 6);
        c.steer += (jx - c.steer) * Math.min(1, dt * 3);
        c.h -= (c.v / 2.7) * Math.tan(c.steer * 0.4) * dt;
        c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt; clampSea(c, 3);
      };
      const sinkTick = (dt) => {
        for (const c of cars) {
          if (!c.fl && !c.sink) continue;
          const id = c.id0 || (c.id0 = Math.random() * 6);
          if (c.fl) {   // elle flotte : elle se pose dans l'eau, tangue, puis le nez plonge un peu avant le naufrage
            c.wt += dt; c.fy += (0.4 - c.fy) * Math.min(1, dt * 3);
            const k = clamp1((c.wt - 2) / (FLOAT_T - 2), 0, 1);
            c.pt = 0.035 * Math.sin(tm * 2.1 + id) + 0.22 * k; c.rl = 0.05 * Math.sin(tm * 1.6 + id);
            if (c !== drv) { c.v *= Math.max(0, 1 - dt * 1.8); c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt; clampSea(c, 3); }
            c.bub = (c.bub || 0) - dt;
            if (c.bub <= 0 && Math.abs(c.v) > 1.2) { c.bub = 0.14; try { puff(c.x - Math.sin(c.h) * 1.8, 0.1, c.z - Math.cos(c.h) * 1.8, 1.2, 0.5, 0xeaffff); } catch { } }
            if (c.wt >= FLOAT_T) { c.fl = 0; c.sink = 0.01; c.sv = 0; c.rest = 0; if (c === drv) note("💦 L'eau envahit la voiture ! Sors (E) !"); }
          } else {   // elle coule : accélération douce jusqu'au fond, nez en avant, puis épave au fond
            if (c.sink < SEABED) { c.sv = Math.min(SINK_V, c.sv + 1.3 * dt); c.sink = Math.min(SEABED, c.sink + c.sv * dt); }
            else { c.sv = 0; c.rest += dt; }
            c.pt += (0.5 - c.pt) * Math.min(1, dt * 1.2); c.rl += (0.18 - c.rl) * Math.min(1, dt * 1.2);
            c.v *= Math.max(0, 1 - dt * 2.5); c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt; clampSea(c, 3);
            if (c !== drv && c.rest > 3) { recycleCar(c); continue; }
          }
          c.wy = -(c.fy + c.sink) + (c.fl ? 0.05 * Math.sin(tm * 3 + id) : 0);
          if (c !== drv) syncCar(c, 0);
        }
      };
      // --- état des voitures : dégâts, fumée, feu, explosion ---
      const dmgCar = (c, n) => {
        if (c.dead || c.sink || c.fl || c.x > 800) return;
        c.hp = (c.hp == null ? 100 : c.hp) - n;
        if (c === drv) c.byP = true;
        if (c.hp <= 0) explode(c);
      };
      const placeCiv = (o) => {
        for (let n = 0; n < 25; n++) {
          const A = [(Math.random() * 5) | 0, (Math.random() * 5) | 0], B = nextNode([-9, -9], A), ax = RL[A[0]], az = RL[A[1]];
          let dx = RL[B[0]] - ax, dz = RL[B[1]] - az; const L = Math.hypot(dx, dz), t = 0.2 + Math.random() * 0.5; dx /= L; dz /= L;
          o.a = A; o.b = B; o.x = ax + dx * L * t - dz * 2.2; o.z = az + dz * L * t + dx * 2.2; o.h = Math.atan2(dx, dz);
          if (Math.hypot(o.x - P.x, o.z - P.z) > 25 && cars.every(c => c === o || c.dead || Math.hypot(c.x - o.x, c.z - o.z) > 10)) break;
        }
      };
      const explode = (c) => {
        c.hp = 0; c.dead = true; c.rt = 15; c.wasCiv = c.wasCiv || !!c.civ; const wasDrv = c === drv;
        if (wasDrv) exitCar();
        c.v = 0; c.civ = false; c.ai = false; if (c.pol) c.on = false;
        if (c.byP || wasDrv) addW(c.pol ? 0.6 : 1);   // détruire une voiture (ou en faire exploser une en conduisant) attire la police
        c.byP = false;
        for (let i = 0; i < 10; i++) puff(c.x + (Math.random() - 0.5) * 3, 0.6 + Math.random() * 1.8, c.z + (Math.random() - 0.5) * 3, 3 + Math.random() * 3, 0.9, i % 2 ? 0xff8a2a : 0xffd070);
        puff(c.x, 1.2, c.z, 10, 0.45, 0xffffff);
        c.m.g.visible = false;
        const dP = Math.hypot(P.x - c.x, P.z - c.z);
        if (!drv && dP < 7) hurt(Math.round(75 * (1 - dP / 7)));
        for (const k of cops.concat(peds)) if (k.on && !k.dead && Math.hypot(k.x - c.x, k.z - c.z) < 6) hitCop(k, 200);
        for (const o of cars) if (o !== c && !o.dead && o.x < 800 && Math.hypot(o.x - c.x, o.z - c.z) < 6) { o.byP = o.byP || wasDrv; dmgCar(o, 45); }
      };
      const reviveCar = (c) => {
        c.dead = false; c.hp = 100; c.dmgT = 0; c.warn = false;
        recycleCar(c);
        if (pcars.includes(c)) return;
        c.m.g.visible = true;
        if (c.wasCiv) { c.civ = true; placeCiv(c); }
        syncCar(c, 0);
      };

      // --- état du joueur : recherche, dégâts, mort, arrestation ---
      const addW = (x) => { heat = Math.min(5, heat + x); lost = 0; calmT = 0; };   // comme STA I : chaque délit ajoute de la « chaleur », les étoiles = chaleur arrondie
      const die = (kind) => {
        if (deadT > 0) return; deadT = 3.4; deadKind = kind; fireDown = false; revealDisguise(false);
        if (dlg) { dlg = null; dEl.style.display = "none"; ui.classList.remove("dlgOn"); }
        banner(kind === "bust" ? "🚔 BUSTED" : kind === "drown" ? "🌊 NOYÉ" : "💀 WASTED", kind === "bust" ? "Armes confisquées · −20 % d'argent" : "−10 % d'argent"); if (drv) exitCar();
      };
      const hurt = (n) => { if (flying) return; if (deadT > 0) return; if (disg.on) revealDisguise(true); let dm = n * (drv ? 0.6 : 1); if (armor > 0) { const ab = Math.min(armor, dm); armor -= ab; dm -= ab; } hp -= dm; hurtT = 0.35; if (hp <= 0) { hp = 0; die("dead"); } };
      const calm = (all) => {
        for (const k of cops) { if (k.patrol) { if (all) { k.on = true; k.dead = false; k.hp = 60; k.x = k.hx; k.z = k.hz; k.c.g.visible = true; k.c.g.rotation.x = 0; } } else { k.on = false; k.c.g.visible = false; } }
        for (const c of pcars) if (c.on && c !== drv) park(c);
      };
      // ================= combat aérien : hélicos de police (4 étoiles et plus) et armes des hélicos =================
      // Le choix mitrailleuse / missiles vaut pour ton hélico ET pour ceux de la police.
      const HWKEY = SKEY + ".hweapon";
      let hWeap = "mg"; try { if (localStorage.getItem(HWKEY) === "missile") hWeap = "missile"; } catch { }
      const mkAirBtn = (css) => { const b = document.createElement("button"); b.style.cssText = "position:absolute;right:16px;border:2px solid #fff8;color:#fff;pointer-events:auto;touch-action:none;display:none;z-index:5;" + css; ui.appendChild(b); return b; };
      const hwB = mkAirBtn("top:20%;width:56px;height:56px;border-radius:50%;background:#10192dcc;font-size:24px");
      const hfB = mkAirBtn("bottom:96px;width:70px;height:70px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff7a59,#b8242b);font:800 14px system-ui,sans-serif");
      hfB.textContent = "TIR";
      let hFire = false, hKey = false, hCool = 0;
      const setHW = () => { hwB.textContent = hWeap === "mg" ? "🔫" : "🚀"; hwB.title = "Arme des hélicos (V)"; };
      const swapHW = () => {
        hWeap = hWeap === "mg" ? "missile" : "mg"; try { localStorage.setItem(HWKEY, hWeap); } catch { }
        setHW(); note(hWeap === "mg" ? "🔫 Hélicos : mitrailleuses" : "🚀 Hélicos : missiles");
      };
      setHW(); tap(hwB, swapHW);
      tap(hfB, () => { hFire = true; });
      for (const ev of ["pointerup", "pointercancel", "pointerleave"]) on(hfB, ev, () => { hFire = false; });
      on(window, "keydown", e => { if (typing(e)) return; if (e.code === "KeyF") hKey = true; else if (e.code === "KeyV" && !e.repeat) swapHW(); });
      on(window, "keyup", e => { if (e.code === "KeyF") hKey = false; });
      on(window, "blur", () => { hFire = hKey = false; });

      const boom = (x, y, z) => {
        for (let i = 0; i < 9; i++) puff(x + (Math.random() - 0.5) * 3, y + (Math.random() - 0.5) * 2, z + (Math.random() - 0.5) * 3, 2.5 + Math.random() * 3, 0.6, i % 2 ? 0xff8a2a : 0xffd070);
        puff(x, y, z, 8, 0.3, 0xffffff); amb.impact(x, y, z);
      };
      const missiles = [], msGeo = new THREE.BoxGeometry(0.22, 0.22, 1.2), msMat = new THREE.MeshBasicMaterial({ color: 0x3a3f46 });
      const launch = (ax, ay, az, bx, by, bz, mine) => {
        const d = Math.hypot(bx - ax, by - ay, bz - az) || 1, sp = mine ? 55 : 28, m = new THREE.Mesh(msGeo, msMat);
        m.position.set(ax, ay, az); m.lookAt(bx, by, bz); scene.add(m);
        missiles.push({ m, vx: (bx - ax) / d * sp, vy: (by - ay) / d * sp, vz: (bz - az) / d * sp, life: Math.min(2.5, d / sp + (mine ? 0 : 0.35)), mine, smoke: 0 });
      };

      const phs = [];
      const mkPheli = () => {
        const g = new THREE.Group(), o = Object.assign({ g, x: 900, y: 60, z: 900, h: 0, on: false, leaving: false, hp: 120, cd: 2, burst: 0, side: phs.length ? -1 : 1 }, buildHeli(g));
        const lamp = (col, x) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.5), new THREE.MeshBasicMaterial({ color: col })); l.position.set(x, 3.4, 0.3); g.add(l); return l; };
        o.r = lamp(0xff2a2a, -0.6); o.b = lamp(0x2a6bff, 0.6); g.visible = false; phs.push(o); return o;
      };
      const phHide = (o) => { o.on = false; o.leaving = false; o.g.visible = false; o.x = o.z = 900; };
      let phWait = 0;
      const airClear = () => { phs.forEach(phHide); missiles.forEach(k => scene.remove(k.m)); missiles.length = 0; phWait = 0; mLock = null; };

      // dégâts sur le joueur : en vol c'est l'hélico qui encaisse, en voiture la voiture aussi
      const airHurt = (n) => {
        if (deadT > 0) return;
        if (flying) {
          heli.hp = (heli.hp == null ? 100 : heli.hp) - n; hurtT = 0.35;
          if (heli.hp <= 0) { boom(heli.x, heli.y + 1.5, heli.z); heliStop(); heli.g.visible = false; heli.y = 0; die("dead"); note("🚁 Hélico détruit : fais-le revenir au garage"); }
          return;
        }
        if (drv) dmgCar(drv, n * 0.8);
        hurt(n);
      };

      const hitPheli = (o, n) => {
        o.hp -= n;
        if (o.hp > 0) return;
        boom(o.x, o.y + 1.5, o.z); phHide(o); phWait = 20; addW(0.5); note("💥 Hélico de police abattu");
      };
      const blast = (x, y, z, mine) => {
        boom(x, y, z);
        if (mine) {
          for (const o of phs) if (o.on && Math.hypot(o.x - x, o.y + 1.5 - y, o.z - z) < 7) hitPheli(o, 70);
          if (y < 6) {
            for (const k of cops.concat(peds)) if (k.on && !k.dead && Math.hypot(k.x - x, k.z - z) < 6) hitCop(k, 200);
            for (const c of cars) if (!c.dead && c.x < 800 && c !== drv && Math.hypot(c.x - x, c.z - z) < 6) { c.byP = true; dmgCar(c, 80); }
          }
          return;
        }
        const py = flying ? heli.y + 1.5 : 1.2, d = Math.hypot(P.x - x, py - y, P.z - z), r = flying ? 6 : 5;
        if (d < r) airHurt(Math.round(28 * (1 - 0.6 * d / r)));
      };

      // visée assistée : la cible hostile la plus proche devant l'hélico
      const heliAim = () => {
        const fx0 = Math.sin(heli.h), fz0 = Math.cos(heli.h); let best = null, bd = 80;
        const look = (x, y, z, t) => { const dx = x - heli.x, dz = z - heli.z, d = Math.hypot(dx, dz); if (d < bd && d > 1 && (dx * fx0 + dz * fz0) / d > 0.85) { bd = d; best = { x, y, z, t }; } };
        for (const o of phs) if (o.on) look(o.x, o.y + 1.5, o.z, o);
        if (!best) { for (const k of cops) if (k.on && !k.dead) look(k.x, 1.1, k.z, k); for (const c of pcars) if (c.on && !c.dead) look(c.x, 0.9, c.z, c); }
        return best;
      };
      // ---------- verrouillage des missiles (façon GTA) ----------
      const lockEl = document.createElement("div");
      lockEl.style.cssText = "position:absolute;left:0;top:0;width:52px;height:52px;margin:-26px 0 0 -26px;border:3px solid #ff3b30;box-shadow:0 0 6px #000;display:none;pointer-events:none;z-index:4";
      ui.appendChild(lockEl);
      let mLock = null;
      const lockV = new THREE.Vector3();
      const tgPos = (t) => ({ x: t.ref.x, y: t.kind === "heli" ? t.ref.y + 1.5 : t.kind === "cop" ? 1.1 : 0.9, z: t.ref.z });
      const tgAlive = (t) => t.kind === "heli" ? t.ref.on : t.kind === "cop" ? t.ref.on && !t.ref.dead : !t.ref.dead && !t.ref.sink && t.ref.x < 800 && (!t.ref.pol || t.ref.on);
      // distance et alignement devant l'hélico ; null si hors du cône, trop loin ou caché par un immeuble
      const lockScore = (t, cone, range) => {
        const q0 = tgPos(t), dx = q0.x - heli.x, dy = q0.y - heli.y - 1.3, dz = q0.z - heli.z, d = Math.hypot(dx, dz), d3 = Math.hypot(d, dy);
        if (d < 3 || d > range) return null;
        const dot = (dx * Math.sin(heli.h) + dz * Math.cos(heli.h)) / d;
        if (dot < cone || rayBoxes({ x: heli.x, y: heli.y + 1.3, z: heli.z }, { x: dx / d3, y: dy / d3, z: dz / d3 }, d3) < d3 - 2) return null;
        return d + (1 - dot) * 60;
      };
      // priorité aux hélicos et à la police, les autres véhicules ensuite
      const findMissileLock = () => {
        const list = [];
        for (const o of phs) list.push({ ref: o, kind: "heli", pr: 0 });
        for (const k of cops) list.push({ ref: k, kind: "cop", pr: 0 });
        for (const c of cars) if (c !== cars[0] && !(c.m && c.m.ship)) list.push({ ref: c, kind: "car", pr: c.pol ? 0 : 1 });
        let best = null, bs = 1e9;
        for (const t of list) { if (!tgAlive(t)) continue; const sc = lockScore(t, 0.55, 110); if (sc !== null && sc + t.pr * 500 < bs) { bs = sc + t.pr * 500; best = t; } }
        // on garde la cible actuelle tant qu'elle reste devant (évite que le viseur saute)
        if (mLock && tgAlive(mLock) && (!best || best.pr >= mLock.pr) && lockScore(mLock, 0.35, 130) !== null) return mLock;
        return best;
      };
      const lockTick = () => {
        const prev = mLock && mLock.ref;
        mLock = flying && hWeap === "missile" && deadT <= 0 ? findMissileLock() : null;
        if (!mLock) { lockEl.style.display = "none"; return; }
        if (mLock.ref !== prev) note("🎯 Cible verrouillée");
        const q0 = tgPos(mLock); lockV.set(q0.x, q0.y, q0.z).project(cam);
        const vis = lockV.z < 1 && Math.abs(lockV.x) < 1 && Math.abs(lockV.y) < 1;
        lockEl.style.display = vis ? "block" : "none";
        if (vis) { lockEl.style.left = (lockV.x + 1) * 50 + "%"; lockEl.style.top = (1 - lockV.y) * 50 + "%"; lockEl.style.transform = "rotate(" + ((tm * 90) % 360) + "deg)"; }
      };
      const heliFire = () => {
        const t = hWeap === "missile" ? mLock && Object.assign(tgPos(mLock), { t: mLock.ref }) : heliAim(), sx = heli.x + Math.sin(heli.h) * 3, sy = heli.y + 1.3, sz = heli.z + Math.cos(heli.h) * 3;
        const tx = t ? t.x : heli.x + Math.sin(heli.h) * 40, ty = t ? t.y : Math.max(0, heli.y - 8), tz = t ? t.z : heli.z + Math.cos(heli.h) * 40;
        if (hWeap === "missile") { hCool = 1.2; launch(sx, sy, sz, tx, ty, tz, true); missiles[missiles.length - 1].tg = mLock; if (mLock) missiles[missiles.length - 1].life = 4; addW(0.3); return; }
        hCool = 0.11; addW(0.04); amb.shot(2, sx, sy, sz, heli.h); puff(sx, sy, sz, 1, 0.06);
        tracer(sx, sy, sz, tx + (Math.random() - 0.5), ty + (Math.random() - 0.5), tz + (Math.random() - 0.5));
        if (!t) return;
        if (phs.includes(t.t)) hitPheli(t.t, 5); else if (pcars.includes(t.t)) { t.t.byP = true; dmgCar(t.t, 9); } else hitCop(t.t, 25);
      };

      const phShoot = (o, dt) => {
        o.cd -= dt;
        if (o.cd > 0 || disg.hidden || inside || deadT > 0) return;
        const sx = o.x + Math.sin(o.h) * 3, sy = o.y + 1.2, sz = o.z + Math.cos(o.h) * 3;
        const tx = P.x, ty = flying ? heli.y + 1.5 : 1.2, tz = P.z, d = Math.hypot(tx - sx, ty - sy, tz - sz);
        if (d > 55 || rayBoxes({ x: sx, y: sy, z: sz }, { x: (tx - sx) / d, y: (ty - sy) / d, z: (tz - sz) / d }, d) < d - 1) { o.cd = 0.3; return; }
        if (hWeap === "missile") { launch(sx, sy, sz, tx, ty, tz, false); o.cd = 4.5; return; }
        if (o.burst <= 0) o.burst = 7;
        const hit = Math.random() < (drv || flying ? 0.22 : 0.3);
        tracer(sx, sy, sz, tx + (hit ? 0 : (Math.random() - 0.5) * 5), hit ? ty : ty - Math.random(), tz + (hit ? 0 : (Math.random() - 0.5) * 5), cMat);
        puff(sx, sy, sz, 1, 0.06); amb.shot(2, sx, sy, sz, o.h);
        if (hit) airHurt(3);
        o.cd = --o.burst > 0 ? 0.16 : 2.2;
      };

      const airTick = (dt) => {
        // renforts à partir de 4 étoiles (2 hélicos à 5) ; ils restent à 3 et repartent à 2 ou moins
        const want = wanted >= 5 ? 2 : wanted >= 4 ? 1 : 0;
        phWait = Math.max(0, phWait - dt);
        if (want && deadT <= 0 && phWait <= 0 && phs.filter(o => o.on).length < want) {
          const o = phs.find(k => !k.on) || mkPheli(), a = Math.random() * Math.PI * 2;
          Object.assign(o, { on: true, leaving: false, hp: 120, cd: 2.5, burst: 0, x: P.x + Math.cos(a) * 70, y: 45, z: P.z + Math.sin(a) * 70 });
          o.g.visible = true; phWait = 3; note("🚁 Hélico de police en approche !");
        }
        for (const o of phs) {
          if (!o.on) continue;
          if (wanted <= 2 || deadT > 0) o.leaving = true; else o.leaving = false;
          const cx = disg.hidden ? disg.lx : inside ? o.x : P.x, cz = disg.hidden ? disg.lz : inside ? o.z : P.z;
          const a = tm * 0.25 * o.side + (o.side > 0 ? 0 : Math.PI);
          let gx = cx + Math.cos(a) * 20, gz = cz + Math.sin(a) * 20, gy = Math.max(flying ? heli.y + 2 : 15, roofUnder(o.x, o.z, 100) + 6);
          if (o.leaving) { const dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz) || 1; gx = o.x + dx / d * 30; gz = o.z + dz / d * 30; gy = 70; }
          const dx = gx - o.x, dz = gz - o.z, d = Math.hypot(dx, dz), step = Math.min(d, (o.leaving ? 26 : 21) * dt);
          if (d > 0.01) { o.x += dx / d * step; o.z += dz / d * step; }
          o.y += clamp1(gy - o.y, -9 * dt, 14 * dt);
          const face = o.leaving ? Math.atan2(dx, dz) : Math.atan2(P.x - o.x, P.z - o.z);
          o.h += ang(o.h, face) * Math.min(1, dt * 3);
          o.g.position.set(o.x, o.y, o.z); o.g.rotation.set(0.06, o.h, 0);
          o.rotor.rotation.y += 22 * dt; o.tail.rotation.x += 30 * dt; if (o.mixer) o.mixer.update(dt);
          const fl = Math.sin(tm * 14) > 0; o.r.visible = fl; o.b.visible = !fl;
          if (o.leaving) { if (Math.hypot(o.x - P.x, o.z - P.z) > 110) phHide(o); }
          else phShoot(o, dt);
        }
        hCool -= dt;
        lockTick();
        if (flying && deadT <= 0 && (hFire || hKey) && hCool <= 0) heliFire();
        for (let i = missiles.length - 1; i >= 0; i--) {
          const k = missiles[i], p = k.m.position;
          let direct = false;
          if (k.tg && tgAlive(k.tg)) {
            const q0 = tgPos(k.tg), dx = q0.x - p.x, dy = q0.y - p.y, dz = q0.z - p.z, d = Math.hypot(dx, dy, dz) || 1, sp = 55, f = Math.min(1, dt * 7);
            direct = d < Math.max(2.5, sp * dt * 1.2);
            if (!direct) {
              k.vx += (dx / d * sp - k.vx) * f; k.vy += (dy / d * sp - k.vy) * f; k.vz += (dz / d * sp - k.vz) * f;
              const n = sp / (Math.hypot(k.vx, k.vy, k.vz) || 1); k.vx *= n; k.vy *= n; k.vz *= n;
              k.m.lookAt(p.x + k.vx, p.y + k.vy, p.z + k.vz);
            } else p.set(q0.x, q0.y, q0.z);
          }
          if (!direct) { p.x += k.vx * dt; p.y += k.vy * dt; p.z += k.vz * dt; }
          k.life -= dt;
          if ((k.smoke -= dt) <= 0) { k.smoke = 0.04; puff(p.x, p.y, p.z, 0.8, 0.3, 0xffb060); }
          let hit = direct || k.life <= 0 || p.y <= 0.1 || boxes.some(b => p.y < b.h && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1);
          if (!hit) hit = k.mine ? phs.some(o => o.on && Math.hypot(o.x - p.x, o.y + 1.5 - p.y, o.z - p.z) < 3) : Math.hypot(P.x - p.x, (flying ? heli.y + 1.5 : 1.2) - p.y, P.z - p.z) < 1.8;
          if (hit) { scene.remove(k.m); missiles.splice(i, 1); if (direct) { const t = k.tg; if (t.kind === "heli") hitPheli(t.ref, 120); else if (t.kind === "car") { t.ref.byP = true; dmgCar(t.ref, 150); } else hitCop(t.ref, 200); } blast(p.x, Math.max(0.3, p.y), p.z, k.mine); }
        }
        hfB.style.display = flying ? "block" : "none";
        hwB.style.display = flying || phs.some(o => o.on) ? "block" : "none";
      };

      const respawn = () => {
        if (inside) leaveNow(inside, true);
        const b = deadKind === "bust", sp = b ? [14, -3.4] : [-42, 25.5];
        P.x = sp[0]; P.z = sp[1]; P.vx = P.vz = 0; P.ry = 0; pY = 0; air = 10; swimming = false; hp = 100; armor = 0; stam = 1; stamLock = false; wanted = 0; heat = 0; lost = 0; bust = 0;
        if (b) { for (let i = 1; i < 5; i++) { own[i] = false; ammo[i] = 0; } selW(0); }
        story.money = Math.round(story.money * (b ? 0.8 : 0.9)); saveStory(); hud(); calm(true); airClear(); player.rotation.x = 0; player.rotation.z = 0; clampIsland();
      };

      // --- tir ---
      const rayBoxes = (o, d, maxT) => {
        let best = maxT;
        for (const b of boxes) {
          let t0 = 0, t1 = best;
          for (const [p, qq, lo, hi] of [[d.x, o.x, b.x0, b.x1], [d.y, o.y, 0, b.h], [d.z, o.z, b.z0, b.z1]]) {
            if (Math.abs(p) < 1e-9) { if (qq < lo || qq > hi) { t1 = -1; break; } continue; }
            let a = (lo - qq) / p, c = (hi - qq) / p; if (a > c) { const t = a; a = c; c = t; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) { t1 = -1; break; }
          }
          if (t1 >= t0 && t0 < best) best = t0;
        }
        return best;
      };
      const hitCop = (k, dmg) => {
        if (k.dead) return; if (k.ped) { k.hp -= dmg; k.flee = 6; scare(k.x, k.z, 24, k.hp <= 0 ? 7 : 5); if (k.hp <= 0) { k.dead = true; k.fall = 0; k.rm = 5; story.money += 4 + ((Math.random() * 7) | 0); hud(); addW(0.9); } return; } k.hp -= dmg; addW(0.1);
        if (k.hp <= 0) { k.dead = true; k.fall = 0; k.rm = 4; addW(0.8); story.money += 20; hud(); if (own[1]) ammo[1] = Math.min(ammo[1] + 6, WP[1].am * 3); }
      };
      const fire = () => { if (flying) return;
        const w = WP[cur]; if (deadT > 0 || dlg) return;
        cam.getWorldDirection(vD); P.ry = Math.atan2(vD.x, vD.z); aimT = 1.4;
        if (w.mel) { cool = w.rt; addW(0.02); let bk = null, bd = 2.6; for (const k of cops.concat(peds)) { if (!k.on || k.dead) continue; const d = Math.hypot(k.x - P.x, k.z - P.z); if (d < bd && (k.x - P.x) * vD.x + (k.z - P.z) * vD.z > 0) { bd = d; bk = k; } } if (bk) { hitCop(bk, w.dmg); puff(bk.x, 1.3, bk.z, 0.8, 0.12, 0xffd0a0); }
          else if (!inside) for (const id in MP.av) { const q = MP.av[id]; if (!q.on || (q.veh && q.veh !== 5)) continue; if (Math.hypot(q.x - P.x, q.z - P.z) < 2.6 && (q.x - P.x) * vD.x + (q.z - P.z) * vD.z > 0) { mpHit(id, w.dmg); puff(q.x, 1.3, q.z, 0.8, 0.12, 0xffd0a0); break; } }
          return; }
        const rg = inside && inside.range;   // stand de tir de l'Ammu-Nation : munitions illimitées, aucune alerte
        if (ammo[cur] <= 0 && !rg) { cool = 0.35; note("Plus de munitions !"); return; }
        if (!rg && clip[cur] <= 0) { reload(); return; }
        if (!rg) { clip[cur]--; ammo[cur]--; alarmT = 4; scare(P.x, P.z, 42, 5.5); }
        cool = w.rt;
        const aiming = aimHeld || aimTog, sp = w.sp * (aiming ? 0.4 : 1) + bloom * (w.pel ? 0.2 : 1);
        bloom = Math.min(0.05, bloom + (w.auto ? 0.006 : 0.014));
        kick += [0, 0.022, 0.009, 0.07, 0.014][cur] * (aiming ? 0.6 : 1);
        flash.position.set(P.x + Math.sin(P.ry), 1.5, P.z + Math.cos(P.ry)); flash.intensity = 2.5;
        let marked = 0;
        const mx = P.x + Math.sin(P.ry) * 0.75, my = 1.45, mz = P.z + Math.cos(P.ry) * 0.75, o = cam.position;
        for (let n = 0; n < (w.pel || 1); n++) {
          v3.set(vD.x + (Math.random() - 0.5) * sp * 2, vD.y + (Math.random() - 0.5) * sp * 2, vD.z + (Math.random() - 0.5) * sp * 2).normalize();
          let t = rayBoxes(o, v3, w.rg + camD), tgt = null; if (v3.y < 0) t = Math.min(t, -o.y / v3.y);
          for (const k of cops.concat(peds)) {
            if (!k.on || k.dead) continue; const cx = k.x - o.x, cy = 1.1 - o.y, cz = k.z - o.z, tt = cx * v3.x + cy * v3.y + cz * v3.z; if (tt < 1 || tt > t) continue;
            const px = cx - v3.x * tt, py = cy - v3.y * tt, pz = cz - v3.z * tt; if (px * px + py * py + pz * pz < 0.7) { t = tt; tgt = k; }
          }
          let hc = null;
          if (!tgt) for (const c of cars) {
            if (c === drv || c.dead || c.x > 800) continue;
            const cx = c.x - o.x, cy = 0.9 - o.y, cz = c.z - o.z, tt = cx * v3.x + cy * v3.y + cz * v3.z; if (tt < 1 || tt > t) continue;
            const px = cx - v3.x * tt, py = cy - v3.y * tt, pz = cz - v3.z * tt; if (px * px + py * py + pz * pz < 2.6) { t = tt; hc = c; }
          }
          let rt = null;
          if (rg) for (const tg of inside.targets) {
            const cx = tg.x - o.x, cy = tg.y - o.y, cz = tg.z - o.z, tt = cx * v3.x + cy * v3.y + cz * v3.z; if (tt < 1 || tt > t) continue;
            const px = cx - v3.x * tt, py = cy - v3.y * tt, pz = cz - v3.z * tt; if (px * px + py * py + pz * pz < 0.36) { t = tt; rt = tg; tgt = null; hc = null; }
          }
          const pl2 = rg ? null : mpRay(o, v3, t);
          if (pl2) {
            t = pl2.t; tgt = null; hc = null;
            const hx = pl2.q.x - o.x, hy = 1.65 - o.y, hz = pl2.q.z - o.z, ht = hx * v3.x + hy * v3.y + hz * v3.z;
            const head = !pl2.q.veh && (hx - v3.x * ht) ** 2 + (hy - v3.y * ht) ** 2 + (hz - v3.z * ht) ** 2 < 0.07;
            mpHit(pl2.id, w.dmg * (head ? (w.pel ? 1.5 : 2.5) : 1)); marked = Math.max(marked, 1);
          }
          const ex = o.x + v3.x * t, ey = o.y + v3.y * t, ez = o.z + v3.z * t;
          if (!tgt && !hc && !rt && !pl2) amb.impact(ex, ey, ez);
          if (hc) { hc.byP = true; if (hc.civ) addW(0.25); dmgCar(hc, w.dmg * 0.7 * (w.pel ? 0.5 : 1)); }
          tracer(mx, my, mz, ex, ey, ez); puff(ex, ey, ez, 0.5, 0.18, tgt || pl2 ? 0xff5030 : 0xffe0a0);
          if (tgt) {
            const hx = tgt.x - o.x, hy = 1.65 - o.y, hz = tgt.z - o.z, ht = hx * v3.x + hy * v3.y + hz * v3.z;
            const head = (hx - v3.x * ht) ** 2 + (hy - v3.y * ht) ** 2 + (hz - v3.z * ht) ** 2 < 0.07;
            hitCop(tgt, w.dmg * (head ? (w.pel ? 1.5 : 2.5) : 1));
            if (head) puff(tgt.x, 1.7, tgt.z, 0.9, 0.2, 0xff2010);
            marked = Math.max(marked, tgt.dead ? 2 : 1); if (tgt.dead && lock === tgt) lock = null;
          } if (rt) rt.hit();
        }
        if (marked) { markT = marked === 2 ? 0.35 : 0.12; xh.classList.toggle("kill", marked === 2); xh.classList.add("hit"); }
        puff(mx, my, mz, 1.1, 0.06);
        amb.shot(cur, mx, my, mz, P.ry);
        if (!rg) addW(w.ht);   // chaque tir fait monter la chaleur (comme STA I) : sans délit, la police ne bouge pas
      };
      const setFire = (v) => { if (v && !fireDown) fireEdge = true; fireDown = v; };
      on(window, "keydown", e => {
        if (typing(e) || e.repeat) return;
        if (e.code === "Space") { e.preventDefault(); setFire(true); }
        else if (e.code === "KeyQ") cyc(1);
        else if (e.code === "KeyX") reload();
        else if (e.code === "Tab") { e.preventDefault(); if (!drv && !dlg) openWheel(); }
        else if (/^Digit[1-5]$/.test(e.code)) selW(+e.code.slice(5) - 1);
      });
      on(window, "keyup", e => { if (e.code === "Space") setFire(false); else if (e.code === "Tab") closeWheel(); });
      // souris : clic droit maintenu = viser, clic gauche pendant la visée = tirer
      const mouse = e => { if (e.pointerType !== "mouse") return; const was = aimHeld; aimHeld = !!(e.buttons & 2); if (aimHeld || was) setFire(aimHeld && !!(e.buttons & 1)); };
      on(canvas, "pointerdown", mouse); on(canvas, "pointermove", mouse); on(window, "pointerup", mouse); on(window, "blur", () => { aimHeld = false; closeWheel(); });
      on(aimB, "pointerdown", e => { e.preventDefault(); e.stopPropagation(); aimTog = !aimTog; });
      on(canvas, "wheel", e => { if (!drv) cyc(e.deltaY > 0 ? 1 : -1); }, { passive: true });
      on(fireB, "pointerdown", e => { e.preventDefault(); setFire(true); }); on(fireB, "pointerup", () => setFire(false)); on(fireB, "pointercancel", () => setFire(false)); on(fireB, "pointerleave", () => setFire(false));
      tap(q("s2swp"), () => cyc(1));
      if (coarse) { wpEl.style.pointerEvents = "auto"; wpEl.style.cursor = "pointer"; tap(wpEl, openWheel); tap(wheel, closeWheel); }   // toucher le nom de l'arme : arme suivante

      // --- objets à ramasser : armes (pastilles dorées) et soins (pastilles vertes) ---
      let picks = [];
      const mkPick = (x, z, t) => {
        const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 28), new THREE.MeshBasicMaterial({ color: t === 5 ? 0x5bff8a : t === 6 ? 0x5ab8ff : 0xffd24a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.2; g.add(ring);
        const it = new THREE.Group(); it.position.y = 1.1; g.add(it);
        if (t === 5) { const wm = smat(0xffffff, 0.5), rm = smat(0xd62828, 0.5), bb = (w, h, d, m) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); it.add(e); }; bb(0.7, 0.5, 0.7, wm); bb(0.5, 0.14, 0.72, rm); bb(0.14, 0.5, 0.72, rm); }
        else if (t === 6) { const vm = smat(0x2b4a7a, 0.6), vb = (w, h, d, m, y) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); e.position.y = y || 0; it.add(e); }; vb(0.7, 0.8, 0.3, vm); vb(0.5, 0.22, 0.34, smat(0xd9dde3, 0.5), 0.1); }
        else if (t === 1 && coltPickupTemplate) { const gm = coltPickupTemplate.clone(true); gm.name = "STA2_Colt_Ground_Pickup"; gm.scale.setScalar(1.05); gm.rotation.set(Math.PI / 2, 0, 0); gm.position.z = -0.6; it.add(gm); }
        else { const gm = buildGlbGun(t, true) || gunMesh(t); gm.scale.setScalar(2.6); gm.position.z = -0.6; it.add(gm); }
        picks.push({ x, z, t, g, it, ten: 0 });
      };
      [[28, -28, 5], [-28, -3, 5]].forEach(p => mkPick(p[0], p[1], p[2]));
      const take = (p) => {
        if ((p.t === 5 && hp >= 100) || (p.t === 6 && armor >= 100)) return;   // pleine santé : on laisse la trousse
        p.ten = 45; p.g.visible = false;
        if (p.t === 6) { armor = 100; return note("🛡️ Gilet pare-balles"); }
        if (p.t === 5) { hp = Math.min(100, hp + 50); return note("❤️ +50 santé"); }
        const w = WP[p.t]; if (!own[p.t]) { own[p.t] = true; ammo[p.t] = w.am; if (cur === 0) selW(p.t); note(w.ic + " " + w.n + " ramassé"); } else { ammo[p.t] = Math.min(ammo[p.t] + w.am, w.am * 3); note("+ munitions"); }
        saveStory();
      };

      // --- policiers : comportement ---
      const copShoot = (k, d) => {
        const sx = k.x + Math.sin(k.ry) * 0.7, sz = k.z + Math.cos(k.ry) * 0.7, hit = Math.random() < clamp1(0.62 - d * 0.009 + wanted * 0.03 - (drv ? 0.15 : 0), 0.08, 0.7);
        tracer(sx, 1.4, sz, P.x + (hit ? 0 : (Math.random() - 0.5) * 3), hit ? 1.2 : Math.random() * 1.5, P.z + (hit ? 0 : (Math.random() - 0.5) * 3), cMat);
        puff(sx, 1.4, sz, 0.9, 0.06); if (hit) hurt(k.rifle ? 7 : 5);
      };
      // Un policier qui court sur un obstacle bas (muret, caisse, rocher) saute par-dessus au lieu de rester bloqué.
      const tryCopHop = (k, nt) => {
        const mx = nt[0] - k.x, mz = nt[1] - k.z, md = Math.hypot(mx, mz); if (md < 1.5) return false;
        const alongX = Math.abs(mx) >= Math.abs(mz), sx = Math.sign(alongX ? mx : mz);
        for (const b of boxes) {
          if (b.cl || b.h > 1.5 || b.h < 0.5) continue;
          const cx = clamp1(k.x, b.x0, b.x1), cz = clamp1(k.z, b.z0, b.z1);
          if (Math.hypot(k.x - cx, k.z - cz) > RAD + 0.25) continue;
          const crossIn = alongX ? (k.z > b.z0 && k.z < b.z1) : (k.x > b.x0 && k.x < b.x1);
          if (!crossIn) continue;
          const thick = alongX ? b.x1 - b.x0 : b.z1 - b.z0; if (thick > 4) continue;
          const towards = alongX ? (sx > 0 ? k.x < b.x0 : k.x > b.x1) : (sx > 0 ? k.z < b.z0 : k.z > b.z1); if (!towards) continue;
          const tx = alongX ? (sx > 0 ? b.x1 + RAD + 0.2 : b.x0 - RAD - 0.2) : k.x, tz = alongX ? k.z : (sx > 0 ? b.z1 + RAD + 0.2 : b.z0 - RAD - 0.2);
          if (boxes.some(o => o !== b && tx > o.x0 - RAD * 0.8 && tx < o.x1 + RAD * 0.8 && tz > o.z0 - RAD * 0.8 && tz < o.z1 + RAD * 0.8)) continue;
          const top = b.top !== undefined ? b.top : b.h + 0.12;
          k.hop = { sx: k.x, sz: k.z, tx, tz, t: 0, dur: 0.5 + top * 0.25, peak: top + 0.2 };
          return true;
        }
        return false;
      };
      const copUpdate = (k, dt) => {
        const g = k.c.g;
        if (k.dead) { k.fall = Math.min(1, k.fall + dt * 3); g.rotation.x = -k.fall * 1.5; k.rm -= dt; if (k.rm <= 0) { k.on = false; g.visible = false; g.rotation.x = 0; } return; }
        if (k.hop) {   // saut par-dessus un obstacle bas
          const h = k.hop; h.t = Math.min(1, h.t + dt / h.dur);
          const e = h.t * h.t * (3 - 2 * h.t);
          k.x = h.sx + (h.tx - h.sx) * e; k.z = h.sz + (h.tz - h.sz) * e;
          k.ry += ang(k.ry, Math.atan2(h.tx - h.sx, h.tz - h.sz)) * Math.min(1, dt * 14);
          g.position.set(k.x, 0.15 + Math.sin(Math.PI * h.t) * h.peak, k.z); g.rotation.y = k.ry;
          if (g.userData.s2Actor) g.userData.s2Actor.speed = 5.2;
          if (h.t >= 1) k.hop = null;
          return;
        }
        const TP = disg.hidden ? { x: disg.lx, z: disg.lz } : P, dx = TP.x - k.x, dz = TP.z - k.z, d = Math.hypot(dx, dz);
        if (disg.on && Math.hypot(P.x - k.x, P.z - k.z) < 2.2) revealDisguise(true);   // un policier tombe nez à nez avec le caillou
        k.look -= dt; if (k.look <= 0) { k.look = 0.3; k.los = !disg.hidden && d < 65 && clear(k.x, k.z, P.x, P.z); k.nt = k.los ? [P.x, P.z] : nav(k.x, k.z, TP.x, TP.z); }
        let sp = 0, face = k.ry, atk = false;
        if (wanted > 0 && deadT <= 0) {
          const rg = k.rifle ? 22 : 12; atk = k.los && d < (k.rifle ? 70 : 45);
          if (atk && d < rg) { sp = 2; const s = Math.sin(tm * 0.8 + k.id); k.x += -dz / d * s * sp * dt; k.z += dx / d * s * sp * dt; face = Math.atan2(dx, dz); }
          else { const mx = k.nt[0] - k.x, mz = k.nt[1] - k.z, md = Math.hypot(mx, mz) || 1; sp = 5.2; k.x += mx / md * sp * dt; k.z += mz / md * sp * dt; face = atk ? Math.atan2(dx, dz) : Math.atan2(mx, mz); }
          if (sp > 3 && tryCopHop(k, k.nt)) return;
          const [ox, oz] = circleVsBoxes(k.x, k.z, RAD); k.x += ox; k.z += oz; clampLand(k, 1.2);
          if (atk) { k.sh -= dt; if (k.sh <= 0) { k.sh = (k.rifle ? 0.55 : 1.1) + Math.random() * 0.5; copShoot(k, d); } }
          if (!drv && Math.hypot(P.x - k.x, P.z - k.z) < 1.8) nearCop = true;   // distance au VRAI joueur (pas au point de recherche quand il est caché sous le costume)
          if (drv && Math.abs(drv.v) > 5 && Math.hypot(k.x - drv.x, k.z - drv.z) < 2.1) hitCop(k, 200);   // écrasé
        } else if (k.patrol) face += Math.sin(tm * 0.4 + k.id) * dt * 0.8;
        k.ph += sp * dt * 1.6; const sw = Math.sin(k.ph) * Math.min(1, sp / 5) * 0.9;
        k.c.legL.rotation.x = sw; k.c.legR.rotation.x = -sw; k.c.armL.rotation.x = -sw; k.c.armR.rotation.x = atk ? -1.5 : -sw * 0.6 - 0.3;
        if (g.userData.s2Actor) { g.userData.s2Actor.speed = sp; g.userData.s2Actor.aimTarget = atk ? 1 : 0; g.userData.s2Actor.aimSupport = 0; }
        k.ry += ang(k.ry, face) * Math.min(1, dt * 10); g.position.set(k.x, 0.15, k.z); g.rotation.y = k.ry;
      };

      // ================= passants et circulation =================
      let alarmT = 0;
      const pick = a => a[(Math.random() * a.length) | 0];
      const pedOpts = () => { const f = Math.random() < 0.5; return {
        shirt: pick([0xd64545, 0x3f7fd6, 0x58b368, 0xe8c547, 0xf2f2f2, 0x8e5bd0, 0x2d2d33, 0xe88a3c]), pants: pick([0x26374e, 0x3a3a46, 0x5a4632, 0x1d1f24, 0x6b7f9a]),
        skin: pick([0xf0bd98, 0xe0a47c, 0xc68642, 0x8d5524, 0x5c3a21]), hair: pick([0x22160f, 0x3a2a1c, 0x7a5a2a, 0xc9a14a, 0x111111, 0xb0b0b0]),
        hairStyle: f ? pick(["long", "bun", "short"]) : pick(["short", "short", "bald", "afro"]), skirt: f && Math.random() < 0.4 ? pick([0x7a2e4a, 0x2e4a7a, 0x222222]) : 0,
        coat: Math.random() < 0.2 ? pick([0x3a3f4a, 0x6b4a2b, 0x7a1f1f]) : 0, bag: Math.random() < 0.3 ? pick([0x2e4a7a, 0x7a2e2e, 0x222222]) : 0,
        cap: Math.random() < 0.2 ? pick([0xc0392b, 0x2e86c1, 0x222222]) : null, beard: !f && Math.random() < 0.2, shades: Math.random() < 0.15, long: Math.random() < 0.5, s: 0.9 + Math.random() * 0.2 }; };
      // passants : ils suivent un réseau de trottoirs (coins de blocs reliés par des passages piétons), s'arrêtent, regardent,
      // traversent quand la rue est libre, esquivent les voitures lancées et paniquent en groupe quand ça tire ou qu'on blesse quelqu'un
      const peds = [], PH = 8.7, PL = PH * 2, cI = v => Math.max(0, Math.min(3, Math.round(v / PITCH + 1.5)));
      const perim = u => { u = ((u % (4 * PL)) + 4 * PL) % (4 * PL); const s = (u / PL) | 0, t = u - s * PL - PH; return s === 0 ? [t, -PH] : s === 1 ? [PH, t] : s === 2 ? [-t, PH] : [-PH, -t]; };
      const PN4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const SWK = i => cc(i >> 1) + ((i & 1) ? PH : -PH);            // coordonnée d'un coin de trottoir (0..7)
      const pedSegD = (px, pz, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, l = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l)); return Math.hypot(px - ax - vx * t, pz - az - vz * t); };
      // la rue est-elle libre pour traverser de (ax,az) à (bx,bz) ? on prédit où seront les voitures dans les 3 prochaines secondes
      const crossSafe = (ax, az, bx, bz) => {
        for (const c of cars) {
          if (c.x > 800 || c.dead || Math.abs(c.v) < 2) continue;
          for (let t = 0; t <= 3; t += 0.5) if (pedSegD(c.x + Math.sin(c.h) * c.v * t, c.z + Math.cos(c.h) * c.v * t, ax, az, bx, bz) < 3.6) return false;
        }
        return true;
      };
      // trottoirs de l'île Aurore : colonnes 8..11, rangées 2..5 ; on passe le pont par les rangées 3 et 4
      const PX = i => i < 8 ? SWK(i) : EX + [-22.7, -5.3, 5.3, 22.7][i - 8];
      const pv = (i, j) => i >= 0 && j >= 0 && j < 8 && (i < 8 || (i < 12 && j >= 2 && j <= 5));
      const isBridge = (i, a) => Math.min(i, a) === 7 && Math.max(i, a) === 8;
      // prochain coin : tout droit de préférence, demi-tour rare, traversée selon le goût du passant (k.xp)
      const pickNext = (k) => {
        const i = k.ni, j = k.nj, opts = []; let tot = 0;
        for (const [di, dj] of PN4) {
          const a = i + di, b = j + dj; if (!pv(a, b) || (isBridge(i, a) && j !== 3 && j !== 4)) continue;
          const cross = !isBridge(i, a) && ((di ? Math.min(i, a) : Math.min(j, b)) & 1) === 1;
          let w = (a === k.pi && b === k.pj) ? 0.12 : (k.pi !== undefined && a - i === i - k.pi && b - j === j - k.pj ? 2.2 : 1);
          if (cross) w *= k.xp;
          if (isBridge(i, a)) w *= 1.8;
          opts.push([a, b, w, cross]); tot += w;
        }
        let r = Math.random() * tot, o = opts[opts.length - 1];
        for (const q of opts) if ((r -= q[2]) <= 0) { o = q; break; }
        k.pi = i; k.pj = j; k.ni = o[0]; k.nj = o[1]; k.nx = PX(o[0]); k.nz = SWK(o[1]); k.cross = o[3]; k.waitT = 0;
      };
      // après une fuite ou un blocage : on rejoint le coin de trottoir le plus proche qu'on peut atteindre en ligne droite
      const renav = (k) => {
        let best = [0, 0], bd = 1e9, bc = null, bcd = 1e9;
        for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) {
          if (!pv(i, j)) continue;
          const x = PX(i), z = SWK(j), d = Math.hypot(x - k.x, z - k.z);
          if (d < bd) { bd = d; best = [i, j]; }
          if (d < bcd && d > 0.3 && clear(k.x, k.z, x, z)) { bcd = d; bc = [i, j]; }
        }
        const n = bc || best; k.ni = n[0]; k.nj = n[1]; k.pi = k.pj = undefined; k.nx = PX(n[0]); k.nz = SWK(n[1]); k.cross = false; k.waitT = 0; k.st = "walk";
      };
      const mkPed = (ch) => { const c = ch || makeChar(pedOpts()); const k = { c, ped: true, on: true, dead: false, hp: 30, x: 0, z: 0, ry: Math.random() * 6, ph: 0, flee: 0, fall: 0, rm: 0, dir: Math.random() < 0.5 ? 1 : -1, spd: 1.2 + Math.random() * 0.8,
          st: "walk", t: 0, look: false, lookCd: Math.random() * 10, watch: 0, hd: Math.random() * 6, hT: 0, waitT: 0, stk: 0, px: 0, pz: 0, cross: false,
          xp: 0.5 + Math.random() * 1.5,                      // goût pour traverser les rues
          brave: Math.random() < 0.1 ? 1 : Math.random() * 0.6,   // les braves restent regarder au lieu de fuir
          curious: Math.random() < 0.35 }; peds.push(k); registerCharacter(c.g, pick(["casual-woman", "business-man", "business-woman", "runner-woman", "doctor", "construction-worker"]), 1); return k; };
      const spawnPed = (k) => {
        for (let n = 0; n < 12; n++) {
          const isl = Math.random() < 0.25, i = isl ? 8 + ((Math.random() * 4) | 0) : (Math.random() * 8) | 0, j = isl ? 2 + ((Math.random() * 4) | 0) : (Math.random() * 8) | 0;
          k.ni = i; k.nj = j; k.pi = k.pj = undefined; pickNext(k);
          const sx = PX(i), sz = SWK(j), f = k.cross ? 0 : Math.random() * 0.8;
          k.x = sx + (k.nx - sx) * f; k.z = sz + (k.nz - sz) * f;
          if (Math.hypot(k.x - P.x, k.z - P.z) > 25) break;
        }
        k.dead = false; k.hp = 30; k.flee = 0; k.thx = undefined; k.st = "walk"; k.look = false; k.watch = 0; k.stk = 0; k.px = k.x; k.pz = k.z;
        k.c.g.rotation.x = 0; k.c.g.visible = true; k.c.g.position.set(k.x, 0.15, k.z);
      };
      // un événement violent à (x,z) : les passants proches (qui voient ou entendent) s'enfuient, les braves regardent
      const scare = (x, z, r, secs) => {
        for (const o of peds) {
          if (o.dead || o.runner || !o.on || o.x > 800) continue;
          const d = Math.hypot(o.x - x, o.z - z); if (d > r) continue;
          let s = secs * (1 - d / r * 0.5); if (!clear(o.x, o.z, x, z)) s *= 0.5;   // sans la voir, on fuit moins longtemps
          if (o.brave > 0.85 && d > 7) { o.watch = 3; continue; }
          if (o.flee < s) { o.flee = s; o.thx = x; o.thz = z; }
        }
      };
      // cap de fuite : à l'opposé de la menace, mais en contournant murs et voitures
      const fleeHeading = (k, tx, tz) => {
        const base = Math.atan2(k.x - tx, k.z - tz); let best = base, bs = -1e9;
        for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4]) {
          const a = base + off, ex = k.x + Math.sin(a) * 5, ez = k.z + Math.cos(a) * 5;
          let s = Math.cos(off) * 2 - Math.abs(ang(k.hd, a)) * 0.35;
          if (!clear(k.x, k.z, ex, ez)) s -= 4;
          for (const c of cars) if (c.x < 800 && Math.abs(c.v) > 3 && Math.hypot(c.x - ex, c.z - ez) < 4) { s -= 3; break; }
          if (s > bs) { bs = s; best = a; }
        }
        k.hd = best;
      };
      for (let n = 0; n < 16; n++) spawnPed(mkPed());
      const pedUpdate = (k, dt) => {
        if (k.runner) return runnerTick(k, dt);
        const g = k.c.g;
        if (k.dead) { k.fall = Math.min(1, k.fall + dt * 3); g.rotation.x = -k.fall * 1.5; if ((k.rm -= dt) <= 0) spawnPed(k); return; }
        const dx = P.x - k.x, dz = P.z - k.z, d = Math.hypot(dx, dz) || 1;
        if (drv && Math.abs(drv.v) > 5 && Math.hypot(k.x - drv.x, k.z - drv.z) < 2.1) { hitCop(k, 200); return; }
        k.lookCd -= dt; if (k.watch > 0) k.watch -= dt;
        // voiture lancée sur ma trajectoire : je m'écarte ; si c'est un chauffard ou la police, je m'affole
        let dod = null;
        for (const c of cars) {
          if (c.x > 800 || c.dead || Math.abs(c.v) < 3.5) continue;
          const ex = k.x - c.x, ez = k.z - c.z; if (ex * ex + ez * ez > 400) continue;
          const f1 = Math.sin(c.h), f2 = Math.cos(c.h), ah = ex * f1 + ez * f2, lt = ex * f2 - ez * f1;
          if (ah > 0.5 && ah < 5 + Math.abs(c.v) * 0.9 && Math.abs(lt) < 2.8) {
            const sg = lt >= 0 ? 1 : -1; dod = [sg * f2, -sg * f1];
            if ((c === drv || !c.civ) && k.flee < 2.5) { k.flee = 2.5; k.thx = c.x; k.thz = c.z; }
            break;
          }
        }
        if (drv && Math.abs(drv.v) > 6 && d < 7 && k.flee < 3) { k.flee = 3; k.thx = drv.x; k.thz = drv.z; }
        let sp = 0, face = k.ry;
        if (k.flee > 0) {
          const tx = (alarmT > 0 || k.thx === undefined) ? P.x : k.thx, tz = (alarmT > 0 || k.thx === undefined) ? P.z : k.thz;
          sp = 4.6 + k.spd * 0.5;
          if ((k.hT -= dt) <= 0) { k.hT = 0.2; fleeHeading(k, tx, tz); }
          k.x += Math.sin(k.hd) * sp * dt; k.z += Math.cos(k.hd) * sp * dt; face = k.hd;
          if ((k.flee -= dt) <= 0) { k.flee = 0; k.thx = undefined; renav(k); }
        } else if (dod) {
          sp = 5.4; k.x += dod[0] * sp * dt; k.z += dod[1] * sp * dt; face = Math.atan2(dod[0], dod[1]);
        } else if (k.watch > 0) {
          face = Math.atan2(dx, dz);
        } else if (k.st === "idle") {
          if (k.look) face = Math.atan2(dx, dz);
          if ((k.t -= dt) <= 0) { k.st = "walk"; k.look = false; }
        } else {
          if (k.nx === undefined) renav(k);
          let mx = k.nx - k.x, mz = k.nz - k.z, md = Math.hypot(mx, mz) || 1;
          if (md < 0.7) {
            if (Math.random() < 0.12) { k.st = "idle"; k.t = 2 + Math.random() * 5; k.look = false; }   // une pause : téléphone, discussion…
            else { pickNext(k); mx = k.nx - k.x; mz = k.nz - k.z; md = Math.hypot(mx, mz) || 1; }
          } else if (k.curious && k.lookCd <= 0 && d < 7) {   // curieux : s'arrête pour regarder le joueur
            k.st = "idle"; k.look = true; k.t = 1.5 + Math.random() * 2; k.lookCd = 30;
          }
          if (k.st === "walk") {
            face = Math.atan2(mx, mz);
            // au bord d'un passage : on attend que la rue soit libre (7 s maximum)
            const waiting = k.cross && k.pi !== undefined && k.waitT < 7 && Math.hypot(k.x - PX(k.pi), k.z - SWK(k.pj)) < 1 && !crossSafe(PX(k.pi), SWK(k.pj), k.nx, k.nz);
            if (waiting) k.waitT += dt; else { sp = k.spd; k.x += mx / md * sp * dt; k.z += mz / md * sp * dt; }
          }
        }
        // les passants ne se traversent pas entre eux
        for (const o of peds) { if (o === k || o.dead || o.runner || o.x > 800) continue; const ex = k.x - o.x, ez = k.z - o.z, dd = Math.hypot(ex, ez); if (dd < 0.8 && dd > 0.001) { k.x += ex / dd * (0.8 - dd) * 0.5; k.z += ez / dd * (0.8 - dd) * 0.5; } }
        const [ox, oz] = circleVsBoxes(k.x, k.z, 0.35); k.x += ox; k.z += oz; clampLand(k, 1.2);
        // coincé contre un obstacle : on recalcule le trajet
        if (sp > 0.5 && Math.hypot(k.x - k.px, k.z - k.pz) < sp * dt * 0.25) { if ((k.stk += dt) > 1.5) { k.stk = 0; if (k.flee > 0) k.hd = Math.random() * 6.28; else renav(k); } } else k.stk = 0;
        k.px = k.x; k.pz = k.z;
        k.ph += sp * dt * 1.6; const sw = Math.sin(k.ph) * Math.min(1, sp / 4) * 0.8, c = k.c; if (g.userData.s2Actor) g.userData.s2Actor.speed = sp;
        c.legL.rotation.x = sw; c.legR.rotation.x = -sw; c.armL.rotation.x = -sw; c.armR.rotation.x = sw;
        k.ry += ang(k.ry, face) * Math.min(1, dt * 8); g.position.set(k.x, 0.15, k.z); g.rotation.y = k.ry;
      };
      // circulation : des voitures avec un conducteur au volant roulent à droite sur la grille des rues
      const NBR = [[1, 0], [-1, 0], [0, 1], [0, -1]], TCOL = [0xc0392b, 0x2f6fd6, 0xeeeeee, 0xf1c40f, 0x22262c, 0x2e9e5b, 0x8e44ad, 0xe67e22, 0x7f8c8d];
      const nextNode = (A, B) => { const o = NBR.map(d => [B[0] + d[0], B[1] + d[1]]).filter(n => vEdge(B[0], B[1], n[0], n[1]) && !(n[0] === A[0] && n[1] === A[1])); if (B[0] === 4 && B[1] === 2 && A[0] !== 5 && Math.random() < 0.5) return [5, 2];   // souvent vers le pont
        return o.length ? pick(o) : A; };
      const mkTraffic = (island) => {
        const m = makeCar(pick(TCOL)), dr = makeChar(pedOpts()); registerCharacter(dr.g, pick(["casual-woman", "business-man", "business-woman", "runner-woman"]), 1); m.g.add(dr.g);
        dr.g.scale.setScalar(0.5); dr.g.position.set(-0.42, 0.42, -0.05); dr.g.rotation.set(0, 0, 0); dr.legL.rotation.x = dr.legR.rotation.x = -1.4; dr.armL.rotation.x = dr.armR.rotation.x = -1;
        const o = { x: 0, z: 0, h: 0, v: 0, steer: 0, m, civ: true, drvr: dr, stk: 0, rev: 0, a: [0, 0], b: [1, 0] };
        for (let n = 0; n < 25; n++) {
          const A = rndNode(island), B = nextNode([-9, -9], A), ax = XL[A[0]], az = RL[A[1]];
          let dx = XL[B[0]] - ax, dz = RL[B[1]] - az; const L = Math.hypot(dx, dz), t = 0.2 + Math.random() * 0.5; dx /= L; dz /= L;
          o.a = A; o.b = B; o.x = ax + dx * L * t - dz * 2.2; o.z = az + dz * L * t + dx * 2.2; o.h = Math.atan2(dx, dz);
          if (Math.hypot(o.x - P.x, o.z - P.z) > 20 && cars.every(c => Math.hypot(c.x - o.x, c.z - o.z) > 10)) break;
        }
        cars.push(o); syncCar(o, 0); return o;
      };
      const trafficCar = (c, dt) => {
        const A = c.a, B = c.b, ax = XL[A[0]], az = RL[A[1]]; let dx = XL[B[0]] - ax, dz = RL[B[1]] - az; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
        if (!c.nxt || Math.abs(c.nxt[0] - B[0]) + Math.abs(c.nxt[1] - B[1]) !== 1 || (c.nxt[0] === A[0] && c.nxt[1] === A[1])) c.nxt = nextNode(A, B);
        const along = (c.x - ax) * dx + (c.z - az) * dz;
        if (along > L - 3.5) { c.a = B; c.b = c.nxt; c.nxt = nextNode(B, c.b); return; }
        const turning = c.nxt[0] - B[0] !== B[0] - A[0] || c.nxt[1] - B[1] !== B[1] - A[1];
        // vitesse voulue : chaque conducteur a la sienne, on ralentit avant un virage, on fonce quand ça tire autour de soi
        let vt = c.vmax || (c.vmax = 7 + Math.random() * 3);
        if (turning && along > L - 16) vt = Math.min(vt, 4.5);
        if (!(c.pan > 0) && alarmT > 0 && Math.hypot(P.x - c.x, P.z - c.z) < 30) c.pan = 5;
        if (c.pan > 0) { c.pan -= dt; vt = 13; }
        // la police fonce gyrophare allumé : on se range à droite et on s'arrête
        let pull = 0;
        if (wanted > 0) for (const p of pcars) if (p.on && p.ai && !p.dead && Math.abs(p.v) > 3) { const pd = Math.hypot(p.x - c.x, p.z - c.z); if (pd < 24) { pull = pd < 14 ? 2 : 1; break; } }
        if (pull) vt = pull === 2 ? 0 : Math.min(vt, 3);
        const off = pull ? 3 : 2.2;
        const tx = ax + dx * (along + 7) - dz * off, tz = az + dz * (along + 7) + dx * off, err = ang(c.h, Math.atan2(tx - c.x, tz - c.z)), f1 = Math.sin(c.h), f2 = Math.cos(c.h);
        let jx = clamp1(-err * 2.5, -1, 1), jy = c.v < (Math.abs(err) > 0.5 ? Math.min(4, vt) : vt) ? 0.7 : (c.v > vt + 2 ? -0.5 : 0), blk = false;
        // obstacle devant : la distance de freinage grandit avec la vitesse
        const look = 6 + Math.max(0, c.v) * 0.9;
        const chk = (ox, oz) => { const ex = ox - c.x, ez = oz - c.z, ah = ex * f1 + ez * f2, lt = Math.abs(ex * f2 - ez * f1); if (ah > 0 && ah < look && lt < 2.2) blk = true; };
        for (const o of cars) if (o !== c && o.x < 800) chk(o.x, o.z);
        if (!drv) chk(P.x, P.z); for (const k of peds) if (!k.dead) chk(k.x, k.z);
        // carrefour : on cède le passage aux voitures qui arrivent de la droite (ou qui sont déjà dans le carrefour)
        const obs = blk;
        if (!(c.pan > 0) && along > L - 13 && along < L - 3.6) {
          const bx = XL[B[0]], bz = RL[B[1]], Rx = -dz, Rz = dx;
          for (const o of cars) {
            if (o === c || o.x > 800 || o.dead) continue;
            const ox = o.x - bx, oz = o.z - bz, d2 = ox * ox + oz * oz; if (d2 > 144) continue;
            const hx = Math.sin(o.h), hz = Math.cos(o.h); if (Math.abs(hx * dx + hz * dz) > 0.5) continue;   // même axe : pas un croisement
            const side = (o.x - c.x) * Rx + (o.z - c.z) * Rz;
            if (d2 < 25 || (-(ox * hx + oz * hz) > 0 && side > 0 && Math.abs(o.v) > 0.8)) { blk = true; break; }
          }
        }
        c.bt = Math.max(0, (c.bt || 0) + (blk ? dt : -dt)); if (c.bt > 4) { c.ign = 3; c.bt = 0; } if (c.ign > 0) { c.ign -= dt; blk = false; }
        if (blk) jy = c.v > 1 ? -0.8 : 0;
        if (obs && c.bt > 1.2) amb.honk(c);
        if (Math.abs(c.v) < 1 && jy > 0) c.stk += dt; else c.stk = Math.max(0, c.stk - dt);
        if (c.stk > 1.5) { c.rev = 1; c.stk = 0; } if (c.rev > 0) { c.rev -= dt; jy = -0.8; jx = -jx; }
        driveCar(c, jx, jy, dt);
      };
      // voler une voiture : 1er appui sur E = sortir le conducteur (il s'enfuit), 2e appui = monter et conduire
      const ejectDriver = (c) => {
        const dr = c.drvr; c.civ = false; c.ai = false; c.v = 0; c.drvr = null; near = null;
        if (dr) { scene.add(dr.g); dr.g.scale.setScalar(1); dr.g.rotation.set(0, c.h, 0); dr.g.position.set(c.x - Math.cos(c.h) * 2.1, 0.15, c.z + Math.sin(c.h) * 2.1); dr.legL.rotation.x = dr.legR.rotation.x = dr.armL.rotation.x = dr.armR.rotation.x = 0;
          const k = mkPed(dr); k.x = dr.g.position.x; k.z = dr.g.position.z; k.flee = 6; }
        note("Conducteur éjecté ! Remonte avec E"); addW(0.8);
      };
      for (let n = 0; n < 10; n++) mkTraffic(n > 6);
      // petits détails d'ambiance (sons, animaux, traces, bulles) : voir ambiance.js
      amb = createAmbiance(THREE, { scene, ui, on, boxes, inSea, typing, coarse, HALF, ISL, parks: [[cc(1), cc(1)], [cc(3), cc(2)]] });

      // --- mini-carte : tourne avec la caméra ; un appui (ou C) ouvre la grande carte, nord en haut ---
      const MW = 240, MK = 3;   // demi-largeur du monde dessiné, pixels par mètre du fond
      let mapBg = null, mapBig = false;
      const drawMapBg = () => {   // le décor ne bouge pas : dessiné une seule fois
        const c = document.createElement("canvas"); c.width = c.height = MW * 2 * MK; const g = c.getContext("2d");
        g.scale(MK, MK); g.translate(MW, MW);
        const rr = (x, z, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x + r, z); g.arcTo(x + w, z, x + w, z + h, r); g.arcTo(x + w, z + h, x, z + h, r); g.arcTo(x, z + h, x, z, r); g.arcTo(x, z, x + w, z, r); g.closePath(); g.fill(); };
        const isle = (h, r, col) => rr(-h, -h, h * 2, h * 2, r, col);
        g.fillStyle = "#2f79ad"; g.fillRect(-MW, -MW, MW * 2, MW * 2);
        isle(ISL + 12, 29, "#57a9c9"); isle(ISL + 8, 27, "#e9f6f8"); isle(ISL + 7, 26, "#d8c48f"); isle(ISL + 4, 22, "#ecdcaa");
        isle(HALF + 3, 12, "#565d68");
        g.strokeStyle = "#e8cf5a"; g.lineWidth = 0.5; g.setLineDash([2, 2]);
        for (const r of [-PITCH, 0, PITCH]) { g.beginPath(); g.moveTo(r, -HALF); g.lineTo(r, HALF); g.moveTo(-HALF, r); g.lineTo(HALF, r); g.stroke(); }
        g.setLineDash([]);
        for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
          const x = cc(i), z = cc(j), park = (i === 1 && j === 1) || (i === 3 && j === 2);
          rr(x - BLK / 2, z - BLK / 2, BLK, BLK, 1.5, park ? "#79b45c" : "#b9bec6");
          if (park) { g.fillStyle = "#d9d0b8"; g.fillRect(x - 1.5, z - BLK / 2 + 1, 3, BLK - 2); g.fillRect(x - BLK / 2 + 1, z - 1.5, BLK - 2, 3); g.beginPath(); g.arc(x, z, i === 1 ? 6 : 4.6, 0, 7); g.fill(); if (i === 1) { g.fillStyle = "#58b4e6"; g.beginPath(); g.arc(x, z, 2.9, 0, 7); g.fill(); } }
        }
        rr(EX - EH, -EH, EH * 2, EH * 2, 2, "#ecdcaa"); rr(EX - 32, -32, 64, 64, 2, "#565d68"); for (const [dx, dz] of [[-14, -14], [14, -14], [14, 14], [-14, 14]]) rr(EX + dx - 10, dz - 10, 20, 20, 1.5, dx < 0 && dz > 0 ? "#79b45c" : "#b9bec6");
        for (const b of boxes) {
          const w = b.x1 - b.x0, h = b.z1 - b.z0;
          if (w > 5) {   // immeuble : ombre portée + toit
            rr(b.x0 + 1.4, b.z0 + 1.4, w, h, 1, "#00000055");
            rr(b.x0, b.z0, w, h, 1, b.h > 20 ? "#5d6f95" : "#7b8499"); rr(b.x0 + 1.2, b.z0 + 1.2, w - 2.4, h - 2.4, 0.6, b.h > 20 ? "#7488b4" : "#959db1");
          } else { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; g.fillStyle = b.h >= 4 ? "#3f8a41" : "#8b8d90"; g.beginPath(); g.arc(x, z, b.h >= 4 ? 1.5 : w / 2, 0, 7); g.fill(); }
        }
        rr(HALF, -BW, EX - EH - HALF, BW * 2, 0.5, "#c4402f"); rr(HALF, -BW + 1.5, EX - EH - HALF, BW * 2 - 3, 0.5, "#565d68");
        return c;
      };
      const places = () => [
        arcRT.hub && arcRT.hub() && ["K", KES, "#9aa3ad", "Kessler"], ["M", POS.marco, "#2e9e7a", "Marco"], story.step >= 5 && ["V", POS.vince, "#c4493d", "Vince"],
        ["E", POS.wh, "#d98a1c", "Entrepôt"], ["T", POS.tw, "#3f7fd6", "Tour Mercier"], ["$", POS.bk, "#c9a017", "Banque"],
        ["+", POS.hosp, "#d63a3a", "Hôpital"], ["P", POS.pd, "#3456b0", "Commissariat"], ["A", SHOP.gun, "#ff9a3c", "Ammu-Nation"], ["F", SHOP.food, "#e8c547", "Fast-food"], ...SQ.filter(d => d.c.g.visible && !d.rock).map(d => ["!", d.at, "#ffd24a", d.name])].filter(Boolean);
      const radar = () => {
        const css = rad.clientWidth || 140, S = Math.round(css * Math.min(2, window.devicePixelRatio || 1));
        if (rad.width !== S) rad.width = rad.height = S;
        if (!mapBg) mapBg = drawMapBg();
        const u = S / css;                                     // un « pixel écran » en pixels du canvas
        const a = mapBig ? 0 : yaw, ca = Math.cos(a), sa = Math.sin(a);
        const ox = mapBig ? 75 : P.x, oz = mapBig ? 0 : P.z;
        const sc = mapBig ? S / 2 / 155 : S / 2 / (drv ? 58 : 40);   // en voiture on voit plus loin
        const rp = (x, z) => { const dx = x - ox, dz = z - oz; return [S / 2 + (dx * ca - dz * sa) * sc, S / 2 + (dx * sa + dz * ca) * sc]; };
        const dot = (x, z, col, r) => { const p = rp(x, z); rc.fillStyle = col; rc.strokeStyle = "#0a1424"; rc.lineWidth = 1.2 * u; rc.beginPath(); rc.arc(p[0], p[1], r * u, 0, 7); rc.fill(); rc.stroke(); };
        const badge = (p, txt, col, r) => { rc.fillStyle = col; rc.strokeStyle = "#fff"; rc.lineWidth = 1.5 * u; rc.beginPath(); rc.arc(p[0], p[1], r * u, 0, 7); rc.fill(); rc.stroke(); rc.fillStyle = "#fff"; rc.font = "800 " + r * 1.35 * u + "px system-ui,sans-serif"; rc.textAlign = "center"; rc.textBaseline = "middle"; rc.fillText(txt, p[0], p[1] + 0.5 * u); };
        // un point hors de la mini-carte est ramené sur le bord, pour qu'on sache où aller
        const edge = (p, m) => { if (mapBig) return p; const dx = p[0] - S / 2, dy = p[1] - S / 2, d = Math.hypot(dx, dy), max = S / 2 - m * u; return d > max ? [S / 2 + dx / d * max, S / 2 + dy / d * max] : p; };
        rc.save(); rc.clearRect(0, 0, S, S);
        if (!mapBig) { rc.beginPath(); rc.arc(S / 2, S / 2, S / 2, 0, 7); rc.clip(); }
        rc.fillStyle = "#2f79ad"; rc.fillRect(0, 0, S, S);
        rc.save(); rc.translate(S / 2, S / 2); rc.rotate(a); rc.scale(sc, sc); rc.translate(-ox, -oz); rc.drawImage(mapBg, -MW, -MW, MW * 2, MW * 2); rc.restore();
        // cône de vision de la caméra
        const me2 = rp(P.x, P.z), look = Math.atan2(-Math.cos(yaw - a), -Math.sin(yaw - a));
        const cone = rc.createRadialGradient(me2[0], me2[1], 0, me2[0], me2[1], 34 * u); cone.addColorStop(0, "#ffffff66"); cone.addColorStop(1, "#ffffff00");
        rc.fillStyle = cone; rc.beginPath(); rc.moveTo(me2[0], me2[1]); rc.arc(me2[0], me2[1], 34 * u, look - 0.55, look + 0.55); rc.closePath(); rc.fill();
        // véhicules, passants, objets
        for (const c of cars) if (c !== drv && !c.sink && !c.dead) { const p = rp(c.x, c.z); rc.save(); rc.translate(p[0], p[1]); rc.rotate(a - c.h); rc.fillStyle = c.civ ? "#f4f6fa" : "#7fe0ff"; rc.strokeStyle = "#0a1424"; rc.lineWidth = u; const w = Math.max(3.5 * u, 1.9 * sc), l = Math.max(6.5 * u, 4.3 * sc); rc.fillRect(-w / 2, -l / 2, w, l); rc.strokeRect(-w / 2, -l / 2, w, l); rc.restore(); }
        if (mapBig) for (const k of peds) if (!k.dead && !k.runner) dot(k.x, k.z, "#e8e8e8", 1.8);
        if (RN && !RN.off && !RN.dead && (story.step === 23 || story.step === 24)) dot(RN.x, RN.z, "#ff7a2a", 4.2);
        if (story.step === 27) for (const c of cases) if (!c.got) badge(rp(c.x, c.z), "M", "#8a5a2b", 5);
        for (const p of picks) if (p.g.visible) { const s = rp(p.x, p.z); badge(s, p.t === 5 ? "+" : p.t === 6 ? "A" : "•", p.t === 5 ? "#22a852" : p.t === 6 ? "#2f6fd6" : "#c08a10", 5); }
        const fl = Math.sin(tm * 14) > 0;
        for (const k of cops) if (k.on && !k.dead) dot(k.x, k.z, fl ? "#ff4a4a" : "#4a7bff", 3.4);
        for (const c of pcars) if (c.on) dot(c.x, c.z, fl ? "#4a7bff" : "#ff4a4a", 4.8);
        // lieux
        const tg2 = tgt();
        for (const [txt, pos, col, name] of places()) {
          const p = rp(pos.x, pos.z); badge(p, txt, col, mapBig ? 8 : 6.5);
          if (mapBig) { rc.font = "700 " + 10 * u + "px system-ui,sans-serif"; rc.lineWidth = 3 * u; rc.strokeStyle = "#0a1424"; rc.strokeText(name, p[0], p[1] + 15 * u); rc.fillStyle = "#fff"; rc.fillText(name, p[0], p[1] + 15 * u); }
        }
        if (tg2) {   // objectif : losange jaune qui pulse
          const p = edge(rp(tg2.x, tg2.z), 9), r = (6.5 + Math.sin(tm * 5)) * u;
          rc.fillStyle = "#ffd24a"; rc.strokeStyle = "#0a1424"; rc.lineWidth = 1.5 * u; rc.beginPath(); rc.moveTo(p[0], p[1] - r); rc.lineTo(p[0] + r, p[1]); rc.lineTo(p[0], p[1] + r); rc.lineTo(p[0] - r, p[1]); rc.closePath(); rc.fill(); rc.stroke();
        }
        // les autres joueurs : la même flèche que nous, en rouge (ramenée sur le bord s'ils sont loin)
        for (const id in MP.av) {
          const q = MP.av[id]; if (!q.on || q.veh === 5) continue;
          const p = edge(rp(q.x, q.z), 9);
          rc.save(); rc.translate(p[0], p[1]); rc.rotate(a - q.ry + Math.PI); rc.scale(u, u); rc.fillStyle = "#ff3b3b"; rc.strokeStyle = "#0a1424"; rc.lineWidth = 1.8; rc.beginPath(); rc.moveTo(0, -9); rc.lineTo(6.5, 7); rc.lineTo(0, 3.5); rc.lineTo(-6.5, 7); rc.closePath(); rc.fill(); rc.stroke(); rc.restore();
        }
        // le joueur : flèche
        const h = a - P.ry + Math.PI;
        rc.save(); rc.translate(me2[0], me2[1]); rc.rotate(h); rc.scale(u, u); rc.fillStyle = "#fff"; rc.strokeStyle = "#0a1424"; rc.lineWidth = 1.8; rc.beginPath(); rc.moveTo(0, -9); rc.lineTo(6.5, 7); rc.lineTo(0, 3.5); rc.lineTo(-6.5, 7); rc.closePath(); rc.fill(); rc.stroke(); rc.restore();
        // nord
        badge(mapBig ? [S / 2, 14 * u] : [S / 2 + sa * (S / 2 - 10 * u), S / 2 - ca * (S / 2 - 10 * u)], "N", "#10192d", 7);
        rc.restore();
      };
      const toggleMap = () => { mapBig = !mapBig; rad.classList.toggle("big", mapBig); radar(); };
      tap(rad, toggleMap);
      on(window, "keydown", e => { if (typing(e) || e.repeat) return; if (e.key === "c" || e.key === "C") toggleMap(); else if (e.key === "Escape" && mapBig) toggleMap(); });

      // --- mise à jour de tout le système à chaque image ---
      let rdT = 0, noteOk = true; setTimeout(() => { if (!stop && !own[1]) note("Les armes s'achètent à l'Ammu-Nation (A sur la carte) 🔫"); }, 4500);
      const fight = (dt) => {
        cool -= dt; aimT -= dt; hurtT -= dt; if (noteT > 0 && (noteT -= dt) <= 0) noteEl.style.opacity = 0;
        for (const c of cars) {
          if (c.dead) { if ((c.rt -= dt) <= 0) reviveCar(c); continue; }
          if (c.hp != null && c.hp < 40 && !c.sink && !c.fl && c.x < 800) {
            c.smk = (c.smk || 0) - dt;
            if (c.smk <= 0) { c.smk = c.hp < 20 ? 0.06 : 0.16; puff(c.x + Math.sin(c.h) * 1.6, 1.3, c.z + Math.cos(c.h) * 1.6, 1.1 + Math.random() * 0.8, 0.7, c.hp < 20 ? 0xff8a3a : 0xb8b8b8); }
            if (c.hp < 20) { if (c === drv && !c.warn) { c.warn = true; note("🔥 La voiture va exploser ! Sors (E) !"); } dmgCar(c, dt * 3); }
          }
        }
        jobTick(dt); sideTick(dt); missionTick(dt); disgTick(dt); if (arcRT.tick) arcRT.tick(dt);
        if (shopOpen && (drv || deadT > 0 || wanted > 0 || (shopKind === "garage" ? inside || flying || Math.hypot(P.x - GAR.x, P.z - GAR.z) > 5 : !inside || inside.key !== "gun" || Math.hypot(P.x - inside.tpos.x, P.z - inside.tpos.z) > 5))) closeShop();
        let cl = false; for (const k of cops) if (k.on && !k.dead && Math.hypot(k.x - P.x, k.z - P.z) < 25) cl = true; for (const c of pcars) if (c.on && c.ai && Math.hypot(c.x - P.x, c.z - P.z) < 25) cl = true;
        heat = Math.max(0, heat - dt * (disg.hidden ? 0.35 : cl ? 0.02 : 0.09)); wanted = Math.ceil(heat - 1e-6);
        if (story.step === 8 && wanted === 0 && deadT <= 0) { go(9); banner("POLICE SEMÉE", "Rejoins Vince au parc"); s1event(POS.vince, "SEMÉS", "Le casse", ["Les sirènes s'éloignent. La sacoche est toujours là."]); }
        else if (story.step === 16 && wanted === 0 && deadT <= 0) { go(17); banner("POLICE SEMÉE", "Rejoins Vince au parc"); s1event(POS.vince, "SEMÉS", "Le témoin", ["L'hôpital est loin derrière. Vince attend des nouvelles."]); }
        else if (story.step === 20 && wanted === 0 && deadT <= 0) { go(21); banner("POLICE SEMÉE", "Rapporte le dossier à Marco"); s1event(POS.marco, "SEMÉS", "Dossier brûlant", ["Le dossier « Banque » sous le bras, tu prends la direction de chez Marco."]); }
        else if (story.step === 12 && drv === cars[0] && deadT <= 0) { heat = Math.max(heat, 2); lost = 0; calmT = 0; go(13); banner("VOITURE VOLÉE", "Livre-la à l'entrepôt"); }
        else if (story.step === 13 && drv === cars[0] && deadT <= 0 && Math.hypot(cars[0].x - POS.wh.x, cars[0].z - POS.wh.z) < 7) { story.money += 2000; go(14); banner("🏁 Chapitre 4 terminé", "+2 000 $"); schedule("m4"); s1event(POS.wh, "LIVRAISON", "Voiture de collection", ["La rouge dort à l'entrepôt. Le collectionneur paie sans poser de questions."]); }
        else if (story.step === 13 && deadT <= 0) setT(q("s2qo"), objective());
        const w = WP[cur]; if (!fireDown) fireEdge = false;
        bloom = Math.max(0, bloom - dt * 0.09); flash.intensity = Math.max(0, flash.intensity - dt * 40);
        if (markT > 0 && (markT -= dt) <= 0) xh.classList.remove("hit", "kill");
        clip[cur] = Math.min(clip[cur], ammo[cur]);
        if (rld > 0 && (rld -= dt) <= 0) clip[relW] = Math.min(MAG[relW], ammo[relW]);
        else if (rld <= 0 && cur && !clip[cur] && ammo[cur]) reload();
        if (fireDown && cool <= 0 && !disg.on && !drv && !swimming && (!inside || inside.range) && deadT <= 0 && (w.auto || fireEdge) && rld <= 0) { fire(); fireEdge = false; }
        if (deadT > 0) { deadT -= dt; if (deadT <= 0) respawn(); }
        player.rotation.x = deadT > 0 ? -1.45 : 0;
        for (const p of picks) { if (p.ten > 0) { p.ten -= dt; p.g.visible = p.ten <= 0; } p.it.rotation.y += dt * 1.8; p.it.position.y = 1.1 + Math.sin(tm * 2 + p.x) * 0.12; if (p.g.visible && !drv && deadT <= 0 && Math.hypot(P.x - p.x, P.z - p.z) < 1.5) take(p); }
        // recherche : renforts, perte de piste, retour au calme
        nearCop = false;
        if (wanted > 0 && deadT <= 0) {
          spawnT -= dt;
          if (spawnT <= 0) { spawnT = 2.5; const nf = cops.filter(k => k.on && !k.dead).length, nc = pcars.filter(c => c.on).length;
            if (nc < [0, 1, 2, 2, 3, 3][wanted]) { const s = spawnPt(), c = pcars.find(o => !o.on && !o.dead) || (pcars.length < 3 ? mkPolice() : null); if (c) { Object.assign(c, { on: true, ai: true, drop: false, x: s[0], z: s[1], h: Math.atan2(P.x - s[0], P.z - s[1]), v: 0, steer: 0, stk: 0, rev: 0, nl: 0, hp: 100, dead: false }); c.m.g.visible = true; syncCar(c, 0); } } }
          let seen = false;
          for (const k of cops) if (k.on && !k.dead && k.los && Math.hypot(k.x - P.x, k.z - P.z) < 50) { seen = true; break; }
          if (!seen) for (const c of pcars) if (c.on && Math.hypot(c.x - P.x, c.z - P.z) < 25) { seen = true; break; }
          lost = seen ? 0 : 1;
        } else {
          calmT += dt;
          if (calmT > 3) { for (const k of cops) if (k.on && !k.patrol && Math.hypot(k.x - P.x, k.z - P.z) > 30) { k.on = false; k.c.g.visible = false; } for (const c of pcars) if (c.on && c !== drv && Math.hypot(c.x - P.x, c.z - P.z) > 30) park(c); }
        }
        for (const k of cops) if (k.on) copUpdate(k, dt);
        airTick(dt);
        alarmT -= dt; for (const k of peds) pedUpdate(k, dt);
        for (const c of cars) if (c.civ && !c.dead) { trafficCar(c, dt); syncCar(c, dt); if (!drv && deadT <= 0 && Math.abs(c.v) > 3 && Math.hypot(P.x - c.x, P.z - c.z) < 2.3) hurt(Math.abs(c.v) * 5 * dt); }   // une voiture lancée te renverse
        const fl = Math.sin(tm * 16) > 0;
        for (const c of pcars) if (c.on) {
          c.rm.color.setHex(fl ? 0xff2a2a : 0x2a0505); c.bm.color.setHex(fl ? 0x050a2a : 0x2a6bff);
          if (c.ai && c !== drv && !c.dead) {
            if (wanted > 0 && deadT <= 0) aiCar(c, dt); else driveCar(c, 0, 0, dt); syncCar(c, dt);
            const dd = Math.hypot(c.x - P.x, c.z - P.z);
            if (wanted >= 2 && !c.drop && dd < 16) { c.drop = true; for (const s of [-1, 1]) placeCop(c.x + Math.cos(c.h) * 2.4 * s, c.z - Math.sin(c.h) * 2.4 * s, false, wanted >= 4); }
            if (!drv && dd < 2.4 && Math.abs(c.v) > 4) hurt(Math.abs(c.v) * 4 * dt);
            if (drv && dd < 3.4 && Math.abs(c.v) + Math.abs(drv.v) > 8) hurt(dt * (Math.abs(c.v) + Math.abs(drv.v)) * 0.6);
          }
        }
        if (wanted > 0 && nearCop && !drv && !flying && deadT <= 0) { bust += dt; if (bust > 1.5) { bust = 0; die("bust"); } } else bust = Math.max(0, bust - dt);
        for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.l -= dt; if (f.l <= 0) { scene.remove(f.m); fx.splice(i, 1); } else if (!f.t) f.m.scale.setScalar(f.s * f.l / f.L); }
        // interface
        dmgEl.style.opacity = inside && inside.alarm ? 0.22 + 0.16 * Math.sin(tm * 9) : hurtT > 0 ? 0.9 : hp < 30 ? 0.35 + 0.15 * Math.sin(tm * 6) : 0;
        const st = "★".repeat(wanted).replace(/★/g, "<b>★</b>") + "☆".repeat(5 - wanted); if (stEl.dataset.s !== st) { stEl.dataset.s = st; stEl.innerHTML = st; } stEl.classList.toggle("fl", wanted > 0 && lost > 0);
        const hw = Math.max(0, hp).toFixed(0) + "%"; if (hpf.style.width !== hw) hpf.style.width = hw;
        setT(hpn, "♥ " + Math.max(0, Math.round(hp)) + (armor > 0 ? "  🛡 " + Math.round(armor) : "")); { const sw2 = Math.round(stam * 100) + "%"; if (staf.style.width !== sw2) staf.style.width = sw2; } hpBar.classList.toggle("low", hp > 0 && hp < 30);
        setT(wpEl, cur === 0 ? "👊 Poings" : WP[cur].ic + " " + WP[cur].n + " · " + (rld > 0 ? "…" : clip[cur]) + " / " + Math.max(0, ammo[cur] - clip[cur]));
        const xs = cur > 0 && !drv && deadT <= 0 && !dlg ? "block" : "none"; if (xh.style.display !== xs) xh.style.display = xs;
        aimB.style.display = xs; if (drv) aimTog = false;
        if (xs === "block") {
          xh.style.setProperty("--g", Math.round(3 + (w.sp || 0) * (aimHeld || aimTog ? 110 : 260) + bloom * 320) + "px");
          xh.classList.toggle("shot", !!w.pel);
          xh.classList.toggle("lock", !!lock);
          let foe = !!lock;   // viseur rouge dès qu'il passe sur quelqu'un à portée
          if (!foe) {
            cam.getWorldDirection(vD); const o = cam.position;
            foe = cops.concat(peds).some(k => {
              if (!k.on || k.dead) return false;
              const x = k.x - o.x, y = 1.2 - o.y, z = k.z - o.z, t = x * vD.x + y * vD.y + z * vD.z;
              return t > 1 && t < w.rg + camD && (x - vD.x * t) ** 2 + (y - vD.y * t) ** 2 + (z - vD.z * t) ** 2 < 0.7 && rayBoxes(o, vD, t) >= t - 0.5;
            });
          }
          xh.classList.toggle("foe", foe);
          if (lock) {   // anneau de vie de la cible : vert, orange puis rouge
            lock.hpMax = Math.max(lock.hpMax || 0, lock.hp);
            const f = Math.max(0, lock.hp / lock.hpMax);
            xh.style.setProperty("--hp", Math.round(f * 100) + "%"); xh.style.setProperty("--hc", f > 0.6 ? "#4ade80" : f > 0.3 ? "#ffb020" : "#ff3b30");
          }
        }
        if ((rdT -= dt) <= 0) { rdT = 0.05; radar(); }
      };

      // ================= boutiques : l'argent sert enfin à quelque chose =================
      // Ammu-Nation (à pied) : armes, munitions, gilet
      const SHOP = { gun: { x: -28, z: -14 }, food: { x: 0, z: -14 } };
      const tgt = () => !inside && side ? side.q.pts[side.i] : storyTgt() || (job ? POS.tw : null);
      for (const [k, col, txt] of [["gun", 0xff9a3c, "AMMU-NATION"], ["food", 0xe8c547, "FAST-FOOD"]]) {
        const sp0 = SHOP[k];
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.8, 36), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
        ring.rotation.x = -Math.PI / 2; ring.position.set(sp0.x, 0.12, sp0.z); scene.add(ring);
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 4, 18, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
        beam.position.set(sp0.x, 2, sp0.z); scene.add(beam);
        const lb = label(txt, "#" + col.toString(16).padStart(6, "0"), 8); lb.position.set(sp0.x, 5.4, sp0.z); scene.add(lb);
      }
      const shopEl = document.createElement("div"); shopEl.id = "s2shop"; shopEl.style.display = "none"; ui.appendChild(shopEl);
      let shopOpen = false, shopKind = "gun";
      const PR = [0, 250, 800, 700, 1200], AP = [0, 50, 120, 100, 150];
      const closeShop = () => { shopOpen = false; shopEl.style.display = "none"; };
      const drawShop = () => {
        let h = "<b>AMMU-NATION</b><small>$" + story.money.toLocaleString("fr-FR") + "</small>";
        for (let i = 1; i < 5; i++) {
          const w = WP[i];
          if (!own[i]) h += '<button data-b="w' + i + '">' + w.ic + " " + w.n + " <em>$" + PR[i] + "</em></button>";
          else if (ammo[i] < w.am * 3) h += '<button data-b="a' + i + '">+ munitions · ' + w.n + " <em>$" + AP[i] + "</em></button>";
        }
        if (armor < 100) h += '<button data-b="v">🛡️ Gilet pare-balles <em>$400</em></button>';
        h += '<button data-b="x">Fermer</button>';
        shopEl.innerHTML = h;
      };
      const buy = (cost, fn) => { if (story.money < cost) return note("Pas assez d'argent"); story.money -= cost; fn(); hud(); saveStory(); drawShop(); };
      on(shopEl, "pointerdown", e => {
        const b = e.target.closest && e.target.closest("button"); if (!b) return; e.preventDefault(); e.stopPropagation();
        const k = b.dataset.b; if (!k) return; const i = +k.slice(1);
        if (k === "x") closeShop();
        else if (k === "v") buy(400, () => { armor = 100; note("🛡️ Gilet pare-balles"); });
        else if (k[0] === "w") buy(PR[i], () => { own[i] = true; ammo[i] = WP[i].am; selW(i); note(WP[i].ic + " " + WP[i].n + " acheté"); });
        else if (k[0] === "a") buy(AP[i], () => { ammo[i] = Math.min(ammo[i] + WP[i].am, WP[i].am * 3); note("+ munitions"); });
      });
      const gunCounter = () => {
        if (shopOpen) return closeShop();
        if (wanted > 0) return note("Pas maintenant : la police te cherche !");
        shopOpen = true; shopKind = "gun"; drawShop(); shopEl.style.display = "flex";
      };
      const foodCounter = () => {
        if (hp >= 100) return note("Tu n'as pas faim");
        if (story.money < 60) return note("Il faut 60 $");
        story.money -= 60; hp = 100; hud(); saveStory(); note("🍔 Santé rétablie (−60 $)");
      };
      ACT.job = () => {
        if (arcOn()) return note("Termine d'abord ta mission en cours");
        if (wanted > 0) return note("Pas maintenant : la police te cherche !");
        job = { t: 150 }; hud(); banner("📦 LIVRAISON EXPRESS", "Tour Mercier · 150 s");
      };
      const jobTick = (dt) => {
        if (!job) return;
        if (deadT > 0) { job = null; hud(); return; }
        job.t -= dt;
        if (job.t <= 0) { job = null; hud(); banner("⏱️ TROP TARD", "Livraison annulée"); }
        else if (Math.hypot(P.x - POS.tw.x, P.z - POS.tw.z) < 4.5) { const pay = 300 + Math.round(job.t * 2); job = null; story.money += pay; hud(); saveStory(); banner("📦 LIVRÉ", "+" + pay + " $"); }
      };
      // ================= quêtes secondaires =================
      // Pour en ajouter une : un bloc dans SQ. pts = points à atteindre dans l'ordre, time = chrono (s), car = il faut être au volant.
      const SQ = [
        { id: "lea", name: "Léa", at: { x: -25, z: 3 }, model: "casual-woman", title: "Le sac oublié", pay: 400,
          talk: ["Tu as une minute ? J'ai oublié mon sac au coin nord-ouest de la ville.", "Rapporte-le-moi et je te donne 400 $."],
          pts: [{ x: -53, z: 53, o: "Récupère le sac de Léa" }, { x: -25, z: 3, o: "Rapporte le sac à Léa" }] },
        { id: "sami", name: "Sami", at: { x: 3, z: 31 }, model: "casual-man", title: "Pizzas chaudes", pay: 600, time: 100,
          talk: ["Mon livreur m'a lâché ! Trois pizzas à livrer avant qu'elles refroidissent.", "Tu as 100 secondes, 600 $ à la clé. Prends une voiture !"],
          pts: [{ x: 28, z: 31, o: "Livre la pizza 1/3" }, { x: 53, z: 3, o: "Livre la pizza 2/3" }, { x: 28, z: -25, o: "Livre la pizza 3/3" }] },
        { id: "karim", name: "Karim", at: { x: -53, z: -25 }, model: "construction-worker", title: "Il me faut une caisse", pay: 500, car: true,
          talk: ["Je cherche une voiture, n'importe laquelle. Pas de questions sur la provenance.", "Amène-la ici, devant moi. 500 $."],
          pts: [{ x: -53, z: -25, o: "Amène une voiture à Karim" }] }
      ];
      SQ.push({ id: "hugo", name: "Hugo", at: { x: EX + 5, z: -5 }, model: "business-man", title: "Les services de Hugo", pay: 1000,
        talk: ["Toi, tu as la tête de quelqu'un qui rend service. J'ai quelques petits soucis…", "D'abord, mes clés : je les ai oubliées en ville, près du carrefour central."],
        thanks: ["Tu m'as vraiment sorti d'affaire. Je te suis redevable.", "Je quitte l'île : je te vends mon appartement et le garage qui va avec. Vois la porte « APPARTEMENT »."],
        pts: [{ x: 0, z: 0, o: "Récupère les clés de Hugo au centre-ville" },
          { x: EX + 5, z: -5, o: "Rapporte ses clés à Hugo", say: ["Parfait. Maintenant j'ai faim : va chercher ma commande au nord de la ville."] },
          { x: -28, z: -56, o: "Va chercher la commande de Hugo (nord de la ville)" },
          { x: EX + 5, z: -5, o: "Apporte son repas à Hugo", say: ["Dernière chose : un colis m'attend tout à l'ouest. Ne l'ouvre pas."] },
          { x: -56, z: 28, o: "Récupère le colis à l'ouest de la ville" },
          { x: EX + 5, z: -5, o: "Livre le colis à Hugo" }] });
      {   // « GROS caillou doré qui parle » : il a perdu ses 3 petits cailloux dorés, éparpillés sur la plage
        const gr = BEACH_ROCKS.find(r => r.gold);
        const toward = (r, k) => { const d = Math.hypot(r.x, r.z) || 1; return { x: r.x - r.x / d * k, z: r.z - r.z / d * k }; };
        const pb = [3, 9, 18].map(n => BEACH_ROCKS.find(r => r.n === n)).filter(Boolean).map(r => toward(r, 2.6));
        if (gr && pb.length === 3) SQ.push({ id: "gold", name: "GROS caillou doré qui parle", rock: true, at: { x: gr.x, z: gr.z }, r: 4.6, ly: 4.3, title: "Les petits cailloux dorés", pay: 1200,
          talk: ["Psst… ici ! Oui, moi, le GROS caillou doré qui parle. Non, tu ne rêves pas.", "Hier, la marée m'a pris mes trois petits cailloux dorés. Ils ont roulé quelque part le long de la plage, et moi, comme tu vois, je roule mal.", "Retrouve-les, rapporte-les-moi, et je te donne 1 200 $. Je n'ai pas de poches, mais j'ai de l'or à ne plus savoir qu'en faire."],
          thanks: ["Mes bébés ! Tous les trois ! Je pleurerais… si j'avais des yeux.", "Tiens, ta récompense. Et si on te demande d'où ça vient : un caillou ne parle jamais.", "Et ce n'est pas tout : je t'apprends l'art du caillou. Appuie sur R, ou ouvre l'appli Caillou de ton téléphone, pour enfiler un costume de caillou. Tu ne pourras plus bouger, mais si la police ne te voit pas le mettre, elle perdra ta trace !"],
          pts: [{ x: pb[0].x, z: pb[0].z, o: "Trouve le 1er petit caillou doré sur la plage (1/3)" }, { x: pb[1].x, z: pb[1].z, o: "Trouve le 2e petit caillou doré (2/3)" }, { x: pb[2].x, z: pb[2].z, o: "Trouve le 3e petit caillou doré (3/3)" }, { ...toward(gr, 2.4), o: "Rapporte les cailloux au GROS caillou doré" }],
          fin() { for (let k = 0; k < 16; k++) puff(gr.x + (Math.random() - 0.5) * 3, 0.8 + Math.random() * 2.6, gr.z + (Math.random() - 0.5) * 3, 1.3, 0.7, 0xffd24a); } });
      }
      const QKEY = SKEY + ".side";
      let sqDone = []; try { sqDone = JSON.parse(localStorage.getItem(QKEY) || "[]"); if (!Array.isArray(sqDone)) sqDone = []; } catch { sqDone = []; }
      for (const d of SQ) {
        d.c = d.rock ? { g: new THREE.Group() } : makeChar(pedOpts()); if (!d.rock) registerCharacter(d.c.g, d.model, 1); d.c.g.position.set(d.at.x, 0.15, d.at.z); scene.add(d.c.g);
        if (d.rock) d.l = new THREE.Group();   // le caillou doré parlant reste discret : pas de gros titre au-dessus de lui, pas de point sur la carte
        else { d.l = label("! " + d.name, "#ffd24a", 3); d.l.position.set(d.at.x, d.ly || 2.7, d.at.z); scene.add(d.l); }
        if (d.rock) d.mk = d.pts.slice(0, 3).map(p => {   // les petits cailloux : visibles seulement à leur étape
          const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.visible = false; scene.add(g);
          const rg = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 28), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); rg.rotation.x = -Math.PI / 2; rg.position.y = 0.2; g.add(rg);
          const pe = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), new THREE.MeshPhongMaterial({ color: 0xffc21a, emissive: 0x6a4400, specular: 0xfff2b0, shininess: 70, flatShading: true })); pe.name = "pebble"; pe.position.y = 0.9; g.add(pe); return g;
        });
        d.c.g.visible = d.l.visible = !sqDone.includes(d.id);
        ACT["q_" + d.id] = () => {
          if (side || job || arcOn()) return note("Termine d'abord ta mission en cours");
          if (wanted > 0) return note("Pas maintenant : la police te cherche !");
          say(d.talk.map(t => [d.name, t]), () => { side = { q: d, i: 0, t: d.time || 0 }; hud(); banner("❗ QUÊTE SECONDAIRE", d.title); });
        };
      }
      // ================= NOËL : neige, sapin illuminé, 10 cadeaux cachés. S'arrête le 30 janvier 2027 à 00 h 00 (Paris) =================
      const GIFT_PAY = 500, GIFT_BONUS = 3000;
      let noelMask = 0; try { noelMask = +localStorage.getItem(SKEY + ".gifts") || 0; } catch { }
      let noel = null;
      if (nowS() < NOEL_END) {
        const g = new THREE.Group(); scene.add(g);
        const mesh = (geo, col, x, y, z, parent, glow) => { const o = new THREE.Mesh(geo, glow ? new THREE.MeshBasicMaterial({ color: col }) : new THREE.MeshPhongMaterial({ color: col })); o.position.set(x, y, z); (parent || g).add(o); return o; };
        // cadeaux : 8 en ville, 2 sur l'île Aurore
        const gifts = [[-56, -56], [56, 56], [56, -56], [-56, 56], [0, -42], [-42, 28], [14, 56], [28, -14], [EX + 16, 18], [EX - 18, -18]].map(([x, z], i) => {
          const c = new THREE.Group(); c.position.set(x, 0.55, z); g.add(c);
          mesh(new THREE.BoxGeometry(0.8, 0.7, 0.8), i % 2 ? 0x2e9e5b : 0xc0392b, 0, 0, 0, c);
          mesh(new THREE.BoxGeometry(0.84, 0.74, 0.16), 0xffd24a, 0, 0, 0, c); mesh(new THREE.BoxGeometry(0.16, 0.74, 0.84), 0xffd24a, 0, 0, 0, c);
          mesh(new THREE.SphereGeometry(0.16, 8, 6), 0xffd24a, 0, 0.45, 0, c);
          return { x, z, c };
        });
        // neige autour de la caméra
        const N = 700, pos = new Float32Array(N * 3);
        for (let i = 0; i < N; i++) pos.set([Math.random() * 40 - 20, Math.random() * 18, Math.random() * 40 - 20], i * 3);
        const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        const snow = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.11, transparent: true, opacity: 0.85, depthWrite: false }));
        snow.frustumCulled = false; g.add(snow);
        // tas de neige au bord des trottoirs et sur les plages
        const spots = [];
        for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) for (const sx of [-1, 1]) for (const sz of [-1, 1]) spots.push([cc(i) + sx * 9.3, 0.15, cc(j) + sz * 9.3]);
        for (let i = 0; i < 160; i++) { const a = Math.random() * (HALF * 2 - 10) - (HALF - 5), o = HALF + 4 + Math.random() * 2.5, s = i % 4; if (s === 2 && Math.abs(a) < 10) continue; spots.push(s === 0 ? [a, -0.06, o] : s === 1 ? [a, -0.06, -o] : s === 2 ? [o, -0.06, a] : [-o, -0.06, a]); }
        const heaps = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), new THREE.MeshLambertMaterial({ color: 0xeef3fb }), spots.length), d = new THREE.Object3D();
        spots.forEach(([x, y, z], i) => { d.position.set(x, y, z); d.rotation.y = Math.random() * 3; d.scale.set(0.6 + Math.random() * 0.7, 0.18 + Math.random() * 0.22, 0.5 + Math.random() * 0.6); d.updateMatrix(); heaps.setMatrixAt(i, d.matrix); });
        heaps.receiveShadow = true; heaps.frustumCulled = false; g.add(heaps);
        noel = { g, gifts, snow, pos, geo, t: 0, scan: 0 };
      }
      // manteau neigeux : on blanchit les faces tournées vers le ciel, au niveau du sol (sable, routes, trottoirs, herbe, pont)
      const snowOn = { value: 1 };
      const snowMaterial = (m) => {
        if (!m || m.userData.snow || m.transparent || !(m.isMeshLambertMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial)) return;
        m.userData.snow = true;
        const prev = m.onBeforeCompile, key = String(prev);
        m.onBeforeCompile = (sh, r) => {
          if (prev) prev.call(m, sh, r);
          sh.uniforms.uSnow = snowOn;
          sh.vertexShader = "varying vec3 vSnowP;\nvarying float vSnowUp;\n" + sh.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
            vec4 snowP = vec4(transformed, 1.0); vec3 snowN = objectNormal;
            #ifdef USE_INSTANCING
              snowP = instanceMatrix * snowP; snowN = mat3(instanceMatrix) * snowN;
            #endif
            vSnowP = (modelMatrix * snowP).xyz; vSnowUp = normalize(mat3(modelMatrix) * snowN).y;`);
          sh.fragmentShader = `uniform float uSnow;
            varying vec3 vSnowP;
            varying float vSnowUp;
            float snowHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
            float snowNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
              return mix(mix(snowHash(i), snowHash(i + vec2(1.0, 0.0)), f.x), mix(snowHash(i + vec2(0.0, 1.0)), snowHash(i + vec2(1.0, 1.0)), f.x), f.y); }
          ` + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
            if (vSnowUp > 0.6 && vSnowP.y > -0.515 && vSnowP.y < 0.75) {
              float n = snowNoise(vSnowP.xz * 0.35) * 0.65 + snowNoise(vSnowP.xz * 1.7) * 0.35;
              // surfaces sombres (routes) : neige tassée, l'asphalte perce par endroits
              float light = smoothstep(0.03, 0.3, dot(diffuseColor.rgb, vec3(0.333)));
              float cover = clamp(mix(0.55, 0.93, light) + (n - 0.5) * 0.7, 0.0, 1.0);
              vec3 white = vec3(0.88, 0.91, 0.97) * (0.94 + 0.1 * snowNoise(vSnowP.xz * 6.0));
              diffuseColor.rgb = mix(diffuseColor.rgb, white, cover * uSnow);
            }`);
        };
        m.customProgramCacheKey = () => "snow|" + key;
        m.needsUpdate = true;
      };
      // à relancer de temps en temps : une partie du décor (modèles .glb) arrive après le démarrage
      const snowBox = new THREE.Box3();
      const snowScan = () => {
        const moving = new Set(cars.map(c => c.m.g)); moving.add(heli.g); phs.forEach(o => moving.add(o.g));
        const visit = (o) => {
          if (moving.has(o)) return;
          if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !o.userData.snowSeen) {
            o.userData.snowSeen = true; o.updateWorldMatrix(true, false);
            if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
            const b = snowBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
            const w = b.max.x - b.min.x, l = b.max.z - b.min.z;
            if (b.min.y < 0.75 && b.max.y > -0.5 && b.min.x < 600 && w * l >= 6 && Math.min(w, l) >= 1) [].concat(o.material).forEach(snowMaterial);
          }
          o.children.forEach(visit);
        };
        visit(scene);
      };
      const noelTick = (dt) => {
        if (!noel) return;
        if ((noel.scan -= dt) <= 0) { noel.scan = 2; snowScan(); }
        if (nowS() >= NOEL_END) { snowOn.value = 0; scene.remove(noel.g); if (sapins.noel) sapins.noel.visible = false; if (sapins.normal) sapins.normal.visible = true; noel = null; return; }
        noel.t += dt;
        const p = noel.pos;
        for (let i = 0; i < p.length; i += 3) { p[i] += Math.sin(noel.t + i) * dt * 0.4; p[i + 1] -= dt * 1.6; if (p[i + 1] < 0) p[i + 1] += 18; }
        noel.geo.attributes.position.needsUpdate = true;
        noel.snow.visible = !inside; noel.snow.position.set(cam.position.x, 0, cam.position.z);
        noel.gifts.forEach((f, i) => {
          f.c.visible = !(noelMask & (1 << i)); if (!f.c.visible) return;
          f.c.rotation.y += dt * 1.5;
          if (inside || flying || deadT > 0 || stepH > 1 || Math.hypot(P.x - f.x, P.z - f.z) > 1.6) return;
          noelMask |= 1 << i; try { localStorage.setItem(SKEY + ".gifts", String(noelMask)); } catch { }
          const n = noel.gifts.filter((_, k) => noelMask & (1 << k)).length, all = n === noel.gifts.length;
          story.money += GIFT_PAY + (all ? GIFT_BONUS : 0); hud(); saveStory(); syncExtras();
          banner(all ? "🎄 TOUS LES CADEAUX !" : "🎁 CADEAU " + n + "/" + noel.gifts.length, "+" + (GIFT_PAY + (all ? GIFT_BONUS : 0)) + " $");
        });
      };
      const sideTick = (dt) => {
        noelTick(dt);
        for (const d of SQ) if (d.id === "hugo") d.c.g.visible = d.l.visible = arc.n >= ARC_N && !sqDone.includes("hugo");
        for (const d of SQ) if (d.mk) d.mk.forEach((m, i) => { m.visible = !!side && side.q === d && side.i === i; if (m.visible) { const pe = m.getObjectByName("pebble"); pe.rotation.y += dt * 2; pe.position.y = 0.9 + Math.sin(tm * 3) * 0.12; } });
        if (!side || inside || dlg) return;
        const d = side.q, p = d.pts[side.i];
        if (deadT > 0) { side = null; hud(); return; }
        if (d.time && (side.t -= dt) <= 0) { side = null; hud(); banner("⏱️ TROP TARD", "Retourne voir " + d.name); return; }
        if (Math.hypot(P.x - p.x, P.z - p.z) > (d.car ? 6 : 4) || (d.car && !drv)) return;
        if (++side.i < d.pts.length) { hud(); note("✔ Étape " + side.i + "/" + d.pts.length); if (p.say) say(p.say.map(t => [d.name, t])); return; }
        side = null; sqDone.push(d.id); try { localStorage.setItem(QKEY, JSON.stringify(sqDone)); } catch { }
        syncExtras();
        d.c.g.visible = d.l.visible = false;
        story.money += d.pay; hud(); saveStory(); banner("✅ " + d.title.toUpperCase(), "+" + d.pay + " $");
        if (d.fin) d.fin(); if (d.thanks) say(d.thanks.map(t => [d.name, t]), d.id === "gold" ? () => banner("🪨 COSTUME DE CAILLOU", coarse ? "Ouvre ton 📱 : appli Caillou" : "Appuie sur R (ou appli Caillou du 📱)") : undefined);
      };


      // ================= SAISON 2 « LES CENDRES » : Kessler, cinématiques et missions façon GTA =================
      // - Un plan de cinématique = { c: caméra, c2: caméra de fin (travelling), l: cible, l2: cible de fin, t: durée, lines: [[qui, texte]], fx(), title, blk, sir }.
      // - Une mission = CH[n] avec des phases : go (aller quelque part), cine, tail (filer), chase (poursuivre), evade (semer la police), talk (parler à Kessler).
      // - Kessler n'apparaît qu'une fois la saison 1 terminée (ARC_UNLOCK plus haut ; mets 0 pour tester tout de suite).
      const arcStyle = document.createElement("style"); arcStyle.id = "s2arcstyle";
      arcStyle.textContent = `
#s2cine{position:absolute;inset:0;pointer-events:none;display:none;z-index:40;overflow:hidden}
#s2cine.on{display:block}
#s2cine .bar{position:absolute;left:0;right:0;height:0;background:#000;transition:height .7s ease}
#s2cine.on .bar{height:12%}
#s2cine .bt{top:0}#s2cine .bb{bottom:0}
#s2cine .fd{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .6s}
#s2cine .sub{position:absolute;left:50%;bottom:13.5%;transform:translateX(-50%);width:min(88%,760px);text-align:center;color:#fff;font:600 clamp(12px,2.5vw,19px)/1.35 'Bricolage Grotesque',system-ui,sans-serif;text-shadow:0 2px 6px #000,0 0 3px #000;opacity:0;transition:opacity .25s}
#s2cine .sub b{display:block;font-size:.7em;letter-spacing:.18em;text-transform:uppercase;color:#ffd24a;margin-bottom:2px}
#s2cine .ttl{position:absolute;left:0;right:0;top:36%;text-align:center;color:#fff;font:800 clamp(24px,6vw,54px)/1.1 'Bricolage Grotesque',system-ui,sans-serif;letter-spacing:.14em;text-shadow:0 4px 18px #000;opacity:0;transition:opacity 1s}
#s2cine .ttl small{display:block;font-size:.3em;letter-spacing:.4em;color:#ffd24a;margin-bottom:.6em}
#s2cine .skip{position:absolute;right:10px;top:calc(12% + 8px);pointer-events:auto;padding:5px 12px;border-radius:14px;border:1px solid #ffffff55;background:#000a;color:#fff;font:700 12px system-ui,sans-serif;cursor:pointer}
#s2cine .vg{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,transparent 52%,rgba(0,0,0,.55) 100%)}
#s2cine .cg{position:absolute;inset:0;mix-blend-mode:soft-light;opacity:0;transition:opacity 1s,background 1s}
#s2cine .gr{position:absolute;inset:-20%;opacity:.09;mix-blend-mode:overlay;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>");animation:s2grain .5s steps(1) infinite}
@keyframes s2grain{0%{transform:translate(0,0)}20%{transform:translate(-3%,2%)}40%{transform:translate(2%,-3%)}60%{transform:translate(-2%,-1%)}80%{transform:translate(3%,3%)}}
#s2cine .plc{position:absolute;left:5%;bottom:calc(12% + 14px);color:#fff;font:700 clamp(10px,2vw,14px)/1.3 'Bricolage Grotesque',system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;text-shadow:0 2px 6px #000;opacity:0;transform:translateX(-14px);transition:opacity .6s,transform .6s;border-left:3px solid #ffd24a;padding-left:10px}
#s2cine .plc.on{opacity:1;transform:none}
#s2cine .plc small{display:block;font-weight:600;letter-spacing:.14em;opacity:.7}
#s2cine .ttl{letter-spacing:.14em;animation:s2trk 6s ease-out both}
@keyframes s2trk{from{letter-spacing:.04em}to{letter-spacing:.2em}}
#s2cine .sub i{font-style:italic;color:#e8e8e8}
#s2cine .fl{position:absolute;inset:0;background:#fff;opacity:0}
#s2cine .sub .tb{opacity:0}
#s2cine .tg{position:absolute;left:10px;top:calc(12% + 8px);display:flex;gap:6px;pointer-events:auto}
#s2cine .tg button{padding:5px 10px;border-radius:14px;border:1px solid #ffffff55;background:#000a;color:#fff;font:700 12px system-ui,sans-serif;cursor:pointer}
#s2cine .tg button.off{opacity:.45;text-decoration:line-through}
#s2ui.cineOn .s2q,#s2ui.cineOn #s2rad,#s2ui.cineOn #s2mon,#s2ui.cineOn .s2tag,#s2ui.cineOn .s2srv{display:none!important}
/* habillage des cinématiques façon GTA V */
#s2cine.on .bar{height:0}
#s2cine .vg{opacity:.55}#s2cine .gr{opacity:.04}
#s2cine .sub{bottom:calc(6% + env(safe-area-inset-bottom,0px));font:600 clamp(14px,2.7vw,22px)/1.35 Arial,Helvetica,sans-serif;text-shadow:-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000,1px 1px 0 #000,0 2px 4px #000}
#s2cine .sub b{display:inline;font-size:1em;letter-spacing:0;text-transform:none;margin:0}
#s2cine .sub b::after{content:" : "}
#s2cine .sub .tb{opacity:1}
#s2cine .ttl{top:auto;left:auto;right:5%;bottom:24%;text-align:right;font-family:'Pricedown Bl',Impact,sans-serif;font-weight:400;font-size:clamp(28px,6vw,60px);letter-spacing:.02em;color:#f0c24b;animation:none;text-shadow:-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000,1px 1px 0 #000,0 2px 4px #000}
#s2cine .ttl small{letter-spacing:.06em;color:#fff}
#s2cine .plc{left:auto;right:5%;bottom:16%;border:0;padding:0;text-align:right;font-family:'Pricedown Bl',Impact,sans-serif;font-weight:400;font-size:clamp(17px,3vw,28px);letter-spacing:.03em;text-transform:none;text-shadow:-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000,1px 1px 0 #000,0 2px 4px #000}
#s2cine .skip,#s2cine .tg{top:calc(10px + env(safe-area-inset-top,0px))}
#s2cine .skip,#s2cine .tg button{border:0;border-radius:3px;background:#0008}`;
      document.head.appendChild(arcStyle); offList.push(() => arcStyle.remove());

      // ---------- Kessler au point de rendez-vous ----------
      const P1 = { x: KES.x, z: KES.z + 3.4 };   // où se tient le joueur pendant les cinématiques au point de rendez-vous
      const kc = makeChar({ shirt: 0x4a4f57, pants: 0x23262b, skin: 0xd9a577, hair: 0x3b3b3b, hairStyle: "short", beard: true, coat: 0x6f747c, shoes: 0x151515 });
      registerCharacter(kc.g, "business-man", 1); if (!kc.g.parent) scene.add(kc.g);
      kc.g.position.set(KES.x, 0.15, KES.z); kc.g.visible = false;
      const kl = label("! Kessler", "#ffd24a", 3); kl.position.set(KES.x, 2.7, KES.z); kl.visible = false; scene.add(kl);

      // ---------- acteurs de cinématique (créés à la demande) ----------
      const ASPEC = {
        kes: ["business-man", { shirt: 0x4a4f57, pants: 0x23262b, skin: 0xd9a577, hair: 0x3b3b3b, hairStyle: "short", beard: true, coat: 0x6f747c, shoes: 0x151515 }],
        mer: ["business-man", { shirt: 0xf2f2f2, pants: 0x1d1f24, skin: 0xf0bd98, hair: 0xb0b0b0, hairStyle: "short", coat: 0x1d1f24 }],
        bra: ["casual-man", { shirt: 0x1f3a8a, pants: 0x1d2f5e, skin: 0xe0a47c, hair: 0x22160f, hairStyle: "short", cap: 0x1f3a8a }],
        gas: ["construction-worker", { shirt: 0x2d2d33, pants: 0x1d1f24, skin: 0xc68642, hair: 0x111111, hairStyle: "short", cap: 0x222222 }],
        ine: ["doctor", { shirt: 0xf2f2f2, pants: 0x3a3a46, skin: 0xe0a47c, hair: 0x3a2a1c, hairStyle: "long" }],
        cp1: ["casual-man", { shirt: 0x1f3a8a, pants: 0x1d2f5e, skin: 0xc68642, hair: 0x111111, hairStyle: "short", cap: 0x1f3a8a }],
        cp2: ["business-man", { shirt: 0x1f3a8a, pants: 0x1d2f5e, skin: 0xe0ac69, hair: 0x2a1a10, hairStyle: "short", cap: 0x1f3a8a }]
      };
      const AC = {};
      const actor = id => {
        if (AC[id]) return AC[id];
        const sp = ASPEC[id], c = makeChar(sp[1]); registerCharacter(c.g, sp[0], 1);
        if (!c.g.parent) scene.add(c.g);
        c.g.visible = false; c.g.position.set(900, 0.15, 900);
        return (AC[id] = { id, c, g: c.g, x: 900, z: 900, ry: 0, tx: null, tz: 0, sp: 3, ph: 0, hide: false });
      };
      const actPut = (id, x, z, ry) => { const a = actor(id); a.x = x; a.z = z; a.ry = ry || 0; a.tx = null; a.hide = false; a.pose = null; a.g.visible = true; a.g.position.set(x, 0.15, z); a.g.rotation.y = a.ry; return a; };
      const actPose = (id, p) => { const a = actor(id); a.pose = p || null; };
      const NID = { "Kessler": "kes", "Mercier": "mer", "Brandt": "bra", "Inès": "ine", "Gaspard": "gas", "Garde": "cp1" };
      const posOf = id => { const a = AC[id]; if (a && a.g.visible) return a; if (id === "kes" && kc.g.visible) return { x: KES.x, z: KES.z }; return null; };
      const smo = (v, t, k) => v + (t - v) * Math.min(1, k);
      // vie des personnages : respiration, regard vers l'interlocuteur, gestes en parlant, poses (mains en l'air, penché, téléphone)
      const animIdle = (a, dt, sp) => {
        const c = a.c; a.it = (a.it || 0) + dt; if (a.seed === undefined) a.seed = Math.random() * 6; const T = a.it + a.seed;
        const moving = sp > 0.3, id = a.id, talking = !!cine && !cine.ending && cine.spk === id && !moving;
        let tx = null, tz = 0;
        if (cine && !moving) {
          let o = cine.spk && cine.spk !== id ? posOf(cine.spk) : null;
          if (!o) { let bd = 1e9; for (const k in AC) { const b = AC[k]; if (k === id || !b.g.visible) continue; const d = Math.hypot(b.x - a.x, b.z - a.z); if (d < bd && d < 14) { bd = d; o = b; } } if (!o && id === "kes") o = { x: P.x, z: P.z }; if (!o && Math.hypot(P.x - a.x, P.z - a.z) < 14) o = { x: P.x, z: P.z }; }
          if (o) { tx = o.x; tz = o.z; }
        }
        let hy = 0;
        if (tx != null) { const d = ang(a.ry, Math.atan2(tx - a.x, tz - a.z)); if (Math.abs(d) > 0.4) a.ry += d * Math.min(1, dt * 2.6); hy = Math.max(-0.7, Math.min(0.7, d)); }
        a.hy = smo(a.hy || 0, hy, dt * 5);
        if (c.head) { c.head.rotation.y = a.hy + Math.sin(T * 0.6) * 0.04; c.head.rotation.x = smo(c.head.rotation.x, (a.pose === "bend" ? 0.5 : 0) + (talking ? Math.sin(T * 5.5) * 0.05 : Math.sin(T * 0.8) * 0.02), dt * 6); }
        if (moving) return;
        if (c.torso) { c.torso.scale.y = 1 + Math.sin(T * 1.9) * 0.012; c.torso.rotation.x = smo(c.torso.rotation.x, a.pose === "bend" ? 0.45 : 0, dt * 4); }
        let aL = Math.sin(T * 1.3) * 0.04, aR = -aL;
        if (a.pose === "hands") { aL = aR = -2.7; }
        else if (a.pose === "phone") { aR = -2.2; aL = 0; }
        else if (a.pose === "bend") { aL = aR = -1.1; }
        else if (talking) { aR = -0.7 + Math.sin(T * 3.1) * 0.45; aL = -0.3 + Math.sin(T * 2.3 + 1) * 0.3; }
        a.aL = smo(a.aL === undefined ? 0 : a.aL, aL, dt * 8); a.aR = smo(a.aR === undefined ? 0 : a.aR, aR, dt * 8);
        if (c.armL) { c.armL.rotation.x = a.aL; c.armR.rotation.x = a.aR; }
        a.g.position.y = 0.15 + (talking ? Math.abs(Math.sin(T * 3.1)) * 0.012 : Math.sin(T * 1.9) * 0.004);
      };
      const actWalk = (id, x, z, sp, hide) => { const a = actor(id); a.tx = x; a.tz = z; a.sp = sp || 3; a.hide = !!hide; };
      const actHide = id => { const a = AC[id]; if (!a) return; a.g.visible = false; a.tx = null; a.x = a.z = 900; a.g.position.set(900, 0.15, 900); const m = a.g.userData.s2Actor; if (m) m.speed = 0; };
      const actAll = () => { for (const k in AC) actHide(k); };
      // distribue les rôles à chaque image : qui parle, qui écoute, qui chacun regarde
      let castG = [];
      const castTick = () => {
        for (const g of castG) { const m = g.userData.s2Actor; if (m) m.act = null; }
        castG = [];
        if (!cine || cine.ending) return;
        const cast = [], add = (g, id, moving, pose) => { if (g && g.visible && g.userData.s2Actor) cast.push({ g, id, moving, pose, p: g.getWorldPosition(new THREE.Vector3()) }); };
        for (const id in AC) { const a = AC[id]; add(a.g, id, a.tx != null, a.pose); }
        if (!(AC.kes && AC.kes.g.visible)) add(kc.g, "kes", false, null);
        add(mc.g, "marco", false, null); add(vc.g, "vince", false, null);
        add(player, "me", Math.hypot(P.vx, P.vz) > 0.3, null);
        const who = cine.who || "", id = /Marco/.test(who) ? "marco" : /Vince/.test(who) ? "vince" : cine.spk;
        let spk = cast.find(a => a.id === id);
        if (!spk && who) {   // personnage d'intérieur : le plus proche du joueur
          let bd = 7;
          for (const m of modelActors) {
            if (!m.g.visible || cast.some(a => a.g === m.g)) continue;
            const p = m.g.getWorldPosition(new THREE.Vector3()), d = Math.hypot(p.x - P.x, p.z - P.z);
            if (d < bd) { bd = d; spk = { g: m.g, id: "npc", moving: false, pose: null, p }; }
          }
          if (spk) cast.push(spk);
        }
        for (const a of cast) {
          if (spk && a !== spk && a.p.distanceTo(spk.p) > 14) continue;
          let o = spk && a !== spk ? spk : null;
          if (!o) { let bd = 12; for (const b of cast) { const d = a.p.distanceTo(b.p); if (b !== a && d < bd) { bd = d; o = b; } } }
          a.g.userData.s2Actor.act = { talk: a === spk, line: cine.line || "", moving: a.moving, pose: a.pose, tx: o ? o.p.x : undefined, tz: o ? o.p.z : undefined };
          castG.push(a.g);
        }
      };
      const actTick = dt => {
        castTick();
        for (const k in AC) {
          const a = AC[k]; if (!a.g.visible) continue;
          let sp = 0;
          if (a.tx != null) {
            const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz);
            if (d < 0.12) { a.tx = null; if (a.hide) { actHide(k); continue; } }
            else { sp = Math.min(a.sp, d / Math.max(dt, 0.001)); a.x += dx / d * sp * dt; a.z += dz / d * sp * dt; a.ry += ang(a.ry, Math.atan2(dx, dz)) * Math.min(1, dt * 8); }
          }
          const c = a.c, m = a.g.userData.s2Actor; a.ph += sp * dt * 1.6;
          const sw = Math.sin(a.ph) * Math.min(1, sp / 2.5) * 0.8;
          if (c.legL) { c.legL.rotation.x = sw; c.legR.rotation.x = -sw; c.armL.rotation.x = -sw; c.armR.rotation.x = sw; }
          if (m) m.speed = Math.min(6.5, sp * 1.7);
          if (cine && sp > 0.3) {   // bruits de pas, plus forts près de la caméra
            const n = Math.floor(a.ph / Math.PI), d = Math.hypot(a.x - cam.position.x, a.z - cam.position.z);
            if (n !== a.step) { a.step = n; if (d < 16) caSnd("step", 0, { v: 0.3 * (1 - d / 16) }); }
          }
          animIdle(a, dt, sp);
          a.g.position.x = a.x; a.g.position.z = a.z; a.g.rotation.y = a.ry; if (sp > 0.3) a.g.position.y = 0.15;
        }
        if (cine && kc.g.visible && !(AC.kes && AC.kes.g.visible)) { if (!KS.c) { KS.c = kc; KS.g = kc.g; KS.id = "kes"; KS.x = KES.x; KS.z = KES.z; } KS.ry = kc.g.rotation.y; animIdle(KS, dt, 0); kc.g.rotation.y = KS.ry; }
      };
      const KS = {};
      // voitures de décor (police de la Préfecture) et voiture « suivie » (limousine, voiture de Gaspard, fourgon, voiture de Brandt)
      const DCARS = [];
      const decCar = (i, x, z, h, col) => { let d = DCARS[i]; if (!d) { d = DCARS[i] = makeCar(col || 0xeeeeee).g; } d.visible = true; d.position.set(x, 0, z); d.rotation.y = h; return d; };
      const decHide = () => DCARS.forEach(d => { if (d) d.visible = false; });
      const LCARS = {};
      const L = { g: null, key: "", x: 0, z: 0, h: 0, route: null, len: 0, s: 0, vs: 0, v: 9, auto: false, done: false };
      const polyLen = pts => { let d = 0; for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return d; };
      const routePos = (pts, s) => {
        let a = pts[0];
        for (let i = 1; i < pts.length; i++) {
          const b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (s <= d) { const t = d ? s / d : 0; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, h: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
          s -= d; a = b;
        }
        const b = pts[pts.length - 1], p = pts[pts.length - 2] || b;
        return { x: b[0], z: b[1], h: Math.atan2(b[0] - p[0], b[1] - p[1]) };
      };
      const leadSet = (key, col, sc, route, v) => {
        if (L.g && L.key !== key) L.g.visible = false;
        if (!LCARS[key]) { const m = makeCar(col); if (sc) m.g.scale.set(sc[0], sc[1], sc[2]); LCARS[key] = m.g; }
        L.g = LCARS[key]; L.key = key; L.g.visible = true;
        L.route = route; L.len = polyLen(route); L.s = 0; L.vs = 0; L.v = v; L.auto = false; L.done = false;
        const r = routePos(route, 0); L.x = r.x; L.z = r.z; L.h = r.h; L.g.position.set(L.x, 0, L.z); L.g.rotation.y = L.h;
      };
      const leadHide = () => { if (L.g) L.g.visible = false; L.route = null; L.auto = false; L.vs = 0; };
      const leadTick = (dt, f) => {
        if (!L.g || !L.route) return;
        L.vs += (L.v * f - L.vs) * Math.min(1, dt * 2.5);
        if (L.vs > 0.02) L.s = Math.min(L.len, L.s + L.vs * dt);
        const r = routePos(L.route, L.s); L.x = r.x; L.z = r.z; L.h += ang(L.h, r.h) * Math.min(1, dt * 7); L.done = L.s >= L.len - 0.01;
        L.g.position.set(L.x, 0, L.z); L.g.rotation.y = L.h;
      };
      // itinéraire aléatoire sur le quadrillage des rues (intersections tous les 28 m) : change à chaque tentative
      const genRoute = (pts, prev, hops) => {
        pts = pts.slice(); let cx = pts[pts.length - 1][0], cz = pts[pts.length - 1][1], px = prev ? prev[0] : null, pz = prev ? prev[1] : null;
        for (let k = 0; k < hops; k++) {
          const o = [[28, 0], [-28, 0], [0, 28], [0, -28]].map(d => [cx + d[0], cz + d[1]]).filter(p => Math.abs(p[0]) <= 56 && Math.abs(p[1]) <= 56 && !(p[0] === px && p[1] === pz));
          const n = pick(o); px = cx; pz = cz; cx = n[0]; cz = n[1]; pts.push([cx, cz]);
        }
        return pts;
      };
      const ROUTE1 = [[-28, 42], [-28, 0], [28, 0], [28, 28], [56, 28], [56, -28], [42, -28]];   // limousine : Tour Mercier → entrepôt
      const ROUTE3 = [[10, 0], [28, 0], [28, 28], [56, 28], [56, -28], [28, -28], [0, -28], [-28, -28], [-56, -28]];   // fourgon : commissariat → incinérateur
      // point placé par rapport à une voiture : f = devant, r = côté, y = hauteur
      const rel = (o, f, r, y) => [o.x + Math.sin(o.h) * f + Math.cos(o.h) * r, y, o.z + Math.cos(o.h) * f - Math.sin(o.h) * r];

      // ---------- son et voix des cinématiques ----------
      // - Voix : si le fichier sta2-assets/voices/<clé>.mp3 existe, il est joué ; sinon la voix du navigateur (français) lit la réplique.
      //   La clé d'une réplique = vKey(personnage, texte) : voir le fichier voix-sta2-script.md pour la liste complète des noms de fichiers.
      // - Son : ambiance, bruitages et sirènes sont générés par le code (WebAudio), aucun fichier à ajouter.
      const VOICE_DIR = "./sta2-assets/voices/";
      const vNorm = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      const vKey = (nm, text) => {
        const who = vNorm(nm.replace(/\s*\([^)]*\)\s*$/, "")).replace(/[^a-z0-9]+/g, "") || "narrateur";
        const slug = vNorm(text).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 28).replace(/-+$/, "");
        let h = 5381; for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
        return who + "_" + slug + "_" + ("0000" + h.toString(16)).slice(-4);
      };
      const CS = { voice: true, snd: true };
      try { const v = JSON.parse(localStorage.getItem("s2cinecfg") || "{}"); if (v.voice === false) CS.voice = false; if (v.snd === false) CS.snd = false; } catch { }
      const csSave = () => { try { localStorage.setItem("s2cinecfg", JSON.stringify(CS)); } catch { } };
      const CA = { ctx: null, out: null, mus: null, sfx: null, vox: null, noise: null, bed: null, mood: null, sir: null, eng: null, duck: -1 };
      const caInit = () => {
        if (CA.ctx) { if (CA.ctx.state === "suspended") CA.ctx.resume().catch(() => { }); return CA.ctx; }
        const Ctor = window.AudioContext || window.webkitAudioContext; if (!Ctor) return null;
        let x; try { x = new Ctor(); } catch { return null; }
        CA.ctx = x;
        const comp = x.createDynamicsCompressor(); comp.connect(x.destination);
        CA.out = x.createGain(); CA.out.gain.value = 0.9; CA.out.connect(comp);
        CA.mus = x.createGain(); CA.mus.gain.value = 0; CA.mus.connect(CA.out);
        CA.sfx = x.createGain(); CA.sfx.gain.value = 0.9; CA.sfx.connect(CA.out);
        CA.vox = x.createGain(); CA.vox.gain.value = 1; CA.vox.connect(CA.out);
        const n = x.sampleRate * 2, b = x.createBuffer(1, n, x.sampleRate), d = b.getChannelData(0);   // bruit rose, 2 s, partagé
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
        CA.noise = b;
        return x;
      };
      // les navigateurs n'autorisent le son qu'après un geste : on prépare tout au premier appui
      const caUnlock = () => { caInit(); };
      ["pointerdown", "keydown", "touchend"].forEach(ev => { window.addEventListener(ev, caUnlock, true); offList.push(() => window.removeEventListener(ev, caUnlock, true)); });
      if (window.speechSynthesis) { try { speechSynthesis.getVoices(); } catch { } }
      const caNoise = loop => { const n = CA.ctx.createBufferSource(); n.buffer = CA.noise; n.loop = !!loop; return n; };
      const caTone = (type, f0, f1, t0, dur, vol, dest) => {
        const x = CA.ctx, o = x.createOscillator(), g = x.createGain();
        o.type = type; o.frequency.setValueAtTime(f0, t0); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(dest || CA.sfx); o.start(t0); o.stop(t0 + dur + 0.05);
      };
      const caBurst = (t0, dur, f0, f1, q, vol, type, dest) => {
        const x = CA.ctx, n = caNoise(true), f = x.createBiquadFilter(), g = x.createGain();
        f.type = type || "lowpass"; f.Q.value = q || 0.7; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        n.connect(f); f.connect(g); g.connect(dest || CA.sfx); n.start(t0, Math.random() * 1.2); n.stop(t0 + dur + 0.05);
      };
      // nappes d'ambiance : un accord grave, du vent, parfois un battement de cœur ; chaque ambiance (mood) a sa couleur
      const BEDS = {
        day: { f: [130.8, 196, 261.6, 329.6], lp: 900, lv: 0.5, w: 0.08, wf: 700 },
        dusk: { f: [98, 146.8, 174.6, 233.1], lp: 700, lv: 0.6, w: 0.12, wf: 500 },
        night: { f: [55, 82.4, 98, 130.8], lp: 520, lv: 0.7, w: 0.2, wf: 380, pulse: 1.25 },
        cold: { f: [82.4, 123.5, 196, 246.9], lp: 800, lv: 0.55, w: 0.22, wf: 1400 },
        warm: { f: [130.8, 196, 261.6, 392], lp: 1100, lv: 0.5, w: 0.05, wf: 600 },
        red: { f: [61.7, 87.3, 92.5, 123.5], lp: 600, lv: 0.7, w: 0.14, wf: 450, pulse: 0.9 }
      };
      const caThump = (vol, dest) => { const t = CA.ctx.currentTime; caTone("sine", 62, 38, t, 0.28, vol, dest); caTone("sine", 62, 38, t + 0.22, 0.24, vol * 0.7, dest); };
      const caKill = b => { if (!b) return; try { b.g.gain.setTargetAtTime(0, CA.ctx.currentTime, 0.5); } catch { } clearInterval(b.iv); setTimeout(() => b.src.forEach(o => { try { o.stop(); } catch { } }), 3500); };
      const caMood = m => {
        if (!CS.snd || !caInit() || CA.mood === m) return;
        CA.mood = m; caKill(CA.bed);
        const x = CA.ctx, t = x.currentTime, B = BEDS[m] || BEDS.day, src = [];
        const g = x.createGain(); g.gain.value = 0; g.connect(CA.mus);
        const lp = x.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = B.lp; lp.Q.value = 0.7; lp.connect(g);
        const lfo = x.createOscillator(), lg = x.createGain(); lfo.frequency.value = 0.07 + Math.random() * 0.05; lg.gain.value = B.lp * 0.35; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(); src.push(lfo);
        B.f.forEach((f, i) => [-7, 7].forEach(dt => { const o = x.createOscillator(), og = x.createGain(); o.type = f < 100 ? "sawtooth" : "triangle"; o.frequency.value = f; o.detune.value = dt; og.gain.value = 0.22 / B.f.length * (i === 0 ? 1.4 : 1); o.connect(og); og.connect(lp); o.start(); src.push(o); }));
        const w = caNoise(true), wb = x.createBiquadFilter(), wg = x.createGain(); wb.type = "bandpass"; wb.frequency.value = B.wf; wb.Q.value = 0.8; wg.gain.value = B.w;
        w.connect(wb); wb.connect(wg); wg.connect(g); w.start(t, Math.random() * 1.5); src.push(w);
        const wl = x.createOscillator(), wlg = x.createGain(); wl.frequency.value = 0.13; wlg.gain.value = B.wf * 0.4; wl.connect(wlg); wlg.connect(wb.frequency); wl.start(); src.push(wl);
        g.gain.setTargetAtTime(B.lv, t, 1.2);
        CA.bed = { g, src, iv: B.pulse ? setInterval(() => { if (CA.ctx && CS.snd) caThump(0.18, g); }, B.pulse * 1000) : 0 };
      };
      const caStart = () => {
        if (!CS.snd || !caInit()) return;
        const t = CA.ctx.currentTime; CA.mus.gain.cancelScheduledValues(t); CA.mus.gain.setTargetAtTime(0.55, t, 0.5); CA.duck = 0.55;
      };
      const caStop = hard => {
        caKill(CA.bed); CA.bed = null; CA.mood = null; caSiren(false);
        if (!CA.ctx) return;
        const t = CA.ctx.currentTime;
        try { CA.mus.gain.cancelScheduledValues(t); CA.mus.gain.setTargetAtTime(0, t, hard ? 0.02 : 0.6); } catch { }
        if (CA.eng) { try { CA.eng.gain.cancelScheduledValues(t); CA.eng.gain.setTargetAtTime(0, t, 0.25); } catch { } CA.eng = null; }
      };
      const caSiren = on => {   // « pin-pon » de la police française
        if (!on) { const o = CA.sir; if (!o) return; CA.sir = null; clearInterval(o.iv); try { o.g.gain.setTargetAtTime(0, CA.ctx.currentTime, 0.15); } catch { } setTimeout(() => { try { o.o.stop(); } catch { } }, 800); return; }
        if (CA.sir || !CS.snd || !caInit()) return;
        const x = CA.ctx, o = x.createOscillator(), f = x.createBiquadFilter(), g = x.createGain();
        o.type = "square"; f.type = "lowpass"; f.frequency.value = 1500; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(CA.sfx); o.start();
        g.gain.setTargetAtTime(0.07, x.currentTime, 0.4);
        let hi = 0; const tgl = () => { hi ^= 1; o.frequency.setTargetAtTime(hi ? 585 : 440, x.currentTime, 0.02); }; tgl();
        CA.sir = { o, g, iv: setInterval(tgl, 460) };
      };
      const caEngine = (t0, dur) => {   // moteur qui monte en régime puis s'éloigne
        const x = CA.ctx, o = x.createOscillator(), o2 = x.createOscillator(), f = x.createBiquadFilter(), g = x.createGain(), l = x.createOscillator(), lg = x.createGain();
        o.type = "sawtooth"; o2.type = "square"; f.type = "lowpass";
        f.frequency.setValueAtTime(220, t0); f.frequency.linearRampToValueAtTime(520, t0 + dur * 0.7);
        o.frequency.setValueAtTime(42, t0); o.frequency.linearRampToValueAtTime(96, t0 + dur);
        o2.frequency.setValueAtTime(21, t0); o2.frequency.linearRampToValueAtTime(48, t0 + dur);
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.5); g.gain.setValueAtTime(0.22, t0 + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        l.frequency.value = 17; lg.gain.value = 0.04; l.connect(lg); lg.connect(g.gain);
        o.connect(f); o2.connect(f); f.connect(g); g.connect(CA.sfx);
        [o, o2, l].forEach(n => { n.start(t0); n.stop(t0 + dur + 0.1); });
        CA.eng = g;
      };
      const caSnd = (name, d, s) => {
        if (!CS.snd || !caInit()) return;
        const t = CA.ctx.currentTime + (d || 0.01);
        switch (name) {
          case "door": caTone("sine", 130, 55, t, 0.18, 0.7); caBurst(t, 0.12, 900, 200, 0.8, 0.35, "lowpass"); caBurst(t + 0.2, 0.08, 1400, 500, 2, 0.15, "bandpass"); break;
          case "crash":
            caBurst(t, 0.9, 4000, 180, 0.7, 0.95, "lowpass"); caTone("sine", 95, 32, t, 1.0, 0.95); caTone("square", 210, 55, t, 0.3, 0.25);
            caBurst(t + 0.04, 0.5, 2200, 900, 7, 0.45, "bandpass");
            for (let i = 0; i < 5; i++) caTone("sine", 2600 + Math.random() * 3400, 1800, t + 0.12 + i * 0.07 + Math.random() * 0.05, 0.12, 0.08);
            caBurst(t + 0.5, 1.2, 600, 100, 0.8, 0.25, "lowpass"); break;
          case "ring": for (let g = 0; g < 2; g++) for (let i = 0; i < 4; i++) { const tt = t + g * 1.25 + i * 0.16; caTone("sine", 1046, 1046, tt, 0.09, 0.22); caTone("sine", 784, 784, tt, 0.09, 0.14); } break;
          case "sms": caTone("sine", 1318, 1318, t, 0.12, 0.25); caTone("sine", 1760, 1760, t + 0.14, 0.2, 0.25); break;
          case "click": caBurst(t, 0.03, 3000, 2000, 1, 0.4, "highpass"); caBurst(t + 0.05, 0.02, 2500, 1500, 1, 0.25, "highpass"); break;
          case "boom": caTone("sine", 58, 28, t, 2.2, 0.9); caBurst(t, 1.6, 500, 60, 0.8, 0.7, "lowpass"); caBurst(t + 0.1, 2.2, 2000, 6000, 1, 0.06, "bandpass"); break;
          case "stone": caBurst(t, 1.5, 260, 110, 1.4, 0.55, "bandpass"); caBurst(t, 1.5, 90, 60, 0.7, 0.5, "lowpass"); caTone("sine", 70, 40, t + 1.45, 0.25, 0.7); break;
          case "sting": caTone("sine", 73, 49, t, 1.8, 0.5); caTone("triangle", 587, 587, t, 1.5, 0.05); caTone("triangle", 622, 622, t + 0.02, 1.5, 0.045); caBurst(t, 1.2, 300, 3200, 1, 0.05, "bandpass"); break;
          case "step": caBurst(t, 0.07, 800, 180, 0.9, (s && s.v) || 0.2, "lowpass"); break;
          case "engine": caEngine(t, (s && s.t) || 4); break;
        }
      };
      // voix : fichier enregistré si présent, sinon voix du navigateur ; chaque personnage a sa hauteur et son rythme
      const VP = { cur: null, miss: new Set() };
      const VPROF = { kessler: { p: 0.72, r: 0.94, m: 1 }, mercier: { p: 0.9, r: 0.9, m: 1 }, brandt: { p: 0.55, r: 1.0, m: 1 }, ines: { p: 1.22, r: 0.98, m: 0 }, gaspard: { p: 0.85, r: 1.1, m: 1 }, garde: { p: 1.0, r: 1.08, m: 1 } };
      const vPick = (m, name) => {
        const all = window.speechSynthesis ? speechSynthesis.getVoices().filter(v => /^fr/i.test(v.lang)) : []; if (!all.length) return null;
        const fem = /am[eé]lie|audrey|marie|julie|hortense|denise|eloise|vivienne|brigitte|sylvie|female|femme|google fran/i, mal = /thomas|paul|henri|claude|antoine|remy|jean|male|homme/i;
        let pool = all.filter(v => (m ? mal : fem).test(v.name)); if (!pool.length) pool = all;
        let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
        return pool[h % pool.length];
      };
      const voiceStop = () => {
        const v = VP.cur; VP.cur = null; if (!v) return;
        v.stopped = true; v.speaking = false;
        if (v.a) { try { v.a.pause(); v.a.removeAttribute("src"); v.a.load(); } catch { } }
        if (v.tts && window.speechSynthesis) { try { speechSynthesis.cancel(); } catch { } }
      };
      const voiceSay = (nm, text) => {
        voiceStop();
        const base = nm.replace(/\s*\([^)]*\)\s*$/, ""), key = vKey(nm, text), phone = /\((au )?t[ée]l[ée]phone\)|\(sms\)/i.test(nm);
        const v = { key, speaking: false, src: "", dur: 0, est: (0.9 + text.length * 0.072) / 1.15, t0: performance.now(), stopped: false };
        v.ok = () => (performance.now() - v.t0) / 1000 < (v.dur ? v.dur + 1.5 : v.src === "tts" ? v.est * 1.9 + 2 : 5);
        VP.cur = v;
        if (!CS.voice) return v;
        const tts = () => {   // la narration (sans personnage) reste en sous-titres tant qu'aucun fichier n'existe
          if (!base || !window.speechSynthesis || v.stopped) { v.speaking = false; return; }
          const pr = VPROF[vNorm(base).replace(/[^a-z]/g, "")] || { p: 1, r: 1, m: 1 };
          const u = new SpeechSynthesisUtterance(text); u.lang = "fr-FR"; u.pitch = pr.p; u.rate = pr.r * 1.15;
          const vo = vPick(pr.m, base); if (vo) u.voice = vo;
          u.onend = u.onerror = () => { v.speaking = false; };
          v.src = "tts"; v.tts = true; v.speaking = true; v.t0 = performance.now();
          try { speechSynthesis.speak(u); } catch { v.speaking = false; }
        };
        if (VP.miss.has(key)) { tts(); return v; }
        const a = new Audio(VOICE_DIR + key + ".mp3"); a.preload = "auto"; a.defaultPlaybackRate = a.playbackRate = 1.12; v.a = a; v.speaking = true; v.src = "file";
        let failed = false;
        const fail = () => { if (failed || v.stopped) return; failed = true; VP.miss.add(key); v.a = null; v.speaking = false; v.src = ""; try { a.pause(); } catch { } tts(); };
        a.addEventListener("error", fail);
        a.addEventListener("loadedmetadata", () => { if (isFinite(a.duration)) v.dur = a.duration / 1.12; });
        a.addEventListener("ended", () => { v.speaking = false; });
        try {   // la voix passe par WebAudio : filtre « téléphone » pour les appels et les SMS
          const x = caInit();
          if (x) {
            const sn = x.createMediaElementSource(a); let last = sn;
            if (phone) { const hp = x.createBiquadFilter(), lp = x.createBiquadFilter(), pg = x.createGain(); hp.type = "highpass"; hp.frequency.value = 420; lp.type = "lowpass"; lp.frequency.value = 3200; pg.gain.value = 1.5; sn.connect(hp); hp.connect(lp); lp.connect(pg); last = pg; }
            last.connect(CA.vox);
          }
        } catch { }
        const p = a.play(); if (p && p.catch) p.catch(fail);
        return v;
      };
      offList.push(() => { voiceStop(); caStop(true); try { if (CA.ctx) CA.ctx.close(); } catch { } CA.ctx = null; });

      // ---------- moteur de cinématiques ----------
      const cineEl = document.createElement("div"); cineEl.id = "s2cine";
      cineEl.innerHTML = '<div class="cg"></div><div class="vg"></div><div class="gr"></div><div class="fd"></div><div class="plc"></div><div class="bar bt"></div><div class="bar bb"></div><div class="ttl"></div><div class="sub"><b></b><span><span class="ta"></span><span class="tb"></span></span></div><div class="fl"></div><div class="tg"><button class="tv" type="button">🗣️ Voix</button><button class="ts" type="button">🎵 Son</button></div><button class="skip" type="button">Passer ▶▶</button>';
      ui.appendChild(cineEl);
      const cE = { fd: cineEl.querySelector(".fd"), ttl: cineEl.querySelector(".ttl"), sub: cineEl.querySelector(".sub"), who: cineEl.querySelector(".sub b"), txt: cineEl.querySelector(".sub span"), cg: cineEl.querySelector(".cg"), plc: cineEl.querySelector(".plc"), fl: cineEl.querySelector(".fl"), ta: cineEl.querySelector(".ta"), tb: cineEl.querySelector(".tb"), tv: cineEl.querySelector(".tv"), ts: cineEl.querySelector(".ts") };
      const cineFlash = a => { cE.fl.style.transition = "none"; cE.fl.style.opacity = a; void cE.fl.offsetWidth; cE.fl.style.transition = "opacity .5s ease-out"; cE.fl.style.opacity = 0; };
      const csApply = () => { cE.tv.classList.toggle("off", !CS.voice); cE.ts.classList.toggle("off", !CS.snd); };
      csApply();
      tap(cE.tv, () => { CS.voice = !CS.voice; csSave(); csApply(); if (!CS.voice) voiceStop(); });
      tap(cE.ts, () => {
        CS.snd = !CS.snd; csSave(); csApply();
        if (!CS.snd) return caStop(true);
        if (cine && !cine.ending) { const sh = cine.shots[cine.i]; caStart(); caMood(cine.mood); caSiren(!!(sh && sh.sir)); }
      });
      const MOODS = { day: [null, 1.05], dusk: ["rgba(255,140,60,.35)", 1.0], night: ["rgba(40,70,160,.45)", 0.9], cold: ["rgba(90,150,200,.35)", 1.0], warm: ["rgba(255,190,110,.3)", 1.08], red: ["rgba(200,40,40,.35)", 0.95] };
      const WHO = { "Marco": "#5fd6b0", "Vince": "#ff6a5a", "Témoin": "#c9c9c9", "Réceptionniste": "#c9c9c9", "Kessler": "#ffd24a", "Mercier": "#ff6a5a", "Brandt": "#6fa8ff", "Inès": "#6fe09a", "Gaspard": "#ffa24a", "Garde": "#c9c9c9" };
      let cineBase = { fov: 62, exp: 1.05 };
      let cine = null, replay = null;   // replay : fin d'une cinématique revue depuis le panneau admin
      offList.push(() => { cine = null; });
      const lerp3 = (a, b, e) => b ? [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e] : a;
      const headOf = id => { const a = id && posOf(id); if (!a) return null; return [a.x, (a.g ? a.g.position.y : 0) + 1.6, a.z]; };
      const ray = new THREE.Raycaster(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3();
      const seen = (from, to) => {   // vrai si aucun décor ne bouche la vue entre deux points
        try {
          v0.set(from[0], from[1], from[2]); v1.set(to[0], to[1], to[2]).sub(v0);
          const d = v1.length(); ray.set(v0, v1.normalize()); ray.near = 0.7; ray.far = d; ray.camera = cam;
          return !ray.intersectObjects(scene.children, true).some(h => { if (!h.object.isMesh) return false; for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; });
        } catch { return false; }
      };
      // fraction de la distance cible → caméra qui reste dégagée des murs (1 = rien ne gêne)
      const clearFrac = (c, l) => {
        const dx = c[0] - l[0], dy = c[1] - l[1], dz = c[2] - l[2], d = Math.hypot(dx, dy, dz);
        for (let t = 0.6; t <= d; t += 0.15) {
          const k = t / d, x = l[0] + dx * k, y = l[1] + dy * k, z = l[2] + dz * k;
          if (boxes.some(b => y < b.h && x > b.x0 - 0.1 && x < b.x1 + 0.1 && z > b.z0 - 0.1 && z < b.z1 + 0.1)) return t > 1.5 ? (t - 0.3) / d : 1;   // trop près du sujet : on garde le cadrage prévu
        }
        return 1;
      };
      // ---------- éclairage de cinéma : une lumière de face et un contre-jour qui suivent celui qui parle ----------
      // (toujours présentes, à intensité 0 hors cinématique, pour ne pas recompiler les matériaux en cours de jeu)
      const keyL = new THREE.PointLight(0xffffff, 0, 9, 1.5), rimL = small ? null : new THREE.PointLight(0x8fb4ff, 0, 9, 1.5);
      for (const li of [keyL, rimL]) if (li) { scene.add(li); offList.push(() => scene.remove(li)); }
      const LIGHTS = { day: [0.12, 0xfff1dc, 0xcfe0ff], dusk: [0.4, 0xffc08a, 0x8fa8ff], night: [0.7, 0xbcd0ff, 0x5f86ff], cold: [0.6, 0xd6ecff, 0x6fc4ff], warm: [0.3, 0xffd9a8, 0xffb46a], red: [0.6, 0xffd0c0, 0xff4a3a] };
      const lightsOff = () => { keyL.intensity = 0; if (rimL) rimL.intensity = 0; };
      const lightTick = (s, dt) => {
        const m = LIGHTS[cine.mood] || LIGHTS.day, H = headOf(cine.spk) || s.l, k = Math.min(1, dt * 6);
        let dx = cam.position.x - H[0], dz = cam.position.z - H[2]; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
        const near = d < 9 ? 1 : 0;
        keyL.color.setHex(m[1]); keyL.distance = 9; keyL.position.set(H[0] + dx * 1.1 - dz * 0.8, H[1] + 0.5, H[2] + dz * 1.1 + dx * 0.8);
        keyL.intensity = smo(keyL.intensity, m[0] * near, k);
        const flash = Math.floor(cine.tt * 4) % 2 ? 0xff2a2a : 0x2a6aff;
        if (s.sir) {   // gyrophares : la scène s'éclaire en rouge et bleu
          const li = rimL || keyL; li.color.setHex(flash); li.distance = 18; li.position.set(s.sir[0], 2.6, s.sir[1]); li.intensity = 2.4;
        } else if (rimL) {
          rimL.color.setHex(m[2]); rimL.distance = 9; rimL.position.set(H[0] - dx * 1.1 + dz * 0.5, H[1] + 0.8, H[2] - dz * 1.1 - dx * 0.5);
          rimL.intensity = smo(rimL.intensity, m[0] * 1.5 * near, k);
        }
      };
      // animation de décor liée à la cinématique (terminée d'office si on la passe)
      const tween = (dur, fn) => { if (cine) { cine.tw.push({ t: 0, dur, fn }); fn(0); } };
      const tweenEnd = c => { for (const w of c.tw) w.fn(1); c.tw.length = 0; };
      // à chaque réplique : plan d'origine, puis gros plan, par-dessus l'épaule, contre-plongée (le premier cadrage dégagé)
      const frameLine = k => {
        const H = headOf(cine.spk), s = cine.shots[cine.i]; if (!H || !k) return null;
        let dx = s.c[0] - H[0], dz = s.c[2] - H[2]; const d = Math.hypot(dx, dz); if (d < 0.5 || d > 18) return null;
        dx /= d; dz /= d;
        const at = (a, r, y, fov) => ({ o: [(dx * Math.cos(a) - dz * Math.sin(a)) * r, y, (dx * Math.sin(a) + dz * Math.cos(a)) * r], fov, t0: cine.tt });
        const list = [at(0.3, 2.3, 0.02, 34), at(-0.4, 2.7, -0.55, 40)];
        for (const id in AC) { const q = id !== cine.spk && headOf(id); if (!q) continue; const ex = q[0] - H[0], ez = q[2] - H[2], e = Math.hypot(ex, ez); if (e > 1 && e < 6) { list.splice(1, 0, { o: [ex + ex / e * 1.2 - ez / e * 0.65, 0.12, ez + ez / e * 1.2 + ex / e * 0.65], fov: 36, t0: cine.tt }); break; } }
        for (let n = 0; n < list.length; n++) { const F = list[(k - 1 + n) % list.length]; if (seen(H, [H[0] + F.o[0], H[1] + F.o[1], H[2] + F.o[2]])) return F; }
        return null;
      };
      const cineCam = () => {
        if (!cine) return false;
        const s = cine.shots[Math.min(cine.i, cine.shots.length - 1)]; if (!s) return false;
        const u = Math.min(1, cine.u || 0), e = u * u * u * (u * (u * 6 - 15) + 10), T = cine.tt;
        let c = lerp3(s.c, s.c2 || lerp3(s.c, s.l, 0.07), e), l = lerp3(s.l, s.l2, e);   // aucun plan n'est figé : les plans fixes avancent doucement
        const sh = s.shake || 0.012, kk = cine.kick || 0, kx = kk * (Math.sin(T * 41) * 0.09 + Math.sin(T * 23 + 2) * 0.06), ky = kk * Math.sin(T * 37 + 1) * 0.07;   // léger tremblé « caméra à l'épaule » + secousse d'impact
        let f = s.fov ? s.fov + ((s.fov2 || s.fov) - s.fov) * e : cineBase.fov;
        const F = cine.frame, H = F && headOf(cine.spk);
        if (H) {   // cadrage de la réplique, avec un lent rapprochement
          const k = 1 - 0.07 * Math.min(1, (T - F.t0) / 5);
          c = [H[0] + F.o[0] * k, H[1] + F.o[1] * k, H[2] + F.o[2] * k]; l = [H[0], H[1] - 0.1, H[2]]; f = F.fov;
        }
        if (s.pull) { const p = s.pull[0] + (s.pull[1] - s.pull[0]) * e; if (p < 1 && !H) c = [l[0] + (c[0] - l[0]) * p, l[1] + (c[1] - l[1]) * p, l[2] + (c[2] - l[2]) * p]; }
        if (cine.drop) {   // ouverture façon « changement de personnage » : la caméra tombe du ciel par paliers
          const h = T < 0.5 ? 40 : T < 0.95 ? 17 : T < 1.35 ? 5 : 0, step = h === 40 ? 0 : h === 17 ? 1 : h ? 2 : 3;
          if (step !== cine.step) { cine.step = step; if (step) { cineFlash(0.22); caSnd("click", 0); } }
          if (h) c = [c[0], c[1] + h, c[2]]; else cine.drop = false;
        }
        cam.position.set(c[0] + Math.sin(T * 1.3) * sh + Math.sin(T * 3.1) * sh * 0.4 + kx, c[1] + Math.sin(T * 1.7 + 1) * sh * 0.7 + ky, c[2] + Math.cos(T * 1.1) * sh);
        cam.lookAt(l[0] + Math.sin(T * 0.9) * sh * 1.5, l[1] + Math.sin(T * 1.9) * sh, l[2] + Math.cos(T * 1.4) * sh * 1.5);
        cam.rotateY(Math.sin(T * 0.83) * 0.0035 + Math.sin(T * 2.17 + 1) * 0.0018); cam.rotateX(Math.sin(T * 1.09 + 2) * 0.0028 + Math.sin(T * 2.71) * 0.0014);   // caméra portée
        if (s.roll !== undefined) cam.rotateZ(s.roll + ((s.roll2 !== undefined ? s.roll2 : s.roll) - s.roll) * e);   // plan penché (tension)
        if (cine.punch !== null) { const q = Math.min(1, (T - cine.punch) / 2.2); f *= 1 - 0.1 * q * (2 - q); }   // moment fort : la focale se resserre
        if (Math.abs(cam.fov - f) > 0.05) { cam.fov = f; cam.updateProjectionMatrix(); }
        return true;
      };
      const cineEnd = () => {
        const c = cine; if (!c || c.ending) return;
        c.ending = true; tweenEnd(c); caStop(); voiceStop(); cE.fd.style.opacity = 1; cE.ttl.style.opacity = 0; cE.sub.style.opacity = 0; cE.plc.classList.remove("on");
        setTimeout(() => {   // fondu au noir, puis retour au jeu
          if (cine === c) cine = null; else if (cine) return;
          cE.fd.style.opacity = 0; cE.cg.style.opacity = 0; lightsOff();
          if (cam.fov !== 62) { cam.fov = 62; cam.updateProjectionMatrix(); }
          renderer.toneMappingExposure = cineBase.exp;
          cineEl.classList.remove("on"); ui.classList.remove("dlgOn", "cineOn"); busy = false;
          if (c.sig) cineForget();
          if (c.done) { try { c.done(); } catch (e) { console.error("[STA II] fin de cinématique :", e); } }
        }, 380);
      };
      const cineNext = () => {
        const c = cine; if (!c) return;
        tweenEnd(c); c.i++; c.frame = null; c.punch = null; if (c.i) c.drop = false; c.st = 0; c.ln = -1; c.u = 0; voiceStop();
        if (c.i >= c.shots.length) return cineEnd();
        cineMark(c);
        const s = c.shots[c.i];
        if (c.dipping) { c.dipping = 0; setTimeout(() => { if (cine === c && !c.ending) cE.fd.style.opacity = 0; }, 90); setTimeout(() => { cE.fd.style.transition = "opacity .6s"; }, 450); }
        if (s.blk !== undefined) cE.fd.style.opacity = s.blk ? 1 : 0;
        if (s.mood !== undefined || c.i === 0) { const m = MOODS[s.mood || c.mood || "day"] || MOODS.day; if (s.mood) c.mood = s.mood; cE.cg.style.background = m[0] || "transparent"; cE.cg.style.opacity = m[0] ? 1 : 0; renderer.toneMappingExposure = m[1]; caMood(c.mood); }
        if (s.place) { cE.plc.innerHTML = s.place; cE.plc.classList.add("on"); c.plcT = 4.5; }
        cE.ttl.innerHTML = s.title || ""; cE.ttl.style.opacity = s.title ? 1 : 0;
        cE.sub.style.opacity = 0;
        if (s.fx) { try { s.fx(); } catch (e) { console.warn("[STA II] cinématique :", e); } }
        s.pull = [clearFrac(s.c, s.l), clearFrac(s.c2 || lerp3(s.c, s.l, 0.07), s.l2 || s.l)];
        caSiren(!!s.sir);
        if (s.kick) { c.kick = s.kick; cineFlash(s.flash || s.kick * 0.5); }
        if (s.snd) [].concat(s.snd).forEach(k => { const p = String(k).split("@"); caSnd(p[0], +p[1] || 0, s); });
      };
      // ---------- reprise après une mise à jour : la scène et le plan en cours sont notés sur l'appareil ----------
      const CKEY = SKEY + "_cine";
      let cineEv = null;   // de quoi relancer une scène que l'histoire ne relancerait pas toute seule
      const cineSaved = () => { try { const v = JSON.parse(localStorage.getItem(CKEY)); return v && Date.now() - v.t < 1800000 ? v : null; } catch { return null; } };
      const cineMark = (c) => { if (!c.sig) return; try { localStorage.setItem(CKEY, JSON.stringify({ sig: c.sig, i: c.i, ev: c.ev, t: Date.now() })); } catch { } };
      const cineForget = () => { try { localStorage.removeItem(CKEY); } catch { } };
      const cineStart = (shots, done, o) => {
        if (cine) return;
        o = o || {};
        const review = !!replay, ev = cineEv; cineEv = null;
        if (replay) { done = replay; replay = null; }   // revoir ne fait jamais avancer l'histoire ni gagner d'argent
        for (const s of shots) {
          if (s.lines) s.ld = s.lines.map(l => Math.max(2.1, 1 + l[1].length * 0.042));
          if (!s.t) s.t = s.ld ? s.ld.reduce((a, b) => a + b, 0) + 0.2 : 3;
        }
        if (phOpen) phShow(false);
        if (shopOpen) closeShop();
        if (o.calm !== false) { heat = 0; wanted = 0; }   // pas de tirs de police pendant une cinématique
        cine = { spk: null, shots, i: -1, st: 0, ln: -1, done, sir: 0, sirK: 0, tt: 0, ending: false, mood: o.mood || "day", plcT: 0, u: 0, kick: 0, shown: -1, vo: null, dipping: 0, tw: [], punch: null };
        cineBase.exp = 1.05; cE.fd.style.transition = "opacity .6s"; cE.fd.style.opacity = 1;   // fondu d'ouverture
        busy = true; ui.classList.add("dlgOn", "cineOn"); cineEl.classList.add("on"); caStart();
        const f0 = shots[0];   // chute depuis le ciel seulement en extérieur
        if (f0 && !f0.blk && !f0.title && seen(f0.c, [f0.c[0], f0.c[1] + 40, f0.c[2]])) { cine.drop = true; cine.step = 0; }
        const c = cine, old = cineSaved();
        if (!review) { c.sig = JSON.stringify(shots.map(s => [s.title || "", s.lines || ""])); c.ev = ev; }
        const want = !review && old && old.sig === c.sig ? Math.min(old.i | 0, shots.length - 1) : 0;
        cineNext();
        while (cine === c && !c.ending && c.i < want) cineNext();   // on rejoue la mise en place des plans déjà vus, jusqu'à celui où on en était
        const at = c.i; if (!(shots[at] && shots[at].blk)) setTimeout(() => { if (cine === c && !c.ending && c.i === at) cE.fd.style.opacity = 0; }, 60);
      };
      const cineSkip = () => { if (cine) { cine.i = cine.shots.length; cineEnd(); } };
      const cineTick = dt => {
        const c = cine; if (!c) return;
        const s = c.shots[c.i]; if (!s) return;
        if (c.ending) return;
        c.st += dt; c.tt += dt; c.kick *= Math.exp(-dt * 3.2); if (c.kick < 0.01) c.kick = 0;
        c.u += (1 - c.u) * Math.min(1, dt / Math.max(dt, s.t - c.st + dt));   // la caméra arrive pile à la fin du plan, même si la voix l'a rallongé
        for (const w of c.tw) if (w.t < w.dur) { w.t = Math.min(w.dur, w.t + dt); w.fn(w.t / w.dur); }
        lightTick(s, dt);
        if (c.plcT > 0 && (c.plcT -= dt) <= 0) cE.plc.classList.remove("on");
        if (s.sir && (c.sir -= dt) <= 0) { c.sir = 0.2; c.sirK ^= 1; puff(s.sir[0], 1.7, s.sir[1], 2.6, 0.3, c.sirK ? 0xff2a2a : 0x2a6aff); }
        if (s.lines) {
          let t = c.st, k = 0; while (k < s.ld.length - 1 && t >= s.ld[k]) { t -= s.ld[k]; k++; }
          if (k !== c.ln) {
            c.ln = k; c.shown = -1; const l = s.lines[k]; const nm = l[0].replace(/ \([^)]*\)$/, "");
            cE.who.style.display = l[0] ? "" : "none"; cE.who.textContent = l[0]; cE.who.style.color = WHO[nm] || "#ffd24a"; c.spk = l[0] ? NID[nm] || null : null; c.who = l[0] ? nm : ""; c.line = l[1];
            c.frame = frameLine(k);
            if (s.beat && s.beat.includes(k)) { c.punch = c.tt; caSnd("sting", 0); } else c.punch = null;
            cE.txt.style.fontStyle = l[0] ? "" : "italic"; cE.txt.style.opacity = l[0] ? 1 : .9;
            c.vo = voiceSay(l[0], l[1]);
            if (/\((au )?t[ée]l[ée]phone\)|\(sms\)/i.test(l[0])) caSnd("click", 0);
          }
          // la voix peut durer plus longtemps que prévu : on retient la réplique (et le plan) jusqu'à la fin de la phrase
          const v = c.vo;
          if (v && v.speaking && t > s.ld[k] - 0.4 && v.ok()) { s.ld[k] = t + 0.4; const need = s.ld.reduce((x, y) => x + y, 0) + 0.2; if (s.t < need) s.t = need; }
          const full = s.lines[k][1], rev = ((v && v.src) ? (v.dur || v.est) : 0.9 + full.length * 0.042) * 0.95;
          const n = Math.min(full.length, Math.ceil(full.length * Math.min(1, t / Math.max(0.5, rev))));
          if (n !== c.shown) { c.shown = n; cE.ta.textContent = full.slice(0, n); cE.tb.textContent = full.slice(n); }
          cE.sub.style.opacity = c.st > s.t - 0.25 ? 0 : 1;
        } else cE.sub.style.opacity = 0;
        const nx = c.shots[c.i + 1];   // « dip to black » : fondu au noir avant un plan marqué dip (saut de temps)
        if (nx && nx.dip && !c.dipping && c.st > s.t - 0.3) { c.dipping = 1; cE.fd.style.transition = "opacity .3s"; cE.fd.style.opacity = 1; }
        if (CA.ctx && CA.mus) { const want = (c.vo && c.vo.speaking) ? 0.2 : 0.55; if (want !== CA.duck && CS.snd) { CA.duck = want; CA.mus.gain.setTargetAtTime(want, CA.ctx.currentTime, 0.2); } }   // la musique baisse quand quelqu'un parle
        if (c.st >= s.t) cineNext();
      };
      tap(cineEl.querySelector(".skip"), cineSkip);
      on(window, "keydown", e => { if (cine && (e.key === "Escape" || e.key === "Enter")) cineSkip(); });
      // dialogue en champ / contre-champ : chaque réplique [qui, texte, côté] a son plan (côté 1 = B parle, 0 = A parle ; qui vide = narration)
      // La caméra reste toujours du même côté de l'axe A–B (règle des 180°) ; quand un personnage enchaîne, la valeur de plan change.
      const convo = (A, B, lines) => {
        let ax = B.x - A.x, az = B.z - A.z; const d = Math.hypot(ax, az) || 1; ax /= d; az /= d;
        const nx = az, nz = -ax;
        let prev = null, run = 0;
        return lines.map(ln => {
          const sp = ln[2] === 0 ? A : B, ot = ln[2] === 0 ? B : A, u = ln[2] === 0 ? -1 : 1, dx = ax * u, dz = az * u;
          run = sp === prev ? run + 1 : 0; prev = sp;
          const at = (o, f, r, y) => [o.x + dx * f + nx * r, y, o.z + dz * f + nz * r];
          const kind = run % 4;
          const sh = kind === 1 ? { c: at(sp, -1.5, 0.8, 1.66), c2: at(sp, -1.3, 0.68, 1.65), l: [sp.x, 1.6, sp.z], fov: 33, fov2: 30 }   // gros plan
            : kind === 2 ? { c: at(ot, -1, 0.8, 1.15), c2: at(ot, -0.6, 0.7, 1.25), l: [sp.x, 1.62, sp.z], fov: 42, fov2: 37 }           // contre-plongée
            : kind === 3 ? { c: at(sp, -1.2, 2.5, 1.7), c2: at(sp, -0.4, 2.6, 1.65), l: at(sp, -0.5, 0, 1.45), fov: 40, fov2: 36 }       // profil en travelling
            : { c: at(ot, -1.35, 0.75, 1.72), c2: at(ot, -0.85, 0.75, 1.66), l: [sp.x, 1.62, sp.z], fov: 40, fov2: 34 };                 // par-dessus l'épaule
          return Object.assign(sh, { shake: 0.006, lines: [[ln[0], ln[1]]] });
        });
      };
      // ================= cinématiques de la saison 1 =================
      const CH1 = [[0, "Un petit service"], [4, "Premier contact"], [6, "Le casse"], [10, "Voiture de collection"], [14, "Le témoin"], [18, "Dossier brûlant"], [22, "Le coureur"], [26, "Les mallettes"], [30, "Contre la montre"], [34, "Colis fragile"], [38, "Le coup final"]];
      const chapOf = st => { let n = 0; CH1.forEach((c, i) => { if (st >= c[0]) n = i; }); return "Chapitre " + (n + 1) + " · " + CH1[n][1]; };
      const moodOf = st => st >= 38 ? "night" : st >= 18 ? "dusk" : st >= 10 ? "warm" : "day";
      // plan de grue : la caméra descend sur un lieu
      const crane = (at, a, extra) => Object.assign({ c: [at.x + Math.cos(a) * 17, 15, at.z + Math.sin(a) * 17], c2: [at.x + Math.cos(a + 0.5) * 8, 4.5, at.z + Math.sin(a + 0.5) * 8], l: [at.x, 1.4, at.z], fov: 55, fov2: 44, t: 3.6 }, extra);
      // qui est en face : Marco, Vince, un personnage de l'intérieur, sinon un point devant le joueur
      const partner = who => {
        if (!inside && /Marco/.test(who)) return MARCO;
        if (!inside && /Vince/.test(who)) return VINCE;
        let best = null, bd = 7;
        for (const n of (inside && inside.npcs) || []) { const q0 = n.g ? n.g.position : n.c && n.c.g ? n.c.g.position : n; const d = Math.hypot(q0.x - P.x, q0.z - P.z); if (d > 0.5 && d < bd) { bd = d; best = { x: q0.x, z: q0.z }; } }
        return best || { x: P.x + Math.sin(P.ry) * 2.2, z: P.z + Math.cos(P.ry) * 2.2 };
      };
      // tout dialogue qui fait avancer l'histoire devient une cinématique ; les simples rappels restent des bulles
      const s1say = (lines, done) => {
        if (!done || cine || flying || story.step >= 42) return say(lines, done);
        if (drv) exitCar();   // en voiture : on descend pour que la scène se joue
        const who = (lines.find(l => l[0]) || [""])[0], B = partner(who), me = { x: P.x, z: P.z };
        P.ry = Math.atan2(B.x - me.x, B.z - me.z); P.vx = P.vz = 0;
        const mx = (me.x + B.x) / 2, mz = (me.z + B.z) / 2, side = Math.atan2(B.x - me.x, B.z - me.z) + Math.PI / 2;
        const wide = (k, r, h) => ({ c: [mx + Math.sin(side + k) * r, h, mz + Math.cos(side + k) * r], c2: [mx + Math.sin(side + k + 0.25) * (r - 0.6), h - 0.2, mz + Math.cos(side + k + 0.25) * (r - 0.6)], l: [mx, 1.35, mz], fov: 50, fov2: 42 });
        const shots = [Object.assign(wide(-0.5, inside ? 3.2 : 6, inside ? 2.4 : 3), { t: 2.6, title: chapOf(story.step) + (who ? "<small>" + who + "</small>" : "") })];
        // plan de profil sur celui qui parle, du côté qui n'est pas bouché par un mur
        const face = (A, C, l) => {
          let dx = C.x - A.x, dz = C.z - A.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
          const at = sg => [C.x - dx * 1.5 - dz * 1.9 * sg, 1.75, C.z - dz * 1.5 + dx * 1.9 * sg];
          const free = c => { const vx = c[0] - C.x, vz = c[2] - C.z, n = Math.hypot(vx, vz); return inside || rayBoxes({ x: C.x, y: 1.6, z: C.z }, { x: vx / n, y: 0, z: vz / n }, n) >= n - 0.05; };
          const c = free(at(1)) ? at(1) : at(-1);
          return { c, c2: [c[0] + dx * 0.4, 1.68, c[2] + dz * 0.4], l: [C.x, 1.5, C.z], fov: 42, fov2: 36, shake: 0.006, lines: [[l[0], l[1]]] };
        };
        lines.forEach((l, i) => {
          if (!l[0]) shots.push(Object.assign(wide(i % 2 ? 0.6 : -0.3, inside ? 2.8 : 4, 2.1), { lines: [[l[0], l[1]]] }));
          else { const sh = face(me, B, l); if (i % 2) sh.roll = 0.025; shots.push(sh); }
        });
        cineStart(shots, done, { mood: inside ? "warm" : moodOf(story.step) });
      };
      // petite cinématique d'action : lieu montré en hauteur, puis retour sur le joueur
      const s1event = (at, title, sub, lines, done) => {
        if (cine || flying || inside || deadT > 0 || wanted > 0) return done && done();
        if (drv) drv.v = 0;
        const shots = [crane(at, 0.6, { title: title + (sub ? "<small>" + sub + "</small>" : ""), snd: "engine" })];
        lines.forEach((t, i) => shots.push(crane(at, 2.2 + i * 1.7, { dip: i ? 0 : 1, t: undefined, lines: [["", t]] })));
        shots.push({ c: [P.x + 4, 2.4, P.z + 5], c2: [P.x + 6.5, 6, P.z + 8], l: [P.x, 1.3, P.z], fov: 46, fov2: 56, t: 2.2 });
        if (!done) cineEv = { at: { x: at.x, z: at.z }, title, sub, lines };
        cineStart(shots, done, { mood: moodOf(story.step) });
      };
      const OPEN = {
        5: ["vince", ["Marco a un ami qui a du travail : un certain Vince.", "Il attend au parc de l'est. Ne le fais pas patienter."]],
        7: ["bk", ["La banque de la ville. Derrière la porte de service, une sacoche t'attend.", "Personne ne t'a promis que ce serait discret."]],
        11: ["marco", ["Après la banque, ton nom circule.", "Marco a un nouveau client, avec des goûts de luxe."]],
        15: ["hosp", ["Un témoin du braquage est soigné à l'hôpital.", "S'il parle, tout le monde tombe."]],
        19: ["pd", ["Au commissariat, un dossier porte le mot « Banque ».", "Il ne doit pas y passer la nuit."]],
        23: ["marco", ["On a volé la sacoche de Marco.", "Le coureur est quelque part en ville. Retrouve-le."]],
        27: ["marco", ["Trois mallettes, planquées dans la ville.", "Vince les veut toutes. La police aussi."]],
        31: ["marco", ["Huit points de passage. Soixante-quinze secondes.", "Marco a parié gros sur toi."]],
        35: ["wh", ["À l'entrepôt, un colis fragile.", "Un seul choc de trop et tout est perdu."]],
        39: ["tw", ["La Tour Mercier. Derrière la réception, un coffre.", "C'est le dernier coup. Le plus gros."]]
      };
      const s1open = st => { const o = OPEN[st]; if (o) s1event(POS[o[0]], chapOf(st).split(" · ")[1].toUpperCase(), chapOf(st).split(" · ")[0], o[1]); };
      const s1finale = () => s1event(POS.tw, "FIN DE LA SAISON 1", "La ville se souviendra de toi",
        ["La Tour Mercier a perdu son trésor. Marco compte les billets, Vince sourit.", "Mais quelque part, quelqu'un a noté ton visage. Ce n'est pas terminé."]);
      // au retour : relance la scène coupée (les autres repartent avec l'histoire et reprennent au même plan)
      { const id = setInterval(() => {
          const v = cineSaved();
          if (!v || !v.ev) return clearInterval(id);
          if (stop || !modelsReady || cine || busy || dlg || flying || inside || deadT > 0 || wanted > 0) return;
          clearInterval(id); const e = v.ev; s1event(e.at, e.title, e.sub, e.lines);
        }, 1000); offList.push(() => clearInterval(id)); }
      const dipFirst = arr => { arr[0].dip = 1; return arr; };
      const hubSet = () => { P.x = P1.x; P.z = P1.z; P.ry = Math.PI; P.vx = P.vz = 0; kc.g.visible = true; kc.g.rotation.y = 0; };
      const hubCine = (title, lines, done) => {
        hubSet();
        cineStart([{ c: [-63, 2.3, 14], c2: [-60.5, 1.9, 19.5], l: [KES.x, 1.5, KES.z + 1.5], t: title ? 4.6 : 2.6, title: title || null, snd: title ? "boom@.8" : undefined, mood: "dusk", fov: 52, fov2: 44, place: "Point de rendez-vous<small>Quartier ouest · Kessler</small>" }, ...convo(P1, KES, lines)], done);
      };

      // place aussi TON personnage dans la scène (même si tu étais en voiture), puis le remet où il était à la fin
      const meAt = (x, z, lx, lz, done) => {
        if (cine) return done;
        const car = drv, was = { x: P.x, z: P.z, ry: P.ry, sh: stepH };
        if (car) { car.v = 0; drv = null; player.visible = true; }
        P.x = x; P.z = z; P.ry = Math.atan2(lx - x, lz - z); P.vx = P.vz = 0; stepH = 0;
        return () => {
          P.x = was.x; P.z = was.z; P.ry = was.ry; stepH = was.sh;
          if (car && !car.dead && !car.sink) { drv = car; P.x = car.x; P.z = car.z; player.visible = !!car.boat; }
          if (done) done();
        };
      };

      // ---------- scènes (une fonction = une cinématique) ----------
      const sceneLimo = () => {   // chap. 1 : Mercier monte dans sa limousine, qui démarre
        leadSet("limo", 0x14161a, [1, 1, 1.22], ROUTE1, 9);
        cineStart([
          { c: [-25.6, 1.8, 50], c2: [-26, 1.6, 47], l: [-29.4, 1.2, 42.4], mood: "night", fov: 48, snd: "door@1.3", place: "Tour Mercier<small>Sortie de service · 21 h 40</small>", fx: () => { actPut("mer", -31.2, 42.5, Math.PI / 2); actWalk("mer", -29.6, 41.7, 2.6, true); }, lines: [["Mercier", "Gaspard, à l'entrepôt. Et pas un mot à qui que ce soit."]] },
          { c: [-26, 1.5, 36.5], c2: [-26, 1.5, 30], l: [-28, 1, 39], l2: [-28, 1, 22], t: 3.6, fov: 55, fov2: 46, snd: "engine", fx: () => { L.auto = true; } }
        ], () => { L.auto = false; actHide("mer"); arcNext(); });
      };
      const sceneWarehouse = () => {   // chap. 1 : Mercier et le commissaire Brandt à l'entrepôt
        cineStart([
          { c: [26.8, 2, -30.4], c2: [29.6, 1.9, -29.8], l: [41.5, 1.4, -28.6], fx: () => { actPut("mer", 41.2, -27, Math.PI); actWalk("mer", 40.4, -29.6, 2.4); actPut("bra", 31.5, -26.5, Math.PI / 2); actWalk("bra", 38.6, -29.4, 3); },
            mood: "night", fov: 46, place: "Entrepôt du port<small>22 h 05</small>", lines: [["", "Un grand type en uniforme bleu nuit attend la limousine. Tu reconnais le portrait que Kessler t'a fait : le commissaire Brandt."]] },
          { c: [33.2, 1.7, -30.8], c2: [34, 1.65, -30.4], l: [39.5, 1.55, -29.5], fx: () => { actFacePair(); },
            lines: [["Mercier", "Le dossier Aurore ne doit plus exister demain matin, commissaire."], ["Brandt", "Il quitte le commissariat ce soir, en convoi. Mon incinérateur n'a jamais rien trahi."], ["Mercier", "J'ai déjà payé pour un incendie. Pas d'erreur cette fois."]] },
          { c: [26.8, 3.4, -21.5], l: [41, 1.3, -29], dip: 1, lines: [["", "Tu en as assez entendu. Kessler doit apprendre ça, et vite."]] }
        ], meAt(28, -24.5, 40, -29, () => { actHide("mer"); actHide("bra"); leadHide(); arcNext(); }));
      };
      const actFacePair = () => { const m = actor("mer"), b = actor("bra"); m.ry = Math.atan2(b.x - m.x, b.z - m.z); b.ry = Math.atan2(m.x - b.x, m.z - b.z); };
      const GPH = { x: 0.2, z: -13.2 };   // le téléphone de Gaspard, posé sur le muret du fast-food
      const sceneCall = () => {   // chap. 2 : Gaspard, au téléphone avec Brandt, pose son portable et s'éloigne
        cineStart([
          { c: [3.1, 1.8, -6.5], c2: [3, 1.75, -8.8], l: [0.6, 1.4, -14.2], mood: "night", fov: 46, snd: "ring", place: "Fast-food de la 3e Rue<small>22 h 30</small>", fx: () => { actPut("gas", 0.7, -14.3, 0); actPose("gas", "phone"); },
            lines: [["", "Gaspard, le chauffeur de Mercier, boit son café seul. Son téléphone sonne."], ["Gaspard (au téléphone)", "Oui, commissaire… J'ai déposé Mercier. Non, personne ne m'a suivi."]] },
          { c: [2.4, 1.7, -11.8], l: [0.7, 1.6, -14.3], fov: 38, fx: () => actPose("gas", null), lines: [["", "Il raccroche, pose son portable sur le muret et se dirige vers les toilettes du fast-food."]] },
          { c: [3.2, 1.7, -10.5], c2: [3.2, 1.7, -12], l: [0.4, 1.2, -17], l2: [0.2, 0.9, -13.4], t: 3.6, fx: () => { actWalk("gas", 0.2, -21.4, 2.2, true); }, lines: [["", "Tu as quelques dizaines de secondes avant son retour."]] }
        ], meAt(5.2, -13, 0.7, -14.3, () => { actHide("gas"); arcNext(); }));
      };
      const sceneSms = () => {   // chap. 2 : le message de Brandt
        cineStart([
          { c: [1.6, 1.25, -11.2], c2: [1.1, 1.05, -12.2], l: [GPH.x, 0.8, GPH.z], mood: "cold", fov: 36, fov2: 30, shake: 0.004, lines: [["", "L'écran est encore allumé. Dernier message, signé « B. » :"]] },
          { c: [1.1, 1.05, -12.2], l: [GPH.x, 0.8, GPH.z], fov: 30, snd: "sms", beat: [1], lines: [["Brandt (SMS)", "Convoi blindé ce soir, 22 h, depuis le commissariat. Destination : l'incinérateur. Dossier Aurore et photos. Détruisez tout."], ["Brandt (SMS)", "Si la femme parle avant l'aube, nous sommes tous finis."]] },
          { c: [3.2, 1.7, -8], c2: [2.8, 1.7, -9.5], l: [0, 1.3, -14], mood: "night", fov: 50, dip: 1, lines: [["", "Tu reposes le téléphone et tu t'éloignes avant que Gaspard ne revienne."]] }
        ], meAt(-0.6, -12.6, GPH.x, GPH.z, () => { arcNext(); }));
      };
      const sceneConvoy = () => {   // chap. 3 : le fourgon blindé quitte le commissariat
        leadSet("van", 0x6b7480, [1.1, 1.22, 1.18], ROUTE3, 13);
        cineStart([
          { c: [3, 2.2, 2.6], c2: [3.6, 2, 2.2], l: [11, 1.3, 0.2], mood: "night", fov: 46, snd: "click", place: "Commissariat central<small>22 h</small>", lines: [["Kessler (téléphone)", "Le voilà. Fourgon gris, deux hommes à bord. Ne le lâche pas."]] },
          { c: [3.6, 2, 2.2], c2: [4.5, 2.2, 2.8], l: [11, 1.2, 0], l2: [24, 1.2, 0], t: 3, snd: "engine", fx: () => { L.auto = true; } }
        ], () => { L.auto = false; arcNext(); });
      };
      const sceneRam = () => {   // chap. 3 : tu éperonnes le fourgon, tu prends la mallette
        const o = { x: L.x, z: L.z, h: L.h }, g1 = rel(o, 1.6, 2.4, 0), g2 = rel(o, -1.4, 2.6, 0), me = rel(o, -2.9, 0, 0), a1 = rel(o, 8, 2.4, 0), a2 = rel(o, -8, 2.6, 0);
        cineStart([
          { c: rel(o, -7, 2.6, 1.7), c2: rel(o, -5.5, 2.2, 1.6), l: rel(o, 0, 0, 1.2), t: 2.8, snd: "crash", kick: 1, flash: 0.7, fx: () => { const van = L.g; if (van) tween(1.8, u => { van.rotation.z = Math.sin(u * 24) * 0.1 * (1 - u) * (1 - u); }); for (let k = 0; k < 10; k++) puff(o.x + (Math.random() - 0.5) * 2.5, 0.4 + Math.random() * 0.7, o.z + (Math.random() - 0.5) * 2.5, 0.35, 0.4, 0xffb23a); for (let k = 0; k < 8; k++) puff(o.x + (Math.random() - 0.5) * 3, 0.8 + Math.random(), o.z + (Math.random() - 0.5) * 3, 1.6, 0.8, 0xb8b8b8); },
            lines: [["", "Tu percutes le fourgon de plein fouet. Il part en travers et cale."]] },
          { c: rel(o, 3.8, -3.1, 1.5), c2: rel(o, 3.2, -2.7, 1.45), l: rel(o, -0.5, 0, 1.2), fx: () => { actPut("cp1", g1[0], g1[2], 0); actWalk("cp1", a1[0], a1[2], 5.5, true); actPut("cp2", g2[0], g2[2], 0); actWalk("cp2", a2[0], a2[2], 5.5, true); },
            lines: [["Garde", "On se replie ! Prévenez le commissaire !"]] },
          { c: rel(o, -2.6, 1.9, 1.6), c2: rel(o, -2.2, 1.7, 1.55), l: rel(o, -2, 0, 1.1), dip: 1, beat: [3],
            lines: [["", "Tu arraches la portière arrière : la mallette est là. Tu fais sauter le verrou."], ["", "Un dossier « AURORE » : l'enquête de Kessler. Et des photos récentes : une femme en blouse blanche devant l'hôpital. Au dos : « À éliminer avant l'aube »."],
              ["Kessler (téléphone)", "Décris-la-moi."], ["Kessler (téléphone)", "…Inès. C'est impossible. Je suis allé à ses obsèques."], ["Kessler (téléphone)", "Fonce à l'hôpital ! Avant que Brandt ne la trouve !"]] }
        ], meAt(me[0], me[2], o.x, o.z, () => { actHide("cp1"); actHide("cp2"); leadHide(); heat = Math.max(heat, 3); lost = 0; calmT = 0; wanted = Math.ceil(heat - 1e-6); arcNext(); }));
      };
      const sceneHosp = () => {   // chap. 4 : Inès est vivante
        const I = { x: -41.6, z: 25.5 }, K2 = { x: -43.6, z: 26.3 };
        const cv = convo(K2, I, [
          ["Inès", "Noé… Tu as vieilli.", 1],
          ["Kessler", "Tu es vivante. Dix ans, Inès ! J'étais à tes obsèques !", 0],
          ["Inès", "J'étais comptable du théâtre. Cette nuit-là, j'ai trouvé dans le bureau de Mercier un registre : chaque pot-de-vin, chaque nom.", 1],
          ["Inès", "Quand le feu a pris, les portes étaient verrouillées de l'extérieur. Je me suis enfuie par le sous-sol de service, le registre sous le bras. On m'a crue morte parmi les victimes.", 1],
          ["Inès", "Je n'ai pas osé me montrer : Brandt tenait toute la police. J'ai changé de nom, j'ai soigné des gens, j'ai attendu.", 1],
          ["Inès", "Quand on a aménagé le parc de l'est, j'ai enterré le registre au centre exact de l'ancienne scène, juste avant qu'on pose la dalle en mémoire des victimes.", 1],
          ["Kessler", "La place ronde du parc de l'est. Personne n'aurait jamais l'idée d'y creuser.", 0]]);
        cv[1].beat = [0];
        cv[0].fx = () => { actPut("kes", K2.x, K2.z, Math.atan2(I.x - K2.x, I.z - K2.z)); actPut("ine", I.x, I.z, Math.atan2(K2.x - I.x, K2.z - I.z)); };
        cineStart([
          { c: [-51, 2.6, 31.5], c2: [-48, 2.2, 30.3], l: [-42, 1.4, 25.6], mood: "cold", fov: 50, place: "Hôpital<small>23 h 10</small>", fx: () => { actPut("ine", I.x, I.z, Math.PI * 0.9); actPut("kes", -52.5, 26.8, Math.PI / 2); actWalk("kes", K2.x, K2.z, 6); }, lines: [["Kessler", "Inès !"]] },
          ...cv,
          { c: [-47.5, 2, 30], c2: [-46.5, 2, 30], l: [-31, 2.6, 28], sir: [-33, 28], dip: 1, lines: [["", "Des sirènes, de plus en plus proches. Brandt a compris pour la mallette : toute la police est lancée sur vos traces."], ["Kessler", "Je l'emmène par les petites rues. Rejoins-nous au parc de l'est, vite !"]] }
        ], meAt(-43.8, 24.3, I.x, I.z, () => { actHide("kes"); actHide("ine"); arcNext(); }));
      };
      const scenePark = () => {   // chap. 4 : la boîte sous la scène, Brandt arrive et s'enfuit
        vc.g.visible = false; vl.visible = false;   // Vince s'efface le temps de la scène
        leadSet("brandt", 0x1f2a44, null, genRoute([[28, 10], [28, 0]], [28, 28], 18), 17);
        const A = { x: 43, z: 15.2 }, B = { x: 45, z: 16.6 };
        const cv = convo(A, B, [
          ["Inès", "C'était la scène. J'ai enterré la boîte juste dessous, avant qu'on pose la dalle.", 1],
          ["", "Vous soulevez la dalle à trois. Dessous : une vieille boîte en fer rouillée.", 1],
          ["Inès", "Les virements, les noms, la signature de Mercier. Et celle de Brandt.", 1],
          ["", "Inès photographie chaque page et envoie tout, aussitôt, à la Préfecture.", 1],
          ["Kessler", "Dix ans d'attente, dans une vieille boîte en fer.", 0]]);
        cv[1].fx = () => { actPose("kes", "bend"); actPose("ine", "bend"); }; cv[1].snd = "stone@.6";
        cv[2].fx = () => { actPose("kes", null); actPose("ine", null); };
        cv[3].fx = () => actPose("ine", "phone");
        cv[4].fx = () => actPose("ine", null);
        cineStart([
          { c: [35.5, 2.3, 7], c2: [38, 1.9, 9.2], l: [44, 1.2, 16], t: 4.2, mood: "night", fov: 50, place: "Parc de l'est<small>Minuit</small>", fx: () => { actPut("kes", A.x, A.z, Math.atan2(1, 1)); actPut("ine", B.x, B.z, Math.atan2(-2, -1.4)); }, lines: [["", "Au centre de la place ronde, une dalle de pierre. Une inscription presque effacée : AURORE."]] },
          ...cv,
          { c: [41, 1.7, 19.5], c2: [40.4, 1.7, 19], l: [36.5, 1.6, 12.5], sir: [29, 8], roll: 0.05, roll2: 0.015, beat: [2], fx: () => { actPut("bra", 30.5, 10.4, Math.PI / 2); actWalk("bra", 36.5, 12.6, 3); decCar(0, 29.8, 4.6, Math.PI); },
            lines: [["Brandt", "Ne bougez plus, Kessler. Posez cette boîte."], ["Kessler", "Dix ans, commissaire. Dix ans que tu dors tranquille."], ["Inès", "Tout est déjà parti à la Préfecture, commissaire. Il est trop tard."]] },
          { c: [35.5, 2.2, 8], c2: [34, 2.2, 5.5], l: [30, 1.3, 11], l2: [28, 1.2, 4], t: 3.4, sir: [29, 8], snd: "engine", kick: 0.35, flash: 0.15, fx: () => { actWalk("bra", 28.6, 10.6, 6, true); L.auto = true; }, lines: [["", "Brandt recule, blême. Il court vers sa voiture et démarre en trombe !"]] }
        ], meAt(45.2, 14.6, 44, 16, () => { L.auto = false; actAll(); decHide(); vc.g.visible = vl.visible = story.step >= 5; arcNext(); }));
      };
      const sceneFinale = () => {   // chap. 5 : Brandt est arrêté, fin de la saison
        const o = { x: L.x, z: L.z, h: L.h }, pB = rel(o, 0.8, 2.6, 0), pK = rel(o, -4.6, 1.5, 0), pI = rel(o, -4.9, -0.4, 0), c1 = rel(o, -15, 1.6, 0), c2 = rel(o, 14, -1.6, 0), pA = rel(o, -7.5, -0.6, 0), me = rel(o, -5.8, -2, 0);
        const A = { x: pK[0], z: pK[2] }, B = { x: pB[0], z: pB[2] };
        const cv = convo(A, B, [
          ["Brandt", "Aucun juge ne croira un flic radié et une morte !", 1],
          ["Kessler", "Cinquante pages signées de ta main, Brandt. Onze noms, dont le tien.", 0],
          ["Brandt", "J'ai fait régner l'ordre dans cette ville !", 1],
          ["Kessler", "Tu as fait brûler un théâtre. Donne-moi ton insigne.", 0],
          ["", "Les hommes de la Préfecture l'encerclent. Brandt lève les mains.", 1]]);
        cv[3].beat = [0];
        const cp1 = rel(o, -9, 6, 0), cp2 = rel(o, -9, -5, 0), q1 = rel(o, -2.5, 3.8, 0), q2 = rel(o, -2.6, -2.2, 0);
        cv[4].fx = () => { actPose("bra", "hands"); actPut("cp1", cp1[0], cp1[2], 0); actWalk("cp1", q1[0], q1[2], 3.6); actPut("cp2", cp2[0], cp2[2], 0); actWalk("cp2", q2[0], q2[2], 3.6); };
        cv[0].fx = () => { actPut("bra", pB[0], pB[2], Math.atan2(A.x - B.x, A.z - B.z)); actPut("kes", pK[0], pK[2], Math.atan2(B.x - A.x, B.z - A.z)); actPut("ine", pI[0], pI[2], Math.atan2(B.x - pI[0], B.z - pI[2])); };
        cineStart([
          { c: rel(o, -9, 3, 2.4), c2: rel(o, -7, 2.6, 2), l: rel(o, 0, 0, 1.2), sir: [c1[0], c1[2]], t: 3.4, mood: "red", fov: 52, place: "Quartier nord<small>Quelques minutes plus tard</small>",
            fx: () => { for (let k = 0; k < 6; k++) puff(o.x + (Math.random() - 0.5) * 2, 0.8 + Math.random() * 0.8, o.z + (Math.random() - 0.5) * 2, 1.4, 0.9, 0xb8b8b8); const p1 = decCar(0, c1[0], c1[2], o.h), p2 = decCar(1, c2[0], c2[2], o.h + Math.PI);
              tween(2.6, u => { const back = 11 * Math.pow(1 - u, 3); p1.position.set(c1[0] - Math.sin(o.h) * back, 0, c1[2] - Math.cos(o.h) * back); p2.position.set(c2[0] + Math.sin(o.h) * back, 0, c2[2] + Math.cos(o.h) * back); }); },
            lines: [["", "La voiture de Brandt finit sa course contre un lampadaire. Des sirènes : la Préfecture arrive."]] },
          ...cv,
          ...dipFirst(convo({ x: pA[0], z: pA[2] }, A, [
            ["Kessler", "Le parc portera un jour son nom : Aurore. Merci, toi qu'on n'attendait pas.", 1],
            ["Inès", "Dix ans qu'on attendait quelqu'un comme toi. Merci.", 1]])),
          { snd: "boom@.3", mood: "warm", fov: 50, fov2: 58, c: rel(o, -6, 3, 2.2), c2: rel(o, -20, 10, 14), l: rel(o, -4.5, 1, 1.4), l2: rel(o, -4.5, 0.5, 3), t: 6, title: "<small>FIN DE LA SAISON 2</small>LES CENDRES", sir: [c2[0], c2[2]] },
          { c: rel(o, -20, 10, 14), l: rel(o, -4.5, 0.5, 3), t: 2.6, blk: 1, snd: "boom", title: "À SUIVRE…" }
        ], meAt(me[0], me[2], pB[0], pB[2], () => { actAll(); decHide(); leadHide(); arcNext(); }));
      };

      // ---------- chapitres ----------
      const mkIntro = (n, title, lines) => () => hubCine(title, lines, () => { arcGo(1); banner("CHAPITRE " + (n + 1) + " · SAISON 2", ARC_T[n].replace(/^\S+\s/, "")); });
      const CH = [
        { pay: 2000,
          intro: mkIntro(0, "<small>STA II · SAISON 2</small>LES CENDRES", [
            ["Kessler", "Tu ne me connais pas. Moi, je te connais depuis la Tour Mercier."],
            ["Kessler", "Le coffre que tu as vidé… Mercier n'a pas appelé la police. Un homme cambriolé, ça hurle. Lui, il s'est tu."],
            ["Kessler", "Je m'appelle Noé Kessler, ex-inspecteur. Il y a dix ans, le théâtre Aurore a brûlé : onze morts. Mercier a rasé les ruines, et on m'a rayé de la police."],
            ["Kessler", "Ton casse l'a paniqué : il veut détruire tout ce qui peut le relier à l'incendie, à commencer par mon vieux dossier d'enquête, « AURORE », que le commissaire Brandt garde depuis qu'on m'a viré. Brandt : grand, uniforme bleu nuit. C'est lui qui a signé mon renvoi."],
            ["Kessler", "Ses hommes me connaissent. Toi, personne ne te regarde. Suis la limousine de Mercier sans te faire repérer : elle te mènera à Brandt. Deux mille dollars, et la vérité."],
            ["Kessler", "Sortie de service de la Tour Mercier. Et ne lui colle pas au pare-chocs."]]),
          outro: [["Kessler", "Brandt et Mercier, main dans la main. Dix ans que je m'en doutais."], ["Kessler", "Voilà tes 2 000 $. Ce n'est que le début."]],
          ph: [
            { t: "go", x: -28, z: 55, r: 9, car: true, o: "Rejoins la Tour Mercier en voiture, sortie de service" },
            { t: "cine", retry: 1, run: sceneLimo },
            { t: "tail", retry: 1, v: 9, o: "Suis la limousine" },
            { t: "cine", retry: 1, run: sceneWarehouse },
            { t: "talk", o: "Retourne voir Kessler (K sur la carte)" }] },
        { pay: 3000, chain: true,
          intro: mkIntro(1, null, [
            ["Kessler", "Le chauffeur de la limousine s'appelle Gaspard. Quinze ans au service de Mercier : il entend tout."],
            ["Kessler", "Il boit un café au fast-food, chaque soir à la même heure, et Brandt l'appelle sans cesse. Son téléphone doit en dire long."],
            ["Kessler", "N'engage pas la conversation : il te reconnaîtrait. Quand il s'éloigne, jette un œil à son portable, puis disparais. Il ne doit rien remarquer."]]),
          outro: [["Kessler", "Un convoi blindé pour détruire mon dossier… et une femme qui doit « parler avant l'aube » ? Je n'aime pas ça du tout."], ["Kessler", "Voilà 3 000 $. Le fourgon part du commissariat dans un instant : prépare-toi."]],
          ph: [
            { t: "go", x: 0, z: -14, r: 9, o: "Va au fast-food : Gaspard y boit son café" },
            { t: "cine", retry: 1, run: sceneCall },
            { t: "go", x: GPH.x, z: GPH.z, r: 1.9, foot: true, prop: true, time: 45, retry: 2, failT: "👁️ REPÉRÉ", failMsg: "Gaspard est revenu : recommence", o: "Prends discrètement le téléphone de Gaspard (à pied)" },
            { t: "cine", retry: 1, run: sceneSms },
            { t: "talk", o: "Retourne voir Kessler (K sur la carte)" }] },
        { pay: 5000, chain: true,
          intro: mkIntro(2, null, [
            ["Kessler", "Le convoi quitte le commissariat dans quelques minutes : un fourgon gris, deux hommes."],
            ["Kessler", "Ne tire sur personne : percute-le, bloque-le, prends la mallette. Ensuite, tu disparais."],
            ["Kessler", "Place-toi au carrefour devant le commissariat. En voiture."]]),
          ph: [
            { t: "go", x: 3, z: 2.5, r: 8, car: true, o: "Place-toi en voiture au carrefour, devant le commissariat" },
            { t: "cine", retry: 1, run: sceneConvoy },
            { t: "chase", retry: 1, name: "le fourgon", v: 13, time: 75, ram: true },
            { t: "cine", retry: 1, run: sceneRam },
            { t: "evade", heat: 3, o: "Sème la police (0 étoile)" }] },
        { pay: 6000, auto: true,
          ph: [
            { t: "go", x: POS.hosp.x, z: POS.hosp.z, r: 8, o: "Fonce à l'hôpital !" },
            { t: "cine", retry: 1, run: sceneHosp },
            { t: "go", x: 44, z: 16, r: 8, time: 100, retry: 3, failT: "🚧 TROP TARD", failMsg: "La police a bloqué les rues : recommence", o: "Rejoins Kessler et Inès au parc de l'est avant le bouclage" },
            { t: "cine", retry: 3, run: scenePark }] },
        { pay: 15000, auto: true,
          ph: [
            { t: "chase", retry: 1, name: "Brandt", v: 17, time: 100, heat: 2 },
            { t: "cine", retry: 1, run: sceneFinale }] }
      ];
      // ---------- moteur de missions ----------
      const arcCh = () => CH[arc.n];
      const arcPh = () => { const ch = CH[arc.n]; return ch && arc.ph > 0 ? ch.ph[arc.ph - 1] : null; };
      let st = { close: 0, hit: 0, t: 0, w: 0, started: false };
      const setObj = t => { if (arcRT.obj !== t) { arcRT.obj = t; setT(q("s2qo"), t); } };
      const propM = new THREE.Group();   // marqueur lumineux d'un objet à ramasser
      { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.2), new THREE.MeshBasicMaterial({ color: 0x111111 })); b.position.y = 0.05; propM.add(b);
        const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 3.2, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0x66e0ff, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })); bm.position.y = 1.6; propM.add(bm);
        propM.visible = false; scene.add(propM); offList.push(() => scene.remove(propM)); }
      const arcEnter = () => {
        propM.visible = false;
        const p = arcPh(); if (!p) return;
        if (p.prop) { propM.position.set(p.x, 0.7, p.z); propM.visible = true; }
        st = { close: 0, hit: 0, t: p.time || 0, w: 0, started: false };
        arcRT.obj = p.o || "";
        if (p.t === "evade") { heat = Math.max(heat, p.heat || 3); lost = 0; calmT = 0; wanted = Math.ceil(heat - 1e-6); banner("🚨 RECHERCHÉ", "Sème la police"); }
        else if (p.t === "chase") {
          if (!L.route) leadSet(p.name === "Brandt" ? "brandt" : "gas", p.name === "Brandt" ? 0x1f2a44 : 0x2f6f4f, null, p.name === "Brandt" ? genRoute([[28, 10], [28, 0]], [28, 28], 18) : genRoute([[0, -22], [0, -28]], [0, 0], 14), p.v);
          if (p.heat) { heat = Math.max(heat, p.heat); lost = 0; calmT = 0; wanted = Math.ceil(heat - 1e-6); }
          banner("🚗 POURSUITE", p.name);
        } else if (p.t === "cine") p.run();
      };
      const arcGo = ph => { arc.ph = ph; saveStory(); arcEnter(); hud(); };
      const arcNext = () => { if (arc.ph >= arcCh().ph.length) return arcEndChapter(); arcGo(arc.ph + 1); };
      const arcFail = (p, a, b) => { banner(a, b); leadHide(); arcGo(p.retry || 1); };
      const arcEndChapter = () => {
        const ch = arcCh(); story.money += ch.pay; leadHide();
        banner("🏁 Chapitre " + (arc.n + 1) + " terminé", "+" + ch.pay.toLocaleString("fr-FR") + " $");
        arc.n++; arc.ph = 0; arcRT.obj = ""; saveStory(); hud();
        if (arc.n < ARC_N && CH[arc.n].auto) { const n = arc.n; setTimeout(() => { if (!stop && arc.n === n && arc.ph === 0) { arcGo(1); banner("CHAPITRE " + (n + 1) + " · SAISON 2", ARC_T[n].replace(/^\S+\s/, "")); } }, 2800); }
      };
      ACT.kessler = () => {
        if (cine) return;
        if (side || job) return note("Termine d'abord ta mission en cours");
        if (wanted > 0) return note("Pas maintenant : la police te cherche !");
        const p = arcPh(), ch = arcCh();
        if (arc.ph === 0) return ch.intro();
        if (p && p.t === "talk") return say(ch.outro, () => { arcEndChapter(); if (arc.n < ARC_N && CH[arc.n].chain) CH[arc.n].intro(); });
        say([["Kessler", "On n'a pas le temps de discuter. Au travail."]]);
      };
      arcRT.hub = () => { if (story.step < ARC_UNLOCK || arc.n >= ARC_N) return false; if (arc.ph === 0) return true; const p = arcPh(); return !!p && p.t === "talk"; };
      arcRT.tgt = () => {
        const p = arcPh(); if (!p) return null;
        if (p.t === "go") return { x: p.x, z: p.z };
        if (p.t === "talk") return KES;
        if ((p.t === "tail" || p.t === "chase") && L.route && L.g && L.g.visible) return { x: L.x, z: L.z };
        return null;
      };
      arcRT.cam = cineCam;
      const hubTick = () => {
        const v = !!arcRT.hub(); if (kc.g.visible !== v) kc.g.visible = v;
        kl.visible = v && !cine;
        if (v && !cine) { const dx = P.x - KES.x, dz = P.z - KES.z; if (Math.hypot(dx, dz) < 12) kc.g.rotation.y += ang(kc.g.rotation.y, Math.atan2(dx, dz)) * 0.12; }
      };
      // la voiture suivie avance selon la distance du joueur : elle t'attend si tu es loin, jamais si tu es à pied
      const runLead = (p, dt) => {
        const d = drv ? Math.hypot(drv.x - L.x, drv.z - L.z) : Math.hypot(P.x - L.x, P.z - L.z);
        let f = 0;
        if (drv) f = p.t === "tail" ? (d > 55 ? 0 : d > 32 ? (55 - d) / 23 : 1) : (d < 45 ? 1 : Math.max(0.3, 1 - (d - 45) / 70));
        leadTick(dt, f);
        if (p.t === "chase" && L.done && Math.random() < dt * 6) puff(L.x, 1.3, L.z, 1.2, 0.7, 0xb8b8b8);
        return d;
      };
      let arcDead = false;
      arcRT.tick = dt => {
        cineTick(dt); actTick(dt); hubTick();
        if (propM.visible) { propM.rotation.y += dt * 2; propM.position.y = 0.7 + Math.sin(performance.now() / 300) * 0.05; }
        if (cine) { if (L.auto) leadTick(dt, 1); return; }
        if (deadT > 0) {
          if (!arcDead) { arcDead = true; const p = arcPh(); if (p && (p.t === "tail" || p.t === "chase" || (p.t === "go" && p.time))) arcFail(p, "💀 ÉCHEC", "Retente ta chance"); }
          return;
        }
        arcDead = false;
        if (!arcOn() || inside || dlg) return;
        const p = arcPh(); if (!p) return;
        if (p.t === "go") {
          if (p.time) {
            st.t -= dt; setObj(p.o + " · ⏱️ " + Math.max(0, Math.ceil(st.t)) + " s");
            if (st.t <= 0) return arcFail(p, p.failT || "⏱️ TROP TARD", p.failMsg || "Recommence");
          }
          if (p.foot && drv) setObj("Descends de ta voiture pour agir discrètement");
          else if (Math.hypot(P.x - p.x, P.z - p.z) < (p.r || 6) && (!p.car || drv) && (!p.foot || !drv)) arcNext();
        } else if (p.t === "tail") {
          const d = runLead(p, dt);
          if (!drv) setObj("Remonte en voiture pour suivre la limousine");
          else {
            if (d < 7.5 && L.vs > 1) st.close += dt; else st.close = Math.max(0, st.close - dt * 0.6);
            setObj("Suis la limousine, discrètement · " + Math.round(d) + " m · " + (d < 12 ? "🔴 trop près" : d > 45 ? "🟠 trop loin" : "🟢 bonne distance"));
            if (st.close > 2.2) return arcFail(p, "👁️ REPÉRÉ", "Le chauffeur t'a vu dans son rétroviseur");
          }
          if (L.done && d < 70) arcNext();
        } else if (p.t === "chase") {
          if (drv) st.started = true;
          const d = runLead(p, dt);
          if (st.started) st.t -= dt;
          setObj(drv ? "Rattrape " + p.name + " · " + Math.round(d) + " m · ⏱️ " + Math.max(0, Math.ceil(st.t)) + " s" : "Prends une voiture pour poursuivre " + p.name + " !");
          if (st.started && st.t <= 0) return arcFail(p, "⏱️ TROP TARD", p.name + " t'a semé");
          if (drv && d < 6.5) { st.hit += dt; if (st.hit > 1 || (p.ram && Math.abs(drv.v) > 8 && d < 4.2)) arcNext(); } else st.hit = Math.max(0, st.hit - dt);
        } else if (p.t === "evade") {
          st.w += dt;
          if (st.w > 1.5 && wanted === 0) arcNext();
        }
      };
      // reprise d'une sauvegarde : on repart de la dernière étape « jouable »
      if (arcOn()) { const p = arcPh(); if (p && (p.t === "cine" || p.t === "tail" || p.t === "chase" || (p.t === "go" && p.time))) arc.ph = p.retry || 1; arcEnter(); }


      // ================= chapitres 7 à 10 : le coureur, les mallettes, la course, le colis fragile =================
      // Le coureur : un passant qui s'enfuit de bloc en bloc ; on le rattrape à pied (sprint) ou en voiture, ou on le tire.
      {
        const c = makeChar(pedOpts()); c.g.position.set(900, 0.15, 900);
        RN = mkPed(c); RN.runner = true; RN.off = true; RN.dead = true; RN.on = true; RN.hp = 40; RN.x = RN.z = 900; c.g.visible = false;
        c.g.userData.s2Runner = true;
      }
      const snapBlk = (k) => { let bu = 0, bd = 1e9; for (let u = 0; u < 4 * PL; u += 1.5) { const p = perim(u), d = Math.hypot(k.bx + p[0] - k.x, k.bz + p[1] - k.z); if (d < bd) { bd = d; bu = u; } } k.u = bu; };
      const placeRunner = () => {
        const k = RN; k.off = false; k.dead = false; k.hp = 40; k.fall = 0; k.run = false; k.bt = 0; k.trav = 0; k.flee = 0; k.dir = 1;
        k.bx = cc(3); k.bz = cc(1); k.u = PL + PH; const p = perim(k.u); k.x = k.bx + p[0]; k.z = k.bz + p[1];
        k.c.g.rotation.x = 0; k.c.g.visible = true; k.c.g.position.set(k.x, 0.15, k.z);
      };
      const hideRunner = () => { const k = RN; k.off = true; k.dead = true; k.run = false; k.x = k.z = 900; k.c.g.visible = false; k.c.g.rotation.x = 0; k.c.g.position.set(900, 0.15, 900); };
      const runnerTick = (k, dt) => {
        if (k.off) return;
        const g = k.c.g;
        if (k.dead) { k.fall = Math.min(1, k.fall + dt * 3); g.rotation.x = -k.fall * 1.5; return; }
        if (drv && Math.abs(drv.v) > 5 && Math.hypot(k.x - drv.x, k.z - drv.z) < 2.1) { hitCop(k, 200); return; }
        let sp = 0, face = k.ry;
        if (k.run) {
          k.bt += dt; const run = (k.bt % 7.8) < 6, far = Math.hypot(P.x - k.x, P.z - k.z) > 40;
          sp = SPEED * (run ? 1.2 : 0.35) * (far ? 0.6 : 1);
          const t = perim(k.u + k.dir * 1.4), mx = k.bx + t[0] - k.x, mz = k.bz + t[1] - k.z, md = Math.hypot(mx, mz) || 1;
          k.x += mx / md * sp * dt; k.z += mz / md * sp * dt; face = Math.atan2(mx, mz);
          if (md < 2.2) { k.u += k.dir * sp * dt; k.trav += sp * dt; }
          if (k.trav > PL * 1.9) {   // il change de bloc pour brouiller la poursuite
            k.trav = 0; const bi = cI(k.bx), bj = cI(k.bz), o = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(d => bi + d[0] >= 0 && bi + d[0] <= 3 && bj + d[1] >= 0 && bj + d[1] <= 3), d = pick(o);
            k.bx = cc(bi + d[0]); k.bz = cc(bj + d[1]); snapBlk(k); k.dir = Math.random() < 0.5 ? 1 : -1;
          }
        }
        const [ox, oz] = circleVsBoxes(k.x, k.z, 0.35); k.x += ox; k.z += oz; clampLand(k, 1.2);
        k.ph += sp * dt * 1.6; const sw = Math.sin(k.ph) * Math.min(1, sp / 4) * 0.8, c = k.c; if (g.userData.s2Actor) g.userData.s2Actor.speed = sp;
        c.legL.rotation.x = sw; c.legR.rotation.x = -sw; c.armL.rotation.x = -sw; c.armR.rotation.x = sw;
        k.ry += ang(k.ry, face) * Math.min(1, dt * 8); g.position.set(k.x, 0.15, k.z); g.rotation.y = k.ry;
      };
      // Les mallettes : trois pastilles sur les trottoirs
      [[cc(0) - PH, cc(1)], [cc(2), cc(0) + PH], [cc(2) + PH, cc(3)]].forEach(([x, z]) => {
        const g = new THREE.Group(); g.position.set(x, 0, z); g.visible = false; scene.add(g);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 28), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.2; g.add(ring);
        const it = new THREE.Group(); it.position.y = 1.1; g.add(it);
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.2), smat(0x6b4a2b, 0.6)); it.add(b1);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 0.22), smat(0xd9c28a, 0.4)); b2.position.y = 0.3; it.add(b2);
        cases.push({ x, z, g, it, got: false });
      });
      // La course : un anneau lumineux sur le prochain point de passage
      const cpg = new THREE.Group(); cpg.visible = false; scene.add(cpg);
      { const r1 = new THREE.Mesh(new THREE.RingGeometry(4.6, 5.6, 36), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); r1.rotation.x = -Math.PI / 2; r1.position.y = 0.3; cpg.add(r1);
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 14, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); pil.position.y = 7; cpg.add(pil); }
      const failMission = (to, a, b) => { runT = 0; race = null; cargo = null; hideRunner(); go(to); banner(a, b); };
      const missionTick = (dt) => {
        const s = story.step;
        // visibilité / animation des objets de mission
        for (const c of cases) { c.g.visible = s === 27 && !c.got; c.it.rotation.y += dt * 1.8; c.it.position.y = 0.2 + Math.sin(tm * 2 + c.x) * 0.12 + 0.9; }
        cpg.visible = s === 32 && !!race && race.run && race.i < CPS.length;
        if (cpg.visible) cpg.position.set(CPS[race.i][0], 0, CPS[race.i][1]);
        if (s !== 23 && s !== 24 && RN && !RN.off) hideRunner();
        if (s !== 27 && caseGot > 0 && s !== 28) { caseGot = 0; cases.forEach(c => { c.got = false; }); }
        if (s === 27 || s === 24 || s === 32 || s === 36) setT(q("s2qo"), objective());
        if (inside) return;
        if (deadT > 0) {
          if (s === 24) failMission(23, "💀 ÉCHEC", "Le coureur a profité de ta chute");
          else if (s === 32 && race) { race = null; }
          else if (s === 36) failMission(35, "💀 ÉCHEC", "Le colis est perdu · retourne à l'entrepôt");
          else if (s === 27) { caseGot = 0; cases.forEach(c => { c.got = false; }); }
          return;
        }
        // chapitre 7 : le coureur
        if (s === 23) {
          if (RN.off) placeRunner();
          if (Math.hypot(P.x - RN.x, P.z - RN.z) < 16) { RN.run = true; RN.bt = 0; runT = RUN_T; go(24); banner("🏃 IL S'ENFUIT !", "Rattrape-le en " + RUN_T + " s"); }
        } else if (s === 24) {
          if (RN.off) placeRunner();
          runT -= dt;
          const caught = RN.dead || (!drv && Math.hypot(P.x - RN.x, P.z - RN.z) < 1.9);
          if (caught) { const body = RN.dead; hideRunner(); s1say([["", body ? "Le coureur s'effondre et lâche la sacoche. Tu la ramasses." : "Tu plaques le coureur au sol et lui arraches la sacoche !"], ["", "Retourne voir Marco avec le sac."]], () => { go(25); banner("🏃 SACOCHE RÉCUPÉRÉE", "Rapporte-la à Marco"); }); go(25); }
          else if (runT <= 0) failMission(23, "⏱️ TROP TARD", "Le coureur t'a semé · retrouve-le");
        }
        // chapitre 8 : les mallettes
        else if (s === 27) {
          for (const c of cases) if (!c.got && Math.hypot(P.x - c.x, P.z - c.z) < 1.9) {
            c.got = true; caseGot++; c.g.visible = false; addW(1);
            if (caseGot >= 3) { heat = Math.max(heat, 3); lost = 0; calmT = 0; go(28); banner("ALARME", "Sème la police"); }
            else { note("💼 Mallette " + caseGot + "/3"); heat = Math.max(heat, 1.2 + caseGot * 0.7); hud(); }
          }
        }
        else if (s === 28 && wanted === 0) { go(29); banner("POLICE SEMÉE", "Rapporte les mallettes à Vince"); s1event(POS.vince, "SEMÉS", "Les mallettes", ["Trois mallettes, zéro témoin. Direction le parc."]); }
        // chapitre 9 : la course
        else if (s === 32) {
          if (!race) race = { i: 0, t: RACE_T, run: false };
          if (!race.run) { if (drv) { race.run = true; race.t = RACE_T; banner("🏁 C'EST PARTI !", "75 secondes"); } }
          else {
            race.t -= dt;
            if (race.t <= 0) { race = null; go(31); banner("⏱️ TEMPS ÉCOULÉ", "Reparle à Marco pour réessayer"); }
            else if (drv && Math.hypot(drv.x - CPS[race.i][0], drv.z - CPS[race.i][1]) < 7.5) {
              race.i++;
              if (race.i >= CPS.length) { race = null; go(33); banner("🏁 ARRIVÉE !", "Retourne voir Marco"); s1event(POS.marco, "ARRIVÉE", "Contre la montre", ["Chrono battu. Quelqu'un vient de gagner beaucoup d'argent grâce à toi."]); }
              else note("✔ Point " + race.i + "/" + CPS.length);
            }
          }
        }
        // chapitre 10 : le colis fragile
        else if (s === 36 && cargo) {
          cargo.t -= dt;
          if (drv) { const h = drv.hp == null ? 100 : drv.hp; if (cargo.car !== drv) { cargo.car = drv; cargo.hp0 = h; } else if (h < cargo.hp0 - 30) return failMission(35, "💥 COLIS ABÎMÉ", "Retourne chercher un autre colis"); }
          if (cargo.t <= 0) failMission(35, "⏱️ TROP TARD", "Retourne chercher un autre colis");
          else if ((drv && Math.hypot(drv.x - POS.tw.x, drv.z - POS.tw.z) < 8) || (!drv && Math.hypot(P.x - POS.tw.x, P.z - POS.tw.z) < 4.5)) { cargo = null; go(37); banner("📦 LIVRÉ INTACT", "Retrouve Vince au parc"); s1event(POS.tw, "LIVRÉ INTACT", "Colis fragile", ["Pas une rayure. La Tour Mercier avale le colis sans un mot."]); }
        }
        // chapitre 11 : le coup final
        else if (s === 40 && wanted === 0) { go(41); banner("POLICE SEMÉE", "Retrouve Marco"); s1event(POS.marco, "SEMÉS", "Le coup final", ["Le coffre est vidé, les flics sont perdus. Marco va adorer."]); }
      };

      // ================= intérieurs : on entre vraiment dans les bâtiments des missions =================
      // Entrepôt (prendre le colis), Tour Mercier (réception), banque (sacoche), hôpital (témoin), commissariat (dossier).
      // Chaque pièce est construite loin de la ville ; on y passe par un fondu au noir, puis on ressort par la porte.
      const IW = 16, ID = 14;
      const fadeEl = document.createElement("div"); fadeEl.id = "s2fade"; ui.appendChild(fadeEl);
      const transit = (fn) => {
        if (busy) return; busy = true; fadeEl.style.opacity = 1;
        setTimeout(() => { if (stop) return; try { fn(); } finally { fadeEl.style.opacity = 0; setTimeout(() => { busy = false; }, 320); } }, 340);
      };
      const INTS = {}, INT_EXTRA = {};
      const mkInterior = (key, cx, cz, o) => {
        const g = new THREE.Group(); g.visible = false; scene.add(g);
        const sol = [], npcs = [];
        const part = (w, h, d, col, x, y, z, solid, em) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), em ? new THREE.MeshLambertMaterial({ color: col, emissive: em }) : mat(col));
          m.position.set(cx + x, y, cz + z); g.add(m);
          if (solid) sol.push({ x0: cx + x - w / 2, x1: cx + x + w / 2, z0: cz + z - d / 2, z1: cz + z + d / 2, h: y + h / 2 });
          return m;
        };
        const npc = (model, x, z, ry) => {
          const c = makeChar(pedOpts()); registerCharacter(c.g, model, 1);
          c.g.position.set(cx + x, 0.15, cz + z); c.g.rotation.y = ry; c.g.visible = false; npcs.push(c); return c;
        };
        const WT = 0.6, WHT = 4.4;
        part(60, 0.2, 60, 0x1b1f27, 0, -0.12, 0);
        part(IW, 0.2, ID, o.floor, 0, -0.1, 0);
        part(IW + WT * 2, WHT, WT, o.wall, 0, WHT / 2, -ID / 2 - WT / 2, true); part(IW + WT * 2, WHT, WT, o.wall, 0, WHT / 2, ID / 2 + WT / 2, true);
        part(WT, WHT, ID, o.wall, -IW / 2 - WT / 2, WHT / 2, 0, true); part(WT, WHT, ID, o.wall, IW / 2 + WT / 2, WHT / 2, 0, true);
        part(3, 3, 0.1, 0xf2f2f2, 0, 1.5, ID / 2 - 0.05, false, 0x6a5a2a);
        const sg = label("SORTIE", "#9be37a", 4); sg.position.set(cx, 3.7, cz + ID / 2 - 0.5); g.add(sg);
        const I = { key, g, sol, npcs, spawn: { x: cx, z: cz + ID / 2 - 3 }, exitPos: { x: cx, z: cz + ID / 2 - 1.3 }, verb: o.verb, obj: o.obj, out: o.out, taken: false, carry: false, alarm: false, pend: null, tpos: { x: cx, z: cz } };
        o.build(I, part, npc, cx, cz);
        if (INT_EXTRA[key]) INT_EXTRA[key](I, part, npc, cx, cz, decor(I, part, cx, cz));   // finitions : décor en plus, passants, dialogue
        INTS[key] = I; return I;
      };
      const outPos = (p, ry) => ({ x: p.x + Math.sin(ry) * 1.2, z: p.z + Math.cos(ry) * 1.2, ry });
      const small3 = (parent, w, h, d, col, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(col)); m.position.y = y; parent.add(m); return m; };

      // ---------- décor : textures dessinées en canvas, habillage et meubles ----------
      const texC = {};
      const tex = (kind, a, b, rx, ry) => {
        const key = [kind, a, b, rx, ry].join();
        if (texC[key]) return texC[key];
        const t = mkTex(x => {
          const R = (n, col, sz) => { x.fillStyle = col; for (let i = 0; i < n; i++) x.fillRect(Math.random() * 256, Math.random() * 256, sz, sz); };
          const F = (col, px, py, w, h) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
          F(a, 0, 0, 256, 256);
          if (kind === "tile") { F(b, 0, 0, 128, 128); F(b, 128, 128, 128, 128); for (let k = 0; k < 256; k += 128) { F("#0003", k, 0, 3, 256); F("#0003", 0, k, 256, 3); } }
          if (kind === "wood") for (let i = 0; i < 8; i++) { if (i % 2) F(b, 0, i * 32, 256, 32); F("#0005", 0, i * 32, 256, 2); F("#0005", (i * 97) % 256, i * 32, 2, 32); for (let k = 0; k < 5; k++) F("#0002", Math.random() * 200, i * 32 + 5 + k * 5, 60, 1); }
          if (kind === "marble") { F(b, 0, 0, 128, 128); F(b, 128, 128, 128, 128); x.strokeStyle = "#0002"; for (let i = 0; i < 14; i++) { let px = Math.random() * 256, py = Math.random() * 256; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += Math.random() * 40 - 10; py += Math.random() * 30 - 15; x.lineTo(px, py); } x.stroke(); } }
          if (kind === "brick") for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) F((r * 3 + c) % 4 ? a : b, c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28);
          if (kind === "panel") for (let k = 0; k < 256; k += 64) { F(b, k + 6, 130, 52, 110); F("#0004", k, 0, 2, 256); F("#fff2", 0, 118, 256, 6); }
          if (kind === "concrete") { R(500, b, 3); F("#0004", 0, 0, 256, 2); F("#0004", 0, 0, 2, 256); }
          R(900, "#0000000d", 2); R(500, "#ffffff0d", 2);
        });
        t.repeat.set(rx, ry); return (texC[key] = t);
      };
      const decor = (I, part, cx, cz) => {
        const plane = (w, h, m, x, y, z, ry, rx) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(cx + x, y, cz + z); o.rotation.set(rx || 0, ry || 0, 0); I.g.add(o); return o; };
        const lam = map => new THREE.MeshLambertMaterial({ map });
        const lit = col => new THREE.MeshBasicMaterial({ color: col });
        const D = {
          shell(floor, wall, ceil, trim) {
            const f = plane(IW, ID, lam(floor), 0, 0.012, 0, 0, -Math.PI / 2); f.receiveShadow = true;
            const wm = lam(wall);
            plane(IW, 4.4, wm, 0, 2.2, -ID / 2 + 0.02); plane(IW, 4.4, wm, 0, 2.2, ID / 2 - 0.02, Math.PI);
            plane(ID, 4.4, wm, -IW / 2 + 0.02, 2.2, 0, Math.PI / 2); plane(ID, 4.4, wm, IW / 2 - 0.02, 2.2, 0, -Math.PI / 2);
            plane(IW, ID, lit(ceil), 0, 4.38, 0, 0, Math.PI / 2);   // visible seulement d'en dessous
            for (const x of [-4, 4]) for (const z of [-3.5, 2.5]) plane(2.4, 0.7, lit(0xfffbe8), x, 4.36, z, 0, Math.PI / 2);
            for (const s of [-1, 1]) { part(IW, 0.22, 0.08, trim, 0, 0.11, s * (ID / 2 - 0.05)); part(0.08, 0.22, ID, trim, s * (IW / 2 - 0.05), 0.11, 0);
              part(IW, 0.14, 0.1, trim, 0, 4.25, s * (ID / 2 - 0.06)); part(0.1, 0.14, ID, trim, s * (IW / 2 - 0.06), 4.25, 0); }
          },
          sign(text, bg, fg, w, x, y, z, ry) {
            const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d");
            g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112);
            g.fillStyle = fg; g.font = "800 52px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 66, 470);
            plane(w, w / 4, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }), x, y, z, ry);
          },
          table(x, z, w, d, top, leg) { part(w, 0.1, d, top, x, 0.85, z, true).castShadow = true; for (const a of [-1, 1]) for (const b of [-1, 1]) part(0.1, 0.8, 0.1, leg, x + a * (w / 2 - 0.1), 0.4, z + b * (d / 2 - 0.1)); },
          chair(x, z, col, back) { part(0.6, 0.1, 0.6, col, x, 0.5, z, true); part(0.6, 0.65, 0.1, col, x, 0.87, z + back * 0.26); part(0.1, 0.45, 0.1, 0x222429, x, 0.23, z); },
          pc(x, z) { part(0.7, 0.45, 0.05, 0x15171c, x, 1.23, z); part(0.62, 0.37, 0.01, 0x3a86c8, x, 1.23, z + 0.031, false, 0x1a4a80); part(0.08, 0.12, 0.08, 0x15171c, x, 0.96, z); part(0.5, 0.03, 0.2, 0x2a2d33, x, 0.92, z + 0.3); },
          plant(x, z) { part(0.6, 0.55, 0.6, 0x9a5a3a, x, 0.28, z, true); for (const [dx, y, dz, r] of [[0, 1, 0, 0.42], [0.2, 1.35, 0.1, 0.28], [-0.18, 1.45, -0.08, 0.25]]) { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat(0x3d8a45)); o.position.set(cx + x + dx, y, cz + z + dz); I.g.add(o); } },
          shelves(x, z, len, cols) {   // étagère le long d'un mur latéral
            for (const e of [-len / 2, 0, len / 2]) for (const a of [-0.5, 0.5]) part(0.08, 3, 0.08, 0x2f5d8a, x + a, 1.5, z + e);
            for (let l = 0; l < 3; l++) { part(1.1, 0.08, len, 0xd9822b, x, 0.35 + l * 1.05, z); for (let k = 0; k < len - 1; k++) { const h = 0.35 + ((k * 7 + l * 3) % 4) * 0.12; part(0.8, h, 0.75, cols[(k + l) % cols.length], x, 0.39 + l * 1.05 + h / 2, z - len / 2 + 0.7 + k); } }
            part(1.1, 3, len, 0x2f5d8a, x, 1.5, z, true).visible = false;
          },
          files(x, z, n) { for (let k = 0; k < n; k++) { part(0.9, 1.8, 0.6, 0x8b929c, x + k * 0.95, 0.9, z, true); for (const y of [0.4, 0.9, 1.4]) { part(0.82, 0.02, 0.02, 0x4a4f57, x + k * 0.95, y + 0.22, z + 0.31); part(0.22, 0.05, 0.04, 0x2a2d33, x + k * 0.95, y, z + 0.32); } } }
        };
        return D;
      };


      // ---------- finitions communes à tous les intérieurs + détails propres à chacun ----------
      {
        const common = (I, part, cx, cz) => {
          const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 24), mat(0xf4f1e8)); cl.rotation.z = Math.PI / 2; cl.position.set(cx + 7.92, 3.45, cz - 1.5); I.g.add(cl);
          part(0.02, 0.3, 0.04, 0x1b1f27, 7.86, 3.52, -1.5); part(0.02, 0.04, 0.22, 0x1b1f27, 7.86, 3.45, -1.4);
          part(3, 0.02, 1.4, 0x2a2d33, 0, 0.03, 5.9); part(2.6, 0.02, 1, 0x3a3d44, 0, 0.04, 5.9);   // paillasson
          part(0.22, 0.55, 0.22, 0xd63a3a, 7.6, 0.4, 6.3, true); part(0.1, 0.12, 0.1, 0x1b1f27, 7.6, 0.75, 6.3);   // extincteur
          for (const sx of [-1, 1]) { part(0.3, 0.22, 0.45, 0x2b2e33, sx * 7.5, 4.05, 6.2); part(0.05, 0.05, 0.05, 0xff3030, sx * 7.5, 4.0, 5.95, false, 0xff2020); }   // caméras de surveillance
        };
        const cyl = (I, cx, cz, r, h, c, x, y, z, solid) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14), mat(c)); m.position.set(cx + x, y, cz + z); I.g.add(m); if (solid) I.sol.push({ x0: cx + x - r, x1: cx + x + r, z0: cz + z - r, z1: cz + z + r, h: y + h / 2 }); return m; };
        const talk = (I, cx, cz, x, z, who, lines, r) => { I.talk = { x: cx + x, z: cz + z, who, lines, r: r || 2.2 }; };

        INT_EXTRA.wh = (I, part, npc, cx, cz, D) => {
          common(I, part, cx, cz);
          // chariot élévateur
          part(1.4, 0.8, 2.2, 0xf2a31a, 5.7, 0.7, 5.4, true); part(1.2, 0.1, 1.1, 0x2b2e33, 5.7, 1.15, 5.9); part(0.7, 0.5, 0.1, 0x2b2e33, 5.7, 1.5, 6.4);
          for (const sx of [-1, 1]) { part(0.08, 1.1, 0.08, 0x2b2e33, 5.7 + sx * 0.6, 1.7, 5.0); part(0.12, 2.2, 0.12, 0x2b2e33, 5.7 + sx * 0.35, 1.1, 4.2); part(0.1, 0.06, 1.0, 0x555b64, 5.7 + sx * 0.35, 0.18, 3.7); part(0.3, 0.5, 0.5, 0x1b1f27, 5.7 + sx * 0.8, 0.25, 4.8); part(0.3, 0.5, 0.5, 0x1b1f27, 5.7 + sx * 0.8, 0.25, 6.0); }
          part(1.4, 0.08, 1.4, 0x2b2e33, 5.7, 2.2, 5.5); part(0.12, 0.12, 0.12, 0xffd24a, 5.7, 2.3, 5.5, false, 0xffa800);
          // bidons, palettes de bouteilles, panneau de sécurité
          [[-6.8, 5, 0x2f5d8a], [-6.0, 5.7, 0xc43c2c], [-6.9, 4, 0x2f5d8a], [-5.9, 4.6, 0x3d8a45]].forEach(([x, z, c]) => { cyl(I, cx, cz, 0.32, 0.9, c, x, 0.45, z, true); cyl(I, cx, cz, 0.33, 0.06, 0x1b1f27, x, 0.9, z); });
          D.sign("CASQUE OBLIGATOIRE", "#c9a21a", "#1b1f27", 3.6, -7.95, 2.6, 4.5, Math.PI / 2);
          D.sign("QUAI DE CHARGEMENT", "#23262c", "#ffc928", 3.6, 7.95, 2.6, -4.5, -Math.PI / 2);
          for (let k = 0; k < 5; k++) part(0.9, 0.02, 0.35, k % 2 ? 0x1b1f27 : 0xf2c230, -1.8 + k * 0.9, 0.025, 6.6);   // bandes de danger devant la porte
          npc("construction-worker", -4.6, 5.2, Math.PI * 0.8);
          talk(I, cx, cz, -4.6, 5.2, "Manutentionnaire", ["Le colis de l'établi ? Je n'ai rien vu, et je ne veux rien voir.", "Si le chef te demande, tu n'es jamais passé par ici.", "Ces palettes, c'est du verre. Si tu les renverses, c'est moi qu'on engueule."]);
        };
        INT_EXTRA.tw = (I, part, npc, cx, cz, D) => {
          common(I, part, cx, cz);
          part(0.12, 3, 2.4, 0x9aa3ad, 7.9, 1.5, -4.4, true); part(0.14, 3, 0.04, 0x2a2d33, 7.88, 1.5, -4.4); part(0.12, 0.3, 1.0, 0x1a1a1a, 7.9, 3.3, -4.4); part(0.14, 0.1, 0.4, 0x6bff9a, 7.86, 3.3, -4.4, false, 0x2a9a5a); part(0.1, 0.25, 0.14, 0xc9a54a, 7.9, 1.2, -5.8);
          const art = [0xc43c2c, 0x2f5d8a, 0xe8c766, 0x3d8a45, 0x8a4f8a];
          [[-1, -4], [-1, 1.5], [-1, 4.5], [1, 1.5], [1, 4.5]].forEach(([sx, z], k) => { part(0.05, 1.1, 1.6, 0x2b2e33, sx * 7.9, 2.5, z); part(0.03, 0.9, 1.4, art[k % 5], sx * 7.86, 2.5, z); part(0.02, 0.4, 0.5, art[(k + 2) % 5], sx * 7.83, 2.55, z - 0.2); });
          part(2.2, 0.02, 2.2, 0x2a3a5a, 0, 0.03, 0.5); part(1.6, 0.02, 1.6, 0xc9a54a, 0, 0.04, 0.5);
          npc("business-man", 5.7, -1.2, -Math.PI / 2);
          talk(I, cx, cz, 5.7, -1.2, "Agent de sécurité", ["Bonjour. La Tour Mercier est un lieu privé : restez dans le hall.", "Monsieur Mercier ne reçoit pas sans rendez-vous.", "Je vous ai à l'œil, hein."]);
        };
        INT_EXTRA.bk = (I, part, npc, cx, cz, D) => {
          common(I, part, cx, cz);
          part(0.7, 1.5, 0.9, 0x3a3d44, -7.5, 0.75, 3.2, true); part(0.02, 0.4, 0.5, 0x3aa86a, -7.13, 1.15, 3.2, false, 0x1a6a3a); part(0.12, 0.2, 0.4, 0xe8e8e8, -7.2, 0.85, 3.2);
          D.sign("DISTRIBUTEUR", "#3a2a1a", "#e8c766", 2.4, -7.95, 2.3, 3.2, Math.PI / 2);
          D.sign("PRÊTS · TAUX 2,9 %", "#3a2a1a", "#e8c766", 3.2, -7.95, 2.8, -3, Math.PI / 2);
          part(1.2, 0.02, 4.5, 0x6b2a2a, -3.5, 0.03, 1.8);
          npc("casual-woman", -3.6, 0.9, Math.PI); npc("police", 4.2, 3.2, Math.PI);
          talk(I, cx, cz, 4.2, 3.2, "Vigile", ["Circulez, il n'y a rien à voir ici.", "Le coffre est blindé. Même moi, je n'ai pas la combinaison.", "On a eu des histoires dans le quartier, alors je suis nerveux."]);
        };
        INT_EXTRA.hosp = (I, part, npc, cx, cz, D) => {
          common(I, part, cx, cz);
          part(0.3, 0.01, 8.5, 0x58b368, 0, 0.026, 2.2); part(0.3, 0.01, 8.5, 0x3f7fd6, 0.6, 0.026, 2.2);
          // fauteuil roulant
          part(0.55, 0.08, 0.55, 0x2b2e33, 2.4, 0.55, 3.9); part(0.55, 0.6, 0.08, 0x2b2e33, 2.4, 0.9, 3.65); for (const sx of [-1, 1]) { part(0.06, 0.62, 0.62, 0x1b1f27, 2.4 + sx * 0.33, 0.31, 3.9); part(0.05, 0.05, 0.4, 0x8b929c, 2.4 + sx * 0.3, 0.7, 3.95); }
          // distributeur
          part(0.9, 1.9, 0.8, 0xd63a3a, 7.4, 0.95, 3.7, true); part(0.04, 1.2, 0.6, 0xbfe4ff, 6.96, 1.15, 3.7, false, 0x3a6a8a);
          for (let k = 0; k < 4; k++) part(0.04, 0.12, 0.5, [0x3f7fd6, 0xffd24a, 0x58b368, 0xd63a3a][k], 6.93, 0.75 + k * 0.28, 3.7);
          D.sign("LAVEZ-VOUS LES MAINS", "#ffffff", "#2a6a78", 3.2, -7.95, 2.4, -1, Math.PI / 2);
          D.sign("URGENCES →", "#d63a3a", "#ffffff", 2.6, 7.95, 2.6, -1, -Math.PI / 2);
          npc("casual-woman", 0, -5.4, 0);
          talk(I, cx, cz, 0, -5.4, "Infirmière", ["Les visites se terminent bientôt. Ne dérangez pas les patients.", "Vous cherchez la chambre 12 ? Au fond, à gauche.", "Vous avez l'air pâle. Asseyez-vous un instant."], 2.6);
        };
        INT_EXTRA.pd = (I, part, npc, cx, cz, D) => {
          common(I, part, cx, cz);
          part(0.8, 0.9, 0.6, 0x7a5a3a, 7.2, 0.45, 5.5, true); part(0.4, 0.5, 0.4, 0x2b2e33, 7.2, 1.15, 5.5); part(0.05, 0.05, 0.05, 0xff6a30, 7.2, 1.25, 5.28, false, 0xff4a10);
          D.sign("RECHERCHÉ", "#d9cfb8", "#8a1f2d", 2.4, -7.95, 2.7, -2.5, Math.PI / 2); D.sign("RECHERCHÉ", "#d9cfb8", "#8a1f2d", 2.4, -7.95, 2.7, 0.2, Math.PI / 2);
          part(0.02, 1.2, 1.0, 0xe8e2d2, -7.9, 1.9, -5.2); part(0.01, 0.8, 0.6, 0x6b7078, -7.88, 1.9, -5.2);
          npc("casual-man", 6.3, -5.0, Math.PI);
          part(1.6, 0.25, 0.6, 0x6b7078, 6.3, 0.2, -6.5, true);   // banc de la cellule
          npc("police", -4, 1.9, Math.PI);
          talk(I, cx, cz, 3, -1.5, "Policier", ["Le commissariat n'est pas un lieu de promenade. Qu'est-ce que vous voulez ?", "La salle des preuves est interdite au public.", "Un café ? Non ? Alors circulez."]);
        };
        INT_EXTRA.gun = (I, part, npc, cx, cz, D) => {
          common(I, part, cx, cz);
          part(5.8, 0.01, 7.4, 0x24272c, 4.6, 0.016, -2.4);
          for (const z of [-1, -3.4]) part(5.8, 0.12, 0.3, 0x2a2d33, 4.6, 3.85, z);
          D.sign("PAS DE REMBOURSEMENT", "#8a1f2d", "#ffffff", 3.6, -4, 3.2, 6.95, Math.PI);
          D.sign("PROTECTIONS AUDITIVES OBLIGATOIRES", "#c9a21a", "#1b1f27", 4.4, 4.6, 2.6, 6.95, Math.PI);
          for (let k = 0; k < 3; k++) part(0.35, 0.22, 0.2, 0x2a2d33, 3.2 + k * 0.5, 1.1, 2.55);   // casques sur le comptoir du stand
          part(1.8, 0.9, 0.12, 0x3a5a3a, -7.9, 1.8, 0.2); part(1.6, 0.05, 0.05, 0xc9a54a, -7.85, 2.2, 0.2);
          npc("casual-man", -1.6, 0.3, Math.PI);
          talk(I, cx, cz, -1.6, 0.3, "Client", ["Le pompe, c'est ce qu'il y a de mieux à bout portant.", "Entraîne-toi au stand avant de sortir. Ça ne coûte rien.", "Ici on ne pose pas de questions, on vend des armes."]);
        };
        INT_EXTRA.food = (I, part, npc, cx, cz, D) => {
          common(I, part, cx, cz);
          part(0.9, 1.9, 0.8, 0x2a6acf, -7.4, 0.95, 5.2, true); part(0.04, 1.2, 0.6, 0xbfe4ff, -6.96, 1.15, 5.2, false, 0x3a6a8a);
          cyl(I, cx, cz, 0.3, 0.8, 0x3a3d44, 7.2, 0.4, 5.6, true); cyl(I, cx, cz, 0.32, 0.06, 0x1b1f27, 7.2, 0.82, 5.6);
          part(0.6, 1.1, 3.4, 0xe8c547, 7.6, 0.55, 2.2, true); part(0.7, 0.08, 3.5, 0xf1eee6, 7.6, 1.12, 2.2);
          for (const z of [1, 2.2, 3.4]) { part(0.4, 0.07, 0.4, 0xc9553a, 6.9, 0.7, z); part(0.1, 0.65, 0.1, 0x2b2e33, 6.9, 0.33, z, true); }
          D.sign("MENU DU JOUR", "#2b1a10", "#e8c547", 3.4, -5.6, 3.3, -6.95); D.sign("FRITES · SODA", "#c9553a", "#ffffff", 3.4, 5.6, 3.3, -6.95);
          D.sign("BIENVENUE !", "#e8c547", "#2b1a10", 3, 0, 3.3, 6.95, Math.PI);
          npc("casual-man", -2.7, -1.2, Math.PI);
          talk(I, cx, cz, -2.7, -1.2, "Client", ["Prends le menu burger, c'est le meilleur du quartier.", "Ça sent bon, mais ça coûte cher pour un sandwich !", "Je viens ici tous les jours. Je n'ai jamais été déçu."]);
        };
      }

      mkInterior("wh", -160, -300, { floor: 0x6d6f73, wall: 0x8a8478, verb: "Prendre le colis", obj: "Prends le colis posé sur l'établi", out: outPos(POS.wh, 0),
        build(I, part, npc, cx, cz) {
          const D = decor(I, part, cx, cz), box = [0xa87a46, 0x8e6a3a, 0xbd9460];
          D.shell(tex("concrete", "#77787a", "#606164", 5, 4), tex("brick", "#8a4f3d", "#9c604a", 4, 1), 0x3a3d42, 0x44474d);
          for (const sx of [-1, 1]) { D.shelves(sx * 7.2, -1.5, 9, box); part(0.12, 0.01, 11, 0xf2c230, sx * 2.6, 0.02, -0.5); }
          for (const z of [-4, 0, 4]) part(IW, 0.22, 0.25, 0x4b525c, 0, 4.05, z);
          for (const [x, z, h] of [[-4.2, 2.5, 2], [4.2, 3, 1], [-4.8, -1.5, 1], [4.8, -2.5, 2]]) {
            part(1.6, 0.18, 1.6, 0x8a6b3f, x, 0.09, z);
            for (let k = 0; k < h; k++) { part(1.25, 1, 1.25, box[k], x, 0.68 + k * 1.02, z, true).castShadow = true; part(0.2, 0.01, 1.27, 0xd9c28a, x, 1.19 + k * 1.02, z); }
          }
          D.table(0, -4, 3.2, 1.6, 0x8a6b3f, 0x3d4350); part(3, 1.5, 0.08, 0x5a4a38, 0, 2.2, -6.9);
          for (let k = 0; k < 6; k++) part(0.09, 0.6 + (k % 3) * 0.2, 0.06, k % 2 ? 0xc43c2c : 0xb8bec6, -1.1 + k * 0.44, 2.2, -6.83);
          part(1.6, 3, 0.06, 0x767d86, -5, 1.5, -6.95); part(1.6, 3, 0.06, 0x767d86, 5, 1.5, -6.95);
          for (const x of [-5, 5]) for (let y = 0.3; y < 3; y += 0.35) part(1.6, 0.04, 0.02, 0x4a4f57, x, y, -6.9);
          D.sign("ENTREPÔT · QUAI 3", "#23262c", "#ffc928", 4.4, 0, 3.55, -6.95);
          const cr = part(0.9, 0.65, 0.9, 0xb98a4e, 0, 1.23, -4, false, 0x4a3000); small3(cr, 0.95, 0.08, 0.2, 0xffd24a, 0.33); I.crate = cr;
          I.tpos = { x: cx, z: cz - 4 }; I.reset = () => { cr.visible = true; };
          I.take = () => story.step === 35
            ? s1say([["", "L'établi, au fond : un colis fragile, calé dans du papier bulle."], ["", "Pose-le dans une voiture, ressors et file à la Tour Mercier : pas de choc, et vite !"]], () => { I.taken = true; cr.visible = false; cargo = { t: CARGO_T, car: null, hp0: 100 }; go(36); banner("📦 COLIS FRAGILE", "Voiture · Tour Mercier · 110 s"); })
            : s1say([["", "L'établi, au fond : le colis est là, bien en vue."], ["", "Tu le prends. Il est plus lourd que prévu… Maintenant, ressors et file à la Tour Mercier !"]], () => { I.taken = true; cr.visible = false; go(2); });
        } });
      mkInterior("tw", -80, -300, { floor: 0xd8d4cc, wall: 0x3b5675, verb: "Livrer le colis", obj: "Donne le colis à la réception", out: outPos(POS.tw, Math.PI / 2),
        build(I, part, npc, cx, cz) {
          const D = decor(I, part, cx, cz);
          D.shell(tex("marble", "#e8e4da", "#cfc9bc", 4, 3.5), tex("panel", "#2f4560", "#27394f", 4, 1), 0xe6e8ec, 0xc9a54a);
          part(5.5, 1.1, 1.3, 0x3a2a20, 0, 0.55, -3.5, true); part(5.8, 0.1, 1.6, 0xf1eee6, 0, 1.15, -3.5); part(5.3, 0.08, 0.03, 0x7fd4ff, 0, 0.55, -2.83, false, 0x2a6a9a);
          D.pc(-1.8, -3.7); D.pc(1.8, -3.7);
          D.sign("MERCIER", "#14202f", "#e8c766", 5, 0, 3.1, -6.95);
          for (const sx of [-1, 1]) {
            D.plant(sx * 7, -6); D.plant(sx * 7, 5.8);
            part(1.6, 3.2, 0.06, 0x9aa3ad, sx * 5, 1.6, -6.95); part(0.04, 3.2, 0.02, 0x2a2d33, sx * 5, 1.6, -6.9);
            part(1, 0.45, 2.6, 0x7a3b2e, sx * 6.4, 0.45, 1.5, true); part(0.3, 0.7, 2.6, 0x6a3024, sx * 6.9, 0.9, 1.5);
            D.table(sx * 4.6, 1.5, 0.9, 1.4, 0x9ad0ff, 0xc9a54a);
            for (const z of [-2, 4]) { part(0.5, 4.4, 0.5, 0xf1eee6, sx * 3.6, 2.2, z, true); part(0.65, 0.2, 0.65, 0xc9a54a, sx * 3.6, 0.1, z); }
          }
          part(2.6, 0.02, 7, 0x8a2634, 0, 0.022, 2);
          npc("business-woman", 0, -4.8, 0);
          I.tpos = { x: cx, z: cz - 2.6 };
          I.take = () => story.step === 39
            ? s1say([["", "Derrière la réception, une porte blindée… tu forces le coffre."], ["", "Il est plein ! Mais l'alarme générale se déclenche : sors vite !"]], () => { I.taken = true; I.carry = true; I.alarm = true; I.pend = { heat: 4, step: 40, t1: "ALARME", t2: "Sème la police" }; hud(); })
            : s1say([["Réceptionniste", "Un colis pour la Tour Mercier ? Donnez, je préviens monsieur Mercier tout de suite."], ["", "Tu poses le colis sur le comptoir. Ressors et retourne voir Marco pour ta récompense."]], () => { I.taken = true; go(3); });
        } });
      mkInterior("bk", 0, -300, { floor: 0xcfc7b4, wall: 0x6b5a45, verb: "Prendre la sacoche", obj: "Prends la sacoche dans la salle du coffre", out: outPos(POS.bk, Math.PI),
        build(I, part, npc, cx, cz) {
          const D = decor(I, part, cx, cz);
          D.shell(tex("marble", "#d8cdb4", "#8d7a5c", 4, 3.5), tex("panel", "#d9cfb8", "#6b4a30", 4, 1), 0xf0ead8, 0x4a3222);
          part(8, 1.1, 1, 0x5a3b26, -3.5, 0.55, -0.5, true); part(8.2, 0.1, 1.2, 0xe8e2d2, -3.5, 1.15, -0.5);
          for (const x of [-6, -3.5, -1]) { part(1.8, 0.9, 0.05, 0xbfe4ff, x, 1.65, -0.3).material = new THREE.MeshBasicMaterial({ color: 0xbfe4ff, transparent: true, opacity: 0.28 }); for (const e of [-0.95, 0.95]) part(0.06, 1, 0.08, 0xc9a54a, x + e, 1.7, -0.3); D.pc(x, -0.9); }
          D.sign("BANQUE CENTRALE", "#3a2a1a", "#e8c766", 5, -3.5, 3.3, -6.95);
          part(5, 3.6, 0.3, 0x7d848e, 4.5, 1.8, -6.8, true);
          const ring = (r, col, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.12, 24), mat(col)); o.rotation.x = Math.PI / 2; o.position.set(cx + 4.5, 2, cz + z); I.g.add(o); };
          ring(1.5, 0x555b64, -6.6); ring(1.25, 0xaab1bb, -6.52); ring(0.3, 0xc9a54a, -6.44);
          part(1.7, 0.08, 0.08, 0xc9a54a, 4.5, 2, -6.36); part(0.08, 1.7, 0.08, 0xc9a54a, 4.5, 2, -6.36);
          for (let y = 0; y < 4; y++) for (let k = 0; k < 6; k++) { part(0.06, 0.55, 0.7, 0x9aa1ab, 7.92, 0.6 + y * 0.65, -5.8 + k * 0.78); part(0.04, 0.07, 0.07, 0xc9a54a, 7.87, 0.6 + y * 0.65, -5.8 + k * 0.78); }
          for (let k = 0; k < 9; k++) part(0.6, 0.22, 0.35, 0xf0c030, 2.3 + (k % 3) * 0.65, 0.12 + ((k / 3) | 0) * 0.24, -5.9, false, 0x403000);
          for (const x of [-1.6, 0.4]) for (const z of [2, 3.6]) { part(0.1, 1, 0.1, 0xc9a54a, x * 1.8, 0.5, z); part(0.06, 0.06, 1.6, 0x8a1f2d, x * 1.8, 0.95, z === 2 ? 2.8 : z); }
          D.plant(-7.2, 5.8); D.plant(-7.2, -6);
          D.table(4.5, -4.6, 1.6, 1, 0x8b929c, 0x3d4350);
          const sat = part(0.7, 0.45, 0.3, 0x6b4a2b, 4.5, 1.12, -4.6, false, 0x2a1a08); small3(sat, 0.5, 0.06, 0.32, 0xd9c28a, 0.1); I.sat = sat;
          npc("business-man", -3.5, -1.9, 0);
          I.tpos = { x: cx + 4.5, z: cz - 4.6 }; I.reset = () => { sat.visible = true; };
          I.take = () => s1say([["", "Tu te faufiles jusqu'à la salle du coffre. La sacoche est posée sur la table."], ["", "Tu l'attrapes… et l'alarme se déclenche ! Sors vite avant que les flics arrivent !"]],
            () => { I.taken = true; I.carry = true; I.alarm = true; sat.visible = false; I.pend = { heat: 3, step: 8, t1: "ALARME", t2: "Sème la police" }; hud(); });
        } });
      mkInterior("hosp", 80, -300, { floor: 0xe8f0f0, wall: 0xb7d0d8, verb: "Parler au témoin", obj: "Va voir le témoin, près du lit", out: outPos(POS.hosp, 0),
        build(I, part, npc, cx, cz) {
          const D = decor(I, part, cx, cz);
          D.shell(tex("tile", "#e9f0f0", "#d3e2e2", 6, 5), tex("panel", "#e4f0f0", "#8fbcc4", 4, 1), 0xf6f8f8, 0x6f9aa4);
          for (const sx of [-1, 1]) {
            part(1.4, 0.3, 2.6, 0x9aa3ad, sx * 5, 0.35, -4.5, true); part(1.3, 0.2, 2.5, 0xffffff, sx * 5, 0.6, -4.5); part(1.34, 0.08, 1.5, sx < 0 ? 0x3f7fd6 : 0x58b368, sx * 5, 0.72, -4); part(0.9, 0.16, 0.5, 0xf4f4ee, sx * 5, 0.78, -5.4);
            part(1.45, 1, 0.1, 0x8b929c, sx * 5, 0.7, -5.85); part(1.45, 0.6, 0.1, 0x8b929c, sx * 5, 0.5, -3.2);
            part(0.6, 1.4, 0.5, 0xdfe4e8, sx * 6.5, 0.7, -5.2, true); part(0.45, 0.32, 0.05, 0x6be8b0, sx * 6.5, 1.1, -4.93, false, 0x1a6a4a);
            part(0.05, 2.1, 0.05, 0xb8bec6, sx * 4, 1.05, -5.6); part(0.22, 0.34, 0.08, 0xaee0f0, sx * 4, 2, -5.6);
            part(0.06, 2.4, 2.8, 0x7fc4c0, sx * 2.6, 1.6, -5.2); part(0.08, 0.06, 3.4, 0xb8bec6, sx * 2.6, 2.86, -5.2);
            for (let k = 0; k < 3; k++) D.chair(sx * 7.3, 0.5 + k * 0.8, 0x3f7fd6, 0);
            D.plant(sx * 7.2, 5.8);
          }
          part(3.4, 1.2, 0.6, 0xf4f6f6, 0, 0.6, -6.6, true); for (let k = 0; k < 7; k++) part(0.2, 0.35, 0.2, [0xd63a3a, 0x3f7fd6, 0x58b368][k % 3], -1.2 + k * 0.4, 1.38, -6.6);
          part(1, 0.32, 0.05, 0xd63a3a, 0, 3.4, -6.94, false, 0x501010); part(0.32, 1, 0.05, 0xd63a3a, 0, 3.4, -6.94, false, 0x501010);
          D.sign("CHAMBRE 12", "#ffffff", "#2a6a78", 3, 0, 2.3, -6.95);
          npc("casual-man", -3.3, -4.5, -Math.PI / 2); npc("doctor", 4, -1.5, Math.PI);
          I.tpos = { x: cx - 3.3, z: cz - 4.5 };
          I.take = () => s1say([["", "Le témoin du braquage est là, un bandage sur le bras."], ["Témoin", "Qui… qui êtes-vous ? Je n'ai rien vu, je vous le jure !"],
            ["", "Tu te penches vers lui. Il pâlit et promet de tout oublier. Mais une infirmière a tout vu et appelle la police !"]],
            () => { I.taken = true; I.alarm = true; I.pend = { heat: 3, step: 16, t1: "ALARME", t2: "Sème la police" }; hud(); });
        } });
      mkInterior("pd", 160, -300, { floor: 0x8f949c, wall: 0x39507a, verb: "Prendre le dossier", obj: "Prends le dossier « Banque » dans la salle des preuves", out: outPos(POS.pd, 0),
        build(I, part, npc, cx, cz) {
          const D = decor(I, part, cx, cz);
          D.shell(tex("tile", "#8f949c", "#7d838c", 6, 5), tex("panel", "#c3cad6", "#2f4670", 4, 1), 0xdfe3ea, 0x1f2d4a);
          for (const sx of [-1, 1]) { D.table(sx * 4, -0.6, 2.6, 1.2, 0x7a5a3a, 0x2b2e33); D.pc(sx * 4, -0.8); D.chair(sx * 4, 0.55, 0x23262c, 1); part(0.3, 0.05, 0.4, 0xf2f2f2, sx * 4 + 0.8, 0.93, -0.5); }
          for (let k = 0; k < 8; k++) part(0.09, 3, 0.09, 0x2b2e33, 4.3 + k * 0.52, 1.5, -3.2, true);
          for (const y of [0.15, 3]) part(3.8, 0.1, 0.12, 0x2b2e33, 6.1, y, -3.2);
          part(2.6, 0.25, 0.8, 0x6b7078, 6.3, 0.5, -6.4, true);
          D.files(-7.3, -6.6, 4);
          D.table(-2, -5.6, 2.2, 1.1, 0x7a5a3a, 0x2b2e33);
          part(3, 1.6, 0.06, 0xb08a5a, 1.3, 2.3, -6.95);
          for (let k = 0; k < 8; k++) part(0.45, 0.55, 0.02, 0xf2f2ea, 0.25 + (k % 4) * 0.7, 2.65 - ((k / 4) | 0) * 0.7, -6.9);
          part(2.4, 0.04, 0.02, 0xd63a3a, 1.3, 2.3, -6.87);
          D.sign("SALLE DES PREUVES", "#16223a", "#cfe0ff", 4, -3.5, 3.4, -6.95);
          D.sign("POLICE", "#1f3a78", "#ffffff", 3, -7.95, 2.8, 2, Math.PI / 2);
          part(0.8, 1.9, 1, 0x2a4a9a, -7.4, 0.95, 3.5, true); part(0.02, 1.1, 0.8, 0xbfe4ff, -6.98, 1.2, 3.5, false, 0x2a4a6a);
          D.plant(7.2, 5.8);
          const fo = part(0.5, 0.08, 0.38, 0xf2f2f2, -2, 0.94, -5.6, false, 0x222222); small3(fo, 0.5, 0.02, 0.1, 0xd63a3a, 0.05); I.fo = fo;
          npc("police", 3, -1.5, Math.PI);
          I.tpos = { x: cx - 2, z: cz - 5.6 }; I.reset = () => { fo.visible = true; };
          I.take = () => s1say([["", "Tu te faufiles jusqu'à la salle des preuves. Le dossier marqué « Banque » est sur la table."], ["", "Tu l'attrapes… et l'alarme générale retentit ! Sors vite !"]],
            () => { I.taken = true; I.carry = true; I.alarm = true; fo.visible = false; I.pend = { heat: 4, step: 20, t1: "ALERTE GÉNÉRALE", t2: "Sème la police" }; hud(); });
        } });


      // ---------- Ammu-Nation : comptoir, vendeur, mur d'armes, stand de tir (munitions illimitées) ----------
      mkInterior("gun", 240, -300, { floor: 0x55585d, wall: 0x5a3a2e, verb: "Acheter des armes", obj: "Va au comptoir pour acheter, ou entraîne-toi au stand de tir", out: outPos(SHOP.gun, 0),
        build(I, part, npc, cx, cz) {
          const D = decor(I, part, cx, cz);
          D.shell(tex("concrete", "#6a6d72", "#585b60", 5, 4), tex("brick", "#5a3a2e", "#6b4636", 4, 1), 0x2e3136, 0xff9a3c);
          // comptoir vitré + vendeur
          part(6, 1.1, 1.2, 0x2a2d33, -3.5, 0.55, -1.5, true); part(6.3, 0.1, 1.5, 0x3a3d44, -3.5, 1.15, -1.5); part(5.6, 0.45, 0.9, 0x9fd8ff, -3.5, 1.4, -1.5, false, 0x24506a);
          npc("construction-worker", -3.5, -3.3, 0);
          // mur d'armes
          part(8, 2.4, 0.12, 0x1a1c20, -4.2, 2.2, -6.9);
          [1, 2, 3, 4].forEach((t, k) => {
            const h = new THREE.Group(); h.position.set(cx - 7 + k * 1.9, 2.2, cz - 6.78); h.rotation.y = Math.PI / 2; I.g.add(h);
            const w = { t, h }; wallGuns.push(w); fillWallGun(w);   // nouveaux modèles GLB (ou secours tant qu'ils ne sont pas chargés, puis remplacés)
          });
          D.sign("AMMU-NATION", "#1a1208", "#ff9a3c", 5, -4.2, 3.75, -6.95);
          // gilets et munitions sur le mur ouest
          for (const z of [-4.4, -3.3]) { part(0.5, 0.9, 0.3, 0x2b4a7a, -7.5, 1.4, z); part(0.34, 0.2, 0.34, 0xd9dde3, -7.5, 1.55, z); }
          D.shelves(-7.2, 3.2, 5, [0xc9a54a, 0x8a3a2a, 0x3a5a8a]);
          // stand de tir : cloison basse, ligne de tir, cibles
          part(0.3, 1.1, 7.8, 0x3a3d44, 1.2, 0.55, -2.5, true);
          part(5.8, 0.01, 0.14, 0xf2c230, 4.6, 0.03, 0.6); part(5.8, 0.01, 0.14, 0xf2c230, 4.6, 0.03, -5.4, false);
          D.sign("STAND DE TIR", "#14202f", "#e8c766", 4, 4.6, 3.3, -6.95);
          I.targets = []; I.score = 0;
          for (const tx of [2.8, 4.6, 6.4]) {
            part(0.1, 1.3, 0.1, 0x2a2d33, tx, 0.65, -6.5);
            const ms = [0xf2f2f2, 0xd62828, 0xf2f2f2].map(c => new THREE.MeshLambertMaterial({ color: c })), rs = [0.55, 0.38, 0.17];
            ms.forEach((m, i) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(rs[i], rs[i], 0.05, 22), m); d.rotation.x = Math.PI / 2; d.position.set(cx + tx, 1.45, cz - 6.2 + i * 0.012); I.g.add(d); });
            const T = { x: cx + tx, y: 1.45, z: cz - 6.2, ms, hit() { I.score++; note("Cible touchée ! · " + I.score); const m = ms[2]; m.color.setHex(0x5bff8a); setTimeout(() => { if (!stop) m.color.setHex(0xf2f2f2); }, 260); } };
            I.targets.push(T);
          }
          part(0.6, 0.9, 0.6, 0x8a8f98, 4.6, 0.45, 2.6, true); part(0.5, 0.04, 0.4, 0xff9a3c, 4.6, 0.92, 2.6);
          D.plant(7.2, 5.8);
          I.tpos = { x: cx - 3.5, z: cz - 0.2 };
          I.reset = () => { I.score = 0; note("Stand de tir à droite : munitions illimitées (il faut une arme)"); };
          I.take = () => gunCounter();
        } });

      // ---------- Fast-food : comptoir, caissière, cuisine, tables ----------
      mkInterior("food", 320, -300, { floor: 0xe8e1c8, wall: 0xc9553a, verb: "Commander · 60 $", obj: "Commande un burger au comptoir (60 $)", out: outPos(SHOP.food, 0),
        build(I, part, npc, cx, cz) {
          const D = decor(I, part, cx, cz);
          D.shell(tex("tile", "#e8e1c8", "#c9553a", 6, 5), tex("panel", "#e8c547", "#c9553a", 4, 1), 0xf5f1e6, 0xc9553a);
          part(8, 1.1, 1.1, 0xc9553a, 0, 0.55, -3, true); part(8.3, 0.1, 1.4, 0xf1eee6, 0, 1.15, -3);
          D.pc(-2.5, -3.1);
          for (const x of [1, 2.2, 3.4]) { part(0.5, 0.1, 0.5, 0xd9a05b, x, 1.25, -3); part(0.5, 0.06, 0.5, 0x5a3a1e, x, 1.33, -3); part(0.5, 0.1, 0.5, 0xd9a05b, x, 1.4, -3); }
          npc("casual-woman", 0, -4.3, 0);
          part(9, 1, 0.8, 0x9aa3ad, 0, 0.5, -6.4, true);
          for (const x of [-3, -1.5, 1.5, 3]) part(0.8, 0.45, 0.6, 0x2a2d33, x, 1.22, -6.4);
          D.sign("BURGER · 60 $", "#2b1a10", "#e8c547", 5.5, 0, 3.4, -6.95);
          for (const sx of [-1, 1]) for (const z of [0.6, 3.8]) {
            D.table(sx * 5.4, z, 1.7, 1, 0xe8e1c8, 0x2b2e33);
            D.chair(sx * 5.4, z - 1, 0xc9553a, -1); D.chair(sx * 5.4, z + 1, 0xc9553a, 1);
          }
          D.plant(7.2, -6); D.plant(-7.2, -6);
          I.tpos = { x: cx, z: cz - 1.7 };
          I.take = () => foodCounter();
        } });

      const leaveNow = (I, silent) => {
        inside = null;
        for (const b of I.sol) { const k = boxes.indexOf(b); if (k >= 0) boxes.splice(k, 1); }
        I.g.visible = false; I.npcs.forEach(c => { c.g.visible = false; });
        const o = I.out; P.x = o.x; P.z = o.z; P.vx = P.vz = 0; P.ry = o.ry; yaw = o.ry + Math.PI; pitch = 0.3; camD = 3;
        rad.style.visibility = ""; I.alarm = false; resolve();
        const p = silent ? null : I.pend; I.pend = null;
        if (p) { heat = Math.max(heat, p.heat); lost = 0; calmT = 0; go(p.step); banner(p.t1, p.t2); } else hud();
        saveStory();
      };
      const enterInterior = (key) => {
        if (wanted > 0) return note("La police te surveille : sème-la d'abord !");
        const I = INTS[key]; if (!I || inside) return;
        transit(() => {
          inside = I;
          if (key === "tw") { const f = story.step === 39; I.verb = f ? "Forcer le coffre" : "Livrer le colis"; I.obj = f ? "Force le coffre derrière la réception" : "Donne le colis à la réception"; }
          if (key === "wh") { const f = story.step === 35; I.verb = f ? "Prendre le colis fragile" : "Prendre le colis"; I.obj = f ? "Prends le colis fragile sur l'établi" : "Prends le colis posé sur l'établi"; }
          I.taken = false; I.carry = false; I.alarm = false; I.pend = null; if (I.reset) I.reset();
          I.g.visible = true; I.npcs.forEach(c => { c.g.visible = true; }); boxes.push(...I.sol);
          P.x = I.spawn.x; P.z = I.spawn.z; P.vx = P.vz = 0; P.ry = Math.PI; yaw = 0; pitch = 0.3; camD = 3;
          rad.style.visibility = "hidden"; hud();
        });
      };
      for (const k of ["wh", "tw", "bk", "hosp", "pd", "gun", "food"]) ACT[k] = () => enterInterior(k);
      // ---------- île Aurore : appartement à acheter et garage ----------
      const HOME_PRICE = 15000, HOME = { x: EX + 14, z: 4.6 }, GAR = { x: EX - 6, z: 5 };
      let homeOwned = false, homeAsk = 0;
      try { homeOwned = localStorage.getItem(SKEY + ".home") === "1"; } catch { }
      { const add = (w, h, d, col, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(col)); o.position.set(HOME.x + x, y, z); o.castShadow = true; scene.add(o); };
        add(4.4, 0.18, 1.6, 0x8a3b32, 0, 3.6, 5.2); add(3, 0.3, 0.3, 0xe8e2d4, 0, 3.3, 5.9); add(3.4, 0.12, 1.2, 0xb9b6ad, 0, 0.21, 5.4);
        for (const e of [-1, 1]) { add(0.25, 3.2, 0.3, 0xe8e2d4, e * 1.38, 1.75, 5.9); add(0.7, 2.4, 0.12, 0x8fd3ff, e * 2.1, 1.7, 5.93); add(0.8, 0.6, 0.8, 0x6b4a32, e * 3.1, 0.45, 5.4); add(0.7, 0.8, 0.7, 0x2f7d46, e * 3.1, 1.15, 5.4); }
        add(0.1, 0.4, 0.1, 0xd9a441, 0.8, 1.6, 5.8); }
      { const door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3, 0.2), mat(0x5a3a2e)); door.position.set(HOME.x, 1.65, 5.95); scene.add(door);
        for (const [p, col, txt] of [[HOME, 0x9be37a, "APPARTEMENT"], [GAR, 0x7fd0ff, "GARAGE"]]) {
          const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.1, 30), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.19, p.z); scene.add(ring);
          const lb = label(txt, "#" + col.toString(16), 6); lb.position.set(p.x, 3.9, p.z); scene.add(lb);
        }
      }
      mkInterior("home", 400, -300, { floor: 0xb98a5a, wall: 0xd9d2c3, verb: "Se reposer", obj: "Tu es chez toi : repose-toi dans ton lit", out: outPos(HOME, Math.PI),
        build(I, part, npc, cx, cz) {
          const D = decor(I, part, cx, cz), WOOD = 0x6b4a32, DARK = 0x23262d, WHITE = 0xf2efe8, BLUE = 0x3b5675, BRASS = 0xd9a441, GLOW = 0x6a5a2a;
          D.shell(tex("wood", "#b98a5a", "#a97a4c", 4, 4), tex("panel", "#e4ddd0", "#cfc6b4", 4, 1), 0xf5f1e6, WOOD);
          const picture = (w, h, x, y, z, ry, draw) => { const c = document.createElement("canvas"); c.width = 256; c.height = 128; draw(c.getContext("2d"));
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })); m.position.set(cx + x, y, cz + z); m.rotation.y = ry; I.g.add(m); };
          const sea = g => { const k = g.createLinearGradient(0, 0, 0, 80); k.addColorStop(0, "#4a86c8"); k.addColorStop(1, "#ffd9a0"); g.fillStyle = k; g.fillRect(0, 0, 256, 80);
            g.fillStyle = "#fff3c4"; g.beginPath(); g.arc(178, 66, 15, 0, 7); g.fill(); g.fillStyle = "#2d7fa8"; g.fillRect(0, 78, 256, 50); g.fillStyle = "#ffffff66"; for (let n = 0; n < 40; n++) g.fillRect((n * 47) % 250, 84 + (n * 13) % 40, 12, 2); };
          const art = (a, b, c) => g => { g.fillStyle = a; g.fillRect(0, 0, 256, 128); g.fillStyle = b; g.beginPath(); g.arc(90, 70, 46, 0, 7); g.fill(); g.fillStyle = c; g.fillRect(130, 24, 80, 80); };
          // grande baie vitrée sur la mer, avec rideaux
          picture(6.4, 2.6, -1.6, 2.35, -6.93, 0, sea);
          for (const x of [-4.8, -1.6, 1.6]) part(0.1, 2.7, 0.08, DARK, x, 2.35, -6.9);
          for (const y of [1.05, 3.65]) part(6.5, 0.1, 0.12, DARK, -1.6, y, -6.88);
          for (const x of [-5.3, 2.1]) part(0.7, 3.4, 0.2, 0x8a3b32, x, 1.9, -6.8);
          // coin nuit
          part(3, 0.04, 4.6, 0xd8cfc0, -6, 0.03, -3.9);
          part(2.8, 0.45, 3.8, WOOD, -6.2, 0.23, -4.6, true); part(2.6, 0.3, 3.6, WHITE, -6.2, 0.6, -4.6); part(2.66, 0.12, 2.3, BLUE, -6.2, 0.8, -3.98);
          for (const x of [-6.8, -5.6]) part(1, 0.22, 0.7, 0xffffff, x, 0.86, -5.9);
          part(3.2, 1.5, 0.2, WOOD, -6.2, 0.75, -6.7, true);
          part(0.8, 0.6, 0.7, WOOD, -4.2, 0.3, -6.2, true); part(0.1, 0.4, 0.1, BRASS, -4.2, 0.8, -6.2); part(0.5, 0.35, 0.5, 0xffe9a8, -4.2, 1.15, -6.2, false, GLOW);
          part(0.9, 3, 3, WOOD, -7.5, 1.5, 0, true); part(0.04, 2.8, 0.06, DARK, -7.03, 1.5, 0); for (const z of [-0.2, 0.2]) part(0.08, 0.5, 0.06, BRASS, -7, 1.5, z);
          // cuisine
          part(4.8, 1, 1, BLUE, 5.3, 0.5, -6.4, true); part(4.9, 0.1, 1.1, WHITE, 5.3, 1.05, -6.4);
          part(4.8, 1, 0.55, BLUE, 5.3, 2.9, -6.7); for (let k = 0; k < 5; k++) part(0.06, 0.4, 0.04, BRASS, 3.3 + k, 2.7, -6.4);
          part(1.2, 0.04, 0.7, DARK, 4.2, 1.12, -6.4); for (const x of [3.95, 4.45]) part(0.34, 0.03, 0.34, 0xc4402f, x, 1.15, -6.4, false, 0x551500);
          part(0.8, 0.06, 0.6, 0x9aa3ad, 6.3, 1.12, -6.4); part(0.08, 0.45, 0.08, 0x9aa3ad, 6.3, 1.35, -6.7);
          part(1, 2.6, 0.9, 0xc9ced4, 7.45, 1.3, -5.1, true); part(0.06, 0.9, 0.06, DARK, 6.92, 1.7, -5.4);
          part(3.2, 1.05, 0.9, WOOD, 4.2, 0.53, -3.8, true); part(3.4, 0.1, 1.1, WHITE, 4.2, 1.1, -3.8);
          for (const x of [3.2, 4.2, 5.2]) { part(0.08, 0.75, 0.08, DARK, x, 0.38, -2.8); part(0.5, 0.1, 0.5, 0x8a3b32, x, 0.8, -2.8, true); part(0.06, 0.8, 0.06, DARK, x, 3.9, -3.8); part(0.45, 0.25, 0.45, BRASS, x, 3.4, -3.8, false, GLOW); }
          // salon : canapé face à la télé
          part(4.2, 0.04, 4.4, 0x39507a, 4.8, 0.03, 2.2);
          part(1.3, 0.45, 3.6, 0x2f6f5e, 2.8, 0.3, 2.2, true); part(0.35, 1.1, 3.6, 0x2f6f5e, 2.2, 0.65, 2.2, true);
          for (const z of [0.4, 4]) part(1.4, 0.75, 0.35, 0x285e50, 2.8, 0.45, z, true);
          for (const [z, col] of [[1.2, BRASS], [3.2, WHITE]]) part(0.25, 0.5, 0.6, col, 2.5, 0.75, z);
          part(1.2, 0.1, 2, WOOD, 4.9, 0.45, 2.2, true); for (const z of [1.4, 3]) part(1, 0.4, 0.1, DARK, 4.9, 0.2, z);
          part(0.3, 0.12, 0.45, 0xc4402f, 4.8, 0.57, 1.8); part(0.2, 0.2, 0.2, WHITE, 5.1, 0.6, 2.7);
          part(0.7, 0.55, 3.6, DARK, 7.6, 0.28, 2.2, true); part(0.12, 1.7, 3, 0x0b0d10, 7.85, 1.75, 2.2);
          picture(2.85, 1.55, 7.77, 1.75, 2.2, -Math.PI / 2, sea);
          for (const z of [0.1, 4.3]) part(0.4, 1.2, 0.4, DARK, 7.6, 0.6, z, true);
          // bureau, bibliothèque, tableaux, plantes
          D.table(-6.4, 4.4, 2.4, 1.1, 0xc9a06a, DARK); D.chair(-6.4, 3.3, BLUE, -1);
          part(1.1, 0.65, 0.08, DARK, -6.4, 1.3, 4.7, false, 0x1d3550); part(0.1, 0.2, 0.1, DARK, -6.4, 0.98, 4.7);
          part(2.6, 2.6, 0.5, WOOD, -3.8, 1.3, 6.7, true);
          for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) part(0.18, 0.5 + (k % 3) * 0.07, 0.1, [0xc4402f, BLUE, BRASS, 0x2f6f5e, WHITE][(k + r) % 5], -4.8 + k * 0.25, 0.65 + r * 0.75, 6.4);
          picture(2, 1.1, -7.93, 2.4, 3, Math.PI / 2, art("#efe6d4", "#c4402f", "#3b5675"));
          picture(2, 1.1, 7.93, 2.4, -1.8, -Math.PI / 2, art("#23262d", "#d9a441", "#2f6f5e"));
          D.plant(7.3, 6.2); D.plant(-7.3, 6.2); D.plant(2.9, -6.3);
          part(2.6, 0.04, 1.2, 0x8a3b32, 0, 0.03, 5.6);
          I.tpos = { x: cx - 4.2, z: cz - 3.8 };
          I.take = () => { hp = 100; hud(); saveStory(); note("🛏️ Santé rétablie"); };
        } });
      ACT.home = () => {
        if (homeOwned) return enterInterior("home");
        if (!sqDone.includes("hugo")) return note("Pas à vendre : termine la saison 2, puis aide Hugo sur cette île");
        if (story.money < HOME_PRICE) return note("Il faut " + HOME_PRICE.toLocaleString("fr-FR") + " $");
        if (Date.now() - homeAsk > 4000) { homeAsk = Date.now(); return note("Appuie encore une fois pour confirmer l'achat"); }
        story.money -= HOME_PRICE; homeOwned = true; near = null;
        try { localStorage.setItem(SKEY + ".home", "1"); } catch { }
        syncExtras();
        hud(); saveStory(); banner("🏠 APPARTEMENT ACHETÉ", "Le garage est à toi aussi");
      };
      // la voiture garée se repeint sur place ; la couleur choisie est gardée sur cet appareil
      const PAINTS = [0xc0392b, 0x2f6fd6, 0xeeeeee, 0xf1c40f, 0x22262c, 0x2e9e5b, 0x8e44ad, 0xe67e22, 0xff5fa2, 0xd4af37];
      const garParked = () => Math.hypot(cars[0].x - (EX - 14), cars[0].z - 14) < 4 && !cars[0].dead && !cars[0].sink;
      const paintCar = (c, col) => {
        c.m.g.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => { if (m.color && m.color.getHex() === c.m.col) m.color.setHex(col); }); });
        c.m.col = col;
      };
      try { const v = parseInt(localStorage.getItem(SKEY + ".paint"), 10); if (PAINTS.includes(v)) paintCar(cars[0], v); } catch { }
      // garage : on y achète le bateau et l'hélico, puis on les fait venir (la voiture reste liée à l'appartement)
      const PRICE = { boat: 8000, heli: 20000 }, VKEY = SKEY + ".veh", BIT = { boat: 1, heli: 2 };
      let vehOwn = 0;
      try { vehOwn = +localStorage.getItem(VKEY) || 0; } catch { }
      // un véhicule acheté n'apparaît que lorsqu'on le fait venir depuis le garage
      heli.g.visible = false;
      const saveVeh = () => {
        try { localStorage.setItem(VKEY, String(vehOwn)); } catch { }
        if (uid && env.set && env.R) Promise.resolve(env.set(env.R("users/" + uid + "/sta2veh"), vehOwn)).catch(e => console.warn("[STA II] véhicules non sauvegardés en ligne", e));
      };
      if (uid && env.get && env.R) env.get(env.R("users/" + uid + "/sta2veh")).then(n => { const v = n && n.val && +n.val(); if (!stop && v) vehOwn |= v; }).catch(() => { });
      // ---------- appartement, peinture, quêtes secondaires, planques : aussi sauvegardés sur le compte ----------
      // Emplacement séparé (users/<uid>/sta2extra) : un refus des règles Firebase ne bloque pas la sauvegarde de l'histoire.
      // On lit, on fusionne avec cet appareil (un achat ou une quête faite ne se perd jamais), puis on réécrit.
      let extraSync = Promise.resolve();
      const readNum = k => { try { return +localStorage.getItem(SKEY + k) || 0; } catch { return 0; } };
      const keep = (k, v) => { try { localStorage.setItem(SKEY + k, String(v)); } catch { } };
      const syncExtras = () => {
        if (!uid || !env.get || !env.set || !env.R) return;
        extraSync = extraSync.then(async () => {
          const ref = env.R("users/" + uid + "/sta2extra");
          const snap = await env.get(ref), v = (snap && snap.val && snap.val()) || {};
          if (stop) return;
          if (v.home && !homeOwned) { homeOwned = true; keep(".home", 1); near = null; }
          for (const id of Object.values(v.side || {})) if (!sqDone.includes(id)) sqDone.push(id);
          keep(".side", JSON.stringify(sqDone));
          for (const d of SQ) if (sqDone.includes(d.id)) { d.c.g.visible = d.l.visible = false; if (side && side.q === d) { side = null; hud(); } }
          const yard = readNum(".yard") | (+v.yard || 0);
          if (yard !== readNum(".yard")) { keep(".yard", yard); yardMask = null; }   // la boucle relit et masque les sacs déjà pris
          let paint = readNum(".paint"), paintT = readNum(".paintT");
          if (PAINTS.includes(+v.paint) && (!paint || (+v.paintT || 0) > paintT)) {
            paint = +v.paint; paintT = +v.paintT || 0; keep(".paint", paint); keep(".paintT", paintT); paintCar(cars[0], paint);
          }
          noelMask |= +v.gifts || 0; keep(".gifts", noelMask);
          await env.set(ref, { gifts: noelMask, home: homeOwned, side: sqDone.slice(), yard, paint: PAINTS.includes(paint) ? paint : null, paintT });
        }).catch(e => console.warn("[STA II] achats et quêtes non synchronisés (règles Firebase ?)", e));
      };
      syncExtras();
      const bringCar = () => {
        const c = cars[0];
        if (garParked()) {
          const col = PAINTS[(PAINTS.indexOf(c.m.col) + 1) % PAINTS.length]; paintCar(c, col);
          keep(".paint", col); keep(".paintT", Date.now()); syncExtras();
          return note("🎨 Nouvelle peinture enregistrée");
        }
        c.x = EX - 14; c.z = 14; c.h = Math.PI; c.v = c.steer = c.pt = c.rl = c.wy = 0; c.sink = false; c.hp = 100;
        syncCar(c, 0); note("🚗 Ta voiture est au garage");
      };
      const bringBoat = () => {
        const c = spawnShip(); if (c === drv) return;
        c.x = EX - EH - 8; c.z = 15; c.h = 0; c.v = c.steer = c.pt = c.rl = 0; c.wy = -0.12; c.hp = 100; c.dead = false; c.m.g.visible = true; syncCar(c, 0);
        note("🚤 Ton bateau t'attend dans l'eau, à côté du garage");
      };
      const bringHeli = () => {
        if (flying) return;
        const spots = [[-6, 16], [-14, 0], [6, 18], [0, -16], [16, 18], [-18, -18]];
        const sp = spots.find(([x, z]) => !heliBlocked(EX + x, z, 1)) || spots[0];
        heli.x = EX + sp[0]; heli.z = sp[1]; heli.y = 0; heli.v = 0; heli.h = Math.PI / 2; heli.g.visible = true; heli.hp = 100;
        heli.g.position.set(heli.x, 0, heli.z); heli.g.rotation.set(0, heli.h, 0);
        note("🚁 Ton hélico est posé près du garage");
      };
      const drawGarage = () => {
        const money = n => n.toLocaleString("fr-FR");
        let h = "<b>GARAGE</b><small>$" + money(story.money) + "</small>";
        if (homeOwned) h += '<button data-g="car">🚗 ' + (garParked() ? "Repeindre ta voiture" : "Faire venir ta voiture") + "</button>";
        for (const [k, ic, n] of [["boat", "🚤", "bateau"], ["heli", "🚁", "hélico"]])
          h += vehOwn & BIT[k] ? '<button data-g="' + k + '">' + ic + " Faire venir ton " + n + "</button>" : '<button data-g="buy-' + k + '">' + ic + " Acheter le " + n.replace("hélico", "hélico") + " <em>$" + money(PRICE[k]) + "</em></button>";
        h += '<button data-g="x">Fermer</button>';
        shopEl.innerHTML = h.replace("Acheter le hélico", "Acheter l'hélico");
      };
      on(shopEl, "pointerdown", e => {
        const btn = e.target.closest && e.target.closest("button[data-g]"); if (!btn) return; e.preventDefault(); e.stopPropagation();
        const k = btn.dataset.g;
        if (k === "x") return closeShop();
        if (k.startsWith("buy-")) {
          const v = k.slice(4); if (story.money < PRICE[v]) return note("Pas assez d'argent");
          story.money -= PRICE[v]; vehOwn |= BIT[v]; saveVeh(); hud(); saveStory();
          (v === "boat" ? bringBoat : bringHeli)(); banner(v === "boat" ? "🚤 BATEAU ACHETÉ" : "🚁 HÉLICO ACHETÉ", "Livré près du garage"); return closeShop();
        }
        if (k === "car") bringCar(); else if (k === "boat") bringBoat(); else bringHeli();
        closeShop();
      });
      ACT.garage = () => {
        if (shopOpen) return closeShop();
        if (!homeOwned && !vehOwn && !sqDone.includes("hugo")) return note("Garage fermé : termine la saison 2, puis aide Hugo");
        if (wanted > 0) return note("Pas maintenant : la police te cherche !");
        shopOpen = true; shopKind = "garage"; drawGarage(); shopEl.style.display = "flex";
      };
      ACT.heli = () => {
        if (flying) {
          let x = heli.x, z = heli.z;
          for (const a of [1, -1]) { const px = heli.x + Math.cos(heli.h) * 3.4 * a, pz = heli.z - Math.sin(heli.h) * 3.4 * a; if (!heliBlocked(px, pz, Math.max(1, heli.y))) { x = px; z = pz; break; } }
          const alt = heli.y, roof = roofUnder(heli.x, heli.z, alt);
if (roof && alt - roof <= 1.2) {   // posé sur un toit : on descend dessus
  if (roofUnder(x, z, alt) !== roof) { x = heli.x; z = heli.z; }
  heliStop(); P.x = x; P.z = z; P.vx = P.vz = 0; pY = 0; stepH = roof + 0.12; stepV = 0; jumpV = jumpH = 0; para = swimming = false;
  player.position.set(x, stepH, z); return;
}
          heliStop(); P.x = x; P.z = z; P.vx = P.vz = 0; pY = 0; stepH = 0; stepV = 0; jumpV = 0; jumpH = alt > 1.2 ? alt : 0; para = jumpH > 4;
          swimming = jumpH < 0.3 && inSea(x, z, 0.5);
          player.position.set(x, jumpH, z); if (para) note("🪂 Parachute ouvert"); return;
        }
        flying = true; near = null; climb = null; jumpH = jumpV = 0; P.vx = P.vz = 0;
        note(coarse ? "▲ monter · ▼ descendre · joystick pour avancer" : "Espace : monter · Maj : descendre · F : tirer · V : arme · E : sortir");
      };
      ACT.italk = () => { const t = inside && inside.talk; if (!t) return; say([[t.who, t.lines[(Math.random() * t.lines.length) | 0]]]); };
      ACT.take = () => { if (inside && !inside.taken) inside.take(); };
      ACT.leave = () => { const I = inside; if (I) transit(() => { if (inside === I) leaveNow(I, false); }); };

      // ---------- costume de caillou (récompense de la quête du GROS caillou doré) ----------
      // Immobile uniquement. Si aucun policier ne te voit l'enfiler, la police ne sait plus où tu es : elle cherche au hasard
      // et la recherche retombe très vite. Un policier qui arrive à moins de 2 m, ou un coup reçu, brise le déguisement.
      const hasRock = () => sqDone.includes("gold");
      // Un caillou par compte : couleur, forme, motif, visage et accessoire tirés de l'identifiant (les autres voient donc le même).
      const makeRock = (id) => {
        let seed = 2166136261; for (const ch of String(id || "?")) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
        const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
        const int = (n) => (rnd() * n) | 0;
        // couleurs douces : teinte libre (360°), motif dans la même famille, accessoire qui contraste
        const hue = rnd(), col = (dh, s, l) => new THREE.Color().setHSL((hue + dh + 1) % 1, s, l);
        const base = col(0, 0.5 + rnd() * 0.18, 0.56 + rnd() * 0.08), second = col(rnd() < 0.5 ? 0.06 : -0.06, 0.7, 0.81), accent = col(0.42 + rnd() * 0.16, 0.72, 0.58);
        const g = new THREE.Group();
        const mat = (c, e) => new THREE.MeshStandardMaterial({ color: c, emissive: e || 0, roughness: 0.5, metalness: 0.08, flatShading: true });
        const add = (geo, m, x, y, z, par) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; (par || g).add(o); return o; };
        const ball = (r, m, x, y, z) => add(new THREE.SphereGeometry(r, 12, 10), m, x, y, z);
        const R = 1.05, shape = int(4);   // rond, haut, large, un peu pointu
        const sx = [1, 0.92, 1.1, 0.98][shape] + rnd() * 0.05, sy = [0.88, 1.0, 0.8, 0.92][shape] + rnd() * 0.04, sz = [0.98, 0.92, 1.02, 0.95][shape] + rnd() * 0.05, cy = R * sy * 0.84;
        const pattern = int(4), ph = rnd() * 6;   // pois, rayures, dégradé, calotte
        rnd();
        const soft01 = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
        const dots = []; for (let n = 0; n < 11; n++) { const h = 1 - 2 * (n + 0.5) / 11, r = Math.sqrt(1 - h * h), a = n * 2.4 + ph; dots.push([Math.cos(a) * r, h, Math.sin(a) * r, 0.17 + (n % 3) * 0.05]); }
        const stone = (r, p) => { const geo = new THREE.SphereGeometry(r, 64, 48), a = geo.attributes.position, cols = [];
          for (let n = 0; n < a.count; n++) { const x = a.getX(n), y = a.getY(n), z = a.getZ(n), u = x / r, v = y / r, w = z / r;
            let k = 1 + 0.025 * Math.sin(u * 3.1 + v * 4.3 + p) + 0.015 * Math.sin(w * 5 - u * 4 + p * 2); if (shape === 3 && v > 0) k *= 1 + 0.18 * Math.pow(v, 4);
            a.setXYZ(n, x * k, y * k, z * k);
            let t = 0;
            if (pattern === 0) { for (const [dx, dy, dz, dr] of dots) t = Math.max(t, 1 - soft01(dr - 0.02, dr + 0.02, Math.hypot(u - dx, v - dy, w - dz))); }
            else if (pattern === 1) t = soft01(0.35, 0.55, Math.sin(v * 10 + Math.sin(u * 3 + ph) * 0.6));
            else if (pattern === 2) t = soft01(-0.6, 0.9, v);
            else t = soft01(-0.02, 0.02, v - 0.5 - 0.07 * Math.sin(Math.atan2(w, u) * 7 + ph));
            const c = base.clone().lerp(second, t).multiplyScalar(0.84 + 0.16 * soft01(-0.8, 0.5, v));
            cols.push(c.r, c.g, c.b); }
          geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
          const m = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: base.clone().multiplyScalar(0.1), roughness: 0.6, metalness: 0 }); m.vertexColors = true; return add(geo, m, 0, 0, 0); };
        const body = stone(R, ph); body.position.y = cy; body.scale.set(sx, sy, sz);
        for (const d of [-1, 1]) { const r = 0.2 + rnd() * 0.08, q = stone(r, d + 2); q.position.set(d * R * sx * 0.88, r * 0.7, R * sz * 0.3); q.scale.y = 0.78; }   // deux petits cailloux de chaque côté
        // ---------- visage ----------
        const smooth = (c, e, rough) => new THREE.MeshStandardMaterial({ color: c, emissive: e || 0, roughness: rough === undefined ? 0.35 : rough, metalness: 0 });
        const white = smooth(0xffffff, 0x444444), black = smooth(0x17141f, 0, 0.15), pink = smooth(0xff8fa8, 0x4a1420, 0.7), dm = mat(accent, accent.clone().multiplyScalar(0.18));
        const front = R * sz * 0.95, ey = cy + 0.14, eyes = int(4), er = 0.16 + rnd() * 0.025;
        const eye = (x, r) => { ball(r, white, x, ey, front - 0.02).scale.z = 0.7; ball(r * 0.68, black, x, ey - 0.01, front + r * 0.45).scale.z = 0.6; ball(r * 0.24, white, x + r * 0.24, ey + r * 0.24, front + r * 0.85); ball(r * 0.11, white, x - r * 0.24, ey - r * 0.24, front + r * 0.87); };
        eye(-0.28, er); eye(0.28, er);
        if (eyes === 3) { const fr = mat(accent); for (const x of [-0.28, 0.28]) add(new THREE.TorusGeometry(er * 1.22, 0.025, 10, 32), fr, x, ey, front + er * 0.75); add(new THREE.BoxGeometry(Math.max(0.04, 0.56 - er * 2.44), 0.03, 0.03), fr, 0, ey, front + er * 0.75); }   // lunettes
        const mouth = int(3), my = cy - 0.19;
        if (mouth === 2) ball(0.09, black, 0, my, front + 0.04).scale.z = 0.6;   // bouche ronde
        else { const s = add(new THREE.TorusGeometry(0.15, 0.028, 8, 16, Math.PI), black, 0, my + 0.04, front + 0.07); s.rotation.z = Math.PI; if (mouth === 1) add(new THREE.BoxGeometry(0.09, 0.09, 0.04), white, 0, my - 0.06, front + 0.09); }   // sourire (avec une dent)
        for (const x of [-0.45, 0.45]) ball(0.09, pink, x, cy - 0.08, front - 0.05).scale.set(1, 0.6, 0.45);
        // ---------- accessoire (formes lisses, posé un peu de travers) ----------
        const y = cy + R * sy * (shape === 3 ? 1.2 : 0.97), deco = int(8);
        const acc = new THREE.Group(); acc.position.set(0, y, 0); acc.rotation.z = (rnd() - 0.5) * 0.24; acc.scale.setScalar(1.12); g.add(acc);
        const soft = (c, rough, metal, e) => new THREE.MeshStandardMaterial({ color: c, roughness: rough === undefined ? 0.55 : rough, metalness: metal || 0, emissive: e || 0 });
        const gold = soft(0xffc62e, 0.28, 0.55, 0x5a3a00), main = soft(accent, 0.45, 0.05, accent.clone().multiplyScalar(0.16)), light = soft(accent.clone().lerp(new THREE.Color(0xffffff), 0.55), 0.4, 0, accent.clone().multiplyScalar(0.12)), cream = soft(0xfff6e6, 0.7, 0, 0x2a261c), felt = soft(0x1d1b24, 0.75), green = soft(0x5cc24a, 0.55, 0, 0x0c2a08), leafD = soft(0x3a9a3c, 0.6, 0, 0x08200a);
        const put = (geo, m, x, py, z, par) => add(geo, m, x, py, z, par || acc);
        const orb = (r, m, x, py, z, par) => put(new THREE.SphereGeometry(r, 18, 14), m, x, py, z, par);
        const tube = (rt, rb, h, m, x, py, z, seg, par) => put(new THREE.CylinderGeometry(rt, rb, h, seg || 28), m, x, py, z, par);
        const ring = (r, t, m, py, par) => { const o = put(new THREE.TorusGeometry(r, t, 10, 36), m, 0, py, 0, par); o.rotation.x = Math.PI / 2; return o; };
        const sub = (x, py, z, par) => { const s = new THREE.Group(); s.position.set(x, py, z); (par || acc).add(s); return s; };
        const leaf = (x, py, z, turn, tilt, k, par) => { const p = sub(x, py, z, par); p.rotation.set(0, turn, tilt); orb(0.2 * k, green, 0.18 * k, 0, 0, p).scale.set(1.15, 0.2, 0.62); const rib = tube(0.008, 0.014, 0.36 * k, leafD, 0.18 * k, 0.042 * k, 0, 6, p); rib.rotation.z = -Math.PI / 2; };
        if (deco === 0) {   // bouquet de cristaux facettés
          const glass = [main, light].map(m => { const c = m.clone(); c.flatShading = true; c.roughness = 0.12; c.metalness = 0.25; c.transparent = true; c.opacity = 0.92; return c; });
          for (let n = 0; n < 7; n++) { const a = n * 1.047, d = n ? 0.2 + (n % 2) * 0.09 : 0, h = n ? 0.24 + rnd() * 0.22 : 0.62, w = n ? 0.075 + (n % 2) * 0.015 : 0.14; const p = sub(Math.cos(a) * d, -d * 0.2, Math.sin(a) * d); p.rotation.set(Math.sin(a) * d * 2.2, 0, -Math.cos(a) * d * 2.2);
            const m = glass[n % 2]; tube(w, w * 0.75, h, m, 0, h / 2, 0, 6, p); put(new THREE.ConeGeometry(w, w * 2, 6), m, 0, h + w, 0, p); }
          for (let n = 0; n < 4; n++) { const s = put(new THREE.OctahedronGeometry(0.045), cream, Math.cos(n * 1.7) * 0.52, 0.45 + (n % 3) * 0.2, Math.sin(n * 1.7) * 0.3); s.scale.y = 1.7; }   // éclats
        } else if (deco === 1) {   // couronne de fleurs
          for (let n = 0; n < 7; n++) { const a = n / 7 * 6.283 + 0.45, fx = Math.cos(a) * 0.46, fz = Math.sin(a) * 0.46, f = sub(fx, -0.04, fz), k = n % 2 ? 0.82 : 1.1; f.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
            const petal = [main, light, cream][n % 3];
            for (let p = 0; p < 6; p++) { const b = p / 6 * 6.283, q = sub(Math.cos(b) * 0.085 * k, 0.05, Math.sin(b) * 0.085 * k, f); q.rotation.y = -b; orb(0.085 * k, petal, 0, 0, 0, q).scale.set(1.15, 0.34, 0.72); }
            orb(0.055 * k, gold, 0, 0.08, 0, f).scale.y = 0.7; leaf(fx * 0.98, -0.07, fz * 0.98, -a - 0.45, 0.1, 0.62); }
        } else if (deco === 2) {   // trio de champignons
          for (const [x, z, k, tilt] of [[0, 0, 1, 0], [-0.4, 0.08, 0.58, 0.45], [0.38, -0.06, 0.45, -0.5]]) { const p = sub(x, -Math.abs(x) * 0.22, z); p.rotation.z = tilt; p.scale.setScalar(k);
            tube(0.09, 0.15, 0.38, cream, 0, 0.17, 0, 20, p); tube(0.4, 0.12, 0.07, cream, 0, 0.37, 0, 28, p);
            put(new THREE.SphereGeometry(0.42, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), main, 0, 0.4, 0, p).scale.y = 0.82; ring(0.405, 0.028, main, 0.4, p);
            for (let n = 0; n < 7; n++) { const a = n * 0.9, t = n ? 0.62 + (n % 2) * 0.42 : 0.05, dot = orb(n % 2 ? 0.052 : 0.075, cream, Math.sin(t) * Math.cos(a) * 0.42, 0.4 + Math.cos(t) * 0.344, Math.sin(t) * Math.sin(a) * 0.42, p); dot.scale.y = 0.5; dot.rotation.set(Math.sin(a) * t, 0, -Math.cos(a) * t); } }
        } else if (deco === 3) {   // couronne royale
          const velvet = soft(0x8f1537, 0.9, 0, 0x22030c);
          orb(0.33, velvet, 0, 0.1, 0).scale.y = 0.85;
          const band = put(new THREE.CylinderGeometry(0.41, 0.36, 0.2, 32, 1, true), gold.clone(), 0, 0.08, 0); band.material.side = THREE.DoubleSide;
          ring(0.362, 0.035, gold, -0.02); ring(0.41, 0.03, gold, 0.18);
          for (let n = 0; n < 8; n++) { const a = n / 8 * 6.283 + 1.571, c = Math.cos(a), s = Math.sin(a), h = n % 2 ? 0.2 : 0.32; const tip = put(new THREE.ConeGeometry(0.09, h, 4), gold, c * 0.41, 0.18 + h / 2, s * 0.41); tip.rotation.y = -a; tip.scale.x = 0.45; orb(0.045, n % 2 ? cream : gold, c * 0.41, 0.2 + h, s * 0.41); const gem = put(new THREE.OctahedronGeometry(n % 2 ? 0.05 : 0.075), n % 2 ? light : main, c * 0.4, 0.08, s * 0.4); gem.scale.y = 1.3; gem.rotation.y = -a; }
        } else if (deco === 4) {   // haut-de-forme à ruban
          tube(0.53, 0.53, 0.045, felt, 0, 0, 0); ring(0.53, 0.028, felt, 0);
          tube(0.34, 0.3, 0.5, felt, 0, 0.27, 0); ring(0.325, 0.02, felt, 0.52);
          tube(0.317, 0.31, 0.14, main, 0, 0.11, 0);
          put(new THREE.BoxGeometry(0.15, 0.13, 0.04), gold, 0, 0.11, 0.32); put(new THREE.BoxGeometry(0.07, 0.055, 0.045), main, 0, 0.11, 0.325);
          const f = sub(0.3, 0.2, 0.12); f.rotation.z = -0.4; orb(0.11, light, 0, 0.2, 0, f).scale.set(0.55, 2.4, 0.18); tube(0.008, 0.012, 0.5, cream, 0, 0.17, 0.025, 6, f);   // plume
        } else if (deco === 5) {   // gros nœud à pois
          acc.position.y += 0.06;
          for (const d of [-1, 1]) { const p = sub(d * 0.3, 0.1, 0); p.rotation.z = d * 0.28; orb(0.29, main, 0, 0, 0, p).scale.set(1.15, 0.78, 0.45); orb(0.17, soft(accent.clone().multiplyScalar(0.65), 0.6), -d * 0.07, 0, 0.075, p).scale.set(1.2, 0.55, 0.45);
            for (const [u, v] of [[0.12, 0.1], [0.16, -0.08], [-0.02, 0.14], [-0.02, -0.14]]) orb(0.03, cream, d * u, v, 0.12 - Math.abs(u) * 0.12, p).scale.z = 0.4;
            const t = sub(d * 0.2, -0.04, 0.17); t.rotation.z = d * 0.65; put(new THREE.BoxGeometry(0.13, 0.34, 0.035), main, 0, -0.12, 0, t); }
          orb(0.13, light, 0, 0.1, 0.07).scale.set(0.9, 1.1, 0.95);
        } else if (deco === 6) {   // chapeau de fête rayé
          for (let n = 0; n < 6; n++) tube(0.32 * (1 - (n + 1) / 6) + 0.012, 0.32 * (1 - n / 6) + 0.012, 0.125, n % 2 ? cream : main, 0, 0.0625 + n * 0.125, 0);
          for (let n = 0; n < 16; n++) orb(0.052, n % 2 ? gold : light, Math.cos(n * 0.3927) * 0.34, 0.015, Math.sin(n * 0.3927) * 0.34);
          orb(0.11, gold, 0, 0.8, 0); for (let n = 0; n < 9; n++) orb(0.045, n % 2 ? light : gold, Math.cos(n * 2.4) * 0.11, 0.8 + (n / 8 - 0.5) * 0.18, Math.sin(n * 2.4) * 0.11);
        } else {   // jeune pousse avec sa fleur
          orb(0.17, soft(0x6b4a2b, 0.95), 0, -0.02, 0).scale.y = 0.45;
          tube(0.028, 0.048, 0.26, leafD, 0, 0.13, 0, 10); const s = tube(0.022, 0.028, 0.3, leafD, 0.035, 0.39, 0, 10); s.rotation.z = -0.23;
          leaf(0, 0.24, 0, 0, 0.42, 1.35); leaf(0, 0.3, 0, Math.PI, 0.48, 1.15);
          const f = sub(0.075, 0.57, 0); f.rotation.x = 0.85;
          for (let p = 0; p < 7; p++) { const b = p / 7 * 6.283, q = sub(Math.cos(b) * 0.11, 0, Math.sin(b) * 0.11, f); q.rotation.y = -b; orb(0.1, p % 2 ? light : main, 0, 0, 0, q).scale.set(1.2, 0.3, 0.7); }
          orb(0.075, gold, 0, 0.03, 0, f).scale.y = 0.7;
        }
        g.scale.setScalar(0.7);   // taille du costume (1 = ancienne taille)
        return g;
      };
      const rockMesh = makeRock(mpUid); rockMesh.visible = false; scene.add(rockMesh);
      const disg = { on: false, hidden: false, lx: 0, lz: 0, t: 0 };
      const pickSearch = () => {
        const a = Math.random() * Math.PI * 2, r = 14 + Math.random() * 16, o = { x: P.x + Math.cos(a) * r, z: P.z + Math.sin(a) * r };
        clampLand(o, 1.5); disg.lx = o.x; disg.lz = o.z;
      };
      const revealDisguise = (msg) => { if (!disg.on) return; disg.on = false; disg.hidden = false; if (msg) note("🪨 Costume de caillou repéré !"); if (phOpen && phView === "home") phRender(); };
      const toggleDisguise = () => {
        if (!hasRock() || deadT > 0 || busy || dlg) return;
        if (disg.on) { revealDisguise(false); note("Tu retires le costume"); return; }
        if (drv || swimming || inside) return note("Impossible ici");
        let seen = false;
        for (const k of cops) if (k.on && !k.dead && k.los && Math.hypot(k.x - P.x, k.z - P.z) < 55) { seen = true; break; }
        if (!seen) for (const c of pcars) if (c.on && Math.hypot(c.x - P.x, c.z - P.z) < 30 && clear(c.x, c.z, P.x, P.z)) { seen = true; break; }
        disg.on = true; disg.hidden = !seen; disg.t = 0; P.vx = P.vz = 0; 
        if (disg.hidden) pickSearch();
        for (let i = 0; i < 6; i++) puff(P.x + (Math.random() - 0.5) * 1.6, 0.4 + Math.random() * 0.8, P.z + (Math.random() - 0.5) * 1.6, 1.4, 0.45, 0xcfd2d8);
        note(!seen ? "🪨 Costume de caillou ! La police ne sait plus où tu es" : "🪨 Les policiers t'ont vu : le costume ne te cache pas");
      };
      const disgTick = (dt) => {
        if (disg.on && (drv || inside || deadT > 0)) revealDisguise(false);   // aussi quand on meurt
        rockMesh.visible = disg.on; if (disg.on) { rockMesh.position.set(P.x, 0.15, P.z); rockMesh.rotation.y = P.ry; }
        if (disg.hidden) { disg.t -= dt; if (disg.t <= 0) { disg.t = 5; pickSearch(); } }
      };
      on(window, "keydown", e => { if (typing(e) || e.repeat) return; if (e.code === "KeyR") { e.preventDefault(); toggleDisguise(); } });

      // ---------- boucle ----------
      let fAvg = 16.7, fT = 0, last = performance.now(), W = 0, H = 0, tm = 0;
      const SPEED = 6.5, ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
      const arr = q("s2arr"), qd = q("s2qd"), spd = q("s2spd"), tip = ui.querySelector(".s2tip"); let tipTm = 0; offList.push(() => clearTimeout(tipTm));
      // ---------- panneau admin (owners uniquement) : bouton ⚙ à gauche ou touche P ----------
let admDay = null;   // null = automatique · 0 = jour · 1 = nuit (sur cet appareil)
if (env.getMe() && env.getMe().owner) {
  const el = (tag, css, txt) => { const e = document.createElement(tag); e.style.cssText = css; if (txt) e.textContent = txt; return e; };
  const gear = el("button", "position:absolute;left:8px;top:42%;z-index:60;width:36px;height:36px;margin:0;padding:0;border-radius:50%;border:1.5px solid #ffd23f;background:#0009;color:#fff;font-size:18px;pointer-events:auto", "⚙");
  const pan = el("div", "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:61;display:none;box-sizing:border-box;width:min(336px,94%);max-height:90%;overflow:auto;padding:10px;border:2px solid #ffd23f;border-radius:10px;background:#0a0a10f2;color:#fff;text-align:center;pointer-events:auto");
  const show = v => { pan.style.display = v ? "block" : "none"; if (v) { fireDown = false; if (document.exitPointerLock) document.exitPointerLock(); } };
  const tp = (z, nm) => {
    if (deadT > 0 || drv || flying || inside || cine) return note("Téléportation : à pied et dehors uniquement");
    P.x = z.x; P.z = z.z; P.vx = P.vz = 0; pY = 0; clampIsland(P); note("📍 " + nm);
  };
  const cash = n => { story.money += n; saveStory(); hud(); note("💰 +" + n + " $"); };
  const sections = [
    ["Temps", [["☀️ Jour", () => { admDay = 0; }], ["🌙 Nuit", () => { admDay = 1; }], ["⟲ Auto", () => { admDay = null; }]]],
    ["Joueur", [["❤️ Soin + gilet", () => { if (deadT > 0) return; hp = 100; armor = 100; stam = 1; stamLock = false; hud(); note("❤️ Soigné"); }],
      ["⭐ Police → 0", () => { wanted = 0; heat = 0; bust = 0; lost = 0; calm(false); note("⭐ Recherché : 0"); }],
      ["💰 +1 000 $", () => cash(1000)], ["💰 +10 000 $", () => cash(10000)],
      ["🔫 Armes max", () => { for (let i = 1; i < WP.length; i++) { own[i] = true; ammo[i] = WP[i].am * 3; } saveStory(); hud(); note("🔫 Toutes les armes, munitions au max"); }],
      ["🔧 Réparer", () => { if (!drv) return note("Monte d'abord dans un véhicule"); drv.hp = 100; drv.warn = false; note("🔧 Véhicule réparé"); }]]],
    ["Téléportation", [["🏠 Garage", () => tp(GAR, "Garage")], ["🏥 Hôpital", () => tp(POS.hosp, "Hôpital")], ["🚓 Commissariat", () => tp(POS.pd, "Commissariat")], ["🏦 Banque", () => tp(POS.bk, "Banque")], ["📦 Entrepôt", () => tp(POS.wh, "Entrepôt")]]]
  ];
  const btn = (label, fn) => { const b = el("button", "flex:1 1 30%;width:auto;margin:0;padding:8px 4px;font-size:13px", label); b.type = "button"; b.onclick = () => { b.blur(); fn(); }; return b; };
  pan.append(el("b", "color:#ffd23f", "🛠️ Admin"));
  for (const [title, list] of sections) {
    const row = el("div", "display:flex;flex-wrap:wrap;gap:6px");
    list.forEach(([l, fn]) => row.append(btn(l, fn)));
    pan.append(el("div", "margin:8px 0 4px;font-size:12px;opacity:.7", title), row);
  }
  // revoir les cinématiques
  let chain = [];
  const movies = [["S2 · Limousine", sceneLimo], ["S2 · Entrepôt", sceneWarehouse], ["S2 · Appel", sceneCall], ["S2 · SMS", sceneSms], ["S2 · Convoi", sceneConvoy], ["S2 · Fourgon", sceneRam], ["S2 · Hôpital", sceneHosp], ["S2 · Parc", scenePark], ["S2 · Final", sceneFinale]];
  CH.forEach((c, i) => { movies.push(["S2 · Intro " + (i + 1), c.intro]); if (c.outro) movies.push(["S2 · Fin " + (i + 1), () => hubCine(null, c.outro, () => { })]); });
  Object.keys(OPEN).forEach((st, i) => movies.push(["S1 · Chapitre " + (i + 2), () => s1open(+st)]));
  movies.push(["S1 · Final", s1finale]);
  const watch = run => {
    if (cine || deadT > 0) { chain = []; return note("Cinématiques : attends la fin de la scène ou ton retour"); }
    show(false);
    // le menu met le joueur en condition tout seul, puis lui rend sa voiture, son hélico, sa mission et ses étoiles
    const wasFly = flying, hy = heli.y;
    if (flying) heliStop();
    // bâtiment : on sort (une alarme en cours se déclenche normalement et reprend après la scène)
    if (inside) leaveNow(inside, false);
    const police = [wanted, heat, lost, bust];
    wanted = 0; heat = 0; bust = 0; lost = 0; calm(false); airClear();   // avant de descendre : une voiture de police volée n'est pas effacée
    const car = drv; if (drv) exitCar();
    const lead = Object.assign({}, L), leadVis = !!(L.g && L.g.visible), vv = vc.g.visible, vlv = vl.visible;
    const x = P.x, z = P.z, ry = P.ry, sh = stepH, kv = kc.g.visible, kr = kc.g.rotation.y;
    // puis l'emmène là où la scène se joue (les intros et fins chez Kessler le placent déjà)
    const spot = new Map([[sceneLimo, [-28, 55]], [sceneWarehouse, [24, -31]], [sceneCall, [0, -14]], [sceneSms, [GPH.x, GPH.z]], [sceneConvoy, [-3, 4]], [sceneHosp, [POS.hosp.x, POS.hosp.z]], [scenePark, [44, 16]]]).get(run);
    if (spot) { P.x = spot[0]; P.z = spot[1]; }
    // ces deux scènes se jouent autour d'un véhicule poursuivi : on le met en place
    if (run === sceneRam) { leadSet("van", 0x6b7480, [1.1, 1.22, 1.18], ROUTE3, 13); L.s = L.len * 0.4; }
    if (run === sceneFinale) { leadSet("brandt", 0x1f2a44, null, genRoute([[28, 10], [28, 0]], [28, 28], 6), 17); L.s = L.len; }
    if (run === sceneRam || run === sceneFinale) { const r = routePos(L.route, L.s); L.x = r.x; L.z = r.z; L.h = r.h; L.g.position.set(L.x, 0, L.z); L.g.rotation.y = L.h; P.x = L.x + 3; P.z = L.z + 3; }
    stepH = 0; P.vx = P.vz = 0;
    replay = () => {   // on remet tout comme avant
      actAll(); leadHide(); DCARS.forEach(d => d && (d.visible = false));
      P.x = x; P.z = z; P.ry = ry; stepH = sh; kc.g.visible = kv; kc.g.rotation.y = kr;
      vc.g.visible = vv; vl.visible = vlv;
      Object.assign(L, lead); if (L.g) { L.g.visible = leadVis; L.g.position.set(L.x, 0, L.z); L.g.rotation.y = L.h; }   // la voiture suivie en mission
      [wanted, heat, lost, bust] = police;
      if (car && !car.dead && !car.sink) { drv = car; P.x = car.x; P.z = car.z; player.visible = !!car.boat; }
      if (wasFly && heli.g.visible) { heli.y = hy; heli.g.position.y = hy; flying = true; }
      const next = chain.shift(); if (next) setTimeout(() => watch(next), 150);
    };
    try { run(); } catch (e) { chain = []; console.error("[STA II] revoir une cinématique :", e); note("Cinématique indisponible"); }
    if (replay) { const back = replay; replay = null; back(); }   // la scène n'a pas démarré : on remet quand même tout en place
  };
  const movieRow = el("div", "display:flex;flex-wrap:wrap;gap:6px");
  movieRow.append(btn("▶ Tout voir", () => { chain = movies.slice(1).map(m => m[1]); watch(movies[0][1]); }), btn("⏹ Arrêter", () => { chain = []; show(false); cineSkip(); }));
  movies.forEach(([l, run]) => movieRow.append(btn(l, () => { chain = []; watch(run); })));
  pan.append(el("div", "margin:8px 0 4px;font-size:12px;opacity:.7", "Cinématiques"), movieRow);
  const close = btn("Fermer", () => show(false)); close.style.cssText += ";width:100%;margin-top:10px"; pan.append(close);
  gear.type = "button"; gear.onclick = () => { gear.blur(); show(pan.style.display === "none"); };
  for (const e of [gear, pan]) for (const ev of ["pointerdown", "pointerup", "touchstart", "mousedown"]) e.addEventListener(ev, x => x.stopPropagation());
  on(window, "keydown", e => { if (!typing(e) && !e.repeat && e.code === "KeyP") show(pan.style.display === "none"); });
  box.append(gear, pan); offList.push(() => { gear.remove(); pan.remove(); });
}
// ---------- cycle jour / nuit (10 min) : calé sur l'horloge, donc identique pour tous les joueurs ----------
      const skyDome = sky.children.find(o => o.isMesh), sunSp = sky.children.find(o => o.isSprite);
      const tintN = (col, day, night, k) => col.setHex(day).lerp(nightCol.setHex(night), k), nightCol = new THREE.Color();
      const dayNight = () => {
        // dans un intérieur on garde la lumière du jour
        const k = inside ? 0 : admDay !== null ? admDay : clamp01(0.5 - 1.1 * Math.cos((Date.now() % 600000) / 600000 * Math.PI * 2));
        hemi.intensity = 0.8 - 0.45 * k; fill.intensity = 0.28 - 0.08 * k; sun.intensity = 1.2 - 0.95 * k;
        tintN(sun.color, 0xffe8c4, 0x8fa8ff, k); tintN(scene.fog.color, 0xd9e4ee, 0x141c33, k);
        tintN(skyDome.material.color, 0xffffff, 0x1c2755, k); tintN(sunSp.material.color, 0xffffff, 0x9fb4ff, k);
        const cl = cloudG.children[0]; if (cl) tintN(cl.children[0].material.color, 0xfff8ee, 0x2a3352, k);
        sunSp.scale.setScalar(90 - 60 * k); if (haloM) haloM.opacity = 0.9 * k;
      };
      const clamp01 = v => Math.max(0, Math.min(1, v));

      function frame(now) {
        if (stop) return;
        raf = requestAnimationFrame(frame);
        if (!modelsReady) return;
        if (window.MoDaPerfFrame && !window.MoDaPerfFrame("sta2", now)) return;
        const dt = Math.min(0.1, (now - last) / 1000); last = now; tm += dt;
        // résolution adaptative : si ça rame, on baisse la netteté par paliers
        fAvg += (dt * 1000 - fAvg) * 0.05;
        if ((fT += dt) > 3) { fT = 0; const pr = renderer.getPixelRatio(); if (fAvg > 24 && pr > 0.8) renderer.setPixelRatio(Math.max(0.8, pr - 0.2)); }
        waterTex.offset.set(tm * 0.004, tm * 0.0025); waterTex2.offset.set(-tm * 0.006, tm * 0.004); cloudG.rotation.y = tm * 0.004;
        foamMat.opacity = 0.22 + 0.12 * Math.sin(tm * 1.4); foam.scale.setScalar(1 + 0.006 * Math.sin(tm * 1.4));
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (w && h && (w !== W || h !== H)) { W = w; H = h; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }

        let jx = joy.x + ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0);
        let jy = joy.y + ((keys.KeyW || keys.ArrowUp) ? 1 : 0) - ((keys.KeyS || keys.ArrowDown) ? 1 : 0);
        const m = Math.hypot(jx, jy); if (m > 1) { jx /= m; jy /= m; }
        if (danceT > 0 && m >= 0.12) { danceT = 0; idleT = 0; }
        if (m < 0.12 || dlg || busy || deadT > 0 || disg.on) { jx = jy = 0; }
        sinkTick(dt); boatIdle();
        if (flying && (deadT > 0 || inside)) heliStop();
        if (flying) heliTick(jx, jy, dt);
        heliIdle(dt); if (para && (drv || flying || inside || deadT > 0)) { para = false; jumpH = jumpV = 0; }
        chute.visible = para; if (para) chute.position.set(P.x, stepH + jumpH, P.z);
        if (drv) {
          if (drv.boat) driveBoat(drv, jx, jy, dt);
          else if (drv.fl) { floatCar(drv, jx, jy, dt); if (!inSea(drv.x, drv.z, 0.5)) endFloat(drv); }   // à flot : on peut encore regagner la rive
          else if (!drv.sink) { driveCar(drv, jx, jy, dt); if (inSea(drv.x, drv.z, 0.5)) startFloat(drv); } else drv.steer *= Math.max(0, 1 - dt * 3);
          syncCar(drv, dt);
          P.x = drv.x; P.z = drv.z; P.vx = P.vz = 0;
          if (lookId < 0 && drv.v > 1.5) yaw += ang(yaw, drv.h + Math.PI) * Math.min(1, dt * 2.2 * Math.min(1, drv.v / 10));   // la caméra se replace derrière
          const kmh = Math.round(Math.abs(drv.v) * 3.6) + " km/h\n" + (drv.boat ? "🌊 " : "🔧 ") + Math.max(0, Math.round(drv.hp == null ? 100 : drv.hp)) + " %"; setT(spd, kmh);
        }
        const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
        if (!drv && !flying) {
        swimming = !inside && jumpH < 0.3 && inSea(P.x, P.z, 0.5);
        const idleAllowed = !drv && !inside && !dlg && !busy && deadT <= 0 && !swimming && danceT <= 0;
        if (idleAllowed && m < 0.12 && Math.hypot(P.vx, P.vz) < 0.25) { idleT += dt; if (idleT >= 15) startDance(); }
        else idleT = 0;
        const spr = !swimming && (keys.ShiftLeft || keys.ShiftRight || (coarse && joy.x * joy.x + joy.y * joy.y > 0.9)) && m > 0.3 && !stamLock && deadT <= 0 && !disg.on;
        if (spr) { stam = Math.max(0, stam - dt * 0.22); if (stam <= 0) stamLock = true; } else { stam = Math.min(1, stam + dt * 0.18); if (stamLock && stam > 0.3) stamLock = false; }
        const SP = swimming ? SPEED * 0.45 : !para && jumpH > 0 && stepH + jumpH > 3 ? SPEED * 1.8 : SPEED * (spr ? 1.55 : 1), tx = (fx * jy + rx * jx) * SP, tz = (fz * jy + rz * jx) * SP, k = Math.min(1, dt * 12);
        landT = Math.max(0, landT - dt / 0.3); jumpBuf = Math.max(0, jumpBuf - dt);
        if (!swimming && (jumpH > 0 || jumpV > 0)) {
          if (para) jumpV = Math.max(jumpV, -9);
          const vHit = jumpV; jumpT += dt;
          jumpV -= (jumpV > 0 ? (jumpHeld ? 16 : 30) : 27) * dt;       // tenir la touche = saut plus haut ; chute plus vive que la montée
          jumpH = Math.max(0, jumpH + jumpV * dt);
          if (jumpH > 0 && jumpH < 0.6 && inSea(P.x, P.z, 0.5)) jumpH = 0;
          if (jumpH === 0 && para) { para = false; jumpV = -3; }
          if (jumpH === 0) {
            jumpV = 0;
            const imp = Math.min(1, Math.max(0, -vHit - 2) / 9);       // plus on tombe de haut, plus l'atterrissage est marqué
            landT = (0.35 + 0.65 * imp) * (1 - 0.35 * Math.min(1, Math.hypot(P.vx, P.vz) / (SPEED * 1.3))); camBump = Math.max(camBump, 0.03 + 0.12 * imp);
            try { for (let i = 0; i < 2 + Math.round(imp * 3); i++) puff(P.x + (Math.random() - 0.5) * 0.7, 0.12 + stepH, P.z + (Math.random() - 0.5) * 0.7, 0.8, 0.35, 0xcfc8b8); } catch { }
            if (jumpBuf > 0) startJump();                              // appui juste avant l'arrivée : on rebondit tout de suite
          }
        }
        camBump = Math.max(0, camBump - dt * 1.8); stepDt = Math.min(0.05, dt);
        if (yardBags.length) {   // planques du chantier : on les prend en montant dessus
          if (yardMask === null) { try { yardMask = +localStorage.getItem(SKEY + ".yard") || 0; } catch { yardMask = 0; } for (const b of yardBags) if (yardMask & (1 << b.id)) { b.found = true; b.g.visible = false; } }
          for (const b of yardBags) {
            if (b.found) continue;
            b.g.rotation.y += dt * 1.6; b.g.position.y = 0.15 + b.lvl + 0.3 + Math.sin(tm * 3 + b.id) * 0.05;
            if (!climb && Math.abs(stepH - b.lvl) < 0.6 && Math.hypot(P.x - b.x, P.z - b.z) < 1.1) {
              b.found = true; b.g.visible = false; yardMask |= 1 << b.id; try { localStorage.setItem(SKEY + ".yard", String(yardMask)); } catch { }
              syncExtras();
              story.money += b.amt; hud(); saveStory(); note("💰 Planque trouvée : +" + b.amt + " $");
            }
          }
        }
        if (climb) {
          climb.t = Math.min(1, climb.t + dt / climb.duration);
          const t = climb.t, cl = v => Math.max(0, Math.min(1, v)), ease = v => { v = cl(v); return v * v * (3 - 2 * v); };
          P.ry += ang(P.ry, Math.atan2(climb.nx, climb.nz)) * Math.min(1, dt * 16);   // le perso fait face au mur
          {
            const tr = climbTrack(climb, t); P.x = tr.x; P.z = tr.z; stepH = tr.y; climb.y = stepH;
            if (!climb.vault && climbFx < 1 && t >= 0.2) { climbFx = 1; camBump = Math.max(camBump, 0.05); try { puff(climb.fx, climb.ty, climb.fz, 0.7, 0.35, 0xcfc8b8); } catch { } }
          }
          P.vx = P.vz = 0;
          if (climb.t >= 1) {
            stepH = climb.ty; P.x = climb.tx; P.z = climb.tz;
            const keep = climb.vault ? Math.min(4.2, climb.spd * 0.85) : 1.6;       // on garde de l'élan : on peut enchaîner les obstacles
            P.vx = climb.nx * keep; P.vz = climb.nz * keep;
            camBump = Math.max(camBump, climb.vault ? 0.07 : 0.16); landT = climb.vault ? 0 : 0.12;
            try { for (let i = 0; i < 3; i++) puff(P.x + (Math.random() - 0.5) * 0.8, climb.ty, P.z + (Math.random() - 0.5) * 0.8, 0.9, 0.4, 0xcfc8b8); } catch { }
            climb = null;
          }
        } else {
          const ka = jumpH > 0.02 ? Math.min(1, dt * 4) : k;       // en l'air on garde son élan (peu de contrôle)
          P.vx += (tx - P.vx) * ka; P.vz += (tz - P.vz) * ka;
          P.x += P.vx * dt; P.z += P.vz * dt;
        }
        clampSea();
        resolve();
        clampSea();
        const sp = climb ? 0 : Math.hypot(P.vx, P.vz);
        if (aimT > 0) P.ry += ang(P.ry, Math.atan2(fx, fz)) * Math.min(1, dt * 14); else if (sp > 0.3) P.ry += ang(P.ry, Math.atan2(P.vx, P.vz)) * Math.min(1, dt * 12);
        P.ph += sp * dt * 1.6;
        const sw = Math.sin(P.ph) * Math.min(1, sp / SPEED) * 0.9;
        pl.legL.rotation.x = sw; pl.legR.rotation.x = -sw; pl.armL.rotation.x = -sw; pl.armR.rotation.x = sw;
        if (GLB.mixer) {
          const f = Math.min(1, sp / SPEED), tg = { idle: sp < 0.3 ? 1 : 0, walk: sp >= 0.3 && f < 0.72 ? 1 : 0, run: f >= 0.72 ? 1 : 0 }, kk = Math.min(1, dt * 9);
          const actor = GLB.actor;
          if (actor && actor.ualActs && actor.ualActs.Idle_Loop) {
            for (const n in GLB.acts) GLB.acts[n].setEffectiveWeight(0);
            const ualTarget = { Idle_Loop: tg.idle, Walk_Loop: tg.walk, Sprint_Loop: tg.run };
            if (climb) { ualTarget.Idle_Loop = 1; ualTarget.Walk_Loop = 0; ualTarget.Sprint_Loop = 0; }
            if (sp > 0.5) swimMoving = true; else if (sp < 0.15) swimMoving = false;
            if (swimming) { for (const n in ualTarget) ualTarget[n] = 0; ualTarget[swimMoving ? "Swim_Fwd_Loop" : "Swim_Idle_Loop"] = 1; }
            else if (danceT > 0) { for (const n in ualTarget) ualTarget[n] = 0; ualTarget.Dance_Loop = 1; }
            else if (jumpH > 0.02) { for (const n in ualTarget) ualTarget[n] = 0; ualTarget[jumpT < 0.16 ? "Jump_Start" : "Jump_Loop"] = 1; }
            else if (landT > 0.02) { for (const n in ualTarget) ualTarget[n] = 0; ualTarget.Jump_Land = 1; }
            blendUal(actor, ualTarget, dt);
            if (actor.ualActs.Walk_Loop) actor.ualActs.Walk_Loop.timeScale = Math.max(0.65, Math.min(1.5, sp / 3.2));
            if (actor.ualActs.Sprint_Loop) actor.ualActs.Sprint_Loop.timeScale = Math.max(0.7, Math.min(1.6, sp / 6.5));
            for (const name of ["Jump_Start","Jump_Land"]) if (actor.ualActs[name]) { actor.ualActs[name].setLoop(THREE.LoopOnce, 1); actor.ualActs[name].clampWhenFinished = true; }
          } else {
            for (const n in GLB.w) { GLB.w[n] += (tg[n] - GLB.w[n]) * kk; if (GLB.acts[n]) GLB.acts[n].setEffectiveWeight(GLB.w[n]); }
            if (GLB.acts.walk) GLB.acts.walk.timeScale = Math.max(0.5, sp / 3.2);
            if (GLB.acts.run) GLB.acts.run.timeScale = Math.max(0.6, sp / 6.5);
          }
          amb.restore();
          restoreActPose(GLB.actor);
          restoreClimbPose(GLB.actor);
          GLB.mixer.update(dt);
          if (swimming && GLB.actor && GLB.actor.climbBones) {   // où est le torse dans l'anim de nage ? on cale le corps sur l'eau
            // Les clips retargetés n'ont que des rotations : le bassin reste à hauteur de hanche et le corps pivote autour.
            // On mesure donc le niveau réel du torse (tête + buste + bassin), pas seulement la tête, et on prend la valeur
            // tout de suite à l'entrée dans l'eau (avant : départ à 1,6 m + lissage lent, le corps restait sous la surface).
            const B = GLB.actor.climbBones;
            GLB.actor.g.updateMatrixWorld(true);
            const gy = GLB.actor.g.getWorldPosition(new THREE.Vector3()).y, rl = {};
            for (const nm of ["head", "chest", "hips"]) { const bn = B[nm]; if (bn) { const r = bn.getWorldPosition(new THREE.Vector3()).y - gy; if (isFinite(r)) rl[nm] = r; } }
            const ks = Object.keys(rl);
            if (ks.length) {
              const mean = ks.reduce((t, n) => t + rl[n], 0) / ks.length;
              // à plat ventre (crawl) la tête est au niveau des hanches ; en surplace (UAL Swim_Idle) le corps est debout, tête bien plus haut
              const u = rl.head !== undefined && rl.hips !== undefined ? Math.max(0, Math.min(1, (rl.head - rl.hips - 0.25) / 0.25)) : 0;
              const anchor = Math.max(0.05, Math.min(2.2, mean + (rl.head !== undefined ? (rl.head - mean) * u : 0)));
              const tgt = -0.48 + 0.1 * u;   // crawl : dos juste au-dessus de l'eau ; surplace : tête et épaules hors de l'eau
              const kk = swimSnap ? 1 : Math.min(1, dt * 8);
              swimHead += (anchor - swimHead) * kk; swimTgt += (tgt - swimTgt) * kk; swimSnap = false;
            }
          }
          if (!swimming) swimSnap = true;
          if (climb && GLB.actor) { player.position.set(P.x, 0.15 + pY + stepH, P.z); player.rotation.y = P.ry; poseModelClimb(GLB.actor, climb, RAD); }
          else if (GLB.actor && !drv && !(GLB.actor.ualActs && GLB.actor.ualActs.Jump_Loop)) poseModelJump(GLB.actor, dt, { air: jumpH > 0.02, vy: jumpV, jt: jumpT, land: landT, sf: Math.min(1, Math.hypot(P.vx, P.vz) / (SPEED * 1.3)) });
          pl.armL.rotation.x = 0;
          if (GLB.actor) {
            GLB.actor.aimTarget = !swimming && cur > 0 && (fireDown || aimT > 0) ? 1 : 0;
            GLB.actor.aimSupport = cur >= 2 && GLB.actor.aimTarget ? 1 : 0;
            poseModelAim(GLB.actor, GLB.actor.aimTarget, GLB.actor.aimSupport, dt);
            if (!drv && !climb && !swimming) poseModelAct(GLB.actor, dt);
          }
        }
        if (!climb && !GLB.mixer && (jumpH > 0.02 || landT > 0.02)) { const air = jumpH > 0.02 ? (jumpV > 0 ? -2.3 : -1.2) : -0.6; pl.armL.rotation.x = pl.armR.rotation.x = air; pl.legL.rotation.x = jumpV > 0 ? -0.6 : 0.3; pl.legR.rotation.x = jumpV > 0 ? -0.9 : -0.2; }
        if (climb && !GLB.mixer) {   // sans modèle 3D : bras levés puis tirés, jambes qui pédalent
          const q = climb.t, up = climb.vault ? -1 : -2.6 * Math.max(0, 1 - Math.max(0, q - 0.6) / 0.3), pd = Math.sin(q * 16) * 0.7;
          pl.armL.rotation.x = pl.armR.rotation.x = up; pl.legL.rotation.x = pd; pl.legR.rotation.x = -pd;
        }
        if (story.step === 2) { pl.armL.rotation.x = pl.armR.rotation.x = -1.1; }   // il porte le colis à deux mains
        if (cur > 0) { const a = fireDown || aimT > 0; pl.armR.rotation.x = a ? -1.5 : -0.35; if (a && cur >= 2) pl.armL.rotation.x = -1.2; }
        { const tY = swimming ? (GLB.actor && GLB.actor.climbBones ? Math.max(-3.2, Math.min(-0.3, swimTgt - 0.15 - swimHead)) : -1.25) : 0, mx = pY < tY ? 9 : 4; pY += Math.max(-mx * dt, Math.min(mx * dt, tY - pY)); }
        if (danceT > 0) danceT = Math.max(0, danceT - dt);
        player.position.set(P.x, 0.15 + pY + stepH + jumpH - landT * 0.14 + (danceT > 0 ? Math.abs(Math.sin(tm * 7)) * 0.16 : swimming ? Math.sin(tm * 3) * 0.05 : Math.abs(Math.sin(P.ph)) * 0.06 * Math.min(1, sp / SPEED)), P.z);
        player.rotation.y = P.ry + (danceT > 0 ? Math.sin(tm * 5) * 0.48 : 0);
        player.rotation.z = danceT > 0 ? Math.sin(tm * 10) * 0.09 : 0;
        player.rotation.x = 0;
        }
        {   // l'air : sous l'eau (voiture qui coule, ou plongé profond) on a ~10 s
          const uw = (drv && drv.sink > 1.2) || (!drv && pY < -3);
          if (uw && deadT <= 0) { air -= dt; if (air <= 0) { air = 0; die("drown"); } } else if (deadT <= 0) air = Math.min(10, air + dt * 5);
          if (uw && deadT <= 0) { airEl.style.display = "block"; airEl.textContent = "🫧 Air : " + Math.ceil(air) + " s" + (drv ? " — SORS DE LA VOITURE (E) !" : ""); } else airEl.style.display = "none";
        }
        fight(dt); seatDriver(dt); mpTick(dt);
        if (!inside) amb.update(dt, { animSwim: !!(GLB.actor && GLB.actor.ualActs && GLB.actor.ualActs.Swim_Fwd_Loop && GLB.actor.ualActs.Swim_Idle_Loop), player, pl, dead: deadT > 0, guns: myGuns.concat(playerColt), showGun: () => selW(cur), P, drv, swimming, cars, pcars, peds, wanted, shooting: alarmT > 0 });
        updateCharacterModels(dt);
        for (const c of cars) if (c !== drv && c.m.g.position.x !== c.x) syncCar(c, dt);

        // Marco se tourne vers le joueur quand il est proche, et respire doucement
        const mdx = P.x - MARCO.x, mdz = P.z - MARCO.z;
        if (Math.hypot(mdx, mdz) < 10) mc.g.rotation.y += ang(mc.g.rotation.y, Math.atan2(mdx, mdz)) * Math.min(1, dt * 6);
        mc.g.position.y = 0.15 + Math.sin(tm * 2) * 0.015;
        if (vc.g.visible) { const vdx = P.x - VINCE.x, vdz = P.z - VINCE.z; if (Math.hypot(vdx, vdz) < 10) vc.g.rotation.y += ang(vc.g.rotation.y, Math.atan2(vdx, vdz)) * Math.min(1, dt * 6); vc.g.position.y = 0.15 + Math.sin(tm * 2 + 1) * 0.015; }

        // objectif : marqueur, flèche, distance, bouton d'interaction
        const tg = tgt();
        mk.visible = !!tg;
        if (tg) {
          mk.position.set(tg.x, 0.15, tg.z); ring.scale.setScalar(1 + 0.12 * Math.sin(tm * 4)); beamM.opacity = 0.2 + 0.07 * Math.sin(tm * 3);
          const ddx = tg.x - P.x, ddz = tg.z - P.z, rel = Math.atan2(ddx, ddz) - Math.atan2(fx, fz);
          arr.style.transform = "rotate(" + (-rel * 180 / Math.PI).toFixed(1) + "deg)"; arr.style.display = "";
          if (qd.className !== "dist") qd.className = "dist"; setT(qd, Math.round(Math.hypot(ddx, ddz)) + " m" + (job ? " · " + Math.max(0, Math.ceil(job.t)) + " s" : side && side.q.time ? " · " + Math.max(0, Math.ceil(side.t)) + " s" : ""));
        } else arr.style.display = "none";
        let cand = null, cd = 3.4; const sg = storyTgt();
        if (drv) cand = "exit";
        else for (let i = 0; i < cars.length; i++) { const dd = Math.hypot(P.x - cars[i].x, P.z - cars[i].z) - (cars[i].m.ship ? 2 : 0.6); if (dd < cd && !cars[i].sink && !cars[i].fl && !cars[i].dead) { cand = "car"; cd = dd; nearCar = i; } }
          if (!drv && !inside && (flying || (!para && heli.g.visible && Math.abs(heli.y - stepH - jumpH) < 3 && Math.hypot(P.x - heli.x, P.z - heli.z) < 6.5))) { cand = "heli"; cd = 0; }
        spd.style.display = drv || flying ? "block" : "none";
{ const j = document.getElementById("s2jump"); if (j) j.style.display = drv || flying ? "none" : ""; }   // pas de saut en voiture
                liftB.forEach(b => { b.style.display = coarse && flying ? "block" : "none"; });
          if (coarse) { const a = drv || flying ? "none" : "block", b = drv ? "block" : "none"; if (fireB.style.display !== a) { fireB.style.display = a; } if (hbB.style.display !== b) { hbB.style.display = b; if (!drv) { keys.Space = false; hbB.classList.remove("on"); } } }
        { const tt = drv ? "ZQSD / flèches : conduire · Espace : frein à main · E : sortir" : "ZQSD / flèches : bouger · glisse : caméra · E : interagir · Espace : tirer · Maj : courir";
          if (tip.textContent !== tt) { tip.textContent = tt; tip.style.opacity = 1; clearTimeout(tipTm); tipTm = setTimeout(() => { tip.style.opacity = 0; }, 8000); } }
        if (!drv) { const dd = Math.hypot(P.x - MARCO.x, P.z - MARCO.z); if (dd < cd) { cand = "marco"; cd = dd; } }
        if (!drv && story.step >= 5) { const dd = Math.hypot(P.x - VINCE.x, P.z - VINCE.z); if (dd < cd) { cand = "vince"; cd = dd; } }
        if (!drv && !cine && arcRT.hub && arcRT.hub()) { const dd = Math.hypot(P.x - KES.x, P.z - KES.z); if (dd < cd) { cand = "kessler"; cd = dd; } }
        if (!drv && sg && story.step === 7) { const dd = Math.hypot(P.x - sg.x, P.z - sg.z); if (dd < cd) { cand = "bk"; cd = dd; } }
        if (!drv && sg && (story.step === 1 || story.step === 35)) { const dd = Math.hypot(P.x - sg.x, P.z - sg.z); if (dd < cd) { cand = "wh"; cd = dd; } }
        if (!drv && sg && (story.step === 2 || story.step === 39)) { const dd = Math.hypot(P.x - sg.x, P.z - sg.z); if (dd < cd) { cand = "tw"; cd = dd; } }
        if (!drv && sg && story.step === 15) { const dd = Math.hypot(P.x - sg.x, P.z - sg.z); if (dd < cd) { cand = "hosp"; cd = dd; } }
        if (!drv && sg && story.step === 19) { const dd = Math.hypot(P.x - sg.x, P.z - sg.z); if (dd < cd) { cand = "pd"; cd = dd; } }
        if (!drv) { const dd = Math.hypot(P.x - SHOP.gun.x, P.z - SHOP.gun.z); if (dd < Math.min(cd, 3.2)) { cand = "gun"; cd = dd; } }
        if (!drv && !job && !side && !sg) { const dd = Math.hypot(P.x - POS.wh.x, P.z - POS.wh.z); if (dd < Math.min(cd, 3.4)) { cand = "job"; cd = dd; } }
        if (!drv) { const dd = Math.hypot(P.x - SHOP.food.x, P.z - SHOP.food.z); if (dd < Math.min(cd, 3.2)) { cand = "food"; cd = dd; } }
        if (!drv) for (const [k, p] of [["home", HOME], ["garage", GAR]]) { const dd = Math.hypot(P.x - p.x, P.z - p.z); if (dd < Math.min(cd, 2.6)) { cand = k; cd = dd; } }
        if (!drv && !side) for (const d of SQ) if (d.c.g.visible && Math.hypot(P.x - d.at.x, P.z - d.at.z) < Math.min(cd, d.r || 3)) { cand = "q_" + d.id; cd = Math.hypot(P.x - d.at.x, P.z - d.at.z); }
        if (inside) { cand = null; if (!inside.taken && Math.hypot(P.x - inside.tpos.x, P.z - inside.tpos.z) < 2.6) cand = "take"; else if (Math.hypot(P.x - inside.exitPos.x, P.z - inside.exitPos.z) < 2.4) cand = "leave"; else if (inside.talk && Math.hypot(P.x - inside.talk.x, P.z - inside.talk.z) < inside.talk.r) cand = "italk"; else cand = "leave"; }
        const nk = cand === "car" ? "car" + nearCar + (cars[nearCar].civ ? "c" : "") : cand === "heli" ? "heli" + flying + (heli.y > 4) : cand;
        if (flying) cand = "heli";
        if (cand !== near || nk !== nearKey) {
          near = cand; nearKey = nk;
          if (near) { setT(actB, (coarse ? "" : "E · ") + ((near === "marco" || near === "vince" || near === "kessler" || near === "italk" || near.startsWith("q_")) ? "Parler" : near === "car" ? (cars[nearCar].civ ? "Sortir le conducteur" : cars[nearCar].boat ? (cars[nearCar].m.ship ? "Piloter le bateau" : "Piloter le jet-ski") : "Conduire") : near === "home" ? (homeOwned ? "Entrer chez toi" : sqDone.includes("hugo") ? "Acheter l'appartement · 15 000 $" : "Appartement fermé") : near === "garage" ? "Ouvrir le garage" : near === "heli" ? (flying ? (heli.y > 4 ? "Sauter en parachute" : "Sortir de l'hélico") : "Piloter l'hélico") : near === "exit" ? "Sortir" : near === "wh" ? "Entrer dans l'entrepôt" : near === "bk" ? "Entrer dans la banque" : near === "hosp" ? "Entrer à l'hôpital" : near === "pd" ? "Entrer au commissariat" : near === "gun" ? "Entrer à l'Ammu-Nation" : near === "job" ? "Livraison express" : near === "food" ? "Entrer au fast-food" : near === "take" ? inside.verb : near === "leave" ? "Sortir" : "Entrer dans la Tour Mercier")); actB.style.display = "block"; } else actB.style.display = "none";
        }

        // caméra à la 3e personne : par-dessus l'épaule ; l'épaule est rabattue si un mur gêne, la distance se raccourcit
        // instantanément contre un obstacle (jamais de traversée) et se rallonge en douceur
        const aim = (aimHeld || aimTog) && cur > 0 && !drv && !swimming && deadT <= 0 && !dlg && !(arcRT.cam && arcRT.cam());
        if (aim) {
          aimT = Math.max(aimT, 0.15);
          if (!aim0) lock = findLock();
          if (lock && (!lock.on || lock.dead || Math.hypot(lock.x - P.x, lock.z - P.z) > 50)) lock = null;
          if (lock) {
            const ax = P.x + rx * 0.8, az = P.z + rz * 0.8, k = Math.min(1, dt * 12);
            yaw += ang(yaw, Math.atan2(ax - lock.x, az - lock.z)) * k;
            pitch += (Math.atan2(1.6 + stepH - 1.15, Math.hypot(lock.x - ax, lock.z - az)) - pitch) * k;
          }
        } else lock = null;
        aim0 = aim;
        { const up = kick * Math.min(1, dt * 18); pitch = Math.max(-0.2, pitch - up); kick -= up; }
        if (!(arcRT.cam && arcRT.cam())) { const fov = aim ? 46 : 62; if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 12); cam.updateProjectionMatrix(); } }
        const falling = !drv && !flying && !para && P.bigFall && jumpH > 0;
        const camYaw = yaw + (P.swing || 0);   // décalage de caméra seulement : les commandes ne changent pas
        const cp = Math.cos(pitch), dx = Math.sin(camYaw) * cp, dy = Math.sin(pitch), dz = Math.cos(camYaw) * cp;
        const camOff = drv ? -((drv.sink || 0) + (drv.fy || 0)) : (para || falling ? jumpH : 0) + stepH + (pY > -1.25 ? pY * 0.3 : -0.375 + (pY + 1.25)), dep = Math.min(0, camOff + (drv ? 0 : 0.375));
        const solid = (qx, qy, qz, m) => {
          if (qy < 0.3 + dep) return true;
          for (const b of boxes) if (qy < b.h + 0.3 && qx > b.x0 - m && qx < b.x1 + m && qz > b.z0 - m && qz < b.z1 + m) return true;
          return false;
        };
        let sh = drv ? 0 : aim ? 0.8 : 0.55;
        while (sh > 0.05 && solid(P.x + rx * sh, 1.55, P.z + rz * sh, 0.2)) sh -= 0.1;
        if (sh < 0.05) sh = 0;
        const ox = P.x + rx * sh, oy = (drv ? (drv.m.ship ? 2.8 : 2.1) : 1.6) + camOff, oz = P.z + rz * sh, DD = drv ? (drv.m.ship ? 11 : 7.5) : aim ? 2.5 : DIST;
        let want = DD;
        for (let t = 0.3; t <= DD; t += 0.2) {
          if (solid(ox + dx * t, oy + dy * t, oz + dz * t, 0.3)) { want = Math.max(0.5, t - 0.35); break; }
        }
        // en chute, si le mur de l'immeuble bloque la vue, la caméra passe côté vide, face au perso
        if (falling && want < 2.5) P.swingOn = true; else if (!falling) P.swingOn = false;
        P.swing = (P.swing || 0) + ang(P.swing || 0, P.swingOn ? ang(yaw, P.ry) : 0) * Math.min(1, dt * (P.swingOn ? 9 : 4));
        if (want < camD) camD = want; else camD += (want - camD) * Math.min(1, dt * (aim || falling ? 10 : 3));
        if (!(arcRT.cam && arcRT.cam())) {   // pendant une cinématique, la caméra est pilotée par le plan en cours
          cam.position.set(ox + dx * camD, Math.max(0.35 + dep, oy + dy * camD) - camBump * 0.6, oz + dz * camD);
          cam.lookAt(ox, (drv ? 1.3 : 1.6) + camOff, oz);
        }
        uwEl.style.opacity = cam.position.y < -0.55 ? Math.min(0.92, 0.4 + (-0.55 - cam.position.y) / 30) : 0;
        player.visible = !flying && (!drv || drv.boat) && camD > 1.0 && !disg.on;   // caméra collée au perso : on le cache pour ne pas voir l'intérieur
      // au volant : en plus de le masquer, on sort le perso (et tout ce qui suit son squelette) sous la carte
      if (GLB.actor && GLB.actor.model) GLB.actor.model.visible = !flying && (!drv || !!drv.boat);
      if (flying || (drv && !drv.boat)) player.position.set(P.x, -60, P.z);
        if (flying && !(arcRT.cam && arcRT.cam())) { cam.position.set(P.x + Math.sin(yaw) * 18, heli.y + 6 + pitch * 10, P.z + Math.cos(yaw) * 18); cam.lookAt(P.x, heli.y + 2.4, P.z); }
        dayNight(); sun.position.set(P.x - 14, 26, P.z + 12); sun.target.position.set(P.x, 0, P.z);
        sky.position.set(cam.position.x, 0, cam.position.z);
        if (small) renderer.shadowMap.needsUpdate = (shTick ^= 1) === 1;
        renderer.render(scene, cam);
      }
      raf = requestAnimationFrame(frame);
    }
    return () => { if (cleanup) { cleanup(); cleanup = null; } };
  }

  return { enter, save: () => (saver ? saver() : Promise.resolve()) };
}
