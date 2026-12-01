/*
╔══════════════════════════════════════╗
║        LASINDU MINI BOT             ║
║        Programmer: Mazen Al-Zubair  ║
║        المبرمج: مازن الزبير         ║
║        جميع الحقوق محفوظة           ║
╚══════════════════════════════════════╝
*/

const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, Browsers, delay } = require('@whiskeysockets/baileys');
const axios = require('axios');
const http = require('http');

// 🔒 المفتاح يُقرأ الآن من إعدادات Railway
const GROQ_API_KEY = process.env.GROQ_API_KEY; 

http.createServer((req, res) => { res.write("LASINDU MINI BOT IS ALIVE!"); res.end(); }).listen(process.env.PORT || 3000, () => { console.log("🌐 Web server is running."); });

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('session');
    const sock = makeWASocket({ auth: state, printQRInTerminal: false, browser: Browsers.ubuntu("Chrome"), connectTimeoutMs: 60000, defaultQueryTimeoutMs: 0 });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            if (shouldReconnect) setTimeout(() => startBot(), 5000);
        } else if (connection === 'open') {
            console.log('✅ البوت متصل الآن ويعمل!');
        }
        
        // طلب رمز الاقتران إذا لم يكن هناك جلسة
        if (!sock.authState.creds.registered && connection === 'connecting') {
            const phoneNumber = "967784693919";
            console.log('📱 جاري تجهيز طلب رمز الاقتران للرقم:', phoneNumber);
            await delay(5000);
            try {
                const code = await sock.requestPairingCode(phoneNumber);
                console.log('\n╭━━〔 👑 L A S I N D U - M I N I 〕━━╮');
                console.log(`┃ 🔑 رمز الاقتران: ${code.match(/.{1,4}/g).join('-')}`);
                console.log('╰━━━━━━━━━━━━━━━━━━━━━━╯\n');
            } catch (error) { console.log('❌ خطأ في طلب الرمز'); }
        }
    });

    // (هنا سنضع الردود والأوامر لاحقاً، المهم الآن أن يتصل)
    sock.ev.on('messages.upsert', async (m) => {
        const msg = m.messages[0];
        if (!msg.message) return;
        let text = (msg.message.conversation || msg.message.extendedTextMessage?.text || "").toLowerCase().trim();
        const sender = msg.key.remoteJid;
        
        if (text === 'السلام عليكم') {
            await sock.sendMessage(sender, { text: 'وعليكم السلام ورحمة الله 🤍' }, { quoted: msg });
        }
    });
}

startBot();
