require('dotenv').config();
const express = require('express');
const makeWASocket = require('@whiskeysockets/baileys').default;
const { useMultiFileAuthState, DisconnectReason, Browsers } = require('@whiskeysockets/baileys');
const { mainMenu, autoReply, commandReply } = require('./commands');
const fs = require('fs');
const path = require('path');

const app = express();
app.get('/', (_req,res)=>res.status(200).send('LASINDU MINI is running.'));
app.get('/health', (_req,res)=>res.json({ok:true,service:'LASINDU MINI'}));
app.listen(process.env.PORT || 3000, ()=>console.log('🌐 LASINDU MINI web service is ready.'));

const phone = String(process.env.WA_PHONE_NUMBER || '').replace(/\D/g,'');
const sessionDir = process.env.SESSION_DIR || './session';
let starting = false;
let pairingRequested = false;

async function startBot() {
 if(starting) return;
 starting = true;
 try {
   fs.mkdirSync(sessionDir,{recursive:true});
   const {state,saveCreds}=await useMultiFileAuthState(sessionDir);
   const sock=makeWASocket({
     auth:state,
     printQRInTerminal:false,
     browser:Browsers.ubuntu('LASINDU MINI'),
     connectTimeoutMs:60000,
     defaultQueryTimeoutMs:60000,
     markOnlineOnConnect:false,
     syncFullHistory:false
   });
   sock.ev.on('creds.update',()=>saveCreds().catch(err=>console.error('حفظ بيانات الجلسة فشل:',err.message)));
   sock.ev.on('connection.update', async ({connection,lastDisconnect,qr})=>{
     if(qr && !state.creds.registered && !pairingRequested) {
       pairingRequested=true;
       if(!/^[1-9]\d{6,14}$/.test(phone)) {
         console.error('ضع WA_PHONE_NUMBER في إعدادات Railway بصيغة دولية، أرقام فقط.');
       } else {
         try {
           const code=await sock.requestPairingCode(phone);
           console.log('\\n🔐 رمز ربط واتساب (صالح لفترة قصيرة): '+code+'\\n');
           console.log('في واتساب: الأجهزة المرتبطة ← ربط جهاز ← الربط برقم الهاتف.');
         } catch(e) {
           pairingRequested=false;
           console.error('تعذر إنشاء رمز الربط:',e.message);
         }
       }
     }
     if(connection==='open') {
       console.log('✅ تم الاتصال بواتساب بنجاح.');
       starting=false;
     }
     if(connection==='close') {
       const status=lastDisconnect?.error?.output?.statusCode;
       console.error('انقطع اتصال واتساب. رمز الحالة:',status);
       starting=false;
       if(status!==DisconnectReason.loggedOut) {
         setTimeout(()=>{pairingRequested=false;startBot().catch(console.error);},8000);
       } else {
         console.error('تم تسجيل الخروج. احذف جلسة الربط القديمة فقط إذا كنت تقصد إعادة الربط.');
       }
     }
   });
   sock.ev.on('messages.upsert',async ({messages,type})=>{
     if(type!=='notify')return;
     for(const msg of messages) {
       if(!msg.message || msg.key.fromMe)continue;
       const jid=msg.key.remoteJid;
       if(!jid || jid==='status@broadcast')continue;
       const m=msg.message;
       const text=(m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || '').trim();
       if(!text)continue;
       let reply=commandReply(text);
       if(!reply)reply=autoReply(text);
       if(reply) {
         try { await sock.sendMessage(jid,{text:reply},{quoted:msg}); }
         catch(e){console.error('تعذر إرسال الرد:',e.message);}
       }
     }
   });
 } catch(e) {
   starting=false;
   console.error('فشل تشغيل البوت:',e.stack||e.message);
   setTimeout(()=>startBot().catch(console.error),10000);
 }
}
startBot().catch(console.error);
