import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import path from 'path'
import fs from 'fs'
import { logSentEmail } from '@/lib/db'

export const runtime = 'nodejs'

export async function POST(req) {
  let candidateEmail = ''
  let candidateName = 'Candidate'
  let documentType = 'offer'
  let domain = null
  let regId = null
  let batchId = null
  let subject = ''
  const fromName = process.env.RESEND_FROM_NAME || 'Altruisty Innovation Pvt Ltd'
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'noreply@altruistyinnovation.com'

  try {
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey || apiKey === 're_your_api_key_here') {
      return NextResponse.json(
        { success: false, message: 'RESEND_API_KEY is not configured in .env.local.' },
        { status: 500 }
      )
    }

    const data = await req.formData()
    const file = data.get('pdf')
    candidateEmail = String(data.get('candidateEmail') || '').trim()
    candidateName = String(data.get('candidateName') || 'Candidate').trim()
    documentType = String(data.get('documentType') || 'offer').trim()
    domain = data.get('domain') ? String(data.get('domain')).trim() : null
    regId = data.get('regId') ? String(data.get('regId')).trim() : null
    batchId = data.get('batchId') ? String(data.get('batchId')).trim() : null

    if (!file || !candidateEmail) {
      return NextResponse.json(
        { success: false, message: 'Missing PDF document or recipient email address.' },
        { status: 400 }
      )
    }

    const buffer = Buffer.from(await file.arrayBuffer())

    const resend = new Resend(apiKey)

    const replyToEmail = process.env.RESEND_REPLY_TO || fromEmail
    const isCompletion = documentType === 'completion'

    // Clean, authentic transactional subjects that avoid spam filters
    subject = isCompletion
      ? `Internship Completion Certificate - ${candidateName} | Altruisty Innovation`
      : `Internship Offer Letter - ${candidateName} | Altruisty Innovation`

    const sanitizedName = candidateName.replace(/[^a-zA-Z0-9_-]/g, '_')
    const attachmentFilename = isCompletion
      ? `Altruisty_Completion_Certificate_${sanitizedName}.pdf`
      : `Altruisty_Offer_Letter_${sanitizedName}.pdf`

    // Plain text version (high text-to-HTML semantic match reduces spam score)
    const textBody = isCompletion
      ? `Dear ${candidateName},

We are pleased to formally present your Internship Completion Certificate with Altruisty Innovation Pvt. Ltd.

Your certificate is attached to this email as an official PDF document (${attachmentFilename}). It serves as formal verification of your tenure, domain experience, and successful completion of the internship program.

We appreciate the initiative and dedication you demonstrated during your time with our team, and we wish you continued success in your career.

If you have any questions or require employment verification, please reply directly to this email.

Sincerely,
People Operations Team
Altruisty Innovation Pvt. Ltd.
Website: https://altruistyinnovation.com
Email: ${replyToEmail}`
      : `Dear ${candidateName},

We are pleased to extend an offer for an internship position at Altruisty Innovation Pvt. Ltd.

Your formal offer letter is attached to this email as an official PDF document (${attachmentFilename}). It outlines the scope of work, duration, and onboarding guidelines.

Next Steps:
1. Review the attached offer letter document.
2. Acknowledge receipt by replying directly to this email.
3. Keep the attached PDF safe for your records. We will share your onboarding schedule closer to your start date.

We look forward to welcoming you to the team!

Sincerely,
People Operations Team
Altruisty Innovation Pvt. Ltd.
Website: https://altruistyinnovation.com
Email: ${replyToEmail}`

    // Check for inline Altruisty logo in public/
    const logoPath = path.join(process.cwd(), 'public', 'Altruisty-logo.png')
    const hasLogo = fs.existsSync(logoPath)

    // Build attachments array
    const attachments = [
      {
        filename: attachmentFilename,
        content: buffer,
        contentType: 'application/pdf',
      },
    ]

    if (hasLogo) {
      attachments.push({
        filename: 'Altruisty-logo.png',
        content: fs.readFileSync(logoPath),
        contentType: 'image/png',
        contentId: 'altruisty-logo',
      })
    }

    const mainCardContent = isCompletion
      ? `
        <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 24px; color: #1e293b;">Dear <strong>${candidateName}</strong>,</p>
        <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 24px; color: #334155;">
          We are pleased to formally present your <strong>Internship Completion Certificate</strong> with <strong>Altruisty Innovation Pvt. Ltd.</strong>
        </p>
        <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 24px; color: #334155;">
          Your official certificate is attached to this email as a verified PDF document. It serves as formal confirmation of your tenure, core competencies, and successful completion of your internship tenure.
        </p>
        <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 24px; color: #334155;">
          We sincerely appreciate the focus, diligence, and professionalism you brought to our engineering and product initiatives. We wish you the very best in your academic and professional journey.
        </p>
        
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 24px;">
          <tr>
            <td style="padding: 16px 20px; font-size: 13.5px; color: #475569; line-height: 22px;">
              <strong style="color: #0f172a; display: block; margin-bottom: 4px;">Attached Document:</strong>
              Official Completion Certificate (PDF)<br>
              <span style="font-size: 12.5px; color: #64748b;">Reply directly to this email if you require future employment verification.</span>
            </td>
          </tr>
        </table>
      `
      : `
        <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 24px; color: #1e293b;">Dear <strong>${candidateName}</strong>,</p>
        <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 24px; color: #334155;">
          We are pleased to extend an offer for an internship position at <strong>Altruisty Innovation Pvt. Ltd.</strong> Following our evaluation, we believe you will make a valuable addition to our team.
        </p>
        <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 24px; color: #334155;">
          Your formal offer letter is attached to this email as an official PDF. It outlines your domain responsibilities, program timeline, and joining details.
        </p>

        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 24px;">
          <tr>
            <td style="padding: 18px 20px; font-size: 13.5px; color: #334155; line-height: 22px;">
              <strong style="color: #0f172a; display: block; margin-bottom: 10px; font-size: 13px; letter-spacing: 0.04em; text-transform: uppercase;">Next Steps</strong>
              <div style="margin-bottom: 8px;">
                <span style="font-weight: 600; color: #0f172a;">1. Review Document:</span> Review the attached PDF for program timeline and internship guidelines.
              </div>
              <div style="margin-bottom: 8px;">
                <span style="font-weight: 600; color: #0f172a;">2. Confirm Receipt:</span> Reply directly to this email to confirm your acceptance.
              </div>
              <div>
                <span style="font-weight: 600; color: #0f172a;">3. Onboarding:</span> Our team will share your orientation schedule closer to your start date.
              </div>
            </td>
          </tr>
        </table>
      `

    const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1f5f9; padding: 32px 16px;">
    <tr>
      <td align="center">
        
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 16px -2px rgba(15, 23, 42, 0.06); overflow: hidden;">
          
          <!-- Brand Header with Logo -->
          <tr>
            <td style="padding: 28px 32px; background-color: #ffffff; border-bottom: 1px solid #f1f5f9;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="left" style="vertical-align: middle;">
                    ${
                      hasLogo
                        ? `<img src="cid:altruisty-logo" alt="Altruisty Innovation Pvt Ltd" style="height: 44px; width: auto; max-width: 220px; display: block; border: 0;" />`
                        : `<span style="font-size: 18px; font-weight: 800; color: #0f172a; letter-spacing: -0.02em;">ALTRUISTY INNOVATION</span>`
                    }
                  </td>
                  <td align="right" style="vertical-align: middle;">
                    <span style="font-size: 11px; font-weight: 700; color: #2563eb; background-color: #eff6ff; border: 1px solid #bfdbfe; padding: 4px 10px; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.04em;">
                      ${isCompletion ? 'Certificate' : 'Offer Letter'}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content Body -->
          <tr>
            <td style="padding: 32px;">
              ${mainCardContent}

              <!-- Signature Block -->
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="border-top: 1px solid #f1f5f9; padding-top: 24px; margin-top: 12px;">
                <tr>
                  <td style="font-size: 14px; line-height: 22px; color: #475569;">
                    <strong style="color: #0f172a; font-size: 14px;">People Operations Team</strong><br>
                    <span style="color: #64748b;">Altruisty Innovation Pvt. Ltd.</span><br>
                    <a href="https://altruistyinnovation.com" style="color: #2563eb; text-decoration: none; font-size: 13px; font-weight: 500;">altruistyinnovation.com</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>

        <!-- Security & Legal Footer -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin-top: 18px;">
          <tr>
            <td align="center" style="font-size: 12px; color: #94a3b8; line-height: 18px; padding: 0 16px;">
              This official correspondence was sent to <strong style="color: #64748b;">${candidateEmail}</strong>.<br>
              © ${new Date().getFullYear()} Altruisty Innovation Pvt. Ltd. All rights reserved.
            </td>
          </tr>
        </table>

      </td>
    </tr>
  </table>

</body>
</html>`

    const { data: emailData, error, headers: resendHeaders } = await resend.emails.send({
      from: `${fromName} <${fromEmail}>`,
      replyTo: replyToEmail,
      to: candidateEmail,
      subject,
      text: textBody,
      html: htmlBody,
      attachments,
    })

    if (error) {
      console.error('Resend error:', error)
      await logSentEmail({
        documentType,
        candidateName,
        recipientEmail: candidateEmail,
        domain,
        regId,
        subject,
        fromEmail,
        status: 'failed',
        errorMessage: error.message || 'Email sending failed',
        batchId,
      })
      return NextResponse.json(
        { success: false, message: error.message || 'Email sending failed' },
        { status: error.statusCode || 500 }
      )
    }

    const dbLog = await logSentEmail({
      resendId: emailData?.id || null,
      documentType,
      candidateName,
      recipientEmail: candidateEmail,
      domain,
      regId,
      subject,
      fromEmail,
      status: 'sent',
      batchId,
    })

    return NextResponse.json({
      success: true,
      id: emailData?.id,
      loggedToDb: dbLog.logged,
      dailyQuotaUsed: resendHeaders?.['x-resend-daily-quota']
        ? Number(resendHeaders['x-resend-daily-quota'])
        : null,
      monthlyQuotaUsed: resendHeaders?.['x-resend-monthly-quota']
        ? Number(resendHeaders['x-resend-monthly-quota'])
        : null,
      message: 'Email dispatched successfully to recipient inbox.',
    })
  } catch (err) {
    console.error('Resend error:', err)
    if (candidateEmail) {
      await logSentEmail({
        documentType,
        candidateName,
        recipientEmail: candidateEmail,
        domain,
        regId,
        subject: subject || 'Altruisty Document',
        fromEmail,
        status: 'failed',
        errorMessage: err.message || 'Email sending failed',
        batchId,
      })
    }
    return NextResponse.json(
      { success: false, message: err.message || 'Email sending failed' },
      { status: 500 }
    )
  }
}