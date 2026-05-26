const nodemailer = require('nodemailer');

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function createTransporter() {
  // Validate config
  if (!process.env.EMAIL_USER || process.env.EMAIL_USER === 'your_gmail@gmail.com') {
    return null; // Not configured — fall back to console
  }
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS   // Must be a Gmail App Password
    }
  });
}

function otpEmailHTML(otp, email) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Email Verification</title>
</head>
<body style="margin:0;padding:0;background:#f0f4f8;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f4f8;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="520" cellpadding="0" cellspacing="0" style="background:white;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#1e3a5f,#2563eb);padding:36px 40px;text-align:center;">
              <div style="font-size:40px;margin-bottom:10px;">🎓</div>
              <h1 style="color:white;margin:0;font-size:24px;font-weight:800;letter-spacing:-0.5px;">My School</h1>
              <p style="color:rgba(255,255,255,0.75);margin:6px 0 0;font-size:14px;">E-Learning Platform</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              <h2 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#0f172a;">Verify Your Email</h2>
              <p style="margin:0 0 28px;font-size:15px;color:#64748b;line-height:1.6;">
                Hi there! Use the code below to complete your registration on My School.
                This code expires in <strong>5 minutes</strong>.
              </p>
              <!-- OTP Box -->
              <div style="background:#f0f4ff;border:2px dashed #2563eb;border-radius:16px;padding:28px;text-align:center;margin-bottom:28px;">
                <p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:1px;">Your Verification Code</p>
                <div style="font-size:48px;font-weight:900;letter-spacing:12px;color:#2563eb;font-family:monospace;">${otp}</div>
              </div>
              <p style="margin:0 0 8px;font-size:13px;color:#94a3b8;">
                If you didn't request this, you can safely ignore this email.
              </p>
              <p style="margin:0;font-size:13px;color:#94a3b8;">
                Registering as: <strong style="color:#374151;">${email}</strong>
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;padding:20px 40px;border-top:1px solid #e2e8f0;text-align:center;">
              <p style="margin:0;font-size:12px;color:#94a3b8;">© 2026 My School · Final Year Project</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendOTPEmail(email, otp) {
  // Always log to console for dev visibility
  console.log('\n📧 ===== OTP =====');
  console.log(`To: ${email}  |  Code: ${otp}`);
  console.log('==================\n');

  const transporter = createTransporter();

  if (!transporter) {
    console.warn('⚠  EMAIL_USER not configured in .env — OTP only shown in console.');
    return { sent: false, otp }; // Return OTP so frontend can show it in dev
  }

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || `My School <${process.env.EMAIL_USER}>`,
      to: email,
      subject: `${otp} is your My School verification code`,
      html: otpEmailHTML(otp, email),
      text: `Your My School verification code is: ${otp}\nThis code expires in 5 minutes.`
    });
    console.log(`✅ OTP email sent to ${email}`);
    return { sent: true };
  } catch (err) {
    console.error('❌ Email send failed:', err.message);
    // Don't crash — return OTP so dev can still test
    return { sent: false, otp, error: err.message };
  }
}

module.exports = { generateOTP, sendOTPEmail };
