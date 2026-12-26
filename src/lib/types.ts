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
  gender: string;
  dateOfBirth: string;
  bloodGroup: string;
  address: string;
  picture: string;
  createdAt: string;
}

export type AttendanceStatus = "present" | "late" | "absent";

export interface AttendanceRow {
  student: StudentInfo;
  status: AttendanceStatus;
  scannedAt: string | null;
}
