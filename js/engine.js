(function () {
  "use strict";
  var app = document.getElementById("app");
  var SAVE_KEY = "unikovka-save";
  var save = loadSave();
  var state = {
    screen: "title", difficulty: save.lastDifficulty || "easy", level: 0, clock: 0, noise: 0,
    inventory: [], fails: 0, totalNoise: 0, wrongItems: 0, allReturned: true, muted: !!save.mute,
    levelStarted: false, levelNoise: 0, levelSeconds: 0, fuel: 65, data: {}, timer: null, raf: null, extraTimers: []
  };
  AudioFX.setMuted(state.muted);

  function loadSave() {
    var data;
    try { data = JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { data = {}; }
    if (!data.best) data.best = {};
    return data;
  }
  function persist() {
    save.mute = state.muted;
    save.lastDifficulty = state.difficulty;
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  }
  function bg(name) { return "background-image:linear-gradient(180deg,rgba(9,8,22,.32),rgba(9,8,22,.86)),url('assets/" + name + "'),radial-gradient(circle at 50% 22%,#48376e,#100d24 70%)"; }
  function diff() { return DIFFICULTIES[state.difficulty]; }
  function q(s) { return document.querySelector(s); }
  function clearLoops() {
    if (state.timer) clearInterval(state.timer);
    if (state.raf) cancelAnimationFrame(state.raf);
    state.extraTimers.forEach(clearInterval);
    state.extraTimers = [];
    state.timer = state.raf = null;
    AudioFX.heartbeat(false);
  }
  function setHtml(html) { clearLoops(); app.innerHTML = html; app.classList.remove("shake"); bindGlobalUnlock(); }
  function bindGlobalUnlock() { app.addEventListener("pointerdown", AudioFX.unlock, { once: true }); }
  function toast(text, harsh) {
    var d = document.createElement("div"); d.className = "toast"; d.textContent = text; document.getElementById("toastHost").appendChild(d);
    if (harsh) { app.classList.remove("shake"); void app.offsetWidth; app.classList.add("shake"); }
    setTimeout(function(){ d.remove(); }, 950);
  }
  function addNoise(n, label) {
    var amount = n * diff().noise;
    state.noise = Math.min(100, state.noise + amount);
    state.levelNoise += amount; state.totalNoise += amount;
    if (label) toast(label, amount > 10);
    if (amount > 16) AudioFX.crash(); else if (amount > 5) AudioFX.creak(); else AudioFX.tap();
    updateHud();
    if (state.noise >= 100) fail("😱 Někdo se probudil!");
  }
  function tick() {
    state.levelSeconds++;
    state.noise = Math.max(0, state.noise - diff().decay);
    if (state.noise >= 70) AudioFX.heartbeat(true); else AudioFX.heartbeat(false);
    updateHud();
  }
  function fmtClock() { var m = Math.floor(state.clock); return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
  function hud() {
    return '<div class="hud"><div>⏰ <span id="clock">' + fmtClock() + '</span></div><div id="noiseBox" class="noise"><div>HLUK 🤫</div><div id="bar" class="bar"></div></div><button id="muteBtn">' + (state.muted ? "🔇" : "🔊") + '</button><button id="restartBtn">↻</button><div id="inventory" class="inventory"></div></div>';
  }
  function updateHud() {
    var c = q("#clock"); if (c) c.textContent = fmtClock();
    var inv = q("#inventory"); if (inv) inv.textContent = state.inventory.length ? state.inventory.join(" ") : "batoh je zatím prázdný";
    var nb = q("#noiseBox"); if (nb) nb.classList.toggle("hot", state.noise >= 70);
    var b = q("#bar"); if (b) { var on = Math.ceil(state.noise / 10); b.innerHTML = ""; for (var i=0;i<10;i++) b.innerHTML += '<span class="seg ' + (i < on ? "on" : "") + '"></span>'; }
  }
  function bindHud() {
    q("#muteBtn").onclick = function(){ state.muted = !state.muted; AudioFX.setMuted(state.muted); persist(); updateHud(); this.textContent = state.muted ? "🔇" : "🔊"; };
    q("#restartBtn").onclick = function(){ retry(); };
    updateHud();
  }
  function title() {
    setHtml('<section class="screen title"><div class="backdrop" style="' + bg("bg_title.jpg") + '"></div><div class="sprite" style="position:absolute;right:6%;top:15%;width:132px;height:198px"></div><div class="hero-card stack"><h1>Únikovka z chaty pro nákup</h1><p>Zapomněl jsi nakoupit. Je půlnoc, všichni spí a Rožnov čeká.</p><button id="play">HRÁT</button><button class="secondary" id="dif">OBTÍŽNOST: ' + DIFFICULTIES[state.difficulty].label + '</button><p class="tiny">Nejlepší výsledek: ' + (save.best[state.difficulty] || 0) + '/5 ⭐</p></div></section>');
    q("#play").onclick = difficulty;
    q("#dif").onclick = difficulty;
  }
  function difficulty() {
    setHtml('<section class="screen title"><div class="backdrop" style="' + bg("bg_title.jpg") + '"></div><div class="card stack"><h2>Vyber obtížnost</h2><p>Ovlivní baterku, vrzání, úbytek hluku a časové limity.</p><button data-d="easy">LEHKÁ 🌤</button><button data-d="hard">TĚŽKÁ 🌙</button><button data-d="ninja">NINJA 🥷</button></div></section>');
    [].forEach.call(document.querySelectorAll("[data-d]"), function(b){ b.onclick = function(){ state.difficulty = b.dataset.d; persist(); intro(); }; });
  }
  function intro() {
    resetRun();
    setHtml('<section class="screen title"><div class="backdrop" style="' + bg("bg_title.jpg") + '"></div><div class="card stack"><h2>Zapomněl jsi nakoupit!</h2><p>Je 00:00. Musíš se proplížit z chaty, nakoupit a vrátit se do postele před budíkem v 06:00.</p><button id="start">ZAČÍT</button></div></section>');
    q("#start").onclick = function(){ showLevelIntro(0); };
  }
  function resetRun() { state.level = 0; state.clock = 0; state.noise = 0; state.inventory = []; state.fails = 0; state.totalNoise = 0; state.wrongItems = 0; state.allReturned = true; state.fuel = 65; state.data = {}; }
  function showLevelIntro(i) {
    state.level = i; var l = LEVELS[i];
    setHtml('<section class="screen"><div class="backdrop" style="' + bg(l.bg) + '"></div><div class="card stack"><h2>' + l.title + '</h2><p>' + l.intro + '</p><button id="go">ZAČÍT</button></div></section>');
    q("#go").onclick = function(){ startLevel(); };
  }
  function levelShell(inner, controls, cls, screenCls) {
    var l = LEVELS[state.level];
    setHtml('<section class="screen ' + (screenCls || "") + '"><div class="backdrop" style="' + bg(l.bg) + '"></div>' + hud() + '<div id="scene" class="scene ' + (cls || "") + '" style="' + bg(l.bg) + '">' + inner + '</div><div id="controls" class="controls">' + controls + '</div></section>');
    bindHud(); state.timer = setInterval(tick, 1000);
  }
  function startLevel() {
    state.levelNoise = 0; state.levelSeconds = 0; state.noise = Math.min(state.noise, 35);
    var kind = LEVELS[state.level].kind;
    ({ bedroom: bedroom, stairs: stairs, shoes: shoes, keys: keys, yard: yard, drive: drive, shop: shop, return: returns, finale: finale })[kind]();
  }
  function complete(extra) {
    clearLoops();
    var l = LEVELS[state.level]; state.clock += Math.ceil(l.minutes / diff().time);
    if (state.clock >= 360 && state.level < 9) return fail("⏰ Je už po šesté!");
    var stars = levelStars(extra || {});
    setHtml('<section class="screen"><div class="backdrop" style="' + bg(l.bg) + '"></div><div class="level-complete stack"><h2>Hotovo potichu?</h2><p>' + l.title + '</p><div class="stars">' + stars.visual + '</div><p>Hluk v levelu: ' + Math.round(state.levelNoise) + ' · čas: ' + Math.round(state.levelSeconds) + ' s</p><button id="next">' + (state.level === LEVELS.length - 1 ? "VÝSLEDEK" : "DALŠÍ LEVEL") + '</button></div></section>');
    q("#next").onclick = function(){ state.level === LEVELS.length - 1 ? victory() : showLevelIntro(state.level + 1); };
  }
  function levelStars(extra) {
    var n = state.levelNoise < 32, fast = state.levelSeconds < (extra.fast || 95), alive = state.fails === 0, shopOk = state.wrongItems === 0, returned = state.allReturned;
    var arr = [n, fast, alive, shopOk, returned];
    return { count: arr.filter(Boolean).length, visual: arr.map(function(x){return x ? "⭐" : "☆";}).join("") };
  }
  function fail(msg) {
    clearLoops(); state.fails++; state.clock += 4; AudioFX.crash();
    setHtml('<section class="screen"><div class="backdrop" style="' + bg(LEVELS[state.level].bg) + '"></div><div class="card stack"><h2>' + msg + '</h2><p>Chvilku čekáš pod peřinou nervů a zkusíš to znovu. +4 minuty na hodinách.</p><button id="retry">ZKUSIT ZNOVU</button></div></section>');
    q("#retry").onclick = retry;
  }
  function retry() { showLevelIntro(state.level); }

  function bedroom() {
    var items = [["postel","📱 telefon",12,68],["skříň","👕 oblečení",68,28],["stůl","🔑 klíč",22,34],["židle","🎒 batoh",58,66],["poličky","🔦 baterka",78,55],["okno","vrz",14,18],["šuplík","vrz",42,48],["koberec","nic",37,78]];
    state.data.bed = { found: {}, dressed: false, light: diff().light };
    var hs = items.map(function(it,i){ return '<button class="hotspot" data-i="'+i+'" style="left:'+it[2]+'%;top:'+it[3]+'%;width:74px;height:58px">'+it[0]+'</button>'; }).join("") + '<div class="light" id="light" style="display:none;--r:' + diff().lightSize + 'px"></div>';
    levelShell(hs + '<div class="sprite" style="left:5%;bottom:5%"></div>', '<div class="controls-grid"><button id="flash">POUŽÍT BATERKU</button><button id="big">ROZSVÍTIT VELKÉ SVĚTLO</button><button id="dress" disabled>OBLÉCT SE 2 s</button><button id="door">OTEVŘÍT DVEŘE</button></div>', "dark");
    if (!diff().light) q("#flash").disabled = true;
    q("#scene").onpointermove = function(e){ var r=this.getBoundingClientRect(); var li=q("#light"); li.style.setProperty("--x",(e.clientX-r.left)+"px"); li.style.setProperty("--y",(e.clientY-r.top)+"px"); li.style.setProperty("--r", diff().lightSize+"px"); };
    [].forEach.call(document.querySelectorAll(".hotspot"), function(b){ b.onclick=function(){ var it=items[+b.dataset.i]; if (state.data.bed.found[it[0]]) return; state.data.bed.found[it[0]]=true; b.classList.add("found"); if (it[1]==="vrz") addNoise(16,"VRRRZ!"); else if (it[1] !== "nic") { state.inventory.push(it[1]); AudioFX.blip(); toast("Našel jsi " + it[1]); if (it[1].indexOf("👕")>=0) q("#dress").disabled=false; updateHud(); } else toast("Tady nic."); }; });
    hold(q("#dress"), 2000, function(){ state.data.bed.dressed=true; toast("Oblečeno skoro bez šustnutí."); q("#dress").disabled=true; });
    q("#big").onclick=function(){ addNoise(22,"CVAK! Světlo do očí."); document.querySelector(".scene").classList.remove("dark"); };
    q("#flash").onclick=function(){ var li=q("#light"); var on = li.style.display === "none"; li.style.display = on ? "block" : "none"; this.textContent = on ? "ZHASNOUT BATERKU" : "POUŽÍT BATERKU"; AudioFX.tap(); };
    q("#door").onclick=function(){ var s=state.inventory.join(""); if (s.indexOf("🔑")>=0 && s.indexOf("🎒")>=0 && state.data.bed.dressed) complete(); else toast("Chybí klíč, batoh nebo oblečení."); };
  }
  function stairs() {
    var creaky = []; for (var i=0;i<10;i++) creaky.push(Math.random() < diff().creak); state.data.stairs = creaky; var pos=0;
    function render() { var steps=""; for(var i=0;i<10;i++) steps+='<div class="step '+(i===pos?"current":"")+'" style="left:12%;top:'+(5+i*8.7)+'%;width:76%;height:7%">'+(i+1)+'</div>'; q("#scene").innerHTML=steps+'<div class="sprite" style="right:16%;top:'+(pos*8+5)+'%"></div>'; }
    levelShell("", '<div class="controls-grid three"><button id="look">PODÍVAT SE</button><button id="slow">JÍT POTICHU</button><button id="run">BĚŽET</button></div>', "");
    render();
    q("#look").onclick=function(){ state.clock += 1; if (creaky[pos]) toast("Další schod se podezřele chvěje."); else toast("Vypadá klidně."); };
    function step(n, fast){ for(var k=0;k<n && pos<10;k++,pos++){ if(creaky[pos]) addNoise(fast?18:8, "VRRRZ!"); else AudioFX.tap(); if(Math.random()<.12) obstaclePrompt(); } if(pos>=10) complete(); else render(); }
    q("#slow").onclick=function(){ step(1,false); }; q("#run").onclick=function(){ step(2,true); };
  }
  function obstaclePrompt(){ toast(Math.random()<.5 ? "Spící kočka: překročil jsi ji." : "Zábradlí radši nepouštěj."); }
  function shoes() {
    var shoes=["👟 levá modrá","👟 pravá modrá","🥾 levá hnědá","👠 pravá červená","🩴 levá zelená","🥾 pravá hnědá","👞 levá černá","👟 levá šedá","👟 pravá šedá","👠 levá červená","👞 pravá černá","🩴 pravá zelená"], sel=null, found={l:false,r:false}, moves=[], revealed={};
    shoes.sort(function(){ return Math.random()-.5; });
    var idxL=shoes.indexOf("👟 levá modrá"), idxR=shoes.indexOf("👟 pravá modrá");
    levelShell('<div class="shoe-grid">'+shoes.map(function(s,i){return '<button class="shoe-card" data-i="'+i+'">❔</button>';}).join("")+'</div>', '<p class="tiny">Tvoje jsou modré tenisky 👟. Vyber botu, POSUNOUT ji odhalí, VZÍT ji bere.</p><div class="controls-grid"><button id="move">POSUNOUT</button><button id="take">VZÍT</button><button id="left">OBOUT LEVOU</button><button id="right">OBOUT PRAVOU</button></div>', "");
    [].forEach.call(document.querySelectorAll(".shoe-card"), function(b){ b.onclick=function(){ sel=+b.dataset.i; document.querySelectorAll(".shoe-card").forEach(function(x){x.classList.remove("sel");}); b.classList.add("sel"); }; });
    q("#move").onclick=function(){ if(sel===null) return toast("Nejdřív vyber botu."); moves.push(Date.now()); moves=moves.filter(function(t){return Date.now()-t<2000;}); addNoise(moves.length>=4?20:4, moves.length>=4?"PRÁSK!":"šoup"); revealed[sel]=true; q('.shoe-card[data-i="'+sel+'"]').textContent=shoes[sel]; };
    q("#take").onclick=function(){ if(sel===null || !revealed[sel]) return toast("Ve tmě nepoznáš, která to je. Nejdřív POSUNOUT."); if(sel===idxL){ found.l=found.l||true; AudioFX.blip(); toast("Bereš: "+shoes[sel]); } else if(sel===idxR){ found.r=found.r||true; AudioFX.blip(); toast("Bereš: "+shoes[sel]); } else addNoise(6,"To není tvoje bota!"); };
    function maybeDone(){ if(found.l==="on"&&found.r==="on") complete(); }
    q("#left").onclick=function(){ if(found.l===true){ found.l="on"; AudioFX.tap(); toast("Levá sedí."); maybeDone(); } else if(found.l==="on") toast("Levou už máš obutou."); else addNoise(8,"Levou ještě nemáš v ruce."); };
    q("#right").onclick=function(){ if(found.r===true){ found.r="on"; AudioFX.tap(); toast("Pravá sedí."); maybeDone(); } else if(found.r==="on") toast("Pravou už máš obutou."); else addNoise(8,"Pravou ještě nemáš v ruce."); };
  }
  function keys() {
    var spots=["stůl","bunda","taška","šuplík"], key=spots[Math.floor(Math.random()*4)]; state.data.keySpot=key;
    levelShell(spots.map(function(s,i){return '<button class="hotspot" data-s="'+s+'" style="left:'+(13+i%2*48)+'%;top:'+(20+Math.floor(i/2)*32)+'%;width:34%;height:22%">'+s+'</button>';}).join(""), '<div class="stack"><p id="keyInfo">Podrž místo 1,5 s.</p><div class="gauge"><div class="red"></div><div class="fill" id="doorFill"></div></div><button id="openDoor">OTEVÍRAT</button></div>', "");
    [].forEach.call(document.querySelectorAll(".hotspot"), function(b){ hold(b,1500,function(){ var s=b.dataset.s; if(s==="šuplík") addNoise(9,"VRZ šuplík"); if(s===key){ state.inventory.push("🔑🚗"); AudioFX.blip(); q("#keyInfo").textContent="Našel jsi klíče v: "+s; updateHud(); } else { addNoise(4,"Našel jsi jen drobnost."); q("#keyInfo").textContent="Tady byla jen žvýkačka nebo účtenka."; } }, function(){ addNoise(8,"ŤUK!"); }); });
    var fill=0, int=null; q("#openDoor").onpointerdown=function(){ int=setInterval(function(){ fill+=4; q("#doorFill").style.height=fill+"%"; if(fill>48&&fill<66) addNoise(3,"vrz"); if(fill>=100){ clearInterval(int); complete(); } },120);}; q("#openDoor").onpointerup=function(){ clearInterval(int); };
  }
  function yard() {
    var obs=[["větev","PŘEKROČIT","KRAK!"],["popelnice","OBEJÍT","PRÁSK!"],["kořen","PŘEKROČIT","zakopnutí"],["kaluž","OBEJÍT","ČVACH"],["větev","PŘEKROČIT","KRAK!"],["popelnice","OBEJÍT","PRÁSK!"]], row=0, uses=0;
    function render(){ q("#scene").innerHTML='<div class="sprite" style="left:42%;bottom:'+(row*12+3)+'%"></div>'+obs.map(function(o,i){return '<div class="obstacle" style="left:26%;top:'+(78-i*12)+'%;width:48%;height:9%">'+(i<=row?o[0]:"stín")+'</div>';}).join(""); }
    levelShell("", '<div class="controls-grid"><button data-a="KROK">KROK</button><button data-a="PŘEKROČIT">PŘEKROČIT</button><button data-a="OBEJÍT">OBEJÍT</button><button id="yardLight">BATERKA</button></div>', "");
    render();
    document.querySelectorAll("[data-a]").forEach(function(b){ b.onclick=function(){ var o=obs[row]; if(!o){ complete(); return; } if(b.dataset.a===o[1] || b.dataset.a==="KROK"&&row%3===2){ toast("Tichý postup."); row++; AudioFX.tap(); } else addNoise(18,o[2]); if(row>=obs.length){ holdUnlockCar(); } else render(); }; });
    q("#yardLight").onclick=function(){ uses++; toast("Vidíš překážku: "+(obs[row]?obs[row][0]:"auto")); if(uses%3===0) addNoise(12,"Svítí to do oken!"); };
    function holdUnlockCar(){ q("#controls").innerHTML='<button id="car">ODEMKNOUT AUTO</button>'; hold(q("#car"),1600,function(){ addNoise(5,"píp-píp"); complete(); }); }
  }
  function drive() {
    var l=LEVELS[state.level], dawn=l.mode==="dawn", lane=1, speed=42, dist=0, lights=!dawn, hazards=[], last=0, over=false, limit=80;
    if (state.fuel < 35) state.fuel = dawn ? 45 : 65;
    levelShell('<canvas id="road" class="road"></canvas>', '<div class="controls-grid three"><button id="left">⬅️</button><button id="gas">⬆️ PLYN</button><button id="right">➡️</button><button id="brake">⬇️ BRZDA</button><button id="lights">💡 SVĚTLA</button><button id="horn">📯 KLAKSON</button></div><p class="tiny" id="driveInfo"></p>', "", "drive-screen");
    var cv=q("#road"), ctx=cv.getContext("2d"), gas=false, brake=false, honk=false;
    function size(){ cv.width=cv.clientWidth*devicePixelRatio; cv.height=cv.clientHeight*devicePixelRatio; } size(); addEventListener("resize", size, {once:true});
    q("#gas").onpointerdown=function(){gas=true;}; q("#gas").onpointerup=function(){gas=false;}; q("#brake").onpointerdown=function(){brake=true;}; q("#brake").onpointerup=function(){brake=false;};
    q("#left").onclick=function(){lane=Math.max(0,lane-1);}; q("#right").onclick=function(){lane=Math.min(2,lane+1);}; q("#lights").onclick=function(){lights=!lights;}; q("#horn").onclick=function(){honk=true; AudioFX.horn(); setTimeout(function(){honk=false;},400);};
    function loop(t){ if(!last) last=t; var dt=Math.min(.04,(t-last)/1000); last=t; speed += gas?28*dt:0; speed -= brake?48*dt:10*dt; speed=Math.max(18,Math.min(115,speed)); dist += speed*dt*(dawn?1.25:1); state.fuel -= speed*dt*.006; if(Math.random()<dt*(dawn?.55:.42)) spawn(); updateHaz(dt); draw(); q("#driveInfo").textContent="Rychlost "+Math.round(speed)+" · benzín "+Math.max(0,Math.round(state.fuel))+" · cíl "+Math.min(100,Math.round(dist/9))+"%"; if(state.fuel<=0) return fail("⛽ Došel benzín!"); if(dist>900) return complete({fast:dawn?80:105}); state.raf=requestAnimationFrame(loop); }
    function spawn(){ var types=dawn?["srnka","díra","traktor","policie"]:["srnka","díra","mlha","uzavírka","policie","pumpa"]; var t=types[Math.floor(Math.random()*types.length)]; if(t==="policie") toast("👮 Radar! Max "+limit+"."); if(t==="srnka") toast("🦌 Srnka! Zatrub, nebo brzdi."); hazards.push({type:t, lane:Math.floor(Math.random()*3), y:-30}); }
    function updateHaz(dt){ hazards.forEach(function(h){ h.y += speed*dt*2.2; if(h.y>cv.clientHeight-90 && h.y<cv.clientHeight-20 && h.lane===lane){ if(h.type==="srnka"&&!honk&&speed>35) fail("🦌 Narazil jsi do srnky!"); if(h.type==="díra") addNoise(25,"RÁNA DO DÍRY!"); if(h.type==="policie"&&speed>limit) fail("👮 Co děláš venku ve dvě ráno?!"); if(h.type==="pumpa"&&!over){ state.fuel=90; over=true; toast("Natankováno."); } if(h.type==="traktor"&&speed>70) fail("🚜 Traktor tě zaskočil."); } }); hazards=hazards.filter(function(h){return h.y<cv.clientHeight+40;}); }
    function draw(){ var w=cv.width/devicePixelRatio,h=cv.height/devicePixelRatio; ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0); ctx.clearRect(0,0,w,h); ctx.fillStyle=dawn?"#29314d":"#080912"; ctx.fillRect(0,0,w,h); ctx.fillStyle="#1d1d24"; ctx.fillRect(w*.2,0,w*.6,h); ctx.strokeStyle="#f6e6a1"; ctx.setLineDash([22,20]); for(var i=1;i<3;i++){ ctx.beginPath(); ctx.moveTo(w*(.2+i*.2),0); ctx.lineTo(w*(.2+i*.2),h); ctx.stroke(); } ctx.setLineDash([]); hazards.forEach(function(x){ ctx.font="30px sans-serif"; ctx.fillText(({srnka:"🦌",díra:"🕳️",mlha:"🌫️",uzavírka:"🚧",policie:"👮",pumpa:"⛽",traktor:"🚜"})[x.type], w*(.3+x.lane*.2)-15, x.y); }); ctx.font="36px sans-serif"; ctx.fillText("🚗", w*(.3+lane*.2)-18, h-44); if(!lights){ ctx.fillStyle="rgba(0,0,0,.45)"; ctx.fillRect(0,0,w,h*.7); } }
    state.raf=requestAnimationFrame(loop);
  }
  function shop() {
    var need={ "🥛 mléko":1,"🥖 rohlíky":5,"🧀 sýr":1,"🍎 jablka":1,"🧈 máslo":1,"🍫 čokoláda":1 }, basket={}, time=Math.round((state.difficulty==="easy"?120:state.difficulty==="hard"?90:75)*diff().time);
    var products=["🥛 mléko","🥛 kefír","🥖 rohlíky","🥖 bageta","🧀 sýr","🍎 jablka","🍐 hrušky","🧈 máslo","🧈 margarín","🍫 čokoláda","🤍 bílá čokoláda","🥫 fazole"];
    levelShell('<div class="shop-grid">'+products.map(function(p,i){return '<button class="shop-card" data-p="'+p+'">'+p+'</button>';}).join("")+'</div>', '<div class="list" id="list"></div><div class="controls-grid"><button id="return">VRÁTIT OMYL (-3 s)</button><button id="pay">POKLADNA A ZAPLATIT</button></div>', "");
    var countdown=setInterval(function(){ time--; renderList(); if(time<=0){ clearInterval(countdown); fail("🛒 Pokladna zavřela!"); } },1000);
    state.extraTimers.push(countdown);
    function renderList(){ q("#list").innerHTML="Čas: "+time+" s<br>"+Object.keys(need).map(function(k){return k+" "+(basket[k]||0)+"/"+need[k];}).join("<br>"); }
    document.querySelectorAll(".shop-card").forEach(function(b){ b.onclick=function(){ basket[b.dataset.p]=(basket[b.dataset.p]||0)+1; b.classList.add("sel"); AudioFX.blip(); renderList(); }; });
    q("#return").onclick=function(){ time-=3; Object.keys(basket).some(function(k){ if(!need[k] || basket[k]>need[k]){ basket[k]--; if(!basket[k]) delete basket[k]; toast("Vráceno: "+k); return true; } return false; }); renderList(); };
    q("#pay").onclick=function(){ var ok=Object.keys(need).every(function(k){return (basket[k]||0)>=need[k];}); if(!ok) return toast("Ještě něco chybí ze seznamu."); Object.keys(basket).forEach(function(k){ if(!need[k] || basket[k]>need[k]) state.wrongItems++; }); clearInterval(countdown); AudioFX.cash(); complete({fast:100}); };
    renderList();
  }
  function returns() {
    var prompts=[["Vystoupit z auta","POTICHU"],["Zamknout auto","PODRŽET TIŠE"],["Vzít nákup","OBĚMA RUKAMA"],["Otevřít dveře","POMALU"],["Zout levou botu","LEVÁ"],["Zout pravou botu","PRAVÁ"],["Položit boty","MEZI OSTATNÍ"],["Vrátit klíče",""+(state.data.keySpot||"stůl")],["Schody nahoru","JÍT POTICHU"],["Proklouznout chodbou","PO ŠPIČKÁCH"]], i=0, left=5, timer;
    function render(){ var p=prompts[i]; var opts=[p[1],"RYCHLE","JINAK"].sort(function(){return Math.random()-.5;}); levelShell('<div class="prompt-card" style="left:8%;right:8%;top:25%;min-height:160px"><h2>'+p[0]+'</h2><p>Čas: <span id="qt">'+left+'</span> s</p></div>', '<div class="controls-grid">'+opts.map(function(o){return '<button data-o="'+o+'">'+o+'</button>';}).join("")+'</div>', ""); clearInterval(timer); left=5; timer=setInterval(function(){ left--; var el=q("#qt"); if(el) el.textContent=left; if(left<=0){ clearInterval(timer); addNoise(18,"Pozdě!"); next(); } },1000); state.extraTimers.push(timer); document.querySelectorAll("[data-o]").forEach(function(b){ b.onclick=function(){ clearInterval(timer); if(b.dataset.o===p[1]) AudioFX.tap(); else { addNoise(16,"ŠPATNĚ!"); if(p[0]==="Vrátit klíče") state.allReturned=false; } next(); }; }); }
    function next(){ i++; if(i>=prompts.length) complete(); else render(); }
    render();
  }
  function finale() {
    var tasks=["schovat baterku","uklidit oblečení","položit nákup do kuchyně","svléknout se","lehnout si"], i=0;
    function render(){ levelShell('<div class="card" style="margin:28px"><h2>Ještě: '+tasks[i]+'</h2><p>Podrž tlačítko a nedělej rámus.</p></div>', '<button id="hold">POTICHU: '+tasks[i].toUpperCase()+'</button>', "dark"); hold(q("#hold"),1500,function(){ i++; if(i>=tasks.length){ AudioFX.alarm(); state.clock=360; complete({fast:90}); } else render(); }, function(){ addNoise(7,"šust"); }); }
    render();
  }
  function hold(el, ms, done, early) {
    var t=null, ok=false; el.onpointerdown=function(e){ e.preventDefault(); ok=false; t=setTimeout(function(){ ok=true; done(); }, ms); };
    el.onpointerup=el.onpointerleave=function(){ if(t) clearTimeout(t); if(!ok && early) early(); };
  }
  function victory() {
    var res=levelStars({fast:9999}); if (!save.best) save.best={}; save.best[state.difficulty]=Math.max(save.best[state.difficulty]||0,res.count); persist(); AudioFX.jingle();
    setHtml('<section class="screen title"><div class="backdrop" style="' + bg("bg_title.jpg") + '"></div><div class="card stack"><h2>🏆 Dokončil jsi Únikovku z chaty pro nákup!</h2><div class="stars">'+res.visual+'</div><p>⭐ tichý jako myška · ⭐ rychlý nákupčí · ⭐ nikdo se nevzbudil · ⭐ správný nákup · ⭐ vše na místě</p><p>Celkový hluk: '+Math.round(state.totalNoise)+' · čas: '+fmtClock()+' · obtížnost: '+DIFFICULTIES[state.difficulty].label+'</p><p>Nejlepší výsledek tady: '+save.best[state.difficulty]+'/5 ⭐</p><button id="again">HRÁT ZNOVU</button><button id="change" class="secondary">ZMĚNIT OBTÍŽNOST</button></div></section>');
    q("#again").onclick=intro; q("#change").onclick=difficulty;
  }
  var jump = (location.hash.match(/^#level=(\d+)$/) || [])[1];
  if (jump && LEVELS[jump - 1]) {
    resetRun();
    state.inventory = ["📱 telefon", "👕 oblečení", "🔑 klíč", "🎒 batoh", "🔦 baterka", "🔑🚗"];
    state.data.keySpot = "stůl";
    showLevelIntro(jump - 1);
  } else {
    title();
  }
}());
