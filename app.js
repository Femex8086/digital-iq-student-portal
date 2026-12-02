const SUPABASE_URL="https://wjebpjanhlucdtaxlgph.supabase.co",SUPABASE_KEY="sb_publishable_ZOgnyR13NGuODlqimH81CA_Q__ozsXB",API=SUPABASE_URL+"/functions/v1/student-portal-api";const $=id=>document.getElementById(id);const state={token:sessionStorage.getItem("diq_student_token")||"",student:null,reaction:null,adminKey:sessionStorage.getItem("diq_admin_key")||"",csvRows:[],gameAccess:{cyber_escape:false,word_deduction:false},reactionOfficialAttempts:2};
async function api(action,body={},auth=true){const headers={"Content-Type":"application/json","apikey":SUPABASE_KEY};if(auth&&state.token)headers.Authorization="Bearer "+state.token;const r=await fetch(API,{method:"POST",headers,body:JSON.stringify({action,...body})}),d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||"Request failed");return d}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function show(v){$("loginView").classList.toggle("hidden",v!=="login");$("dashboardView").classList.toggle("hidden",v!=="dashboard");$("adminView").classList.toggle("hidden",v!=="admin");$("logoutBtn").classList.toggle("hidden",v!=="dashboard")}
async function login(e){e.preventDefault();$("loginError").textContent="";const f=new FormData(e.currentTarget),b=e.currentTarget.querySelector("button");b.disabled=true;b.textContent="Checking details…";try{const d=await api("login",{registration_id:f.get("registration_id"),full_name:f.get("full_name"),mobile:f.get("mobile")},false);state.token=d.token;state.student=d.student;sessionStorage.setItem("diq_student_token",d.token);await dashboard()}catch(x){$("loginError").textContent=x.message}finally{b.disabled=false;b.innerHTML='Enter Student Portal <span>→</span>'}}
async function dashboard(){if(!state.student)state.student=(await api("me")).student;show("dashboard");$("studentName").textContent=state.student.full_name;$("studentMeta").textContent=[state.student.department,state.student.year].filter(Boolean).join(" · ");$("studentReg").textContent=state.student.registration_id;await loadScores();await Promise.all([loadBoard("cyber_escape"),loadBoard("word_deduction")])}
async function loadScores(){const d=await api("my_scores");state.gameAccess={cyber_escape:!!d.cyber_escape_enabled,word_deduction:!!d.word_deduction_enabled};const m=Object.fromEntries(d.scores.map(x=>[x.game_code,x.best_score]));$("cyberBest").textContent=m.cyber_escape??"—";const reactionScore=Number(m.word_deduction??0);$("reactionBest").textContent=reactionScore>600?reactionScore.toLocaleString("en-IN"):"—";const used=Number(d.cyber_attempts_used||0),btn=$("playCyber");btn.disabled=!state.gameAccess.cyber_escape||used>=2;btn.textContent=!state.gameAccess.cyber_escape?"Game Not Started":used>=2?"Cyber Escape Locked":used===0?"Play Cyber Escape · Trial":"Play Cyber Escape · Official Attempt";btn.setAttribute("aria-label",used>=2?"Cyber Escape locked after 2 attempts":btn.textContent);const reactionUsed=Number(d.word_attempts_used||0),official=Number(d.word_official_attempts||state.reactionOfficialAttempts||2),reactionBtn=$("playReaction");reactionBtn.disabled=!state.gameAccess.word_deduction||reactionUsed>=1+official;reactionBtn.textContent=!state.gameAccess.word_deduction?"Game Not Started":reactionUsed>=1+official?"Reaction Game Locked":reactionUsed===0?"Play Reaction Game · Trial":"Play Reaction Game · Official "+reactionUsed+" of "+official;reactionBtn.setAttribute("aria-label",reactionUsed>=1+official?"Reaction Game locked after all attempts":reactionBtn.textContent)}async function loadBoard(g){const box=$(g==="cyber_escape"?"cyberBoard":"reactionBoard");box.innerHTML='<p class="muted">Loading…</p>';if(!state.gameAccess[g]){box.innerHTML='<p class="empty">Games will open when the event starts.</p>';return}try{const d=await api("leaderboard",{game_code:g});const rows=g==="word_deduction"?d.rows.filter(r=>Number(r.best_score)>600):d.rows;box.innerHTML=rows.length?rows.map((r,i)=>'<div class="leader-row"><span class="rank">#'+(i+1)+'</span><span class="player">'+esc(r.student_name)+'<small>'+esc([r.department,r.year].filter(Boolean).join(" · "))+'</small></span><strong>'+Number(r.best_score).toLocaleString("en-IN")+'</strong></div>').join(""):'<p class="empty">No scores yet. Be the first to play!</p>'}catch(e){box.innerHTML='<p class="empty">'+esc(e.message)+'</p>'}}
const CYBER_GAME_ORIGIN="https://femex8086.github.io";
let cyberWindow=null,cyberSession=null,cyberReady=false;
window.addEventListener("message",async event=>{
 if(event.origin!==CYBER_GAME_ORIGIN||event.source!==cyberWindow)return;
 if(event.data?.type==="DIQ_GAME_READY"){
  cyberReady=true;
  if(cyberSession)cyberWindow.postMessage({type:"DIQ_PORTAL_SESSION",session:cyberSession},CYBER_GAME_ORIGIN);
 }else if(event.data?.type==="DIQ_SCORE_SAVED"){
  try{await Promise.all([loadScores(),loadBoard("cyber_escape")])}catch(e){console.error("Leaderboard refresh failed",e)}
 }
});
async function playCyber(){
 const launchUrl="https://femex8086.github.io/Cyber-Escape-Digital-IQ-2026/?portal=1&portal_origin="+encodeURIComponent(location.origin);
 const win=window.open(launchUrl,"DIQ_CYBER_ESCAPE");
 if(!win){alert("Please allow pop-ups for the Student Portal and try again.");return}
 cyberWindow=win;cyberSession=null;cyberReady=false;
 try{
  const d=await api("start_game",{game_code:"cyber_escape"});
  cyberSession={id:d.game_session_id,token:state.token,attemptNumber:d.attempt_number,attemptType:d.attempt_type,attemptsRemaining:d.attempts_remaining};
  if(cyberReady&&cyberWindow&&!cyberWindow.closed)cyberWindow.postMessage({type:"DIQ_PORTAL_SESSION",session:cyberSession},CYBER_GAME_ORIGIN);
 }catch(e){win.close();cyberWindow=null;await loadScores().catch(()=>{});alert(e.message==="CYBER_ESCAPE_LOCKED"?"Cyber Escape is locked. You have already used 1 trial and 2 official attempts.":e.message)}
}
const REACTION_ROUNDS=5;
let reactionTimer=null,reactionSignalTimer=null;
function stopReactionTimers(){if(reactionTimer){clearInterval(reactionTimer);reactionTimer=null}if(reactionSignalTimer){clearTimeout(reactionSignalTimer);reactionSignalTimer=null}}
function renderReaction(){
 const r=state.reaction;if(!r)return;
 $("reactionRound").textContent="ROUND "+Math.min(r.round,REACTION_ROUNDS)+" / "+REACTION_ROUNDS;
 $("reactionPad").className="reaction-pad "+(r.phase==="go"?"go":r.phase==="waiting"?"wait":r.phase==="result"?"result":"ready");
 $("reactionPad").disabled=r.done||r.phase==="result"||r.phase==="ready";
 $("reactionPad").textContent=r.phase==="waiting"?"WAIT FOR GREEN":r.phase==="go"?"TAP NOW!":r.phase==="result"?(r.lastReaction+" ms"):(r.done?"TEST COMPLETE":"GET READY");
 $("reactionNext").classList.toggle("hidden",r.phase!=="result"||r.round>=REACTION_ROUNDS);
 $("reactionNext").textContent="NEXT ROUND →";
 $("reactionStats").innerHTML=Array.from({length:REACTION_ROUNDS},(_,i)=>'<span class="reaction-result '+(r.times[i]!==undefined?"done":"")+'">'+(r.times[i]!==undefined?r.times[i]+" ms":"ROUND "+(i+1))+"</span>").join("");
}
function updateReactionTimer(){
 const r=state.reaction;if(!r||r.done)return;
 const remaining=Math.max(0,Math.ceil((r.deadline-Date.now())/1000));
 $("reactionTimer").textContent="Time left: "+Math.floor(remaining/60)+":"+String(remaining%60).padStart(2,"0");
 if(remaining<=0)void finishReaction(false,true);
}
function scheduleReactionSignal(){
 const r=state.reaction;if(!r||r.done)return;
 r.phase="waiting";r.goAt=0;renderReaction();
 const delay=1400+Math.random()*2500;
 reactionSignalTimer=setTimeout(()=>{
  if(!state.reaction||state.reaction.done)return;
  if(Date.now()>=state.reaction.deadline){void finishReaction(false,true);return}
  r.phase="go";r.goAt=performance.now();renderReaction();
 },delay);
}
async function startReaction(){
 stopReactionTimers();$("reactionModal").classList.remove("hidden");$("reactionReturn").classList.add("hidden");$("reactionNext").classList.add("hidden");$("reactionMessage").textContent="Get ready. Tap only when the screen turns green.";
 try{
  const session=await api("start_game",{game_code:"word_deduction"});
  state.reaction={sessionId:session.game_session_id,attemptType:session.attempt_type,attemptNumber:session.attempt_number,round:1,times:[],phase:"ready",goAt:0,lastReaction:0,done:false,deadline:new Date(session.started_at).getTime()+60000};
  $("reactionAttemptLabel").textContent=session.attempt_type==="trial"?"TRIAL · Practice round · Score will not count":"OFFICIAL ATTEMPT "+(session.attempt_number-1)+" of "+Number(session.official_attempts||state.reactionOfficialAttempts||2);
  $("reactionMessage").textContent="Wait for green. Tapping early ends this attempt.";
  renderReaction();scheduleReactionSignal();updateReactionTimer();reactionTimer=setInterval(updateReactionTimer,250);
 }catch(e){
  $("reactionModal").classList.add("hidden");await loadScores().catch(()=>{});
  alert(e.message==="WORD_DEDUCTION_LOCKED"?"Reaction Game is locked. You have used all available attempts.":e.message);
 }
}
async function finishReaction(completed=false,timedOut=false,falseStart=false){
 const r=state.reaction;if(!r||r.done)return;
 r.done=true;stopReactionTimers();
 const avg=r.times.length?r.times.reduce((sum,value)=>sum+value,0)/r.times.length:0;
 // Existing portal score API ranks higher scores first. Successful five-round runs
 // are mapped above 600 points so legacy word-puzzle scores do not
 // appear as Reaction Game results.
 const score=completed&&r.times.length===REACTION_ROUNDS?Math.max(601,Math.min(1000,Math.round(1000-avg/5))):0;
 $("reactionPad").className="reaction-pad result";
 $("reactionPad").disabled=true;
 $("reactionPad").textContent=completed?"TEST COMPLETE":"ATTEMPT ENDED";
 $("reactionMessage").textContent=falseStart?"False start! You tapped before the green signal. This attempt is used.":timedOut?"Time is up! This attempt is used.":completed?"Average reaction: "+Math.round(avg)+" ms · Score: "+score+" points.":"Attempt completed.";
 $("reactionNext").classList.add("hidden");$("reactionReturn").classList.remove("hidden");
 try{
  if(!r.sessionId)throw Error("Game session is not ready.");
  const result=await api("submit_score",{game_session_id:r.sessionId,score});
  $("reactionMessage").textContent+=" "+(result.counted===false?"Trial score is not counted.":"Official score saved to the Reaction Game leaderboard.");
  await Promise.all([loadScores(),loadBoard("word_deduction")]);
 }catch(e){
  $("reactionMessage").textContent+=" "+(e.message==="WORD_TIME_EXPIRED"?"Time expired; attempt recorded.":"Score not saved: "+e.message);
 }
}
function reactionPadTap(){
 const r=state.reaction;if(!r||r.done)return;
 if(r.phase==="waiting"){void finishReaction(false,false,true);return}
 if(r.phase!=="go")return;
 r.lastReaction=Math.max(0,Math.round(performance.now()-r.goAt));r.times.push(r.lastReaction);r.phase="result";renderReaction();
 if(r.times.length===REACTION_ROUNDS){void finishReaction(true,false,false);return}
 $("reactionMessage").textContent="Nice! "+r.lastReaction+" ms. Get ready for the next round.";
 renderReaction();
}
function nextReactionRound(){
 const r=state.reaction;if(!r||r.done||r.phase!=="result")return;
 r.round+=1;scheduleReactionSignal();
}
async function cancelReaction(){
 const r=state.reaction;if(!r||r.done){$("reactionModal").classList.add("hidden");stopReactionTimers();return}
 await finishReaction(false,false,false);$("reactionModal").classList.add("hidden");
}
$("loginForm").addEventListener("submit",login);$("logoutBtn").addEventListener("click",async()=>{try{await api("logout")}catch{}state.token="";state.student=null;sessionStorage.removeItem("diq_student_token");show("login")});$("playCyber").addEventListener("click",playCyber);$("playReaction").addEventListener("click",startReaction);$("reactionPad").addEventListener("click",reactionPadTap);$("reactionNext").addEventListener("click",nextReactionRound);$("reactionReturn").addEventListener("click",()=>{$("reactionModal").classList.add("hidden");stopReactionTimers();loadScores().catch(()=>{})});$("closeReaction").addEventListener("click",()=>void cancelReaction());document.addEventListener("keydown",e=>{if($("reactionModal").classList.contains("hidden"))return;if(e.key==="Escape")void cancelReaction()});document.querySelectorAll("[data-board]").forEach(b=>b.addEventListener("click",()=>loadBoard(b.dataset.board)));
if(location.hash==="#admin"){show("admin")}else if(state.token){dashboard().catch(()=>{state.token="";sessionStorage.removeItem("diq_student_token");show("login")})}else show("login");window.DIQ_PORTAL={};
function parseCsv(text){const rows=[];let row=[],cell="",quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"'){cell+='"';i++}else if(c==='"')quoted=false;else cell+=c}else if(c==='"')quoted=true;else if(c===','){row.push(cell);cell=""}else if(c==="\n"){row.push(cell.replace(/\r$/,""));if(row.some(x=>x.trim()))rows.push(row);row=[];cell=""}else cell+=c}if(quoted)throw Error("CSV has an unfinished quoted field.");row.push(cell.replace(/\r$/,""));if(row.some(x=>x.trim()))rows.push(row);if(rows.length<2)throw Error("CSV must contain a header and at least one student.");const headers=rows.shift().map(x=>x.trim().toLowerCase().replace(/^\ufeff/,""));const required=["registration_id","full_name","mobile","department","year"];const indexes=required.map(x=>headers.indexOf(x));if(indexes.some(x=>x<0))throw Error("Missing required columns. Use the CSV downloaded from the main admin panel.");const seen=new Set(),valid=[];for(let i=0;i<rows.length;i++){const vals=indexes.map(n=>(rows[i][n]||"").trim());const [registration_id,full_name,rawMobile,department,year]=vals;const mobile=rawMobile.replace(/\D/g,"").slice(-10);if(!registration_id||!full_name||mobile.length!==10)throw Error("Invalid student data on CSV row "+(i+2)+". Check registration ID, name and 10-digit mobile.");if(seen.has(registration_id))throw Error("Duplicate Registration ID in CSV: "+registration_id);seen.add(registration_id);valid.push({registration_id,full_name,mobile,department,year})}if(valid.length>1000)throw Error("Maximum 1,000 students per import. Split the CSV into smaller files.");return valid}
async function adminRequest(action,body={}){const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY,"x-admin-secret":state.adminKey},body:JSON.stringify({action,...body})});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||"Admin request failed");return d}
async function refreshGameAccess(){const d=await adminRequest("admin_game_status");$("reactionOfficialAttempts").value=Number(d.word_official_attempts||2);$("reactionAttemptsStatus").textContent="Current setting: "+Number(d.word_official_attempts||2)+" official attempts (plus 1 trial)";state.reactionOfficialAttempts=Number(d.word_official_attempts||2);state.gameAccess={cyber_escape:!!d.cyber_escape_enabled,word_deduction:!!d.word_deduction_enabled};for(const [game,prefix] of [["cyber_escape","cyber"],["word_deduction","reaction"]]){const enabled=state.gameAccess[game],status=$(prefix+"AccessStatus"),button=$(prefix+"GameToggle");status.textContent=enabled?"Enabled — students can play.":"Disabled — hidden from students.";button.textContent=enabled?"Disable Game":"Enable Game";button.classList.toggle("danger",enabled)}}
async function saveReactionOfficialAttempts(){const input=$("reactionOfficialAttempts"),status=$("reactionAttemptsStatus"),button=$("saveReactionAttempts"),value=Number(input.value);if(!Number.isInteger(value)||value<1||value>10){status.textContent="Enter a number from 1 to 10.";return}button.disabled=true;try{const d=await adminRequest("admin_set_word_official_attempts",{official_attempts:value});state.reactionOfficialAttempts=Number(d.word_official_attempts);status.textContent="Saved: "+state.reactionOfficialAttempts+" official attempts (plus 1 trial)."}catch(e){status.textContent="Could not save: "+e.message}finally{button.disabled=false}}
async function toggleGameAccess(game){const prefix=game==="cyber_escape"?"cyber":"reaction",button=$(prefix+"GameToggle");button.disabled=true;try{await adminRequest("admin_set_games_enabled",{game_code:game,enabled:!state.gameAccess[game]});await refreshGameAccess()}catch(e){$(prefix+"AccessStatus").textContent="Could not update: "+e.message}finally{button.disabled=false}}
async function unlockAdmin(e){e.preventDefault();const key=$("adminKey").value.trim();$("adminError").textContent="";try{state.adminKey=key;await adminRequest("admin_ping");sessionStorage.setItem("diq_admin_key",key);$("adminLoginForm").classList.add("hidden");$("adminTools").classList.remove("hidden");await refreshGameAccess()}catch(err){state.adminKey="";$("adminError").textContent=err.message==="ADMIN_NOT_CONFIGURED"?"Admin access is not configured on the server.":"Invalid admin access key."}}
function lockAdmin(){$("adminKey").value="";$("adminLoginForm").classList.remove("hidden");$("adminTools").classList.add("hidden");$("studentCsv").value="";$("csvInfo").textContent="No file selected.";$("csvPreview").classList.add("hidden");$("importCsvBtn").disabled=true;state.adminKey="";state.csvRows=[];sessionStorage.removeItem("diq_admin_key")}
$("adminLoginForm").addEventListener("submit",unlockAdmin);$("adminLock").addEventListener("click",lockAdmin);$("saveReactionAttempts").addEventListener("click",saveReactionOfficialAttempts);$("cyberGameToggle").addEventListener("click",()=>toggleGameAccess("cyber_escape"));$("reactionGameToggle").addEventListener("click",()=>toggleGameAccess("word_deduction"));
$("studentCsv").addEventListener("change",async e=>{const file=e.target.files?.[0];state.csvRows=[];$("importCsvBtn").disabled=true;$("importMessage").textContent="";$("csvPreview").classList.add("hidden");if(!file){$("csvInfo").textContent="No file selected.";return}try{if(file.size>2*1024*1024)throw Error("CSV file must be under 2 MB.");state.csvRows=parseCsv(await file.text());$("csvInfo").textContent=file.name+" · "+state.csvRows.length+" students ready";$("csvPreview").textContent="Preview: "+state.csvRows.slice(0,3).map(x=>x.registration_id+" — "+x.full_name).join(" | ")+(state.csvRows.length>3?" | …":"");$("csvPreview").classList.remove("hidden");$("importCsvBtn").disabled=false}catch(err){$("csvInfo").textContent=err.message;state.csvRows=[]}});
$("importCsvBtn").addEventListener("click",async()=>{if(!state.csvRows.length)return;const b=$("importCsvBtn");b.disabled=true;b.textContent="Importing…";$("importMessage").textContent="";try{const d=await adminRequest("admin_bulk_import",{students:state.csvRows});$("importMessage").textContent="Import complete: "+d.imported+" student records added or updated."; $("importMessage").className="import-message success";$("importCsvBtn").textContent="Import complete"}catch(err){$("importMessage").textContent=err.message;$("importMessage").className="import-message error";b.disabled=false;b.textContent="Try import again"}});
if(location.hash==="#admin"){show("admin");if(state.adminKey){$("adminKey").value=state.adminKey;adminRequest("admin_ping").then(async()=>{$("adminLoginForm").classList.add("hidden");$("adminTools").classList.remove("hidden");await refreshGameAccess()}).catch(()=>lockAdmin())}}

window.addEventListener("hashchange",()=>{if(location.hash==="#admin"){show("admin");if(state.adminKey){$("adminKey").value=state.adminKey;adminRequest("admin_ping").then(()=>{$("adminLoginForm").classList.add("hidden");$("adminTools").classList.remove("hidden")}).catch(()=>lockAdmin())}}else if(location.hash!=="#"){show(state.student?"dashboard":"login")}});
