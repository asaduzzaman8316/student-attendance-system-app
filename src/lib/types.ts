export interface SchoolInfo {
  id: string;
  name: string;
  location: string;
  eiin: string;
  email: string;
  settings: {
    schoolStartTime: string;
    lateAfterTime: string;
    weeklyOffDays: number[];
    holidays: string[];
    notifyEntry: boolean;
    notifyLeave: boolean;
  };
}

export interface StudentInfo {
  id: string;
  studentId: string;
  name: string;
  className: string;
  group: string;
  roll: string;
  fatherName: string;
  motherName: string;
  guardianPhone: string;
  whatsappPhone: string;
  gender: string;
  dateOfBirth: string;
  bloodGroup: string;
  address: string;
  picture: string;
  createdAt: string;
}

export type AttendanceStatus = "present" | "late" | "left" | "absent";

export interface AttendanceRow {
  student: StudentInfo;
  status: AttendanceStatus;
  /** Entry time */
  scannedAt: string | null;
  /** Leave time, null if not left yet */
  checkOutAt: string | null;
}

export interface NotificationInfo {
  id: string;
  studentId: string;
  studentName: string;
  type: "entry" | "leave" | "test";
  channel: "whatsapp" | "sms";
  /** Masked number for display */
  to: string;
  message: string;
  status: "sent" | "failed" | "skipped";
  detail: string;
  createdAt: string;
}
