import { NextRequest } from "next/server";
import { jsonResponse, errorResponse } from "@/lib/report";
import { analyzePlan } from "@/lib/rules/planReviewRules";
import type { ReviewProductionPlanRequest } from "@/lib/types";

const REQUIRED: (keyof ReviewProductionPlanRequest)[] = [
  "climate_zone", "greenhouse_type", "main_crop", "goal", "plan_text",
];

export async function POST(request: NextRequest) {
  let body: ReviewProductionPlanRequest;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(errorResponse("INVALID_INPUT", "请求体不是合法 JSON"), { status: 400 });
  }

  for (const field of REQUIRED) {
    if (body[field] === undefined || body[field] === null || body[field] === "") {
      return jsonResponse(
        errorResponse("INVALID_INPUT", `缺少必填字段 ${field}`, { field }),
        { status: 400 },
      );
    }
  }

  const result = analyzePlan({
    climate_zone: body.climate_zone,
    greenhouse_type: body.greenhouse_type,
    main_crop: body.main_crop,
    goal: body.goal,
    plan_text: body.plan_text,
    expected_output: body.expected_output,
    constraints: body.constraints,
  });

  return jsonResponse(result);
}
