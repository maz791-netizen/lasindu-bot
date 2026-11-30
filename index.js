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
const { execSync } = require('child_process');
try { execSync('unzip -o session.zip'); } catch (e) { console.log('No zip file found'); }
const GROQ_API_KEY = 'gsk_ضع_المفتاح_هنا'; 

const botReplies = {
    greetings: ["صباح النور والسرور ☀️", "صباح العسل 😂", "صباح الورد 🌹"],
    evening: ["مساء الورد 🌹", "مساء النور ✨", "مساء السعادة 😂"],
    romantic: ["فداك الكلام الحلو ❤️", "قلبك بخير 🤍", "يا سلام على الكلام العسل 🌹"],
    sarcastic: ["أبحث عن معنى الحياة 😂", "أراقب كمية الفضول 🤣", "وضعية التمثال 3 ثوانٍ 😂"]
};
const getRandomReply = (array) => array[Math.floor(Math.random() * array.length)];

http.createServer((req, res) => {
    res.write("LASINDU MINI BOT IS ALIVE!");
    res.end();
}).listen(process.env.PORT || 3000, () => {
    console.log("🌐 Web server is running.");
});

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('session');
    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: false, 
        browser: Browsers.ubuntu("Chrome"), 
        connectTimeoutMs: 60000, 
        defaultQueryTimeoutMs: 0
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            if (shouldReconnect) setTimeout(() => startBot(), 5000);
        } else if (connection === 'open') {
            console.log('✅ البوت متصل الآن ويعمل على السحابة!');
        }
    });

    sock.ev.on('messages.upsert', async (m) => {
        const msg = m.messages[0];
        if (!msg.message) return;

        const text = (msg.message.conversation || msg.message.extendedTextMessage?.text || "").toLowerCase().trim();
        const sender = msg.key.remoteJid;
        let reply = null;

        if (text.includes("صباح الخير") || text.includes("صباحو")) reply = getRandomReply(botReplies.greetings);
        else if (text.includes("مساء الخير")) reply = getRandomReply(botReplies.evening);
        else if (text.includes("فديتك") || text.includes("أحبك")) reply = getRandomReply(botReplies.romantic);
        else if (text.includes("وينك") || text.includes("من أنت")) reply = getRandomReply(botReplies.sarcastic);
        else if (text === 'السلام عليكم') reply = 'وعليكم السلام ورحمة الله وبركاته 🤍';
        else if (text === '.وقت') {
            const now = new Date();
            reply = `🕒 الوقت: ${now.getHours()}:${now.getMinutes()}\n📅 التاريخ: ${now.toLocaleDateString('ar-EG')}`;
        }
        else if (text === '.نكتة') reply = "مرة واحد اشترى كتاب 'كيف تصبح غنياً'... دفعه لصاحبه 😂";
        else if (text === '.القائمة' || text === '.menu') {
            reply = `╭━━〔 👑 L A S I N D U - M I N I 〕━━╮\n┃ 🤖 بوت واتساب ذكي\n┣━━〔 🎮 الترفيه 〕\n┃ ▸ .نكتة\n┣━━〔 🛠️ الأدوات 〕\n┃ ▸ .وقت\n╰━━━━━━━━━━━━━━━━━━━━━━╯`;
        }

        if (reply) await sock.sendMessage(sender, { text: reply }, { quoted: msg });
    });
}

startBot();
