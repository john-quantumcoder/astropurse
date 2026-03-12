import { Resend } from "resend";
import { render } from "@react-email/render";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendEmail({ to, subject, react }) {
  // 1. Check for API Key immediately
  if (!process.env.RESEND_API_KEY) {
    console.error("RESEND_API_KEY is missing from environment variables.");
    return { success: false, error: "Email configuration missing" };
  }

  try {
    // FIX: Convert the React component into an HTML string
    // This resolves the "Failed to render React component" error
    const emailHtml = await render(react);

    const { data, error } = await resend.emails.send({
      from: "Finance App <onboarding@resend.dev>", 
      to,
      subject,
      html: emailHtml, // Pass the rendered HTML string here
    });

    // 2. Handle Resend API specific errors
    if (error) {
      console.error("Resend API Error:", error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (error) {
    // 3. Handle unexpected errors (like rendering failures)
    console.error("Unexpected error sending email:", error);
    return { success: false, error: error.message };
  }
}