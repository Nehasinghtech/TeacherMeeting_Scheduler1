import { Schema, model, Document, Types } from 'mongoose';

export interface IAuditLog extends Document {
  user: Types.ObjectId; // Reference to User
  action: 'LOGIN' | 'MEETING_CREATE' | 'MEETING_UPDATE' | 'MEETING_CANCEL' | 'ATTENDANCE_UPDATE' | 'REPORT_DOWNLOAD';
  details: Schema.Types.Mixed;
  ipAddress?: string;
  timestamp: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: {
      type: String,
      enum: [
        'LOGIN',
        'MEETING_CREATE',
        'MEETING_UPDATE',
        'MEETING_CANCEL',
        'ATTENDANCE_UPDATE',
        'REPORT_DOWNLOAD',
      ],
      required: true,
    },
    details: { type: Schema.Types.Mixed, default: {} },
    ipAddress: { type: String },
  },
  {
    timestamps: { createdAt: 'timestamp', updatedAt: false }, // Only track creation timestamp
  }
);

export const AuditLog = model<IAuditLog>('AuditLog', auditLogSchema);
export default AuditLog;
