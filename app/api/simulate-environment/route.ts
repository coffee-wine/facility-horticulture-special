import { NextRequest } from "next/server";
import { jsonResponse, errorResponse } from "@/lib/report";
import { analyzeEnvironment } from "@/lib/rules/environmentRules";
import type { SimulateEnvironmentRequest } from "@/lib/types";

const REQUIRED: (keyof SimulateEnvironmentRequest)[] = [
  "climate_zone", "season", "greenhouse_type", "crop",
  "growth_stage", "ventilation", "shading", "irrigation",
];

export async function POST(request: NextRequest) {
  let body: SimulateEnvironmentRequest;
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

  const result = analyzeEnvironment({
    climate_zone: body.climate_zone,
    season: body.season,
    greenhouse_type: body.greenhouse_type,
    crop: body.crop,
    growth_stage: body.growth_stage,
    ventilation: body.ventilation,
    shading: body.shading,
    irrigation: body.irrigation,
    heating_temperature: body.heating_temperature,
    lighting_hours: body.lighting_hours,
    co2: body.co2,
  });

  return jsonResponse(result);
}
