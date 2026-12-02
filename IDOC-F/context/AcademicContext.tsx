"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

import {
  getStudentDashboard,
  StudentDashboard,
} from "@/services/student.service";

import {
  getCourses,
  Course,
} from "@/services/course.service";

import {
  getClasses,
  Class,
} from "@/services/class.service";

import {
  getSubjects,
  Subject,
} from "@/services/subject.service";

import {
  getTopics,
  Topic,
} from "@/services/topic.service";

import {
  getContent,
  Content,
} from "@/services/content.service";

import {
  getStudentProfile,
  StudentProfile,
} from "@/services/studentProfile.service";

interface AcademicContextType {
  courses: Course[];
  classes: Class[];
  subjects: Subject[];
  topics: Topic[];
  content: Content[];

  studentProfile: StudentProfile | null;
  dashboard: StudentDashboard | null;

  loading: boolean;
  error: string | null;

  refreshAcademicData: () => Promise<void>;
  loadDashboard: () => Promise<void>;
}
function getUserRole(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  const token = localStorage.getItem("accessToken");

  if (!token) {
    return null;
  }

  try {
    const payload = JSON.parse(
      atob(token.split(".")[1])
    );

    return payload.role ?? null;
  } catch {
    return null;
  }
}
const AcademicContext = createContext<
  AcademicContextType | undefined
>(undefined);

export function AcademicProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [content, setContent] = useState<Content[]>([]);

  const [studentProfile, setStudentProfile] =
    useState<StudentProfile | null>(null);

  const [dashboard, setDashboard] =
    useState<StudentDashboard | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --------------------------------------------------
  // STUDENT DASHBOARD
  // --------------------------------------------------

  const loadDashboard = async () => {
    const role = getUserRole();

    // Dashboard is only for students
    if (role !== "student") {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await getStudentDashboard();

      setDashboard(data);
    } catch (error) {
      console.error(
        "Failed to load student dashboard:",
        error
      );

      setError(
        error instanceof Error
          ? error.message
          : "Failed to load dashboard"
      );
    } finally {
      setLoading(false);
    }
  };
  // --------------------------------------------------
  // ACADEMIC DATA
  // --------------------------------------------------

const loadAcademicData = async () => {
  const role = getUserRole();

  try {
    setLoading(true);
    setError(null);

    // --------------------------------------------
    // STUDENT
    // --------------------------------------------

    if (role === "student") {
      const [
        coursesData,
        classesData,
        subjectsData,
        topicsData,
        contentData,
        profileData,
      ] = await Promise.all([
        getCourses(),
        getClasses(),
        getSubjects(),
        getTopics(),
        getContent(),
        getStudentProfile(),
      ]);

      setCourses(coursesData);
      setClasses(classesData);
      setSubjects(subjectsData);
      setTopics(topicsData);
      setContent(contentData);
      setStudentProfile(profileData);

      return;
    }

    // --------------------------------------------
    // HOD
    // --------------------------------------------

    if (role === "hod") {
      const [
        coursesData,
        classesData,
        subjectsData,
        topicsData,
        contentData,
      ] = await Promise.all([
        getCourses(),
        getClasses(),
        getSubjects(),
        getTopics(),
        getContent(),
      ]);

      setCourses(coursesData);
      setClasses(classesData);
      setSubjects(subjectsData);
      setTopics(topicsData);
      setContent(contentData);

      // HOD doesn't have a StudentProfile
      setStudentProfile(null);

      return;
    }

  } catch (error) {
    console.error(
      "Failed to load academic data:",
      error
    );

    setError(
      error instanceof Error
        ? error.message
        : "Failed to load academic data"
    );
  } finally {
    setLoading(false);
  }
};

  // --------------------------------------------------
  // INITIAL LOAD
  // --------------------------------------------------

  useEffect(() => {
    loadAcademicData();
  }, []);

  // --------------------------------------------------
  // PROVIDER
  // --------------------------------------------------

  return (
    <AcademicContext.Provider
      value={{
        courses,
        classes,
        subjects,
        topics,
        content,

        studentProfile,
        dashboard,

        loading,
        error,

        refreshAcademicData: loadAcademicData,
        loadDashboard,
      }}
    >
      {children}
    </AcademicContext.Provider>
  );
}

// --------------------------------------------------
// HOOK
// --------------------------------------------------

export function useAcademic() {
  const context = useContext(AcademicContext);

  if (!context) {
    throw new Error(
      "useAcademic must be used inside AcademicProvider"
    );
  }

  return context;
}