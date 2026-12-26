import mongoose, { Schema, type Model } from "mongoose";

export interface SchoolSettings {
  /** School start time, "HH:mm" 24h */
  schoolStartTime: string;
  /** Scans after this time ("HH:mm" 24h) are marked Late */
  lateAfterTime: string;
  /** Weekly off days, 0 = Sunday ... 6 = Saturday */
  weeklyOffDays: number[];
  /** Specific holiday dates, "YYYY-MM-DD" */
  holidays: string[];
  /** Send parent message on entry scan (default on) */
  notifyEntry: boolean;
  /** Send parent message on leave scan (default on) */
  notifyLeave: boolean;
}

export interface SchoolDoc {
  _id: mongoose.Types.ObjectId;
  name: string;
  location: string;
  eiin: string;
  email: string;
  passwordHash: string;
  settings: SchoolSettings;
  createdAt: Date;
  updatedAt: Date;
}

export interface StudentDoc {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  /** Unique human-readable ID assigned when the student is added. Encoded in the QR code. */
  studentId: string;
  name: string;
  className: string;
  group: string;
  roll: string;
  fatherName: string;
  motherName: string;
  guardianPhone: string;
  /** Optional parent WhatsApp number (+8801...). If set, parent messages go to WhatsApp instead of SMS. */
  whatsappPhone: string;
  gender: string;
  dateOfBirth: string;
  bloodGroup: string;
  address: string;
  /** Profile picture as a (resized) data URL, empty string if none */
  picture: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AttendanceDoc {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  student: mongoose.Types.ObjectId;
  studentId: string;
  /** "YYYY-MM-DD" in Asia/Dhaka */
  date: string;
  status: "present" | "late";
  /** Entry scan time (kept name for backward compatibility) */
  scannedAt: Date;
  /** Leave scan time, null until the student leaves */
  checkOutAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const settingsSchema = new Schema<SchoolSettings>(
  {
    schoolStartTime: { type: String, default: "08:00" },
    lateAfterTime: { type: String, default: "08:15" },
    weeklyOffDays: { type: [Number], default: [5, 6] }, // Friday + Saturday
    holidays: { type: [String], default: [] },
    notifyEntry: { type: Boolean, default: true },
    notifyLeave: { type: Boolean, default: true },
  },
  { _id: false }
);

const schoolSchema = new Schema<SchoolDoc>(
  {
    name: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    eiin: { type: String, required: true, unique: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    passwordHash: { type: String, required: true },
    settings: { type: settingsSchema, default: () => ({}) },
  },
  { timestamps: true }
);

const studentSchema = new Schema<StudentDoc>(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true, index: true },
    studentId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    className: { type: String, required: true, trim: true, index: true },
    group: { type: String, default: "", trim: true },
    roll: { type: String, required: true, trim: true },
    fatherName: { type: String, required: true, trim: true },
    motherName: { type: String, default: "", trim: true },
    guardianPhone: { type: String, required: true, trim: true },
    whatsappPhone: { type: String, default: "", trim: true },
    gender: { type: String, default: "", trim: true },
    dateOfBirth: { type: String, default: "" },
    bloodGroup: { type: String, default: "", trim: true },
    address: { type: String, default: "", trim: true },
    picture: { type: String, default: "" },
  },
  { timestamps: true }
);

const attendanceSchema = new Schema<AttendanceDoc>(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true, index: true },
    student: { type: Schema.Types.ObjectId, ref: "Student", required: true },
    studentId: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    status: { type: String, enum: ["present", "late"], required: true },
    scannedAt: { type: Date, required: true },
    checkOutAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// One attendance record per student per day, per school: a double scan
// can never create a duplicate, it returns "already present".
attendanceSchema.index({ schoolId: 1, student: 1, date: 1 }, { unique: true });

export const School: Model<SchoolDoc> =
  (mongoose.models.School as Model<SchoolDoc>) ||
  mongoose.model<SchoolDoc>("School", schoolSchema);

export const Student: Model<StudentDoc> =
  (mongoose.models.Student as Model<StudentDoc>) ||
  mongoose.model<StudentDoc>("Student", studentSchema);

export const Attendance: Model<AttendanceDoc> =
  (mongoose.models.Attendance as Model<AttendanceDoc>) ||
  mongoose.model<AttendanceDoc>("Attendance", attendanceSchema);

export interface NotificationLogDoc {
  _id: mongoose.Types.ObjectId;
  schoolId: mongoose.Types.ObjectId;
  student: mongoose.Types.ObjectId | null;
  studentId: string;
  studentName: string;
  type: "entry" | "leave" | "test";
  channel: "whatsapp" | "sms";
  provider: string;
  to: string;
  message: string;
  status: "sent" | "failed" | "skipped";
  detail: string;
  createdAt: Date;
  updatedAt: Date;
}

const notificationLogSchema = new Schema<NotificationLogDoc>(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true, index: true },
    student: { type: Schema.Types.ObjectId, ref: "Student", default: null },
    studentId: { type: String, default: "", index: true },
    studentName: { type: String, default: "" },
    type: { type: String, enum: ["entry", "leave", "test"], required: true },
    channel: { type: String, enum: ["whatsapp", "sms"], required: true },
    provider: { type: String, default: "" },
    to: { type: String, required: true },
    message: { type: String, required: true },
    status: { type: String, enum: ["sent", "failed", "skipped"], required: true, index: true },
    detail: { type: String, default: "" },
  },
  { timestamps: true }
);

export const NotificationLog: Model<NotificationLogDoc> =
  (mongoose.models.NotificationLog as Model<NotificationLogDoc>) ||
  mongoose.model<NotificationLogDoc>("NotificationLog", notificationLogSchema);
