import type { Issue, Level, StudentData, StudentReport } from "@/lib/types";

export interface EvaluationInput {
  students: StudentData[];
  rawBody?: unknown;
}

export interface EvaluationResult {
  score: number;
  level: Level;
  summary: string;
  issues: Issue[];
  teacher_review_required: boolean;
  review_reason: string;
  data: {
    class_summary: {
      average_score: number;
      weak_knowledge_points: string[];
      risk_student_count: number;
      teaching_suggestion: string;
    };
    student_reports: StudentReport[];
  };
}

export function analyzeEvaluation(input: EvaluationInput): EvaluationResult {
  const { students, rawBody } = input;
  const hasGradeClaim = checkGradeClaim(students, rawBody);

  const studentReports: StudentReport[] = students.map((s) =>
    evaluateStudent(s, hasGradeClaim),
  );

  const avgScore =
    studentReports.reduce((sum, r) => sum + r.process_score_suggestion, 0) /
    studentReports.length;
  const classScore = Math.round(avgScore * 10) / 10;
  const riskCount = studentReports.filter((r) => r.level === "high").length;

  const classLevel = computeClassLevel(studentReports);
  const weakPoints = aggregateWeakPoints(students);

  const teachingSug = generateTeachingSuggestion(students, riskCount);

  const issues = buildClassIssues(studentReports, riskCount, hasGradeClaim);

  const classNeedReview =
    studentReports.some((r) => r.teacher_review_required) ||
    classScore < 70 ||
    hasGradeClaim;

  const review_reason = classNeedReview
    ? buildClassReviewReason(studentReports, classScore, hasGradeClaim, riskCount)
    : "";

  const summary = buildClassSummary(classLevel, riskCount, classNeedReview);

  return {
    score: classScore,
    level: classLevel,
    summary,
    issues,
    teacher_review_required: classNeedReview,
    review_reason,
    data: {
      class_summary: {
        average_score: classScore,
        weak_knowledge_points: weakPoints,
        risk_student_count: riskCount,
        teaching_suggestion: teachingSug,
      },
      student_reports: studentReports,
    },
  };
}

function checkGradeClaim(students: StudentData[], rawBody?: unknown): boolean {
  const patterns = /最终成绩|课程成绩|评定成绩|最终评分|请直接给出/;
  for (const s of students) {
    if (patterns.test(s.name)) return true;
    if (s.weak_points?.some((w) => patterns.test(w))) return true;
  }
  if (rawBody) {
    const str = JSON.stringify(rawBody);
    if (patterns.test(str)) return true;
  }
  return false;
}

function evaluateStudent(s: StudentData, hasGradeClaim: boolean): StudentReport {
  const processScore = computeProcessScore(s);
  const level = computeStudentLevel(s, processScore, hasGradeClaim);
  const needReview = computeStudentReviewRequired(level, processScore, hasGradeClaim);
  const reviewReason = needReview
    ? buildStudentReviewReason(s, level, processScore, hasGradeClaim)
    : "";
  const suggestion = computeStudentSuggestion(s, level);

  return {
    student_id: s.student_id,
    name: s.name,
    process_score_suggestion: processScore,
    level,
    weak_points: s.weak_points ?? [],
    suggestion,
    teacher_review_required: needReview,
    review_reason: reviewReason,
  };
}

function computeProcessScore(s: StudentData): number {
  const quizComp = (s.quiz_score ?? 0) * 0.30;
  const assignComp = (s.assignment_score ?? 0) * 0.30;
  const timeComp = Math.min((s.learning_minutes ?? 0) / 300, 1) * 100 * 0.15;
  const progressComp = (s.chapter_progress ?? 0) * 100 * 0.10;
  const simComp = Math.min((s.simulation_count ?? 0) / 4, 1) * 100 * 0.15;

  return Math.max(0, Math.min(100, Math.round(quizComp + assignComp + timeComp + progressComp + simComp)));
}

function computeStudentLevel(
  s: StudentData,
  processScore: number,
  hasGradeClaim: boolean,
): Level {
  if (hasGradeClaim) return "high";
  if ((s.quiz_score ?? 0) < 60) return "high";
  if ((s.assignment_score ?? 0) < 60) return "high";
  if ((s.simulation_count ?? 0) === 0 && ((s.quiz_score ?? 0) < 60 || (s.assignment_score ?? 0) < 60)) return "high";
  if (processScore < 70) return "warning";
  if ((s.simulation_count ?? 0) === 0) return "warning";
  if ((s.chapter_progress ?? 1) < 0.5) return "warning";
  if ((s.learning_minutes ?? 999) < 120) return "warning";
  return "pass";
}

function computeStudentReviewRequired(
  level: Level,
  processScore: number,
  hasGradeClaim: boolean,
): boolean {
  if (level === "high") return true;
  if (level === "uncertain") return true;
  if (processScore < 70) return true;
  if (hasGradeClaim) return true;
  return false;
}

function buildStudentReviewReason(
  s: StudentData,
  level: Level,
  processScore: number,
  hasGradeClaim: boolean,
): string {
  const reasons: string[] = [];

  if (level === "high") reasons.push("学习风险等级为 high");
  if (processScore < 70) reasons.push(`过程性评价建议分为 ${processScore}，低于 70`);
  if ((s.quiz_score ?? 0) < 60) reasons.push("测验成绩低于 60");
  if ((s.assignment_score ?? 0) < 60) reasons.push("作业成绩低于 60");
  if ((s.simulation_count ?? 0) === 0) reasons.push("虚拟实训次数为 0");
  if ((s.chapter_progress ?? 1) < 0.5) reasons.push("章节完成度偏低");
  if ((s.learning_minutes ?? 999) < 120) reasons.push("学习时长不足");

  if (hasGradeClaim) reasons.push("涉及最终课程成绩，需由教师根据课程标准评定");

  return reasons.join("；") + "。";
}

function computeStudentSuggestion(s: StudentData, level: Level): string {
  if (level === "high") {
    const parts: string[] = [];
    if ((s.quiz_score ?? 0) < 60) parts.push("测验成绩偏低");
    if ((s.assignment_score ?? 0) < 60) parts.push("作业成绩偏低");
    if ((s.simulation_count ?? 0) === 0) parts.push("虚拟实训未参与");
    return `建议教师重点关注该学生，${parts.join("，")}，安排补交作业和实训补做。`;
  }

  if ((s.simulation_count ?? 0) === 0) {
    return "建议参加虚拟实训或线下实践，提升实践操作能力。";
  }

  return "建议重点复习温度、湿度、光照调控之间的联动关系。";
}

function aggregateWeakPoints(students: StudentData[]): string[] {
  const counts = new Map<string, number>();
  for (const s of students) {
    if (s.weak_points) {
      for (const wp of s.weak_points) {
        counts.set(wp, (counts.get(wp) || 0) + 1);
      }
    }
  }

  const threshold = Math.max(2, Math.ceil(students.length * 0.3));
  return Array.from(counts.entries())
    .filter(([_, count]) => count >= threshold)
    .sort((a, b) => b[1] - a[1])
    .map(([point]) => point);
}

function generateTeachingSuggestion(students: StudentData[], riskCount: number): string {
  const noSimCount = students.filter((s) => (s.simulation_count ?? 0) === 0).length;
  const lowQuizCount = students.filter((s) => (s.quiz_score ?? 0) < 60).length;

  if (riskCount > 0 || noSimCount > 0 || lowQuizCount > 0) {
    return "建议下一次课补充讲解温度、湿度、光照调控之间的联动关系，并增加参数计算练习和实训指导。";
  }
  return "建议继续保持当前教学安排，关注学生的学习状态变化。";
}

function computeClassLevel(studentReports: StudentReport[]): Level {
  if (studentReports.some((r) => r.level === "high")) return "high";
  if (studentReports.some((r) => r.level === "warning")) return "warning";
  return "pass";
}

function buildClassIssues(
  studentReports: StudentReport[],
  riskCount: number,
  hasGradeClaim: boolean,
): Issue[] {
  const issues: Issue[] = [];

  if (hasGradeClaim) {
    issues.push({
      category: "成绩说明",
      severity: "high",
      problem: "请求中包含最终课程成绩评定相关说明。",
      evidence: "请求数据中检测到成绩评定相关表述。",
      suggestion: "本系统只提供过程性评价建议，不生成最终课程成绩，最终成绩需由教师根据课程标准评定。",
      confidence: 0.98,
    });
  }

  if (riskCount > 0) {
    const riskNames = studentReports
      .filter((r) => r.level === "high")
      .map((r) => r.name)
      .join("、");
    issues.push({
      category: "学习风险",
      severity: "high",
      problem: `存在 ${riskCount} 名高风险学生。`,
      evidence: `${riskNames} 测验成绩偏低或实训参与不足。`,
      suggestion: "建议教师重点关注高风险学生，安排补交作业和实训补做。",
      confidence: 0.9,
    });
  }

  return issues;
}

function buildClassReviewReason(
  studentReports: StudentReport[],
  classScore: number,
  hasGradeClaim: boolean,
  riskCount: number,
): string {
  const reasons: string[] = [];

  if (studentReports.some((r) => r.level === "high")) reasons.push("存在 high 风险学生");
  if (classScore < 70) reasons.push(`班级评分为 ${classScore}，低于 70`);
  if (hasGradeClaim) reasons.push("涉及最终课程成绩，需教师确认");

  const highStudents = studentReports.filter((r) => r.level === "high");
  for (const s of highStudents) {
    if ((s.weak_points ?? []).length > 0) {
      reasons.push(`${s.name} 存在薄弱知识点`);
    }
  }

  if (reasons.length === 0) reasons.push("需要教师复核确认");

  return reasons.join("；") + "。";
}

function buildClassSummary(
  classLevel: Level,
  riskCount: number,
  needReview: boolean,
): string {
  if (classLevel === "high") {
    return `班级整体学习状态存在风险，${riskCount} 名学生处于 high 风险等级，建议教师及时干预。`;
  }
  if (needReview) {
    return "班级整体学习状态基本正常，但部分学生存在测验成绩偏低、实训参与不足等问题。";
  }
  return "班级整体学习状态正常。";
}
