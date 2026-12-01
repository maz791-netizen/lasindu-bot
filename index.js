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
const AdmZip = require('adm-zip'); // مكتبة فك الضغط الجديدة

// فك ضغط الجلسة برمجياً (لأن السيرفر لا يحتوي على unzip)
try {
    const zip = new AdmZip('session.zip');
    zip.extractAllTo('./', true);
    console.log('✅ تم فك ضغط الجلسة بنجاح');
} catch (e) { console.log('⚠️ لم يتم العثور على ملف الجلسة أو أنه مفكوك مسبقاً'); }

// 🔒 المفتاح يُقرأ الآن من إعدادات Railway
const GROQ_API_KEY = process.env.GROQ_API_KEY; 

// 🌟 قاعدة بيانات الردود التلقائية
const botReplies = {
    greetings: ["صباح النور والسرور ☀️", "صباح العسل 😂", "صباح الورد 🌹", "صباحك سكر يا عسل 🍯", "صباحك فل وياسمين ✨"],
    evening: ["مساء الورد 🌹", "مساء النور ✨", "مساء السعادة 😂", "مساءك نور وسرور يا طيب 🌙", "مساءك فل وكادي 🦋"],
    romantic: ["فداك الكلام الحلو ❤️", "قلبك بخير 🤍", "يا سلام على الكلام العسل 🌹", "عيونك الحلوة يا ذوق 😍", "لبيه يا صاحب القلب الطيب ❤️", "تدلل يا عمري 🌸"],
    sarcastic: ["أبحث عن معنى الحياة 😂", "أراقب كمية الفضول 🤣", "وضعية التمثال 3 ثوانٍ 😂", "أنا الذي دخل المجموعة فارتفعت نسبة الذكاء 😂", "أسكت أنا أفكر حالياً 🤔", "لا تزعل مني بس أنت اللي سألت 😂"],
    laugh: ["ضحكتك وصلت، بس لا تنسَ تشاركنا السبب 😂", "هههههه الله يسعدك 😂", "ضحكة حلوة صراحة 🤣"],
    mazen: [
        "تفضل يا عزيزي أمر تدلل، أخوك المبرمج مازن تحت خدمتك في أي وقت 🤍✨",
        "يا هلا بمازن، صاحب البوت والمبرمج الأسطوري! تحت أمرك يا غالي 👑",
        "مازن؟ هذا الاسم اللي يرفع الراس! تفضل يا طيب وش تطلب؟ 🤍"
    ],
    hello: ["أهلاً وسهلاً 🌹", "هلا والله ومليون غلا ✨", "أهلاً بك، نورت المكان 🤍"],
    bye: ["في أمان الله 🤍", "إلى اللقاء ✨", "ليلة سعيدة 🌙", "مع السلامة يا غالي 👋"],
    missing: ["الغياب طال، وين كنت مخفي نفسك؟ 😂", "اشتقنا لك والله، نورت المكان ✨", "أنا موجود دايماً، بس أنت اللي تغيب 🤍"]
};

const getRandomReply = (array) => array[Math.floor(Math.random() * array.length)];

const jokes = ["مرة واحد اشترى كتاب 'كيف تصبح غنياً'... دفعه لصاحبه 😂", "واحد راح للطبيب قاله: كل ما آكل موز يطلع لي في راسي! قاله: جرب تاكله من فمك 🤣"];
const riddles = ["ما هو الشيء الذي كلما زاد نقص؟ (العمر)", "ما هو الشيء الذي يكتب ولا يقرأ؟ (القلم)"];
const facts = ["هل تعلم أن النمل لا ينام؟", "هل تعلم أن العسل لا يفسد أبداً؟"];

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
    });

    sock.ev.on('messages.upsert', async (m) => {
        const msg = m.messages[0];
        if (!msg.message) return;
        
        let text = (msg.message.conversation || msg.message.extendedTextMessage?.text || "").toLowerCase().trim();
        const sender = msg.key.remoteJid;
        let reply = null;

        if (text.includes("مازن") || text.includes("يا مازن")) reply = getRandomReply(botReplies.mazen);
        else if (text.includes("صباح الخير") || text.includes("صباحو")) reply = getRandomReply(botReplies.greetings);
        else if (text.includes("مساء الخير")) reply = getRandomReply(botReplies.evening);
        else if (text.includes("فديتك") || text.includes("أحبك") || text.includes("حبيبي")) reply = getRandomReply(botReplies.romantic);
        else if (text.includes("وينك") || text.includes("اشتقت لك")) reply = getRandomReply(botReplies.missing);
        else if (text.includes("كيفك") || text.includes("كيف حالك") || text.includes("الو") || text.includes("هلا") || text.includes("السلام عليكم")) reply = getRandomReply(botReplies.hello);
        else if (text.includes("مع السلامة") || text.includes("باي") || text.includes("تصبح على خير")) reply = getRandomReply(botReplies.bye);
        else if (text.includes("من أنت")) reply = getRandomReply(botReplies.sarcastic);
        else if (text.includes("ههههه") || text.includes("هههه")) reply = getRandomReply(botReplies.laugh);

        else if (text === '.وقت') {
            const now = new Date();
            reply = `🕒 الوقت: ${now.getHours()}:${now.getMinutes()}\n📅 التاريخ: ${now.toLocaleDateString('ar-EG')}`;
        }
        else if (text === '.نكتة' || text === '.نكته') reply = getRandomReply(jokes);
        else if (text === '.لغز') reply = getRandomReply(riddles);
        else if (text === '.حقيقة') reply = getRandomReply(facts);
        else if (text === '.حظ') reply = `🎲 حظك اليوم: ${getRandomReply(['ممتاز جداً ⭐⭐⭐⭐⭐', 'جيد جداً ⭐⭐⭐⭐', 'جيد ⭐⭐⭐', 'عادي ⭐⭐', 'يحتاج صبر ⭐'])}`;

        else if (text.startsWith('.ai ') || text.startsWith('.ذكاء ')) {
            const prompt = text.slice(4).trim();
            if (!prompt) reply = '🧠 يرجى كتابة سؤالك.';
            else {
                try {
                    await sock.sendMessage(sender, { text: '⏳ جاري التفكير...' }, { quoted: msg });
                    const response = await axios.post('https://api.groq.com/openai/v1/chat/completions', {
                        model: "llama3-8b-8192",
                        messages: [{ role: "system", content: "أنت بوت ذكي اسمك LASINDU MINI، مبرمجك مازن الزبير. أجب بالعربية بأسلوب مفيد ومرح." }, { role: "user", content: prompt }]
                    }, { headers: { 'Authorization': `Bearer ${GROQ_API_KEY}`, 'Content-Type': 'application/json' } });
                    reply = `🤖 *LASINDU MINI AI:*\n\n${response.data.choices[0].message.content}`;
                } catch (error) { reply = '❌ خطأ في الاتصال بالذكاء الاصطناعي. تأكد من مفتاح API.'; }
            }
        }

        else if (text === '.القائمة' || text === '.menu' || text === '.اوامر') {
            reply = `╭━━〔 👑 L A S I N D U - M I N I 〕━━╮\n┃ 🤖 بوت ذكي ومتعدد الخدمات\n┃ 👨‍💻 المبرمج: مازن الزبير\n┣━━〔 🧠 الذكاء الاصطناعي 〕\n┃ ▸ .ai [سؤالك]\n┣━━〔 🎮 الترفيه 〕\n┃ ▸ .نكتة | .لغز | .حقيقة\n┣━━〔 🛠️ الأدوات 〕\n┃ ▸ .وقت\n┣━━〔 💬 الردود التلقائية 〕\n┃ ▸ تعمل تلقائياً (مازن، صباح، حب...)\n╰━━━━━━━━━━━━━━━━━━━━━━╯`;
        }

        if (reply) await sock.sendMessage(sender, { text: reply }, { quoted: msg });
    });
}

startBot();
