import { NextResponse } from 'next/server'
import { Resend } from 'resend'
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

    // Build attachments array (top logo completely removed per specification)
    const attachments = [
      {
        filename: attachmentFilename,
        content: buffer,
        contentType: 'application/pdf',
      },
    ]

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
            <td style="padding: 22px 0; ${
              idx < steps.length - 1 ? 'border-bottom: 1px solid #E5E9EF;' : ''
            }">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td width="56" valign="middle" style="width: 56px;">
                    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="52" height="52" style="width: 52px; height: 52px; background-color: #F2F4F7; border-radius: 14px; border: 1px solid #E5E9EF;">
                      <tr>
                        <td align="center" valign="middle" style="font-family: 'Manrope', Arial, Helvetica, sans-serif; font-size: 24px; font-weight: 800; color: #111318; line-height: 1;">
                          ${step.num}
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td width="28" valign="middle" style="width: 28px;" align="center">
                    <div style="width: 1px; height: 48px; background-color: #D9DEE5; margin: 0 auto;"></div>
                  </td>
                  <td valign="middle">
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
    @media only screen and (max-width: 640px) {
      .email-shell-pad {
        padding: 28px 18px 28px 18px !important;
      }
      .main-heading {
        font-size: 46px !important;
        letter-spacing: -1.8px !important;
        line-height: 1.02 !important;
      }
      .subtitle-text {
        font-size: 20px !important;
      }
      .greeting-text {
        font-size: 22px !important;
      }
      .main-paragraph {
        font-size: 17px !important;
      }
      .offer-card {
        padding: 22px 18px !important;
        border-radius: 22px !important;
      }
      .offer-heading {
        font-size: 22px !important;
      }
      .offer-desc {
        font-size: 16px !important;
      }
      .next-steps-heading {
        font-size: 36px !important;
      }
      .step-title {
        font-size: 21px !important;
      }
      .step-desc {
        font-size: 16px !important;
      }
      .support-card {
        padding: 20px 16px !important;
        border-radius: 20px !important;
      }
      .support-desc {
        font-size: 16px !important;
      }
      .support-email {
        font-size: 19px !important;
      }
      .card-icon-col {
        width: 56px !important;
      }
      .card-icon-box {
        width: 50px !important;
        height: 50px !important;
      }
      .card-divider-col {
        width: 20px !important;
      }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #FFFFFF; color: #111318; font-family: 'Inter', Arial, Helvetica, sans-serif; -webkit-font-smoothing: antialiased;">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #FFFFFF;">
    <tr>
      <td align="center" style="padding: 16px 8px;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="email-container" style="max-width: 680px; width: 100%; background-color: #FFFFFF; background: radial-gradient(ellipse at top right, rgba(190, 220, 250, 0.22), transparent 42%), radial-gradient(ellipse at bottom left, rgba(190, 220, 250, 0.18), transparent 40%), #FFFFFF; color: #111318;">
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
                        <td class="card-icon-col" width="76" valign="middle" style="width: 76px;">
                          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="68" height="68" class="card-icon-box" style="width: 68px; height: 68px; background-color: #E5F1FD; border: 1px solid #D3E2F3; border-radius: 18px;">
                            <tr>
                              <td align="center" valign="middle">
                                <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="28" style="width: 28px; border: 2.2px solid #111318; border-radius: 5px; background-color: #FFFFFF;">
                                  <tr>
                                    <td style="padding: 6px 5px;">
                                      <div style="height: 2px; width: 10px; background-color: #111318; margin-bottom: 4px; border-radius: 1px;"></div>
                                      <div style="height: 2px; width: 15px; background-color: #111318; margin-bottom: 4px; border-radius: 1px;"></div>
                                      <div style="height: 2px; width: 13px; background-color: #111318; border-radius: 1px;"></div>
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                          </table>
                        </td>
                        <td class="card-divider-col" width="32" valign="middle" align="center" style="width: 32px;">
                          <div style="width: 1px; height: 92px; background-color: #D3E2F3; margin: 0 auto;"></div>
                        </td>
                        <td valign="middle">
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
                        <td width="56" valign="middle" align="center" style="width: 56px;">
                          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="32" height="22" style="width: 32px; height: 22px; border: 2px solid #111318; border-radius: 5px; background: linear-gradient(to bottom right, transparent 47%, #111318 48%, #111318 53%, transparent 54%) top left / 50% 60% no-repeat, linear-gradient(to bottom left, transparent 47%, #111318 48%, #111318 53%, transparent 54%) top right / 50% 60% no-repeat, #FFFFFF;">
                            <tr>
                              <td style="font-size: 1px; line-height: 1px;">&nbsp;</td>
                            </tr>
                          </table>
                        </td>
                        <td width="28" valign="middle" align="center" style="width: 28px;">
                          <div style="width: 1px; height: 48px; background-color: #D9DEE5; margin: 0 auto;"></div>
                        </td>
                        <td valign="middle" align="left">
                          <div class="support-desc" style="font-family: 'Inter', Arial, Helvetica, sans-serif; font-size: 21px; font-weight: 400; line-height: 1.4; color: #353B46; margin: 0 0 4px 0;">
                            For any queries, feel free to reach us at
                          </div>
                          <a href="mailto:${supportEmail}" class="support-email" style="font-family: 'Manrope', Arial, Helvetica, sans-serif; font-size: 26px; font-weight: 800; line-height: 1.25; color: #111318; text-decoration: none; word-break: break-all;">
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
                  <td align="center" style="padding: 4px 8px 0 8px; font-family: 'Inter', Arial, Helvetica, sans-serif; font-size: 17px; font-weight: 400; line-height: 1.5; color: #555B65;">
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