import { MAX_PICTURE_LENGTH } from "./utils";

export interface StudentInput {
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
}

export function parseStudentInput(
  body: Record<string, unknown>
): { data: StudentInput; error?: undefined } | { data?: undefined; error: string } {
  const str = (k: string) => String(body[k] ?? "").trim();
  const data: StudentInput = {
    name: str("name"),
    className: str("className"),
    group: str("group"),
    roll: str("roll"),
    fatherName: str("fatherName"),
    motherName: str("motherName"),
    guardianPhone: str("guardianPhone"),
    gender: str("gender"),
    dateOfBirth: str("dateOfBirth"),
    bloodGroup: str("bloodGroup"),
    address: str("address"),
    picture: typeof body.picture === "string" ? body.picture : "",
  };

  if (!data.name || !data.className || !data.roll || !data.fatherName || !data.guardianPhone) {
    return {
      error: "Student name, class, roll, father name and guardian phone are required.",
    };
  }
  if (data.picture && !data.picture.startsWith("data:image/")) {
    return { error: "Picture must be an image file." };
  }
  if (data.picture.length > MAX_PICTURE_LENGTH) {
    return { error: "Picture is too large. Please use a smaller image." };
  }
  return { data };
}
