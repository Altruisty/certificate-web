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

    const safeName = candidateName
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')

    const supportEmail = process.env.RESEND_REPLY_TO || 'altruistybusiness@gmail.com'

    // Build attachments array (PDF + tiny inline CID icons for instant cross-client mobile rendering)
    const attachments = [
      {
        filename: attachmentFilename,
        content: buffer,
        contentType: 'application/pdf',
      },
    ]

    const docIconPath = path.join(process.cwd(), 'public', 'email-doc-icon.png')
    const mailIconPath = path.join(process.cwd(), 'public', 'email-mail-icon.png')
    const hasDocIcon = fs.existsSync(docIconPath)
    const hasMailIcon = fs.existsSync(mailIconPath)

    if (hasDocIcon) {
      attachments.push({
        filename: 'email-doc-icon.png',
        content: fs.readFileSync(docIconPath),
        contentType: 'image/png',
        contentId: 'offer-doc-icon',
      })
    }

    if (hasMailIcon) {
      attachments.push({
        filename: 'email-mail-icon.png',
        content: fs.readFileSync(mailIconPath),
        contentType: 'image/png',
        contentId: 'support-mail-icon',
      })
    }

    const headingHtml = isCompletion
      ? 'Congratulations<br>from Altruisty'
      : 'Welcome to<br>Altruisty'

    const subtitleText = isCompletion
      ? 'You have successfully completed your internship.'
      : "We&rsquo;re excited to have you on board."

    const introParagraphHtml = isCompletion
      ? `We are pleased to formally present your Internship Completion Certificate with <strong style="font-weight: 800; color: #111318;">Altruisty Innovation Pvt. Ltd.</strong> We sincerely appreciate the dedication and contributions you brought to our team.`
      : `We are pleased to extend an offer for an internship position at <strong style="font-weight: 800; color: #111318;">Altruisty Innovation Pvt. Ltd.</strong> Following our evaluation, we believe you will make a valuable addition to our team.`

    const enclosedHeading = isCompletion
      ? 'Completion Certificate Enclosed'
      : 'Offer Letter Enclosed'

    const enclosedDescription = isCompletion
      ? 'Your official completion certificate is attached to this email as an official PDF. It verifies your internship domain, tenure, and successful completion.'
      : 'Your formal offer letter is attached to this email as an official PDF. It outlines your domain responsibilities, program timeline, and joining details.'

    const steps = isCompletion
      ? [
          {
            num: '1',
            title: 'Review Certificate',
            desc: 'Verify your name, domain, duration, and registration details on the attached PDF.',
          },
          {
            num: '2',
            title: 'Save for Records',
            desc: 'Download and store the official certificate for your academic and career portfolio.',
          },
          {
            num: '3',
            title: 'Employment Verification',
            desc: 'Reply directly to this email anytime if you require future employment verification.',
          },
        ]
      : [
          {
            num: '1',
            title: 'Review Document',
            desc: 'Review the attached PDF for program timeline and internship guidelines.',
          },
          {
            num: '2',
            title: 'Confirm Receipt',
            desc: 'Reply directly to this email to confirm your acceptance.',
          },
          {
            num: '3',
            title: 'Onboarding',
            desc: 'Our team will share your orientation schedule closer to your start date.',
          },
        ]

    const stepsHtml = steps
      .map(
        (step, idx) => `
          <tr>
            <td style="padding: 20px 0; ${
              idx < steps.length - 1 ? 'border-bottom: 1px solid #E5E9EF;' : ''
            }">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td class="step-badge-col" width="56" valign="middle" style="width: 56px; min-width: 48px;">
                    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="52" height="52" class="step-badge-box" style="width: 52px; min-width: 44px; height: 52px; background-color: #F2F4F7; border-radius: 14px; border: 1px solid #E5E9EF;">
                      <tr>
                        <td align="center" valign="middle" class="step-badge-num" style="font-family: 'Manrope', Arial, Helvetica, sans-serif; font-size: 24px; font-weight: 800; color: #111318; line-height: 1;">
                          ${step.num}
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td class="step-divider-col" width="28" valign="middle" style="width: 28px; min-width: 18px;" align="center">
                    <div style="width: 1px; height: 46px; background-color: #D9DEE5; margin: 0 auto;"></div>
                  </td>
                  <td width="100%" valign="middle" style="width: 100%;">
                    <div class="step-title" style="font-family: 'Manrope', Arial, Helvetica, sans-serif; font-size: 28px; font-weight: 800; line-height: 1.25; color: #111318; margin: 0 0 6px 0;">
                      ${step.title}
                    </div>
                    <div class="step-desc" style="font-family: 'Inter', Arial, Helvetica, sans-serif; font-size: 21px; font-weight: 400; line-height: 1.45; color: #414752; margin: 0;">
                      ${step.desc}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        `
      )
      .join('')

    const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style type="text/css">
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap');
    body, table, td, p, a {
      -webkit-text-size-adjust: 100%;
      -ms-text-size-adjust: 100%;
    }
    @keyframes quickAppear {
      0% { transform: translateY(4px); }
      100% { transform: translateY(0); }
    }
    .quick-appear {
      animation: quickAppear 0.25s ease-out;
    }
    @media only screen and (max-width: 640px) {
      .email-shell-pad {
        padding: 26px 16px 26px 16px !important;
      }
      .main-heading {
        font-size: 44px !important;
        letter-spacing: -1.6px !important;
        line-height: 1.02 !important;
      }
      .subtitle-text {
        font-size: 19px !important;
      }
      .greeting-text {
        font-size: 21px !important;
      }
      .main-paragraph {
        font-size: 16px !important;
      }
      .offer-card {
        padding: 20px 16px !important;
        border-radius: 20px !important;
      }
      .offer-heading {
        font-size: 20px !important;
        line-height: 1.25 !important;
      }
      .offer-desc {
        font-size: 15px !important;
        line-height: 1.48 !important;
      }
      .next-steps-heading {
        font-size: 34px !important;
      }
      .step-badge-col {
        width: 46px !important;
        min-width: 46px !important;
      }
      .step-badge-box {
        width: 42px !important;
        min-width: 42px !important;
        height: 42px !important;
        border-radius: 12px !important;
      }
      .step-badge-num {
        font-size: 19px !important;
      }
      .step-divider-col {
        width: 18px !important;
        min-width: 18px !important;
      }
      .step-title {
        font-size: 20px !important;
      }
      .step-desc {
        font-size: 15px !important;
      }
      .support-card {
        padding: 18px 16px !important;
        border-radius: 20px !important;
      }
      .support-icon-col {
        width: 38px !important;
        min-width: 38px !important;
      }
      .support-icon-img {
        width: 26px !important;
        min-width: 26px !important;
        height: 26px !important;
      }
      .support-divider-col {
        width: 18px !important;
        min-width: 18px !important;
      }
      .support-desc {
        font-size: 14px !important;
      }
      .support-email {
        font-size: 15px !important;
        word-break: break-word !important;
      }
      .card-icon-col {
        width: 52px !important;
        min-width: 52px !important;
      }
      .card-icon-box {
        width: 48px !important;
        min-width: 48px !important;
        height: 48px !important;
        border-radius: 14px !important;
      }
      .card-icon-img {
        width: 24px !important;
        min-width: 24px !important;
        height: 24px !important;
      }
      .card-divider-col {
        width: 18px !important;
        min-width: 18px !important;
      }
      .card-divider-line {
        height: 56px !important;
      }
      .footer-copy {
        font-size: 14px !important;
      }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #FFFFFF; color: #111318; font-family: 'Inter', Arial, Helvetica, sans-serif; -webkit-font-smoothing: antialiased;">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #FFFFFF;">
    <tr>
      <td align="center" style="padding: 16px 8px;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="email-container quick-appear" style="max-width: 680px; width: 100%; background-color: #FFFFFF; background: radial-gradient(ellipse at top right, rgba(190, 220, 250, 0.22), transparent 42%), radial-gradient(ellipse at bottom left, rgba(190, 220, 250, 0.18), transparent 40%), #FFFFFF; color: #111318;">
          <tr>
            <td class="email-shell-pad" style="padding: 52px 36px 40px 36px;">

              <!-- Main Heading (No Top Logo) -->
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="left" style="padding-bottom: 16px;">
                    <h1 class="main-heading" style="margin: 0; font-family: 'Manrope', Arial, Helvetica, sans-serif; font-size: 76px; font-weight: 800; line-height: 0.98; letter-spacing: -3px; color: #111318;">
                      ${headingHtml}
                    </h1>
                  </td>
                </tr>
                <tr>
                  <td align="left" style="padding-bottom: 40px;">
                    <p class="subtitle-text" style="margin: 0; font-family: 'Inter', Arial, Helvetica, sans-serif; font-size: 30px; font-weight: 400; line-height: 1.5; color: #555B65;">
                      ${subtitleText}
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Greeting & Main Paragraph -->
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="left" style="padding-bottom: 18px;">
                    <p class="greeting-text" style="margin: 0; font-family: 'Manrope', Arial, Helvetica, sans-serif; font-size: 30px; font-weight: 400; line-height: 1.35; color: #111318;">
                      Dear <strong style="font-family: 'Manrope', Arial, Helvetica, sans-serif; font-weight: 800; color: #111318;">${safeName}</strong>,
                    </p>
                  </td>
                </tr>
                <tr>
                  <td align="left" style="padding-bottom: 38px;">
                    <p class="main-paragraph" style="margin: 0; font-family: 'Inter', Arial, Helvetica, sans-serif; font-size: 23px; font-weight: 400; line-height: 1.55; color: #292D33;">
                      ${introParagraphHtml}
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Offer Letter / Certificate Enclosed Card -->
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 48px;">
                <tr>
                  <td class="offer-card" style="background-color: #EDF5FD; background: linear-gradient(110deg, #F7FAFE, #EAF4FE); border: 1px solid #DCE7F4; border-radius: 28px; padding: 34px; box-shadow: 0 12px 30px rgba(100, 130, 165, 0.12);">
                    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                      <tr>
                        <td class="card-icon-col" width="72" valign="middle" style="width: 72px; min-width: 54px;">
                          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="66" height="66" class="card-icon-box" style="width: 66px; min-width: 52px; height: 66px; background-color: #E5F1FD; border: 1px solid #D3E2F3; border-radius: 18px;">
                            <tr>
                              <td align="center" valign="middle" style="padding: 0;">
                                ${
                                  hasDocIcon
                                    ? `<img src="cid:offer-doc-icon" width="30" height="30" alt="Document" class="card-icon-img" style="display: block; width: 30px; min-width: 24px; height: 30px; border: 0; margin: 0 auto;" />`
                                    : `<span style="font-family: Arial, sans-serif; font-size: 24px; font-weight: 700; color: #111318;">&#128196;&#xFE0E;</span>`
                                }
                              </td>
                            </tr>
                          </table>
                        </td>
                        <td class="card-divider-col" width="28" valign="middle" align="center" style="width: 28px; min-width: 18px;">
                          <div class="card-divider-line" style="width: 1px; height: 84px; background-color: #D3E2F3; margin: 0 auto;"></div>
                        </td>
                        <td width="100%" valign="middle" style="width: 100%;">
                          <h2 class="offer-heading" style="margin: 0 0 8px 0; font-family: 'Manrope', Arial, Helvetica, sans-serif; font-size: 32px; font-weight: 800; line-height: 1.2; color: #111318;">
                            ${enclosedHeading}
                          </h2>
                          <p class="offer-desc" style="margin: 0; font-family: 'Inter', Arial, Helvetica, sans-serif; font-size: 20px; font-weight: 400; line-height: 1.5; color: #353B46;">
                            ${enclosedDescription}
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Next Steps Section -->
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 42px;">
                <tr>
                  <td align="left" style="padding-bottom: 14px;">
                    <span class="next-steps-heading" style="display: inline-block; font-family: 'Manrope', Arial, Helvetica, sans-serif; font-size: 52px; font-weight: 800; line-height: 1.1; letter-spacing: -1.5px; color: #111318;">
                      Next Steps
                    </span>
                  </td>
                </tr>
                ${stepsHtml}
              </table>

              <!-- Support Email Card -->
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 36px;">
                <tr>
                  <td class="support-card" style="background-color: #FFFFFF; background: rgba(255, 255, 255, 0.95); border: 1px solid #DCE7F4; border-radius: 26px; padding: 28px; box-shadow: 0 10px 28px rgba(100, 130, 165, 0.10);">
                    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                      <tr>
                        <td class="support-icon-col" width="52" valign="middle" align="center" style="width: 52px; min-width: 40px;">
                          ${
                            hasMailIcon
                              ? `<img src="cid:support-mail-icon" width="32" height="32" alt="Email" class="support-icon-img" style="display: block; width: 32px; min-width: 26px; height: 32px; border: 0; margin: 0 auto;" />`
                              : `<span style="font-family: Arial, sans-serif; font-size: 24px; font-weight: 700; color: #111318;">&#9993;&#xFE0E;</span>`
                          }
                        </td>
                        <td class="support-divider-col" width="26" valign="middle" align="center" style="width: 26px; min-width: 18px;">
                          <div style="width: 1px; height: 46px; background-color: #D9DEE5; margin: 0 auto;"></div>
                        </td>
                        <td width="100%" valign="middle" align="left" style="width: 100%;">
                          <div class="support-desc" style="font-family: 'Inter', Arial, Helvetica, sans-serif; font-size: 21px; font-weight: 400; line-height: 1.4; color: #353B46; margin: 0 0 4px 0;">
                            For any queries, feel free to reach us at
                          </div>
                          <a href="mailto:${supportEmail}" class="support-email" style="font-family: 'Manrope', Arial, Helvetica, sans-serif; font-size: 26px; font-weight: 800; line-height: 1.25; color: #111318; text-decoration: none; word-break: break-word;">
                            ${supportEmail}
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Copyright Footer -->
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="center" class="footer-copy" style="padding: 4px 8px 0 8px; font-family: 'Inter', Arial, Helvetica, sans-serif; font-size: 17px; font-weight: 400; line-height: 1.5; color: #555B65;">
                    &copy; 2026 Altruisty Innovation Pvt. Ltd. All rights reserved.
                  </td>
                </tr>
              </table>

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