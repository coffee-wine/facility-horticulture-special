import { NextRequest } from "next/server";
import { jsonResponse, errorResponse } from "@/lib/report";
import { analyzeEvaluation } from "@/lib/rules/evaluationRules";
import type { EvaluateStudentRequest } from "@/lib/types";

export async function POST(request: NextRequest) {
  let body: EvaluateStudentRequest;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(errorResponse("INVALID_INPUT", "请求体不是合法 JSON"), { status: 400 });
  }

  if (!body.students || !Array.isArray(body.students) || body.students.length === 0) {
    return jsonResponse(
      errorResponse("INVALID_INPUT", "students 不能为空数组", { field: "students" }),
      { status: 400 },
    );
  }

  const studentFields: (keyof (typeof body.students)[number])[] = [
    "student_id", "name", "learning_minutes", "chapter_progress",
    "quiz_score", "assignment_score", "simulation_count",
  ];

  for (const s of body.students) {
    for (const field of studentFields) {
      if (s[field] === undefined || s[field] === null || s[field] === "") {
        return jsonResponse(
          errorResponse("INVALID_INPUT", `学生数据缺少必填字段 ${field}`, { field }),
          { status: 400 },
        );
      }
    }
  }

  const result = analyzeEvaluation({
    students: body.students,
    rawBody: body,
  });

  return jsonResponse(result);
}
