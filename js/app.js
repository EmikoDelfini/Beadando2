import { LEVELS, SAVE_KEY, createGame, updateGame, addEvent, toggleSwitch, toggleSignal, toggleBrake, validateSavedGame } from "./state.js";
import { renderGame, renderHud, getCanvas } from "./render.js";

const $ = selector => document.querySelector(selector);

// A böngészős tárolás kizárólag a vezérlő modul feladata.
let account = null, csrfToken = "";
function notify(message){
  const dialog=$("#notice-dialog"); $("#notice-message").textContent=message;
  if(!dialog.open) dialog.showModal();
}
$("#notice-close").addEventListener("click",()=>$("#notice-dialog").close());
async function api(endpoint, method = "GET", data) {
  const response = await fetch(`./api/${endpoint}`, {method, credentials:"same-origin", headers:{"Content-Type":"application/json","X-CSRF-Token":csrfToken}, ...(data === undefined ? {} : {body:JSON.stringify(data)})});
  const json = await response.json();
  if (!response.ok) { const error = new Error(json.hiba || "Szerverhiba"); error.status=response.status; throw error; }
  return json;
}
async function getBoard(levelId) { return (await api(`scoreboard.php?level=${levelId}`)).rows; }
async function saveResult(state) { try { await api("scoreboard.php","POST",state); } catch(error) { $("#result-message").textContent += " Ranglistamentés: " + error.message; } }
// A kattintási pozíciók a rögzített pályaadatokból számolhatók,
// így a renderelőnek nem kell módosítania a játék állapotát.
function signalPosition(signal, level) {
  const from = level.nodes.find(node => node.id === signal.edge[0]);
  const to = level.nodes.find(node => node.id === signal.edge[1]);
  return { x: from.x + (to.x - from.x) * 0.45, y: from.y + (to.y - from.y) * 0.45 };
}

const menuScreen=$("#menu-screen"), gameScreen=$("#game-screen"), modal=$("#result-modal");
let game=null, frameId=0, lastFrame=0, boardLevel=1;

function updatePauseCover() {
  const paused = Boolean(game && !game.running && !game.finished && !game.failed);
  $("#pause-cover").classList.toggle("hidden", !paused);
  gameScreen.classList.toggle("is-paused", paused);
  $("#pause-btn").textContent = paused ? "▶ Folytatás" : "Ⅱ Szünet";
}
function showMenu() {
  if(game) game.running=false;
  cancelAnimationFrame(frameId); gameScreen.classList.add("hidden"); menuScreen.classList.remove("hidden"); modal.classList.add("hidden"); gameScreen.classList.remove("is-paused"); renderBoard(boardLevel);
}
function showGame() { menuScreen.classList.add("hidden"); gameScreen.classList.remove("hidden"); modal.classList.add("hidden"); }
function start(levelId, player) {
  cancelAnimationFrame(frameId);
  game=createGame(levelId,player); game.running=true; game.started=true;
  addEvent(game,`A ${game.levelTitle} pálya megnyitva. Jó szolgálatot!`,"good");
  showGame(); lastFrame=performance.now(); renderAll(); frameId=requestAnimationFrame(loop);
}
function loop(now) {
  const dt=Math.max(0,(now-lastFrame)/1000); lastFrame=now;
  try {
    let remaining=dt;
    while(remaining>0 && game.running && !game.finished && !game.failed){const step=Math.min(remaining,.05); updateGame(game,step); remaining-=step;} renderAll();
    if(game.finished || game.failed) { finishGame(); return; }
    frameId=requestAnimationFrame(loop);
  } catch(error) {
    console.error("Szimulációs hiba:",error); game.running=false; addEvent(game,"Váratlan programhiba történt. Nyisd meg az F12 konzolt a részletekért.","danger"); renderAll();
  }
}
function renderAll(){ if(game){renderGame(game);renderHud(game);updatePauseCover();} }
function finishGame() {
  cancelAnimationFrame(frameId);
  const won=!game.failed && game.errors===0 && game.arrived===LEVELS[game.levelId].total;
  if(won) saveResult(game);
  try {localStorage.removeItem(localKey());} catch(error){console.warn(error);}
  api("state.php","DELETE").catch(error=>console.warn(error));
  $("#result-symbol").textContent=won?"✓":game.failed?"💥":"!";
  $("#result-symbol").classList.toggle("fail",!won);
  $("#result-title").textContent=won?"Hibátlan szolgálat!":game.failed?"GAME OVER – Ütközés!":"Menet lezárva";
  $("#result-message").textContent=won?"Minden szerelvény a megfelelő peronra érkezett. Kiváló forgalomirányítás!":"A menet nem teljesült hibátlanul. A forgalmi naplóban megtalálod az eseményeket.";
  $("#result-stats").innerHTML=`<div><b>${formatTime(game.elapsed)}</b><span>MENETIDŐ</span></div><div><b>${game.arrived}/${LEVELS[game.levelId].total}</b><span>CÉLBA ÉRT</span></div><div><b>${game.errors}</b><span>HIBA</span></div>`;
  modal.classList.remove("hidden");
}
function formatTime(seconds){const n=Math.floor(seconds);return `${String(Math.floor(n/60)).padStart(2,"0")}:${String(n%60).padStart(2,"0")}`;}
async function renderBoard(levelId) {
  boardLevel=Number(levelId);
  document.querySelectorAll(".tab").forEach(tab=>tab.classList.toggle("active",Number(tab.dataset.board)===boardLevel));
  const target=$("#leaderboard"); let rows; try { rows=await getBoard(Number(levelId)); } catch(error) { target.textContent=error.message; return; } if(Number(levelId)!==boardLevel)return; target.replaceChildren();
  if(!rows.length){const p=document.createElement("p");p.textContent="Még nincs rögzített eredmény ezen a pályán. Teljesíts egy hibátlan menetet!";target.append(p);return;}
  rows.forEach((row,index)=>{const div=document.createElement("div");div.className="leader-row";const rank=document.createElement("strong");rank.textContent=`#${index+1}`;const name=document.createElement("b");name.textContent=row.player;const time=document.createElement("span");time.textContent=formatTime(row.time);const errors=document.createElement("span");errors.textContent=`${row.errors} hiba`;div.append(rank,name,time,errors);target.append(div);});
}
function localKey(){return `${SAVE_KEY}:${account}`;}
async function saveGame() {
  if(!game || !account || game.finished || game.failed)return;
  const snapshot=structuredClone(game); snapshot.savedAt=Date.now();
  try {localStorage.setItem(localKey(),JSON.stringify(snapshot));} catch(error){console.warn(error);}
  try {await api("state.php","POST",snapshot); addEvent(game,"Szerveroldali mentés sikeres.","good");}
  catch(error){addEvent(game,"Szervermentés sikertelen: "+error.message,"danger"); notify("Szervermentés sikertelen: "+error.message);} renderAll();
}
async function loadGame() {
  if(!account)return;
  try {
    let raw, local;
    try { local=JSON.parse(localStorage.getItem(localKey())||"null"); if(local) validateSavedGame(local); } catch { local=null; }
    try {raw=(await api("state.php")).state;} catch(error){if(error.status && error.status!==404 && error.status<500)throw error;}
    if(local && local.player===account && (!raw || (local.savedAt||0)>(raw.savedAt||0))) raw=local;
    if(!raw)throw new Error("Nincs mentés.");
    const saved=validateSavedGame(raw);
    if(saved.player!==account||saved.finished||saved.failed)throw new Error("Érvénytelen mentés.");
    cancelAnimationFrame(frameId); game=saved; addEvent(game,"Mentés betöltve.","good"); showGame(); lastFrame=performance.now(); renderAll(); if(game.running)frameId=requestAnimationFrame(loop);
  } catch(error){$("#save-status").textContent=error.message; notify(error.message);}
}
$("#start-form").addEventListener("submit",event=>{
  event.preventDefault();
  const player=account, level=Number($("#level-select").value);
  if(!player){$("#player-name").focus();return;}
  start(level,player);
});
$("#load-menu").addEventListener("click",loadGame);
$("#pause-btn").addEventListener("click",()=>{
  if(!game || game.finished || game.failed)return;
  game.running=!game.running;
  if(game.running){lastFrame=performance.now();frameId=requestAnimationFrame(loop);}else cancelAnimationFrame(frameId);
  renderAll();
});
$("#reset-btn").addEventListener("click",()=>{if(game)start(game.levelId,game.player);});
$("#save-btn").addEventListener("click",saveGame);
$("#home-btn").addEventListener("click",showMenu);
$("#modal-home-btn").addEventListener("click",showMenu);
$("#again-btn").addEventListener("click",()=>{if(game)start(game.levelId,game.player);});
document.querySelectorAll(".tab").forEach(tab=>tab.addEventListener("click",()=>renderBoard(tab.dataset.board)));

const canvas=getCanvas();
canvas.addEventListener("contextmenu",event=>event.preventDefault());
canvas.addEventListener("pointerdown",event=>{
  if(!game || !game.running)return;
  const rect=canvas.getBoundingClientRect();
  const x=(event.clientX-rect.left)*canvas.width/rect.width, y=(event.clientY-rect.top)*canvas.height/rect.height;
  if(event.button===2){
    const train=game.trains.find(item=>item.active && Math.hypot(item.x-x,item.y-y)<25);
    if(train)toggleBrake(game,train.id);
  } else if(event.button===0){
    const level = LEVELS[game.levelId];
    const sw = game.switches.find(item => {
      const node = level.nodes.find(node => node.id === item.id);
      return node && Math.hypot(node.x - x, node.y - y) < 24;
    });
    const signal = game.signals.find(item => {
      const position = signalPosition(item, level);
      return Math.hypot(position.x - x, position.y - y) < 24;
    });
    if(sw)toggleSwitch(game,sw.id); else if(signal)toggleSignal(game,signal.id);
  }
  renderAll();
});
document.addEventListener("keydown",event=>{
  if(event.code==="Space" && !gameScreen.classList.contains("hidden") && modal.classList.contains("hidden")){event.preventDefault();$("#pause-btn").click();}
});
window.addEventListener("beforeunload",()=>{if(game && !game.finished && !game.failed){try{account && localStorage.setItem(localKey(),JSON.stringify({...game,savedAt:Date.now()}));}catch(error){console.warn(error);}}});
renderBoard(1);

function accountUI(){
  $("#auth-form").classList.toggle("hidden",!!account);
  $("#logout-btn").classList.toggle("hidden",!account);
  $("#player-name").value=account||"";
  $("#player-name").readOnly=true;
  $("#start-form button").disabled=!account;
  $("#load-menu").disabled=!account;
  $("#auth-status").textContent=account?`Bejelentkezve: ${account}`:"Jelentkezz be a játékhoz.";
}
async function session(){const data=await api("session.php");account=data.user;csrfToken=data.csrf;accountUI();}
async function authenticate(register){
  const form=$("#auth-form"); if(!form.reportValidity())return;
  const data={username:$("#auth-name").value.trim(),password:$("#auth-password").value};
  try {if(register)await api("register.php","POST",data); const result=await api("login.php","POST",data);account=result.user;csrfToken=result.csrf;form.reset();accountUI();}catch(error){$("#auth-status").textContent=error.message; notify(error.message);}
}
$("#auth-form").addEventListener("submit",event=>{event.preventDefault();authenticate(false);});
$("#register-btn").addEventListener("click",()=>authenticate(true));
$("#logout-btn").addEventListener("click",async()=>{try{await api("logout.php","POST");game=null;account=null;accountUI();await session();}catch(error){$("#auth-status").textContent=error.message; notify(error.message);}});
accountUI();session().catch(error=>{$("#auth-status").textContent=error.message; notify(error.message);});
