import { Schema, model, Document } from 'mongoose';

export interface IUser extends Document {
  googleId: string;
  name: string;
  email: string;
  profileImage?: string;
  role: 'Teacher' | 'Candidate';
  lastLoginTimestamp: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    googleId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    profileImage: { type: String },
    role: { type: String, enum: ['Teacher', 'Candidate'], default: 'Candidate' },
    lastLoginTimestamp: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

export const User = model<IUser>('User', userSchema);
export default User;
