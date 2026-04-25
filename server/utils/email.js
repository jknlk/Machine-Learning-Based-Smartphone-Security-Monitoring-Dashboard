import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
})

// ── Send OTP for 2FA ──────────────────────────────────────────
export const sendOTPEmail = async (toEmail, otp, userName) => {
  await transporter.sendMail({
    from: `"SecurePhone Monitor" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: 'Your Login OTP — SecurePhone',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:32px;border:1px solid #e5e7eb;border-radius:12px;">
        <h2 style="color:#3b82f6;margin-bottom:8px;">SecurePhone Security Monitor</h2>
        <p style="color:#374151;">Hi <strong>${userName}</strong>,</p>
        <p style="color:#374151;">Your one-time login code is:</p>
        <div style="background:#f3f4f6;border-radius:8px;padding:24px;text-align:center;margin:24px 0;">
          <span style="font-size:40px;font-weight:bold;letter-spacing:12px;color:#1f2937;">${otp}</span>
        </div>
        <p style="color:#6b7280;font-size:14px;">This code expires in <strong>10 minutes</strong>. Do not share it with anyone.</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;"/>
        <p style="color:#9ca3af;font-size:12px;">If you did not request this, please secure your account immediately.</p>
      </div>
    `
  })
}

// ── Send high-severity alert email ────────────────────────────
export const sendAlertEmail = async (toEmail, alert, deviceName) => {
  const severityColor = alert.severity === 'high' ? '#ef4444' :
                        alert.severity === 'medium' ? '#f59e0b' : '#3b82f6'

  await transporter.sendMail({
    from: `"SecurePhone Monitor" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `🚨 Security Alert: ${alert.type} — ${deviceName}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:32px;border:1px solid #e5e7eb;border-radius:12px;">
        <h2 style="color:#ef4444;">🚨 Security Alert Detected</h2>
        <div style="background:#fef2f2;border-left:4px solid ${severityColor};padding:16px;border-radius:8px;margin:16px 0;">
          <p style="margin:0;font-weight:bold;color:#1f2937;">${alert.type}</p>
          <p style="margin:4px 0 0;color:#6b7280;">${alert.description}</p>
        </div>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;">
          <tr><td style="padding:8px;color:#6b7280;width:140px;">Device</td><td style="padding:8px;font-weight:bold;">${deviceName}</td></tr>
          <tr style="background:#f9fafb;"><td style="padding:8px;color:#6b7280;">Severity</td><td style="padding:8px;"><span style="background:${severityColor};color:white;padding:2px 10px;border-radius:12px;font-size:12px;">${alert.severity.toUpperCase()}</span></td></tr>
          <tr><td style="padding:8px;color:#6b7280;">ML Confidence</td><td style="padding:8px;font-weight:bold;">${alert.confidence}%</td></tr>
          <tr style="background:#f9fafb;"><td style="padding:8px;color:#6b7280;">Location</td><td style="padding:8px;">${alert.location}</td></tr>
          <tr><td style="padding:8px;color:#6b7280;">Time</td><td style="padding:8px;">${new Date(alert.timestamp).toLocaleString()}</td></tr>
        </table>
        <a href="${process.env.CLIENT_URL}/alerts" style="display:inline-block;background:#3b82f6;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">View Dashboard</a>
        <p style="color:#9ca3af;font-size:12px;margin-top:24px;">SecurePhone Security Monitor — Automated Alert System</p>
      </div>
    `
  })
}
