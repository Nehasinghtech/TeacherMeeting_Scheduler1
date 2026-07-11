import { Schema, model, Document, Types } from 'mongoose';

export type AttendanceStatus = 'Present' | 'Late' | 'Left Early' | 'Absent';

export interface IAttendance extends Document {
  meeting: Types.ObjectId; // Reference to Meeting
  user: Types.ObjectId; // Reference to User (Candidate)
  joinTime?: Date;
  leaveTime?: Date;
  duration?: number; // Duration in minutes
  status: AttendanceStatus;
  createdAt: Date;
  updatedAt: Date;
}

const attendanceSchema = new Schema<IAttendance>(
  {
    meeting: { type: Schema.Types.ObjectId, ref: 'Meeting', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    joinTime: { type: Date },
    leaveTime: { type: Date },
    duration: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['Present', 'Late', 'Left Early', 'Absent'],
      default: 'Absent',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to ensure uniqueness per candidate per meeting
attendanceSchema.index({ meeting: 1, user: 1 }, { unique: true });

export const Attendance = model<IAttendance>('Attendance', attendanceSchema);
export default Attendance;
