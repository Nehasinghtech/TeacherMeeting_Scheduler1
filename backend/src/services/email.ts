import nodemailer from 'nodemailer';
import { IMeeting } from '../models/Meeting.js';

// Setup Nodemailer Transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.mailtrap.io',
  port: parseInt(process.env.EMAIL_PORT || '2525'),
  auth: {
    user: process.env.EMAIL_USER || '',
    pass: process.env.EMAIL_PASS || '',
  },
});

const isEmailConfigured = () => {
  return process.env.EMAIL_USER && process.env.EMAIL_USER !== 'placeholder_smtp_user';
};

const sendMail = async (to: string, subject: string, html: string) => {
  const from = process.env.EMAIL_FROM || '"Meeting Scheduler" <no-reply@scheduler.com>';

  if (!isEmailConfigured()) {
    console.log(`[Email Service Mock] Sending email to ${to}: "${subject}"`);
    return;
  }

  try {
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      html,
    });
    console.log(`[Email Service] Email sent: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error(`[Email Service] Failed to send email to ${to}:`, error);
  }
};

const emailTemplate = (title: string, bodyContent: string) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f3f4f6; margin: 0; padding: 20px; color: #1f2937; }
    .card { background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); padding: 32px; max-width: 600px; margin: 0 auto; border-top: 6px solid #4f46e5; }
    .header { font-size: 24px; font-weight: bold; color: #4f46e5; margin-bottom: 24px; }
    .content { font-size: 16px; line-height: 1.6; margin-bottom: 24px; }
    .details { background-color: #f9fafb; border-radius: 8px; padding: 20px; border: 1px solid #e5e7eb; margin-bottom: 24px; }
    .details-item { margin-bottom: 8px; font-size: 14px; }
    .details-item strong { color: #374151; }
    .btn { display: inline-block; background-color: #4f46e5; color: #ffffff !important; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600; text-align: center; }
    .footer { font-size: 12px; color: #6b7280; text-align: center; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">${title}</div>
    <div class="content">
      ${bodyContent}
    </div>
    <div class="footer">
      This is an automated message from the Teacher Meeting Scheduler & Attendance Management System.
    </div>
  </div>
</body>
</html>
`;

export const sendMeetingInvitation = async (
  meeting: IMeeting,
  organizerName: string,
  recipientEmail: string
) => {
  const formattedDate = new Date(meeting.startTime).toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });

  const body = `
    <p>Hello,</p>
    <p>You have been invited to a meeting by <strong>${organizerName}</strong>.</p>
    <div class="details">
      <div class="details-item"><strong>Meeting:</strong> ${meeting.title}</div>
      <div class="details-item"><strong>Type:</strong> ${meeting.type}</div>
      <div class="details-item"><strong>Time:</strong> ${formattedDate}</div>
      ${meeting.description ? `<div class="details-item"><strong>Description:</strong> ${meeting.description}</div>` : ''}
    </div>
    <p>Please click the button below to join the meeting when it is time:</p>
    <p style="text-align: center;">
      <a href="${meeting.googleMeetLink || '#'}" class="btn" target="_blank">Join Meeting (Google Meet)</a>
    </p>
  `;

  await sendMail(
    recipientEmail,
    `Invitation: ${meeting.title} - ${formattedDate}`,
    emailTemplate('Meeting Invitation', body)
  );
};

export const sendMeetingUpdate = async (
  meeting: IMeeting,
  organizerName: string,
  recipientEmail: string
) => {
  const formattedDate = new Date(meeting.startTime).toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });

  const body = `
    <p>Hello,</p>
    <p>The details for the meeting organized by <strong>${organizerName}</strong> have been updated.</p>
    <div class="details">
      <div class="details-item"><strong>Meeting:</strong> ${meeting.title}</div>
      <div class="details-item"><strong>Type:</strong> ${meeting.type}</div>
      <div class="details-item"><strong>New Time:</strong> ${formattedDate}</div>
      ${meeting.description ? `<div class="details-item"><strong>Description:</strong> ${meeting.description}</div>` : ''}
    </div>
    <p style="text-align: center;">
      <a href="${meeting.googleMeetLink || '#'}" class="btn" target="_blank">Join Meeting (Google Meet)</a>
    </p>
  `;

  await sendMail(
    recipientEmail,
    `Updated Meeting: ${meeting.title}`,
    emailTemplate('Meeting Details Updated', body)
  );
};

export const sendMeetingCancellation = async (
  meetingTitle: string,
  organizerName: string,
  recipientEmail: string,
  startTime: Date
) => {
  const formattedDate = new Date(startTime).toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });

  const body = `
    <p>Hello,</p>
    <p>Please note that the meeting <strong>"${meetingTitle}"</strong> scheduled for ${formattedDate} has been <strong>cancelled</strong> by ${organizerName}.</p>
  `;

  await sendMail(
    recipientEmail,
    `Cancelled Meeting: ${meetingTitle}`,
    emailTemplate('Meeting Cancelled', body)
  );
};

export const sendMeetingReminder = async (
  meeting: IMeeting,
  organizerName: string,
  recipientEmail: string,
  minutesBefore: number
) => {
  const timeText = minutesBefore >= 60 
    ? `${minutesBefore / 60} hour(s)` 
    : `${minutesBefore} minutes`;

  const body = `
    <p>Hello,</p>
    <p>This is a reminder that the meeting <strong>"${meeting.title}"</strong> is scheduled to start in <strong>${timeText}</strong>.</p>
    <div class="details">
      <div class="details-item"><strong>Organized By:</strong> ${organizerName}</div>
      <div class="details-item"><strong>Start Time:</strong> ${new Date(meeting.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
    </div>
    <p style="text-align: center;">
      <a href="${meeting.googleMeetLink || '#'}" class="btn" target="_blank">Join Google Meet Now</a>
    </p>
  `;

  await sendMail(
    recipientEmail,
    `Reminder: ${meeting.title} starts in ${timeText}`,
    emailTemplate('Upcoming Meeting Reminder', body)
  );
};
