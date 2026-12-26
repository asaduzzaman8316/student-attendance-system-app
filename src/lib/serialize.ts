import type { SchoolDoc, StudentDoc } from "./models";
import type { SchoolInfo, StudentInfo } from "./types";

export function serializeSchool(s: SchoolDoc): SchoolInfo {
  return {
    id: String(s._id),
    name: s.name,
    location: s.location,
    eiin: s.eiin,
    email: s.email,
    settings: {
      schoolStartTime: s.settings?.schoolStartTime ?? "08:00",
      lateAfterTime: s.settings?.lateAfterTime ?? "08:15",
      weeklyOffDays: s.settings?.weeklyOffDays ?? [5, 6],
      holidays: s.settings?.holidays ?? [],
      notifyEntry: s.settings?.notifyEntry ?? true,
      notifyLeave: s.settings?.notifyLeave ?? true,
    },
  };
}

export function serializeStudent(s: StudentDoc): StudentInfo {
  return {
    id: String(s._id),
    studentId: s.studentId,
    name: s.name,
    className: s.className,
    group: s.group ?? "",
    roll: s.roll,
    fatherName: s.fatherName,
    motherName: s.motherName ?? "",
    guardianPhone: s.guardianPhone,
    whatsappPhone: s.whatsappPhone ?? "",
    gender: s.gender ?? "",
    dateOfBirth: s.dateOfBirth ?? "",
    bloodGroup: s.bloodGroup ?? "",
    address: s.address ?? "",
    picture: s.picture ?? "",
    createdAt: s.createdAt?.toISOString?.() ?? "",
  };
}
