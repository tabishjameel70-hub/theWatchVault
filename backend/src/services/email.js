require('dotenv').config();
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    type: 'OAuth2',
    user: process.env.EMAIL_USER,
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    refreshToken: process.env.REFRESH_TOKEN,
  },
});

// Verify the connection configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('Error connecting to email server:', error);
  } else {
    console.log('Email server is ready to send messages');
  }
});

// Core email sender
const sendEmail = async (to, subject, text, html) => {
  try {
    const info = await transporter.sendMail({
      from: `"theWatchVault" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html,
    });

    console.log('Message sent: %s', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error; // Re-throw so your route handler knows if sending failed
  }
};
// 1. Welcome / Registration Email
async function sendRegistrationEmail(userEmail, name) {
  const subject = 'Welcome to theWatchVault — Your Account is Ready';
  const text = `Hi ${name},\n\nWelcome to theWatchVault! Thank you for creating an account with us. Explore our latest collection of timepieces anytime.\n\nBest regards,\ntheWatchVault Team`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1a1a1a;">
      <h2 style="border-bottom: 2px solid #111; padding-bottom: 10px;">Welcome to theWatchVault</h2>
      <p>Hi <strong>${name}</strong>,</p>
      <p>Thank you for registering with <strong>theWatchVault</strong>. Your account has been successfully created, and you can now browse our curated collection of watches and track your orders.</p>
      <p style="margin-top: 24px;">Best regards,<br><strong>theWatchVault Team</strong></p>
    </div>
  `;

  return sendEmail(userEmail, subject, text, html);
}
// 2. Order Confirmation Email
async function sendOrderConfirmationEmail(userEmail, name, orderDetails) {
  const {
    orderId,
    items,
    totalAmount,
    shippingAddress,
    phoneNum,
    homeType,
    shippingMethod,
    paymentMethod,
    orderStatus,
    orderDate,
  } = orderDetails;

  const subject = `Order Confirmed #${orderId} — theWatchVault`;

  const itemsListText = items
    .map(
      (item) =>
        `- ${item.name}${item.category ? ` (${item.category})` : ''} | Rs. ${item.price} x ${item.quantity} = Rs. ${item.price * item.quantity}`
    )
    .join('\n');

  const itemsListHtml = items
    .map(
      (item) => `
        <tr>
          <td style="padding: 10px 8px; border-bottom: 1px solid #eee; width: 60px;">
            ${
              item.image
                ? `<img src="${item.image}" alt="${item.name}" width="52" height="52" style="object-fit: cover; border-radius: 6px; display: block; border: 1px solid #ddd;" />`
                : `<div style="width: 52px; height: 52px; background: #f0f0f0; border-radius: 6px; text-align: center; line-height: 52px; font-size: 11px; color: #888;">Watch</div>`
            }
          </td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #eee;">
            <strong>${item.name}</strong>
            ${item.category ? `<br><span style="font-size: 12px; color: #666;">Category: ${item.category}</span>` : ''}
          </td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #eee; text-align: right;">Rs. ${item.price}</td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #eee; text-align: right;"><strong>Rs. ${item.price * item.quantity}</strong></td>
        </tr>
      `
    )
    .join('');

  const text = `Hi ${name},

Thank you for your order with theWatchVault!

Order Summary:
- Order ID: #${orderId}
- Order Date: ${orderDate || new Date().toLocaleDateString()}
- Status: ${orderStatus}
- Payment Method: ${paymentMethod}
- Shipping Method: ${shippingMethod}

Items Ordered:
${itemsListText}

Total Amount: Rs. ${totalAmount}

Customer & Delivery Details:
- Name: ${name}
- Phone: ${phoneNum}
- Address Type: ${homeType}
- Shipping Address: ${shippingAddress}

We will notify you once your watch is dispatched.

Best regards,
theWatchVault Team`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; color: #1a1a1a; border: 1px solid #e5e5e5; padding: 24px; border-radius: 8px;">
      <h2 style="border-bottom: 2px solid #111; padding-bottom: 12px; margin-top: 0;">Order Confirmed — #${orderId}</h2>
      <p>Hi <strong>${name}</strong>,</p>
      <p>Thank you for shopping with <strong>theWatchVault</strong>. We have received your order and are preparing it for dispatch.</p>

      <div style="background-color: #f9f9f9; padding: 12px 16px; border-radius: 6px; margin: 16px 0; font-size: 14px;">
        <p style="margin: 4px 0;"><strong>Order ID:</strong> #${orderId}</p>
        <p style="margin: 4px 0;"><strong>Order Date:</strong> ${orderDate || new Date().toLocaleDateString()}</p>
        <p style="margin: 4px 0;"><strong>Order Status:</strong> ${orderStatus}</p>
        <p style="margin: 4px 0;"><strong>Payment Method:</strong> ${paymentMethod}</p>
        <p style="margin: 4px 0;"><strong>Shipping Method:</strong> ${shippingMethod}</p>
      </div>
      
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
        <thead>
          <tr style="background-color: #111; color: #fff;">
            <th style="padding: 10px 8px; text-align: left;">Image</th>
            <th style="padding: 10px 8px; text-align: left;">Watch</th>
            <th style="padding: 10px 8px; text-align: right;">Unit Price</th>
            <th style="padding: 10px 8px; text-align: center;">Qty</th>
            <th style="padding: 10px 8px; text-align: right;">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${itemsListHtml}
        </tbody>
      </table>

      <p style="text-align: right; font-size: 18px; margin: 16px 0;"><strong>Total Amount: Rs. ${totalAmount}</strong></p>

      <div style="border-top: 1px solid #eee; padding-top: 14px; margin-top: 18px; font-size: 14px;">
        <h3 style="margin: 0 0 8px 0; font-size: 15px;">Customer & Delivery Details</h3>
        <p style="margin: 4px 0;"><strong>Recipient:</strong> ${name}</p>
        <p style="margin: 4px 0;"><strong>Phone Number:</strong> ${phoneNum}</p>
        <p style="margin: 4px 0;"><strong>Address Type:</strong> ${homeType}</p>
        <p style="margin: 4px 0;"><strong>Shipping Address:</strong> ${shippingAddress}</p>
      </div>
      
      <p style="margin-top: 24px; font-size: 13px; color: #555;">If you have any questions about your order, reply to this email or contact us at thewatchvault-support@googlegroups.com.</p>
      <p style="margin-bottom: 0;">Best regards,<br><strong>theWatchVault Team</strong></p>
    </div>
  `;

  return sendEmail(userEmail, subject, text, html);
}
module.exports = {
  sendEmail,
  sendRegistrationEmail,
  sendOrderConfirmationEmail,
};