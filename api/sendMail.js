import express from "express";
import nodemailer from "nodemailer";
import { google } from "googleapis";
import dotenv from "dotenv";

dotenv.config();
const router = express.Router();

// Google OAuth2 setup
const OAuth2 = google.auth.OAuth2;
const oauth2Client = new OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  "https://developers.google.com/oauthplayground" // Redirect URI
);

// Set credentials (your refresh token)
oauth2Client.setCredentials({
  refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
});

// Helper function to create transporter
async function createTransporter() {
  const accessToken = await oauth2Client.getAccessToken();

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      type: "OAuth2",
      user: process.env.GMAIL_USER,
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      refreshToken: process.env.GOOGLE_REFRESH_TOKEN,
      accessToken: accessToken.token,
    },
  });
}

// 🛒 Order Route — send to seller & customer
router.post("/order", async (req, res) => {
  console.log("Incoming Body:", req.body);

  const {
    name,
    email,
    phone,
    address,
    city,
    state,
    pincode,
    productName,
    quantity,
    price,
    totalAmount,
  } = req.body;

  try {
    const unitPrice = Number(price) || 0;
    const qty = Number(quantity) || 1;
    const shipping = 49;
    const total = totalAmount || unitPrice * qty + shipping;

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
        .total-row td { font-weight: bold; color: #4f46e5; }
      </style>
    `;

    // 📧 Seller Email
    const sellerMail = {
      from: `"KITS" <${process.env.GMAIL_USER}>`,
      to: process.env.GMAIL_USER,
      subject: "📦 New Order Received!",
      html: `
        ${emailStyle}
        <div class="container">
          <div class="header">
            <img src="${bannerURL}" alt="Company Logo"/>
            <h1>New Order Received!</h1>
          </div>
          <div class="content">
            <h2>Customer Details</h2>
            <p><b>Name:</b> ${name}</p>
            <p><b>Email:</b> ${email}</p>
            <p><b>Phone:</b> ${phone}</p>
            <p><b>Address:</b> ${address}, ${city}, ${state} - ${pincode}</p>

            <h3>Order Summary</h3>
            <table class="order-table">
              <tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr>
              <tr><td>${productName}</td><td>${qty}</td><td>₹${unitPrice}</td><td>₹${unitPrice * qty}</td></tr>
              <tr><td colspan="3">Shipping</td><td>₹${shipping}</td></tr>
              <tr class="total-row"><td colspan="3">Grand Total</td><td>₹${total}</td></tr>
            </table>

            <p><b>Ordered At:</b> ${new Date().toLocaleString()}</p>
          </div>
          <div class="footer">
            <p>KITS | Order Management System</p>
          </div>
        </div>
      `,
    };

    // 📧 Customer Email
    const customerMail = {
      from: `"KITS" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: "✅ Order Confirmation - Placed Successfully",
      html: `
        ${emailStyle}
        <div class="container">
          <div class="header">
            <img src="${bannerURL}" alt="Company Logo"/>
            <h1>Order Confirmed 🎉</h1>
          </div>
          <div class="content">
            <h2>Thank You, ${name}!</h2>
            <p>Your order has been placed successfully. Here’s a summary:</p>

            <table class="order-table">
              <tr><th>Product</th><th>Qty</th><th>Price</th></tr>
              <tr><td>${productName}</td><td>${qty}</td><td>₹${unitPrice}</td></tr>
              <tr><td colspan="2">Shipping</td><td>₹${shipping}</td></tr>
              <tr class="total-row"><td colspan="2">Grand Total</td><td>₹${total}</td></tr>
            </table>

            <h3>Delivery Info</h3>
            <p><b>Shipping Address:</b> ${address}, ${city}, ${state} - ${pincode}</p>
            <p>📞 <b>Contact:</b> ${phone}</p>

            <p>We’ll notify you once your package is shipped 🚚</p>
          </div>
          <div class="footer">
            <p>Need help? Contact us at <a href="mailto:${process.env.GMAIL_USER}">${process.env.GMAIL_USER}</a></p>
            <p>© ${new Date().getFullYear()} YASHTECHSOLUTIONS. All rights reserved.</p>
          </div>
        </div>
      `,
    };

    const transporter = await createTransporter();
    await Promise.all([
      transporter.sendMail(sellerMail),
      transporter.sendMail(customerMail),
    ]);

    res.json({ success: true, message: "Emails sent successfully via Gmail OAuth2!" });
  } catch (error) {
    console.error("❌ Gmail OAuth2 Error:", error);
    res.status(500).json({ success: false, message: "Failed to send emails." });
  }
});

export default router;
