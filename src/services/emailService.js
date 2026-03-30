const nodemailer = require("nodemailer");

let transporter;

function getTransporter() {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass }
  });

  return transporter;
}

async function sendApprovalEmail({ to, guestName, hotelName, bookingId, checkin, checkout }) {
  const mailer = getTransporter();
  if (!mailer) {
    return { skipped: true, reason: "SMTP is not configured." };
  }

  const from = process.env.SMTP_FROM || "MyHotel <no-reply@myhotel.com>";

  const subject = `Booking confirmed: ${hotelName}`;
  const text = `Hi ${guestName},\n\nYour booking has been approved by the hotel owner.\n\nBooking ID: ${bookingId}\nHotel: ${hotelName}\nStay: ${checkin} to ${checkout}\n\nThank you for choosing MyHotel.`;

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6">
      <h2>Booking confirmed</h2>
      <p>Hi ${guestName},</p>
      <p>Your booking has been approved by the hotel owner.</p>
      <p><strong>Booking ID:</strong> ${bookingId}</p>
      <p><strong>Hotel:</strong> ${hotelName}</p>
      <p><strong>Stay:</strong> ${checkin} to ${checkout}</p>
      <p>Thank you for choosing MyHotel.</p>
    </div>
  `;

  await mailer.sendMail({ from, to, subject, text, html });
  return { skipped: false };
}

module.exports = {
  sendApprovalEmail
};
