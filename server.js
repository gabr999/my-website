require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors({ origin: '*', methods: ['GET', 'POST'], allowedHeaders: ['Content-Type'] }));
app.use(express.json());

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const PORT = process.env.PORT || 3000;

// دالة الاتصال بـ Groq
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

// 🎯 دالة المستشار الذكي - فك تشفير مصفوفة جوجل المعقدة
app.post('/api/advisor-chat', async (req, res) => {
    try {
        let prompt = "";

        // فك الهيكل المعقد: req.body.contents[0].parts[0].text أو req.body.parts[0].text
        if (req.body && req.body.parts && req.body.parts[0]) {
            prompt = req.body.parts[0].text;
        } else if (req.body && req.body.contents && req.body.contents[0] && req.body.contents[0].parts && req.body.contents[0].parts[0]) {
            prompt = req.body.contents[0].parts[0].text;
        } else {
            // كاحتياطي لو أرسلت بالطريقة العادية
            prompt = req.body.prompt || req.body.message || req.body.text;
        }

        console.log("📥 النص المستخلص بنجاح من الهيكل المعقد:", prompt);

        if (!prompt) {
            throw new Error("لم يتم العثور على نص السؤال داخل الطلب");
        }

        const aiResponse = await callGroqAI(prompt);
        
        // إرسال الرد بالصيغة العادية وصيغة كانديديتس (لإرضاء الـ HTML تماماً)
        res.json({ 
            text: aiResponse,
            reply: aiResponse,
            candidates: [{ content: { parts: [{ text: aiResponse }] } }]
        }); 

    } catch (error) {
        console.error("❌ خطأ داخل السيرفر:", error.message);
        res.status(500).json({ 
            error: error.message, 
            candidates: [{ content: { parts: [{ text: "عذراً يا غالي، حدث خطأ في معالجة طلبك." }] } }] 
        });
    }
});

// مسار صانع الاختبارات
app.post('/api/generate-exam', async (req, res) => {
    try { res.json({ text: await callGroqAI(req.body.prompt || req.body.message) }); } 
    catch (error) { res.status(500).json({ error: error.message }); }
});

// مسار صانع التحضيرات
app.post('/api/generate-prep', async (req, res) => {
    try { res.json({ text: await callGroqAI(req.body.prompt || req.body.message) }); } 
    catch (error) { res.status(500).json({ error: error.message }); }
});

app.listen(PORT, () => {
    console.log(`==================================================`);
    console.log(`🚀 السيرفر فك الشفرة وشغال بنجاح 100%!`);
    console.log(`==================================================`);
});