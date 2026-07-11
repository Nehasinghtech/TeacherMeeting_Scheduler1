import { Schema, model, Document, Types } from 'mongoose';

export interface IBlockedSlot {
  title?: string;
  start: Date;
  end: Date;
}

export interface IAvailability extends Document {
  teacher: Types.ObjectId; // Reference to User (Teacher)
  workingHours: {
    start: string; // "HH:MM" e.g. "09:00"
    end: string;   // "HH:MM" e.g. "18:00"
  };
  workingDays: number[]; // Array of days, 0 (Sunday) to 6 (Saturday), e.g. [1, 2, 3, 4, 5]
  holidays: Date[]; // Specific calendar dates when teacher is off
  blockedSlots: IBlockedSlot[]; // Custom blocked time slots
  createdAt: Date;
  updatedAt: Date;
}

const blockedSlotSchema = new Schema<IBlockedSlot>({
  title: { type: String, default: 'Blocked' },
  start: { type: Date, required: true },
  end: { type: Date, required: true },
});

const availabilitySchema = new Schema<IAvailability>(
  {
    teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    workingHours: {
      start: { type: String, default: '09:00' },
      end: { type: String, default: '18:00' },
    },
    workingDays: { type: [Number], default: [1, 2, 3, 4, 5] }, // Mon - Fri
    holidays: { type: [Date], default: [] },
    blockedSlots: { type: [blockedSlotSchema], default: [] },
  },
  {
    timestamps: true,
  }
);

export const Availability = model<IAvailability>('Availability', availabilitySchema);
export default Availability;
