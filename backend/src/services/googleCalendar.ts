import { google } from 'googleapis';
import { IMeeting } from '../models/Meeting.js';

// Setup OAuth2 Client
const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_CALLBACK_URL
);

// Interface for Google tokens saved on user or passed in
export interface GoogleTokens {
  access_token?: string | null;
  refresh_token?: string | null;
  expiry_date?: number | null;
  token_type?: string | null;
}

/**
 * Check if real Google Calendar configuration is available.
 */
const isGoogleConfigured = () => {
  return (
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_ID !== 'placeholder_client_id.apps.googleusercontent.com' &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.GOOGLE_CLIENT_SECRET !== 'placeholder_client_secret'
  );
};

/**
 * Creates a Google Calendar event with a Google Meet link.
 * Falls back to mock values if Google OAuth credentials are placeholders.
 */
export const createGoogleCalendarEvent = async (
  meeting: IMeeting,
  participantEmails: string[],
  tokens?: GoogleTokens
) => {
  if (!isGoogleConfigured() || !tokens?.access_token) {
    console.log('[Google Calendar Service] Using Mock Event Generation...');
    // Return a mock meeting link and calendar event ID
    const mockEventId = `mock_event_${Math.random().toString(36).substring(2, 11)}`;
    const mockMeetLink = `https://meet.google.com/mock-meet-${Math.random().toString(36).substring(2, 5)}`;
    return {
      googleCalendarEventId: mockEventId,
      googleMeetLink: mockMeetLink,
    };
  }

  try {
    oauth2Client.setCredentials(tokens);
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    const event = {
      summary: meeting.title,
      description: meeting.description || '',
      start: {
        dateTime: meeting.startTime.toISOString(),
        timeZone: 'UTC',
      },
      end: {
        dateTime: meeting.endTime.toISOString(),
        timeZone: 'UTC',
      },
      attendees: participantEmails.map((email) => ({ email })),
      conferenceData: {
        createRequest: {
          requestId: `req_${meeting._id.toString()}_${Date.now()}`,
          conferenceSolutionKey: {
            type: 'hangoutsMeet',
          },
        },
      },
    };

    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: event,
      conferenceDataVersion: 1,
    });

    const createdEvent = response.data;
    const meetLink = createdEvent.conferenceData?.entryPoints?.find(
      (entry) => entry.entryPointType === 'video'
    )?.uri;

    return {
      googleCalendarEventId: createdEvent.id || undefined,
      googleMeetLink: meetLink || undefined,
    };
  } catch (error) {
    console.error('Error creating Google Calendar event:', error);
    throw error;
  }
};

/**
 * Updates an existing Google Calendar event.
 */
export const updateGoogleCalendarEvent = async (
  meeting: IMeeting,
  participantEmails: string[],
  tokens?: GoogleTokens
) => {
  if (!meeting.googleCalendarEventId) return;

  if (!isGoogleConfigured() || !tokens?.access_token) {
    console.log('[Google Calendar Service] Updated Mock Event details.');
    return;
  }

  try {
    oauth2Client.setCredentials(tokens);
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    const event = {
      summary: meeting.title,
      description: meeting.description || '',
      start: {
        dateTime: meeting.startTime.toISOString(),
        timeZone: 'UTC',
      },
      end: {
        dateTime: meeting.endTime.toISOString(),
        timeZone: 'UTC',
      },
      attendees: participantEmails.map((email) => ({ email })),
    };

    await calendar.events.patch({
      calendarId: 'primary',
      eventId: meeting.googleCalendarEventId,
      requestBody: event,
    });
  } catch (error) {
    console.error('Error updating Google Calendar event:', error);
    throw error;
  }
};

/**
 * Deletes a Google Calendar event.
 */
export const deleteGoogleCalendarEvent = async (
  googleCalendarEventId: string,
  tokens?: GoogleTokens
) => {
  if (!isGoogleConfigured() || !tokens?.access_token) {
    console.log('[Google Calendar Service] Deleted Mock Event.');
    return;
  }

  try {
    oauth2Client.setCredentials(tokens);
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    await calendar.events.delete({
      calendarId: 'primary',
      eventId: googleCalendarEventId,
    });
  } catch (error) {
    console.error('Error deleting Google Calendar event:', error);
    throw error;
  }
};
