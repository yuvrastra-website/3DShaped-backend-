import express from "express";
import { google } from "googleapis";
import dotenv from "dotenv";
import multer from "multer";

dotenv.config();
const router = express.Router();

// ⚙️ Multer memory storage + size limit (2 MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
});

// ⚙️ Google OAuth2 setup
const oAuth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  "https://developers.google.com/oauthplayground"
);
oAuth2Client.setCredentials({
  refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
});
const gmail = google.gmail({ version: "v1", auth: oAuth2Client });

// 📨 Route — 3D Customization Request
router.post("/customize-order", upload.single("file"), async (req, res) => {
  try {
    const { name, email, phone, requirement, size, color } = req.body;
    const file = req.file;

    if (!name || !email)
      return res.status(400).json({ success: false, message: "Name and Email are required." });

    const bannerURL =
      "https://drive.google.com/uc?export=view&id=1wT8glexzc4Ltd4p-Fl_DDa6Uz5MplMWH";

    const emailStyle = `
      <style>
        body { font-family: 'Segoe UI', sans-serif; background-color: #f7f7f7; margin: 0; padding: 0; }
        .container { max-width: 600px; background: white; margin: 20px auto; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(90deg, #4f46e5, #d946ef); color: white; text-align: center; padding: 24px; }
        .header img { max-height: 60px; margin-bottom: 10px; }
        .content { padding: 24px; color: #333; }
        .content h2 { color: #111827; }
        .footer { background: #f3f4f6; text-align: center; padding: 16px; font-size: 13px; color: #555; }
        .order-table { width: 100%; border-collapse: collapse; margin-top: 16px; }
        .order-table th, .order-table td { padding: 10px; border-bottom: 1px solid #e5e7eb; text-align: left; }
        .order-table th { background: #f9fafb; color: #111827; }
      </style>
    `;

    const sellerHTML = `
      ${emailStyle}
      <div class="container">
        <div class="header">
          <img src="${bannerURL}" alt="Company Banner"/>
          <h1>🎨 New 3D Model Customization Request</h1>
        </div>
        <div class="content">
          <h2>Customer Details</h2>
          <p><b>Name:</b> ${name}</p>
          <p><b>Email:</b> ${email}</p>
          <p><b>Phone:</b> ${phone}</p>
          <table class="order-table">
            <tr><th>Preferred Size</th><td>${size}</td></tr>
            <tr><th>Preferred Color</th><td>${color}</td></tr>
            <tr><th>Description</th><td>${requirement}</td></tr>
          </table>
          <p><b>Received:</b> ${new Date().toLocaleString()}</p>
        </div>
        <div class="footer">
          <p>3D Model Customizer | ${new Date().getFullYear()}</p>
        </div>
      </div>
    `;

    const customerHTML = `
      ${emailStyle}
      <div class="container">
        <div class="header">
          <img src="${bannerURL}" alt="Company Banner"/>
          <h1>✅ Request Received</h1>
        </div>
        <div class="content">
          <h2>Hi ${name},</h2>
          <p>Thank you for submitting your 3D model customization request!</p>
          <p>Our designers have received your details and will contact you soon.</p>
          <h3>Your Submitted Details</h3>
          <table class="order-table">
            <tr><th>Preferred Size</th><td>${size}</td></tr>
            <tr><th>Preferred Color</th><td>${color}</td></tr>
            <tr><th>Description</th><td>${requirement}</td></tr>
          </table>
          <p><b>Submitted On:</b> ${new Date().toLocaleString()}</p>
          <p>📞 <b>Contact:</b> ${phone}</p>
        </div>
        <div class="footer">
          <p>Need help? Contact us at <a href="mailto:${process.env.GMAIL_USER}">${process.env.GMAIL_USER}</a></p>
          <p>© ${new Date().getFullYear()} 3D Customizer. All rights reserved.</p>
        </div>
      </div>
    `;

    // 🔧 Gmail message builder with optional attachment
    function createMessage(to, subject, html, attachment) {
      let boundary = "__MY_BOUNDARY__";
      let messageParts = [];

      // headers
      messageParts.push(`From: "3D Customizer" <${process.env.GMAIL_USER}>`);
      messageParts.push(`To: ${to}`);
      messageParts.push(`Subject: ${subject}`);
      messageParts.push("MIME-Version: 1.0");
      messageParts.push(`Content-Type: multipart/mixed; boundary="${boundary}"`);
      messageParts.push("");
      messageParts.push(`--${boundary}`);
      messageParts.push("Content-Type: text/html; charset=utf-8");
      messageParts.push("");
      messageParts.push(html);

      // add attachment if provided
      if (attachment) {
        const base64Data = attachment.buffer.toString("base64");
        messageParts.push(`--${boundary}`);
        messageParts.push(`Content-Type: ${attachment.mimetype}; name="${attachment.originalname}"`);
        messageParts.push("Content-Transfer-Encoding: base64");
        messageParts.push(`Content-Disposition: attachment; filename="${attachment.originalname}"`);
        messageParts.push("");
        messageParts.push(base64Data);
      }

      // end
      messageParts.push(`--${boundary}--`);
      const message = messageParts.join("\n");

      return Buffer.from(message)
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
    }

    // 📤 Send both emails
    const sellerMessage = createMessage(
      process.env.GMAIL_USER,
      "🎨 New 3D Model Customization Request",
      sellerHTML,
      file
    );
    const customerMessage = createMessage(
      email,
      "✅ Your 3D Model Request Has Been Received",
      customerHTML
    );

    await Promise.all([
      gmail.users.messages.send({ userId: "me", requestBody: { raw: sellerMessage } }),
      gmail.users.messages.send({ userId: "me", requestBody: { raw: customerMessage } }),
    ]);

    res.json({ success: true, message: "✅ Emails sent successfully!" });
  } catch (err) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ success: false, message: "File too large. Max 2 MB allowed." });
    }
    console.error("❌ Gmail API Error:", err);
    res.status(500).json({ success: false, message: "Failed to send email." });
  }
});

export default router;
