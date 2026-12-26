// Vul hieronder de instellingen van jouw Firebase-webapp in.
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyC8GOi5NBHchQbAqj94T_ZLCGqAl5FG3Vs",
  authDomain: "e-kerstdag.firebaseapp.com",
  databaseURL: "https://e-kerstdag-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "e-kerstdag",
  storageBucket: "e-kerstdag.firebasestorage.app",
  messagingSenderId: "1073860249357",
  appId: "1:1073860249357:web:07a6d538238558787e9244",
  measurementId: "G-P89RXBCD5Y"
};
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import { getDatabase, ref, get, set, onValue, runTransaction } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js';
const firebaseConfig = {
  apiKey: 'VUL_HIER_IN',
  authDomain: 'VUL_HIER_IN',
  databaseURL: 'VUL_HIER_IN',
  projectId: 'VUL_HIER_IN',
  appId: 'VUL_HIER_IN'
};
const $ = id => document.getElementById(id);
const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getDatabase(app);
let uid, room, role, stop, current = null, busy = false;
const err = e => { console.error(e); $('error').textContent = 'Fout: ' + (e.message || String(e)); };
const roomRef = code => ref(db, `rooms/${code}`);
const makeCode = () => { const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(6)), n=>alphabet[n%alphabet.length]).join(''); };
async function init() { const user = await signInAnonymously(auth); uid=user.user.uid; }
const ready = init().catch(err);
function show(code, isHost) {
  room=code;role=isHost?'host':'player';$('setup').classList.add('hidden');$('game').classList.remove('hidden');$('roomLabel').textContent='Kamer: '+code;
  $('buzz').classList.toggle('hidden',isHost);$('next').classList.toggle('hidden',!isHost);
  stop=onValue(roomRef(code),snap=>{
    const data=snap.val();current=data;
    if(!data){$('status').textContent='Kamer bestaat niet meer.';$('buzz').disabled=true;$('next').disabled=true;return;}
    const names=Object.values(data.players||{});
    $('count').textContent=`${names.length} van 6 spelers: ${names.join(', ')}`;
    $('status').textContent=data.winner ? `🏆 ${data.winner.name} mag antwoorden!` : '🎤 Stel de vraag. Klaar om te drukken!';
    $('buzz').disabled=isHost || !!data.winner || !data.players?.[uid] || busy;
    $('next').disabled=!isHost;
  },err);
}
$('create').addEventListener('click',async()=>{
 try{await ready;$('error').textContent='';let code;
 for(let i=0;i<8;i++){const candidate=makeCode();const result=await runTransaction(roomRef(candidate),old=>old===null?{host:uid,players:{},winner:false,round:1}:undefined,{applyLocally:false});if(result.committed){code=candidate;break;}}
 if(!code)throw Error('Geen vrije kamer gevonden. Probeer opnieuw.');show(code,true);
 }catch(e){err(e);}
});
$('join').addEventListener('click',async()=>{
 try{await ready;$('error').textContent='';const code=$('code').value.trim().toUpperCase(),name=$('name').value.trim();
 if(!/^[A-HJ-NP-Z2-9]{6}$/.test(code))throw Error('Vul een geldige kamercode van 6 tekens in.');
 if(!name||name.length>24)throw Error('Vul een naam van maximaal 24 tekens in.');
 const r=ref(db,`rooms/${code}/players`);
 const result=await runTransaction(r,players=>{
   players=players||{};
   if(!players[uid] && Object.keys(players).length>=6)return;
   return {...players,[uid]:name};
 },{applyLocally:false});
 if(!result.committed)throw Error('Kamer niet gevonden of al vol.');show(code,false);
 }catch(e){err(e);}
});
$('buzz').addEventListener('click',async()=>{
 if(busy||!current||current.winner||!current.players?.[uid])return;
 busy=true;$('buzz').disabled=true;
 try{const r=ref(db,`rooms/${room}/winner`);await runTransaction(r,old=>old===false?{uid,name:current.players[uid]}:undefined,{applyLocally:false});}
 catch(e){err(e);}finally{busy=false;if(current&&!current.winner)$('buzz').disabled=false;}
});
$('next').addEventListener('click',async()=>{
 try{if(!current||current.host!==uid)throw Error('Alleen de quizmaster mag resetten.');
 await set(ref(db,`rooms/${room}/winner`),false);
 }catch(e){err(e);}
});
$('leave').addEventListener('click',()=>{if(stop)stop();location.reload();});
