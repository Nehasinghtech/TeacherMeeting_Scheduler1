import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import Meeting, { IMeeting } from '../models/Meeting.js';
import User from '../models/User.js';
import { sendMeetingReminder } from './email.js';

let reminderQueue: Queue | null = null;
let reminderWorker: Worker | null = null;
let redisClient: IORedis | null = null;

// In-Memory fallback for environments without Redis
interface LocalJob {
  id: string;
  meetingId: string;
  recipientEmail: string;
  minutesBefore: number;
  triggerAt: number;
}
const localJobs: LocalJob[] = [];
let localIntervalId: NodeJS.Timeout | null = null;

const isRedisConfigured = () => {
  return process.env.REDIS_HOST && process.env.REDIS_HOST !== 'localhost';
};

/**
 * Initializes the background queue (BullMQ + Redis or in-memory fallback)
 */
export const initScheduler = () => {
  try {
    const host = process.env.REDIS_HOST || '127.0.0.1';
    const port = parseInt(process.env.REDIS_PORT || '6379');

    // Attempt to connect to Redis
    redisClient = new IORedis({
      host,
      port,
      maxRetriesPerRequest: null,
      lazyConnect: true, // Don't throw immediately, let us check connection
    });

    redisClient.connect()
      .then(() => {
        console.log('[Scheduler] Redis connected successfully. Using BullMQ.');
        
        // Setup BullMQ Queue
        reminderQueue = new Queue('reminderQueue', {
          connection: redisClient as any,
        });

        // Setup Worker
        reminderWorker = new Worker(
          'reminderQueue',
          async (job: Job) => {
            const { meetingId, recipientEmail, minutesBefore } = job.data;
            await processReminderJob(meetingId, recipientEmail, minutesBefore);
          },
          { connection: redisClient as any }
        );

        reminderWorker.on('failed', (job, err) => {
          console.error(`[Scheduler] Job ${job?.id} failed:`, err);
        });
      })
      .catch((err) => {
        console.warn('[Scheduler] Redis connection failed. Falling back to In-Memory Scheduler:', err.message);
        initLocalScheduler();
      });
  } catch (error) {
    console.warn('[Scheduler] Failed to initialize Redis client. Falling back to In-Memory Scheduler.');
    initLocalScheduler();
  }
};

/**
 * Process the actual reminder email dispatch.
 */
const processReminderJob = async (
  meetingId: string,
  recipientEmail: string,
  minutesBefore: number
) => {
  const meeting = await Meeting.findById(meetingId);
  if (!meeting || meeting.status === 'Cancelled') {
    return; // Cancelled or deleted
  }

  // Check if meeting start time was changed significantly
  const diffMinutes = Math.round((meeting.startTime.getTime() - Date.now()) / 60000);
  // Allow a tolerance (e.g. if we are expecting to remind at 15m, and current diff is between 10m and 20m)
  if (Math.abs(diffMinutes - minutesBefore) > 10) {
    // If the meeting was moved, this job is obsolete (a new one was scheduled)
    return;
  }

  const organizer = await User.findById(meeting.organizer);
  const organizerName = organizer ? organizer.name : 'Teacher';

  await sendMeetingReminder(meeting, organizerName, recipientEmail, minutesBefore);
};

/**
 * In-memory scheduler implementation.
 */
const initLocalScheduler = () => {
  if (localIntervalId) return;

  console.log('[Scheduler] In-Memory Background Scheduler started.');
  localIntervalId = setInterval(async () => {
    const now = Date.now();
    const activeJobs = [...localJobs];

    for (const job of activeJobs) {
      if (now >= job.triggerAt) {
        try {
          await processReminderJob(job.meetingId, job.recipientEmail, job.minutesBefore);
        } catch (error) {
          console.error(`[Scheduler] Local job processing error:`, error);
        }
        // Remove job
        const index = localJobs.findIndex((j) => j.id === job.id);
        if (index > -1) localJobs.splice(index, 1);
      }
    }
  }, 10000); // Check every 10 seconds
};

/**
 * Schedule reminders for a meeting: 24h, 1h, 15m before start.
 */
export const scheduleMeetingReminders = async (meeting: IMeeting, participantEmails: string[]) => {
  const reminderTimes = [
    { minutes: 1440, label: '24 Hours Before' }, // 24 hours
    { minutes: 60, label: '1 Hour Before' },     // 1 hour
    { minutes: 15, label: '15 Minutes Before' }, // 15 mins
  ];

  for (const email of participantEmails) {
    for (const time of reminderTimes) {
      const triggerTime = new Date(meeting.startTime.getTime() - time.minutes * 60 * 1000);
      const delay = triggerTime.getTime() - Date.now();

      if (delay > 0) {
        if (reminderQueue) {
          // BullMQ Redis
          const jobId = `reminder_${meeting._id.toString()}_${email}_${time.minutes}`;
          await reminderQueue.add(
            'sendReminder',
            {
              meetingId: meeting._id.toString(),
              recipientEmail: email,
              minutesBefore: time.minutes,
            },
            {
              delay,
              jobId,
              removeOnComplete: true,
              removeOnFail: true,
            }
          );
        } else {
          // Local Array Fallback
          const jobId = `reminder_${meeting._id.toString()}_${email}_${time.minutes}`;
          // Check if job already exists to prevent duplicate addition
          const exists = localJobs.some((j) => j.id === jobId);
          if (!exists) {
            localJobs.push({
              id: jobId,
              meetingId: meeting._id.toString(),
              recipientEmail: email,
              minutesBefore: time.minutes,
              triggerAt: triggerTime.getTime(),
            });
          }
        }
      }
    }
  }
};

/**
 * Cancels scheduled reminders (helpful for cancellations or rescheduling)
 */
export const cancelMeetingReminders = async (meetingId: string) => {
  if (reminderQueue) {
    // BullMQ has automatic job removal when meeting status = Cancelled checked inside job execution.
    // However, we can actively remove jobs by prefix matching if needed, or rely on status checks.
  } else {
    // Clear from local array
    for (let i = localJobs.length - 1; i >= 0; i--) {
      if (localJobs[i].meetingId === meetingId) {
        localJobs.splice(i, 1);
      }
    }
  }
};
