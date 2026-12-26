import StudentForm from "@/components/StudentForm";

export default function AddStudentPage() {
  return (
    <div className="animate-fade-up">
      <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
        Add Student
      </h1>
      <p className="mt-1 text-sm text-muted">
        Fill in the student information. It will be saved on the server and a
        unique student ID with QR code will be assigned automatically.
      </p>
      <div className="mt-6">
        <StudentForm mode="add" />
      </div>
    </div>
  );
}
