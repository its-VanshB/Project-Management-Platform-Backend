import Mailgen from "mailgen";
import nodemailer from "nodemailer";

const sendEmail = async (options) => {
  const mailGenerator = new Mailgen({
    theme: "default",
    product: {
      name: "ProjectFlow",
      link:
        process.env.CORS_ORIGIN?.split(",")[0]?.trim() ||
        (process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : "http://localhost:5173"),
    },
  });

  const emailTextual = mailGenerator.generatePlaintext(options.mailgenContent);
  const emailHtml = mailGenerator.generate(options.mailgenContent);

  const host = process.env.MAILTRAP_SMTP_HOST || process.env.MAIL_TRAP_SMTP_HOST;
  const port = Number(
    process.env.MAILTRAP_SMTP_PORT || process.env.MAIL_TRAP_SMTP_PORT || 2525,
  );
  const user =
    process.env.MAILTRAP_SMTP_USER || process.env.MAIL_TRAP_SMTP_USERNAME;
  const pass = process.env.MAILTRAP_SMTP_PASS || process.env.MAIL_TRAP_SMTP_PASS;

  if (!host || !user || !pass || pass.includes("****")) {
    console.info(
      `[Email Dev Fallback] To: ${options.email} | Subject: ${options.subject}`,
    );
    const actionLink = options.mailgenContent?.body?.action?.button?.link;
    if (actionLink) {
      console.info(`[Email Dev Fallback] Action Link: ${actionLink}`);
    }
    return;
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    auth: {
      user,
      pass,
    },
  });

  const mail = {
    from: "mail.taskmanager@example.com",
    to: options.email,
    subject: options.subject,
    text: emailTextual,
    html: emailHtml,
  };

  try {
    await transporter.sendMail(mail);
  } catch (error) {
    console.error(
      "Email service failed silently. Make sure you have provided valid MAILTRAP credentials in the .env file.",
    );
    console.error("Error:", error.message);
  }
};

const emailVerificationMailgenContent = (username, verificationUrl) => {
  return {
    body: {
      name: username,
      intro: "Welcome to ProjectFlow! We're excited to have you on board.",
      action: {
        instructions:
          "To verify your email please click on the following button:",
        button: {
          color: "#22BC66",
          text: "Verify your email",
          link: verificationUrl,
        },
      },
      outro:
        "Need help, or have questions? Just reply to this email, we'd love to help.",
    },
  };
};

const forgotPasswordMailgenContent = (username, passwordResetUrl) => {
  return {
    body: {
      name: username,
      intro: "We got a request to reset the password of your account.",
      action: {
        instructions:
          "To reset your password click on the following button or link:",
        button: {
          color: "#22BC66",
          text: "Reset password",
          link: passwordResetUrl,
        },
      },
      outro:
        "Need help, or have questions? Just reply to this email, we'd love to help.",
    },
  };
};

export {
  emailVerificationMailgenContent,
  forgotPasswordMailgenContent,
  sendEmail,
};
