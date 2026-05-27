import { NextRequest } from "next/server";
import { jsonResponse, errorResponse } from "@/lib/report";
import { analyzeCropMonitor } from "@/lib/rules/cropMonitorRules";
import type { CropMonitorRequest } from "@/lib/types";

const REQUIRED: (keyof CropMonitorRequest)[] = ["crop", "image_source"];

export async function POST(request: NextRequest) {
  let body: CropMonitorRequest;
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

  if (body.image_source !== "upload" && body.image_source !== "sample") {
    return jsonResponse(
      errorResponse("INVALID_INPUT", "image_source 只能为 upload 或 sample", { field: "image_source" }),
      { status: 400 },
    );
  }

  const result = analyzeCropMonitor({
    crop: body.crop,
    image_source: body.image_source,
    sample_image: body.sample_image,
    scene_description: body.scene_description,
    growth_stage: body.growth_stage,
    facility_type: body.facility_type,
    monitoring_goal: body.monitoring_goal,
  });

  return jsonResponse(result);
}
