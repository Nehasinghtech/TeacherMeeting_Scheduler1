import { Schema, model, Document, Types } from 'mongoose';

export type MeetingType =
  | 'Interview'
  | 'Technical Assessment'
  | 'Training'
  | 'Classroom'
  | 'Mentorship'
  | 'Mock Interview'
  | 'Group Discussion';

export type MeetingStatus = 'Upcoming' | 'Completed' | 'Cancelled';

export interface IMeeting extends Document {
  title: string;
  description?: string;
  type: MeetingType;
  organizer: Types.ObjectId; // Reference to User (Teacher)
  participants: Types.ObjectId[]; // References to Users (Candidates)
  startTime: Date;
  endTime: Date;
  googleCalendarEventId?: string;
  googleMeetLink?: string;
  status: MeetingStatus;
  notes?: string;
  recurrence?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'none';
    until?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const meetingSchema = new Schema<IMeeting>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String },
    type: {
      type: String,
      enum: [
        'Interview',
        'Technical Assessment',
        'Training',
        'Classroom',
        'Mentorship',
        'Mock Interview',
        'Group Discussion',
      ],
      required: true,
    },
    organizer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    participants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    googleCalendarEventId: { type: String },
    googleMeetLink: { type: String },
    status: {
      type: String,
      enum: ['Upcoming', 'Completed', 'Cancelled'],
      default: 'Upcoming',
    },
    notes: { type: String },
    recurrence: {
      frequency: {
        type: String,
        enum: ['daily', 'weekly', 'monthly', 'none'],
        default: 'none',
      },
      until: { type: Date },
    },
  },
  {
    timestamps: true,
  }
);

export const Meeting = model<IMeeting>('Meeting', meetingSchema);
export default Meeting;
