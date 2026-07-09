require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

// إعدادات الـ CORS الكاملة لصفحة التحضيرات
app.use(cors({ 
    origin: '*', 
    methods: ['GET', 'POST'], 
    allowedHeaders: ['Content-Type', 'Authorization'] 
}));

app.use(express.json());

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const PORT = 3001; // منفذ سيرفر التحضيرات المنفصل

// الدالة الموحدة للاتصال بـ Groq
async function callGroqAI(prompt) {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${GROQ_API_KEY}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [{ role: "user", content: prompt }]
        })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "فشل الاتصال بـ Groq");
    return data.choices[0].message.content;
}

// دالة فك التشفير الذكي لبيانات التحضير القادمة من الـ HTML
function extractPrompt(req) {
    let prompt = "";
    if (req.body) {
        if (req.body.parts && req.body.parts[0]) {
            prompt = req.body.parts[0].text;
        } else if (req.body.contents && req.body.contents[0] && req.body.contents[0].parts && req.body.contents[0].parts[0]) {
            prompt = req.body.contents[0].parts[0].text;
        } else {
            prompt = req.body.prompt || req.body.message || req.body.text || req.body.query;
        }
    }
    return prompt;
}

// مسار صانع التحضيرات الرئيسي (تم إصلاح القوس هنا)
app.post('/api/generate-prep', async (req, res) => {
    try {
        const prompt = extractPrompt(req);
        console.log("📥 [prep-server] جاري تحضير الدرس للنص:", prompt ? prompt.substring(0, 60) + "..." : "فارغ");
        
        if (!prompt) throw new Error("لم يتم استقبال أي نص للتحضير");
        
        const aiResponse = await callGroqAI(prompt);
        
        // إرجاع الرد بكل الصيغ لضمان قراءته بنجاح
        res.json({ 
            text: aiResponse,
            reply: aiResponse,
            message: aiResponse,
            candidates: [{ content: { parts: [{ text: aiResponse }] } }]
        });
    } catch (error) {
        console.error("❌ خطأ في سيرفر التحضيرات:", error.message);
        res.status(500).json({ error: error.message });
    }
}); // القوس المقفول صح هنا 🎯

app.listen(PORT, () => {
    console.log(`==================================================`);
    console.log(`🚀 [بريب سيرفر] شغال ومنفصل تماماً ومستعد للتحضيرات!`);
    console.log(`🎯 الرابط الحالي: http://localhost:${PORT}/api/generate-prep`);
    console.log(`==================================================`);
});