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

// 🌟 قاعدة بيانات الشخصية (الردود العشوائية)
const botReplies = {
    greetings: [
        "صباح النور والسرور، منوّر يا صاحب المزاج الجميل ☀️",
        "صباح العسل، من صحى بدري يستحق جائزة النوم الإضافي 😂",
        "صباح الورد، جعل يومكم مليئًا بالأخبار الحلوة.",
        "صباحكم سعادة، والبوت يطالب بفنجان قهوة افتراضي ☕"
    ],
    evening: [
        "مساء الورد لأصحاب القلوب الطيبة 🌹",
        "مساء النور، أين اختفيتم طوال النهار؟",
        "مساء السعادة، والباقي على الله 😂",
        "مساءكم راحة وطمأنينة وأخبار جميلة."
    ],
    romantic: [
        "فداك الكلام الحلو وصاحبه 😂❤️",
        "قلبك بخير، بس لا توزعه على المجموعة كلها 😂",
        "الروح غالية، انتبه عليها يا جميل 🤍",
        "يا سلام على الكلام العسل 🌹"
    ],
    sarcastic: [
        "موجود، بس كنت أبحث عن معنى الحياة 😂",
        "أراقب كمية الفضول الموجودة في المجموعة 🤣",
        "حاضر، سأدخل وضعية التمثال لمدة ثلاث ثوانٍ 😂",
        "أنا الذي دخل المجموعة فارتفعت نسبة الذكاء الاصطناعي 😂"
    ]
};

const getRandomReply = (array) => array[Math.floor(Math.random() * array.length)];

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('session');
    
    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: false, 
        browser: Browsers.ubuntu("Chrome"), 
        connectTimeoutMs: 60000, 
        defaultQueryTimeoutMs: 0,
        keepAliveIntervalMs: 10000
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect } = update;
        
        if (connection === 'connecting') {
            console.log('⏳ جاري الاتصال بسيرفرات واتساب، يرجى الانتظار...');
        }

        if (connection === 'open') {
            console.log('\n✅ تم الاتصال بنجاح! شخصية LASINDU MINI استيقظت الآن.');
        }

        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('⚠️ تم قطع الاتصال، جاري إعادة المحاولة...');
            if (shouldReconnect) {
                setTimeout(() => startBot(), 5000); 
            }
        }

        // طلب رمز الاقتران فقط إذا لم يتم الربط مسبقاً
        if (!sock.authState.creds.registered && connection === 'connecting') {
            const phoneNumber = "967784693919"; // رقمك المسجل
            console.log('📱 جاري تجهيز طلب رمز الاقتران للرقم:', phoneNumber);
            await delay(8000); 
            
            try {
                const code = await sock.requestPairingCode(phoneNumber);
                console.log('\n╭━━〔 👑 L A S I N D U - M I N I 〕━━╮');
                console.log('┃ 🤖 بوت واتساب ذكي ومتعدد الخدمات');
                console.log('┃ 👨‍💻 المبرمج: مازن الزبير');
                console.log('┃ 🔑 رمز الاقتران الخاص بك:');
                console.log(`┃ 👉 ${code.match(/.{1,4}/g).join('-')} 👈 ┃`);
                console.log('╰━━━━━━━━━━━━━━━━━━━━━━╯\n');
            } catch (error) {
                console.log('❌ حدث خطأ أثناء طلب الرمز.', error.message);
            }
        }
    });

    // 🧠 نظام الاستماع والردود الذكية
    sock.ev.on('messages.upsert', async (m) => {
        const msg = m.messages[0];
        if (!msg.message) return; // تم التعديل ليرد على رسائلك أنت أيضاً للتجربة

        const text = (msg.message.conversation || msg.message.extendedTextMessage?.text || "").toLowerCase().trim();
        const sender = msg.key.remoteJid;

        let reply = null;

        // 1. الردود التلقائية
        if (text.includes("صباح الخير") || text.includes("صباحو") || text.includes("صباح النور")) {
            reply = getRandomReply(botReplies.greetings);
        } 
        else if (text.includes("مساء الخير") || text.includes("مساء النور")) {
            reply = getRandomReply(botReplies.evening);
        }
        else if (text.includes("فديتك") || text.includes("يا قلبي") || text.includes("أحبك") || text.includes("حبيبي") || text.includes("حبيبتي")) {
            reply = getRandomReply(botReplies.romantic);
        }
        else if (text.includes("وينك") || text.includes("ماذا تفعل") || text.includes("يا مازن") || text.includes("من أنت")) {
            reply = getRandomReply(botReplies.sarcastic);
        }
        else if (text === 'السلام عليكم' || text === 'سلام') {
            reply = 'وعليكم السلام ورحمة الله وبركاته 🤍\nأنا بوت LASINDU MINI، تحت أمرك!';
        }
        
        // 2. الأدوات (الوقت)
        else if (text === '.وقت' || text === '.الوقت') {
            const now = new Date();
            reply = `🕒 الوقت الحالي بتوقيتك المحلي:\nالساعة: ${now.getHours()}:${now.getMinutes()}\nالتاريخ: ${now.toLocaleDateString('ar-EG')}`;
        }
        
        // 3. الترفيه (النكتة)
        else if (text === '.نكته' || text === '.نكتة') {
            const jokes = [
                "قالوا للبخيل: لو عندك مليون دولار شو تعمل؟ قال: أعدهم للتأكد أنهم مليون 😂",
                "مرة واحد اشترى كتاب اسمه 'كيف تصبح غنياً'... دفعه لصاحبه وقاله اقرأه وردلي هو 😂",
                "واحد راح للطبيب قاله: يا دكتور كل ما آكل موز يطلع لي في راسي! قاله الدكتور: جرب تاكله من فمك مش من فوق راسك 🤣"
            ];
            reply = getRandomReply(jokes);
        }

        // 4. الذكاء الاصطناعي
        else if (text.startsWith('.ai ') || text.startsWith('.ذكاء ')) {
            const prompt = text.slice(4).trim();
            if (!prompt) {
                reply = '🧠 يرجى كتابة سؤالك بعد الأمر.\nمثال: .ai ما هي عاصمة اليابان؟';
            } else {
                try {
                    await sock.sendMessage(sender, { text: '⏳ جاري التفكير...' }, { quoted: msg });
                    
                    // ⚠️ ضع مفتاح API الخاص بك هنا ⚠️
                    const apiKey = 'gsk_ضع_المفتاح_الذي_نسخته_هنا'; 
                    
                    const response = await axios.post('https://api.groq.com/openai/v1/chat/completions', {
                        model: "llama3-8b-8192",
                        messages: [
                            { role: "system", content: "أنت بوت واتساب ذكي اسمك LASINDU MINI، مبرمجك مازن الزبير. تجيب باللغة العربية بأسلوب مفيد، مختصر، ومرح." },
                            { role: "user", content: prompt }
                        ]
                    }, {
                        headers: {
                            'Authorization': `Bearer ${apiKey}`,
                            'Content-Type': 'application/json'
                        }
                    });

                    const aiReply = response.data.choices[0].message.content;
                    reply = `🤖 *LASINDU MINI AI:*\n\n${aiReply}`;
                    
                } catch (error) {
                    console.log(error);
                    reply = '❌ حدث خطأ في الاتصال بالذكاء الاصطناعي. تأكد من مفتاح الـ API.';
                }
            }
        }

        // 5. القائمة الفخمة
        else if (text === '.القائمة' || text === '.menu' || text === '.اوامر') {
            reply = `╭━━〔 👑 L A S I N D U - M I N I 〕━━╮
┃
┃ 🤖 بوت واتساب ذكي ومتعدد الخدمات
┃
┃ 👨‍💻 المبرمج: مازن الزبير
┃ 🌐 اللغة: عربي | English
┃ ⚡ الإصدار: 1.0
┃
┃ ✨ أهلاً بك في قائمة الأوامر ✨
┃
┣━━〔 🧠 الذكاء الاصطناعي 〕
┃ ▸ .ai (للتحدث مع الذكاء)
┃ ▸ .ترجم (قريباً)
┃ ▸ .لخص (قريباً)
┃
┣━━〔 💬 الردود التلقائية 〕
┃ ▸ تعمل تلقائياً (صباح الخير، أحبك...)
┃
┣━━〔 🎮 الترفيه 〕
┃ ▸ .نكتة
┃
┣━━〔 🛠️ الأدوات 〕
┃ ▸ .وقت
┃
┣━━〔 👑 الإدارة 〕
┃ ▸ قريباً...
┃
┃ © جميع الحقوق محفوظة
┃ للمبرمج مازن الزبير
╰━━━━━━━━━━━━━━━━━━━━━━╯`;
        }

        // إرسال الرد
        if (reply) {
            await sock.sendMessage(sender, { text: reply }, { quoted: msg });
        }
    });
}

startBot();
