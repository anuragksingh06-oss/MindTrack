import 'dotenv/config';  // ← add this first
import express from 'express';
import cors from 'cors';
import nodemailer from 'nodemailer';

const app = express();
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

// Store OTPs temporarily in memory
const otpStore = new Map();

app.post('/api/send-otp', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required' });

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  otpStore.set(email, { otp, expiresAt: Date.now() + 5 * 60 * 1000 });

  try {
    await transporter.sendMail({
      from: `"MindTrack AI" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: 'Your MindTrack Verification Code',
      html: `
        <div style="font-family:sans-serif;max-width:400px;margin:auto;padding:32px;background:#f8fafc;border-radius:16px">
          <h2 style="color:#0ea5e9;margin-bottom:8px">MindTrack Pro</h2>
          <p style="color:#64748b">Your verification code is:</p>
          <div style="font-size:36px;font-weight:900;letter-spacing:0.3em;text-align:center;padding:24px;background:white;border-radius:12px;border:1px solid #e2e8f0;margin:16px 0;color:#0f172a">
            ${otp}
          </div>
          <p style="color:#94a3b8;font-size:12px">This code expires in 5 minutes. Do not share it with anyone.</p>
        </div>
      `,
    });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to send email' });
  }
});

app.post('/api/verify-otp', (req, res) => {
  const { email, otp } = req.body;
  const record = otpStore.get(email);

  if (!record) return res.status(400).json({ error: 'No OTP found for this email' });
  if (Date.now() > record.expiresAt) {
    otpStore.delete(email);
    return res.status(400).json({ error: 'OTP expired' });
  }
  if (record.otp !== otp) return res.status(400).json({ error: 'Invalid OTP' });

  otpStore.delete(email);
  res.json({ success: true });
});

app.listen(3001, () => console.log('MindTrack server running on http://localhost:3001'));