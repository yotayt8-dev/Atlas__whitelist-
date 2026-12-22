const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || 'https://discord.com/api/webhooks/1585011616468963429/v4fSAT_HsNGi4BGVeCEIrZcKUeid9aQ75Zr8CZq5Dg_mTMFzDBcg9Pjiu21MNWRDgtpt';

app.use(express.json({ limit: '30kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const lastSubmitByIp = new Map();

app.post('/api/whitelist', async (req, res) => {
  try {
    if (!DISCORD_WEBHOOK_URL || DISCORD_WEBHOOK_URL.includes('ID/TOKEN')) {
      return res.status(500).json({ ok: false, error: 'Webhook ما مقادش فـ السيرفر.' });
    }

    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    if (now - (lastSubmitByIp.get(ip) || 0) < 30000) {
      return res.status(429).json({ ok: false, error: 'تسنا 30 ثانية عاد عاود صيفط.' });
    }

    const {
      gender,
      orientation,
      firstName,
      lastName,
      dob,
      nationality,
      discordTag,
      mtaSerial,
      weight,
      height,
      backstory
    } = req.body || {};

    if (!firstName || !lastName || !dob || !discordTag || !mtaSerial || !backstory) {
      return res.status(400).json({ ok: false, error: 'عمّر جميع الخانات المطلوبة.' });
    }

    const clean = (v, max = 300) => String(v || '').trim().slice(0, max);

    const story = clean(backstory, 1000);
    const embed = {
      title: `📋 طلب Whitelist جديد — ${clean(firstName, 40)}${clean(lastName, 40)}`,
      color: 0xef4444,
      fields: [
        { name: 'Discord', value: `\`${clean(discordTag, 80)}\``, inline: true },
        { name: 'MTA Serial', value: `\`${clean(mtaSerial, 80)}\``, inline: true },
        { name: 'Gender / الجنس', value: clean(gender, 40), inline: true },
        { name: 'Orientation / التوجه', value: clean(orientation, 40), inline: true },
        { name: 'Date of Birth / الميلاد', value: clean(dob, 20), inline: true },
        { name: 'Nationality / الجنسية', value: clean(nationality, 40), inline: true },
        { name: 'Weight / الوزن', value: `${clean(weight, 10)} kg`, inline: true }, { name: 'Height / الطول', value: `${clean(height, 10)} cm`, inline: true },
        { name: 'Backstory / قصة الشخصية', value: story, inline: false }
      ],
      footer: { text: 'Vagos PvP • Character Identity System' },
      timestamp: new Date().toISOString()
    };

    const response = await fetch(DISCORD_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'Vagos PvP Whitelist',
        embeds: [embed]
      })
    });

    if (!response.ok) {
      return res.status(502).json({ ok: false, error: 'وقع مشكل فـ إرسال الطلب لـ Discord.' });
    }

    lastSubmitByIp.set(ip, now);
    return res.json({ ok: true, message: 'تّصيفط طلبك بنجاح! انضم لـ Discord باش تدوز المقابلة.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ ok: false, error: 'خطأ داخلي فـ السيرفر.' });
  }
});

app.listen(PORT, () => {
  console.log(`Whitelist site running on http://localhost:${PORT}`);
});