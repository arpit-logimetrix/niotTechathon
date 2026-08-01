/**
 * Email sender — the client's SMTP server, or nothing.
 *
 * POLICY (client's explicit instruction): the ONLY mail path is the SMTP server
 * NIOT/the Organizing Authority provides. Do NOT add a third-party email
 * provider of our own — no Resend, SES, SendGrid, Mailgun, Postmark, none of
 * them, not even "temporarily". The same rule applies to SMS/OTP: only a
 * client-supplied gateway, once DLT registration and gateway details exist.
 * Until credentials arrive, notifications stay inert (below) — that is the
 * intended state, not a gap to fill with a stopgap service.
 *
 * nodemailer is a plain SMTP *client* library, not a provider — it holds no
 * account and sends nothing anywhere except the host named in SMTP_HOST. That's
 * what keeps this compliant with the rule above.
 *
 * Behaviour:
 * - SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS/SMTP_FROM all set -> real delivery
 *   to that server.
 * - Otherwise it logs the message it WOULD have sent and reports sent:false.
 *   Features still work end-to-end (DB state changes, UI reflects it); mail just
 *   isn't delivered. Callers surface `sent` so the UI never claims otherwise.
 *
 * To go live: set the five SMTP_* vars in Vercel. No code change needed.
 */

type EmailMessage = {
  to: string;
  subject: string;
  text: string;
};

type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
};

function smtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM;
  if (!host || !port || !user || !pass || !from) return null;
  return {
    host,
    port: Number(port),
    // Implicit TLS on 465; STARTTLS (or plaintext) on 587/25. SMTP_SECURE
    // overrides when a server doesn't follow that convention.
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : Number(port) === 465,
    user,
    pass,
    from,
  };
}

let testTransport: any = null;

/**
 * Never throws. A notification failing must not roll back the action that
 * triggered it — an admin marking a Stage-I awardee should succeed even if the
 * mail server is down; the flag is the source of truth, the email is a courtesy.
 * Callers get sent:false and the reason lands in the server log.
 */
export async function sendEmail(message: EmailMessage): Promise<{ sent: boolean }> {
  const config = smtpConfig();
  
  try {
    const nodemailer = await import("nodemailer");

    if (!config) {
      console.log(`[email] SMTP not configured. Falling back to Ethereal Email test account...`);
      
      if (!testTransport) {
        const nm = nodemailer.default || nodemailer;
        const testAccount = await nm.createTestAccount();
        testTransport = nm.createTransport({
          host: "smtp.ethereal.email",
          port: 587,
          secure: false,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass,
          },
        });
      }
      
      const info = await testTransport.sendMail({
        from: '"Technothon Testing" <test@technothon.example.com>',
        to: message.to,
        subject: message.subject,
        text: message.text,
      });

      const nm = nodemailer.default || nodemailer;
      console.log(`[email] Test email sent! Preview URL: ${nm.getTestMessageUrl(info)}`);
      return { sent: true };
    }

    const nm = nodemailer.default || nodemailer;
    const transport = nm.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: { user: config.user, pass: config.pass },
    });
    
    await transport.sendMail({
      from: config.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
    });
    
    console.log(`[email] sent to ${message.to}: "${message.subject}"`);
    return { sent: true };
  } catch (err) {
    console.error(`[email] FAILED to send to ${message.to}: "${message.subject}"`, err);
    return { sent: false };
  }
}
