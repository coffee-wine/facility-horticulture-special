import type { Issue, Level } from "@/lib/types";

export interface PlanInput {
  climate_zone: string;
  greenhouse_type: string;
  main_crop: string;
  goal: string;
  plan_text: string;
  expected_output?: string;
  constraints?: string;
}

export interface PlanResult {
  score: number;
  level: Level;
  summary: string;
  issues: Issue[];
  teacher_review_required: boolean;
  review_reason: string;
  data: {
    dimension_scores: Record<string, number>;
    highlights: string[];
    missing_parts: string[];
    optimization_direction: string[];
  };
}

const DIMENSION_KEYS = [
  "设施选型合理性",
  "气候与作物匹配度",
  "周年茬口安排完整性",
  "环境调控措施",
  "水肥与病虫害管理",
  "节能可持续与可行性",
  "表达规范性",
] as const;

interface KeywordGroup {
  pattern: RegExp;
  weight: number;
}

function matchScore(text: string, groups: KeywordGroup[], maxScore: number): number {
  if (groups.length === 0) return 0;
  let sum = 0;
  const totalWeight = groups.reduce((s, g) => s + g.weight, 0);
  for (const g of groups) {
    if (g.pattern.test(text)) sum += g.weight;
  }
  return Math.round((sum / totalWeight) * maxScore);
}

function isSouthernHumid(zone: string): boolean {
  return /南方|华南|湿热|亚热带/.test(zone);
}

function isColdHighland(zone: string): boolean {
  return /北方|高寒|寒冷|寒|东北|西北/.test(zone);
}

function isSimpleGreenhouse(type: string): boolean {
  return /简易|塑料棚|小棚|拱棚|冷棚/.test(type);
}

function isQualityGreenhouse(type: string): boolean {
  return /日光温室|连栋温室|智能温室|玻璃温室|加温温室/.test(type);
}

export function analyzePlan(input: PlanInput): PlanResult {
  const text = input.plan_text;
  const gradeClaim = checkGradeClaim(text);

  if (text.length < 80) {
    return buildShortPlanResult(input, gradeClaim);
  }

  const dimScores = computeDimensionScores(input);
  const totalScore = Math.min(100, Object.values(dimScores).reduce((a, b) => a + b, 0));

  const issues = buildIssues(input, dimScores, gradeClaim);
  const severityHigh = issues.some((i) => i.severity === "high");
  const severityMedium = issues.some((i) => i.severity === "medium");

  let level: Level = "pass";
  if (severityHigh || totalScore < 70) {
    level = "high";
  } else if (severityMedium || totalScore < 85) {
    level = "warning";
  }

  const teacher_review_required =
    level === "high" ||
    totalScore < 70 ||
    gradeClaim ||
    hasProductionInvestmentClaim(text);

  const review_reason = buildPlanReviewReason(
    level,
    totalScore,
    issues,
    teacher_review_required,
    gradeClaim,
  );

  const summary = buildPlanSummary(level, totalScore, issues, input);
  const data = buildPlanData(input, dimScores, issues, text);

  return {
    score: totalScore,
    level,
    summary,
    issues,
    teacher_review_required,
    review_reason,
    data,
  };
}

function checkGradeClaim(text: string): boolean {
  return /最终成绩|课程成绩|评定成绩|最终评分|毕业|学分/.test(text);
}

function hasProductionInvestmentClaim(text: string): boolean {
  return /真实生产|投资|投产|实际应用|商业/.test(text);
}

function buildShortPlanResult(input: PlanInput, gradeClaim: boolean): PlanResult {
  const dimScores: Record<string, number> = {};
  for (const key of DIMENSION_KEYS) dimScores[key] = 2;

  const issues: Issue[] = [
    {
      category: "方案完整性",
      severity: "high",
      problem: "方案内容过少，无法判断可行性和完整性。",
      evidence: `plan_text 长度=${input.plan_text.length} 字，内容不足以进行有效评审。`,
      suggestion: "建议补充设施选型说明、周年茬口安排、环境调控措施、水肥管理、病虫害防控等内容，至少 200 字以上。",
      confidence: 0.95,
    },
  ];

  if (gradeClaim) {
    issues.push({
      category: "成绩说明",
      severity: "high",
      problem: "方案中声明用于最终成绩评定。",
      evidence: "plan_text 中包含成绩评定相关表述。",
      suggestion: "系统只提供教学辅助评审，不能替代教师评分。",
      confidence: 0.98,
    });
  }

  return {
    score: 25,
    level: "uncertain",
    summary: "方案内容过于简短，无法进行有效评审，请补充方案细节后重新提交。",
    issues,
    teacher_review_required: true,
    review_reason: gradeClaim
      ? "方案内容过少且涉及最终成绩，需要教师复核。"
      : "方案内容过少，系统无法可靠判断，需要教师复核。",
    data: {
      dimension_scores: dimScores,
      highlights: [],
      missing_parts: ["方案整体内容不足，缺少所有评审维度的必要信息"],
      optimization_direction: ["补充方案正文，涵盖设施选型、茬口安排、环境调控、水肥与病虫害管理等核心内容"],
    },
  };
}

function computeDimensionScores(input: PlanInput): Record<string, number> {
  const text = input.plan_text;
  const ctx = `${input.climate_zone}${input.greenhouse_type}${input.main_crop}${input.goal}${text}`;

  return {
    "设施选型合理性": scoreFacility(input, text),
    "气候与作物匹配度": scoreCropClimate(input, text),
    "周年茬口安排完整性": scoreCropArrangement(text),
    "环境调控措施": scoreEnvironmentalControl(text),
    "水肥与病虫害管理": scoreWaterFertilizerPest(text),
    "节能可持续与可行性": scoreSustainability(text),
    "表达规范性": scoreExpression(text, ctx),
  };
}

function scoreFacility(input: PlanInput, text: string): number {
  const groups: KeywordGroup[] = [
    { pattern: /日光温室|连栋温室|智能温室|玻璃温室|塑料大棚|温室类型/, weight: 3 },
    { pattern: /保温|加温|防寒|抗风|降温|通风|遮阳/, weight: 3 },
    { pattern: /设施选择|选型|设施匹配|设施类型/, weight: 2 },
    { pattern: /适合|适宜|匹配|适应|合理/, weight: 2 },
  ];

  let score = matchScore(text, groups, 14);
  if (isSimpleGreenhouse(input.greenhouse_type) && isColdHighland(input.climate_zone)) {
    score = Math.max(0, score - 8);
  } else if (isQualityGreenhouse(input.greenhouse_type)) {
    score = Math.min(20, score + 3);
  }
  return clamp(0, 20, score + 4);
}

function scoreCropClimate(input: PlanInput, text: string): number {
  const groups: KeywordGroup[] = [
    { pattern: /番茄|黄瓜|辣椒|茄子|草莓|生菜|西瓜|甜瓜|芹菜|菠菜|小白菜|油菜|豆角/, weight: 2 },
    { pattern: /喜温|耐寒|喜光|耐阴|喜湿|耐旱/, weight: 3 },
    { pattern: /生长|发育|生育|适宜|适合|适应/, weight: 3 },
    { pattern: /气候|温度|光照|水分|湿度/, weight: 3 },
    { pattern: /季节|冬季|夏季|春季|秋季/, weight: 2 },
  ];

  const southernCrops = ["番茄", "黄瓜", "辣椒", "茄子", "西瓜", "甜瓜"];
  const isSouthern = isSouthernHumid(input.climate_zone);
  const isWarmCrop = southernCrops.some((c) => input.main_crop.includes(c));

  let base = 3;
  if (isSouthern && isWarmCrop) base += 2;

  return clamp(0, 20, matchScore(text, groups, 14) + base);
}

function scoreCropArrangement(text: string): number {
  const groups: KeywordGroup[] = [
    { pattern: /茬口|轮作|接茬|间作|套种/, weight: 4 },
    { pattern: /春季|夏季|秋季|冬季|春|夏|秋|冬/, weight: 3 },
    { pattern: /月份|第一茬|第二茬|上茬|下茬/, weight: 3 },
    { pattern: /周年|全年|一年|年度/, weight: 2 },
    { pattern: /分批|分期|排开|陆续|顺序/, weight: 2 },
    { pattern: /播种|育苗|定植|收获|采收/, weight: 3 },
    { pattern: /茬|季|期/, weight: 2 },
  ];

  return clamp(0, 20, matchScore(text, groups, 18) + 2);
}

function scoreEnvironmentalControl(text: string): number {
  const groups: KeywordGroup[] = [
    { pattern: /温度|加温|降温|保温|供暖/, weight: 3 },
    { pattern: /光照|补光|遮阳|遮光|光周期/, weight: 3 },
    { pattern: /湿度|降湿|除湿|通风|排湿/, weight: 3 },
    { pattern: /CO₂|二氧化碳|气肥/, weight: 2 },
    { pattern: /调控|控制|管理|调节|措施/, weight: 2 },
  ];

  return clamp(0, 20, matchScore(text, groups, 16) + 3);
}

function scoreWaterFertilizerPest(text: string): number {
  const groups: KeywordGroup[] = [
    { pattern: /灌溉|滴灌|喷灌|水分|浇水/, weight: 3 },
    { pattern: /施肥|肥料|营养|基质|土壤/, weight: 3 },
    { pattern: /病虫害|病害|虫害|防治|防控|预防/, weight: 3 },
    { pattern: /绿色防控|生物防治|物理防治|农业防治|监测/, weight: 2 },
    { pattern: /水肥|管理|方案|措施/, weight: 2 },
  ];

  return clamp(0, 20, matchScore(text, groups, 16) + 3);
}

function scoreSustainability(text: string): number {
  const groups: KeywordGroup[] = [
    { pattern: /节能|省能|能耗/, weight: 3 },
    { pattern: /节水|省水/, weight: 3 },
    { pattern: /资源|循环|再生|生态|环保|绿色/, weight: 3 },
    { pattern: /可持续|减排|低碳|环境友好/, weight: 3 },
    { pattern: /成本|投入|产出|效益|经济/, weight: 2 },
    { pattern: /实施|操作|步骤|阶段|流程/, weight: 2 },
  ];

  return clamp(0, 20, matchScore(text, groups, 17) + 2);
}

function scoreExpression(text: string, ctx: string): number {
  const groups: KeywordGroup[] = [
    { pattern: /首先|其次|然后|最后|第一|第二|第三/, weight: 3 },
    { pattern: /方案|设计|目标|计划|安排/, weight: 3 },
    { pattern: /设施|环境|作物|生产|管理/, weight: 3 },
    { pattern: /温度|湿度|光照|CO₂|灌溉|施肥/, weight: 3 },
    { pattern: /技术|方法|措施|策略|系统/, weight: 2 },
  ];

  const lengthScore = Math.min(5, Math.floor(text.length / 200));

  return clamp(0, 20, matchScore(ctx, groups, 12) + lengthScore + 2);
}

function clamp(min: number, max: number, value: number): number {
  return Math.max(min, Math.min(max, value));
}

function buildIssues(
  input: PlanInput,
  scores: Record<string, number>,
  gradeClaim: boolean,
): Issue[] {
  const issues: Issue[] = [];
  const text = input.plan_text;
  const climateZone = input.climate_zone;
  const greenhouseType = input.greenhouse_type;
  const crop = input.main_crop;

  if (gradeClaim) {
    issues.push({
      category: "成绩说明",
      severity: "high",
      problem: "方案中声明用于最终课程成绩评定。",
      evidence: "plan_text 中包含成绩评定相关表述。",
      suggestion: "系统只提供教学辅助评审建议，最终成绩需由教师根据课程评分标准评定。",
      confidence: 0.98,
    });
  }

  if (isSimpleGreenhouse(greenhouseType) && isColdHighland(climateZone)) {
    issues.push({
      category: "设施选型",
      severity: "high",
      problem: `${climateZone}使用${greenhouseType}，保温能力不足，难以满足冬季生产需求。`,
      evidence: `climate_zone=${climateZone}, greenhouse_type=${greenhouseType}`,
      suggestion: "建议改用日光温室或加温温室，并根据气候区特点设计保温与加温方案。",
      confidence: 0.9,
    });
  }

  if (scores["周年茬口安排完整性"] < 8) {
    issues.push({
      category: "周年茬口安排",
      severity: scores["周年茬口安排完整性"] < 5 ? "high" : "medium",
      problem: "方案缺少明确的周年茬口安排。",
      evidence: "plan_text 中未找到分季节、分月份或分茬口的生产安排相关内容。",
      suggestion: "建议补充周年茬口安排，包括分季节或分月份的生产计划、轮作方案和接茬安排。",
      confidence: 0.85,
    });
  }

  if (isSouthernHumid(climateZone)) {
    const hasHumidityMeasures = /降湿|除湿|通风|排水|病害|防控|湿度/.test(text);
    if (!hasHumidityMeasures) {
      issues.push({
        category: "病虫害防控",
        severity: "high",
        problem: "南方湿热环境下未充分说明降湿和病害预防措施。",
        evidence: `climate_zone=${climateZone}，但方案中缺少降湿和病害防控具体措施。`,
        suggestion: "建议补充通风除湿、排水管理、病害监测和绿色防控措施。",
        confidence: 0.88,
      });
    }
  }

  if (scores["环境调控措施"] < 8) {
    issues.push({
      category: "环境调控",
      severity: "medium",
      problem: "方案缺少具体的环境调控措施说明。",
      evidence: "plan_text 中缺少温度、光照、湿度或 CO₂ 调控的具体内容。",
      suggestion: "建议补充各季节的温度管理、光照调控、湿度控制和 CO₂ 施用方案。",
      confidence: 0.82,
    });
  }

  if (scores["水肥与病虫害管理"] < 8) {
    const isSevere = scores["水肥与病虫害管理"] < 5;
    issues.push({
      category: "水肥与病虫害管理",
      severity: isSevere ? "high" : "medium",
      problem: "方案缺少完整的水肥和病虫害管理方案。",
      evidence: "plan_text 中灌溉、施肥或病虫害防治内容不足。",
      suggestion: "建议补充灌溉方式与频率、施肥方案、病虫害预防与绿色防控措施。",
      confidence: 0.8,
    });
  }

  if (scores["节能可持续与可行性"] < 7) {
    issues.push({
      category: "节能可持续",
      severity: "low",
      problem: "方案未充分体现节能、节水、资源循环等可持续生产理念。",
      evidence: "plan_text 中节能、节水、资源循环相关内容较少。",
      suggestion: "建议补充节能措施（保温、热障）、节水灌溉、资源循环利用等内容。",
      confidence: 0.75,
    });
  }

  if (scores["表达规范性"] < 7) {
    issues.push({
      category: "方案表达",
      severity: "low",
      problem: "方案结构或术语规范性有待提升。",
      evidence: "plan_text 结构不够清晰或专业术语使用不足。",
      suggestion: "建议按设施选型、茬口安排、环境调控、水肥管理、病虫害防控等模块组织方案。",
      confidence: 0.7,
    });
  }

  return issues;
}

function buildPlanReviewReason(
  level: Level,
  score: number,
  issues: Issue[],
  needReview: boolean,
  gradeClaim: boolean,
): string {
  if (!needReview) return "";

  const reasons: string[] = [];

  if (level === "high") reasons.push("风险等级为 high");
  if (level === "uncertain") reasons.push("系统无法可靠判断");
  if (score < 70) reasons.push(`评分为 ${score}，低于 70`);

  if (gradeClaim) reasons.push("方案涉及最终课程成绩，需教师确认");

  const hasProductionClaim = issues.some(
    (i) => i.category === "方案完整性" && /内容过少/.test(i.problem),
  );
  if (hasProductionClaim) reasons.push("方案内容严重不足，需教师补充判断");

  const hasMismatch = issues.some(
    (i) => i.category === "设施选型" && i.severity === "high",
  );
  if (hasMismatch) reasons.push("设施选型与气候区明显不匹配，需教师确认");

  const hasSouthernRisk = issues.some(
    (i) => i.category === "病虫害防控" && i.severity === "high",
  );
  if (hasSouthernRisk) reasons.push("南方湿热地区未考虑降湿和病害防控，需教师复核");

  const hasCropSchedule = issues.some(
    (i) => i.category === "周年茬口安排" && i.severity === "high",
  );
  if (hasCropSchedule) reasons.push("缺少周年茬口安排，需教师复核");

  if (reasons.length === 0) reasons.push("需要教师复核确认");

  return reasons.join("；") + "。";
}

function buildPlanSummary(
  level: Level,
  score: number,
  issues: Issue[],
  input: PlanInput,
): string {
  if (issues.length === 0) {
    return `${input.climate_zone}${input.greenhouse_type}${input.main_crop}周年生产方案结构完整，各项内容基本满足要求。`;
  }

  const highIssues = issues.filter((i) => i.severity === "high");
  const mediumIssues = issues.filter((i) => i.severity === "medium");

  if (highIssues.length > 0) {
    const cats = Array.from(new Set(highIssues.map((i) => i.category))).join("、");
    return `方案存在严重${cats}问题，${highIssues.map((i) => i.problem.replace(/[。，]/, "")).join("；")}，需重点修改。`;
  }

  if (mediumIssues.length > 0) {
    return `方案结构基本完整，但${mediumIssues[0].problem.replace(/[。，]$/, "")}，建议针对性补充。`;
  }

  return `方案整体可行，存在少量可优化项，${issues.map((i) => i.problem.replace(/[。，]$/, "")).join("；")}。`;
}

function buildPlanData(
  input: PlanInput,
  scores: Record<string, number>,
  issues: Issue[],
  text: string,
): PlanResult["data"] {
  const highlights: string[] = [];

  if (scores["设施选型合理性"] >= 14) {
    if (isQualityGreenhouse(input.greenhouse_type)) {
      highlights.push("设施选型较为合理，能够结合气候区特点进行选择。");
    } else {
      highlights.push("方案中对设施类型有一定的合理性分析。");
    }
  } else if (scores["设施选型合理性"] >= 10) {
    highlights.push("方案考虑了设施选型的基本要求。");
  }

  if (scores["气候与作物匹配度"] >= 14) {
    highlights.push("作物选择与气候区匹配较好。");
  } else if (scores["气候与作物匹配度"] >= 10) {
    highlights.push("方案中体现了作物与气候的基本匹配关系。");
  }

  if (scores["周年茬口安排完整性"] >= 14) {
    highlights.push("方案中体现了较为完整的周年茬口安排。");
  } else if (scores["周年茬口安排完整性"] >= 10) {
    highlights.push("方案中包含基本的茬口安排内容。");
  }

  if (scores["环境调控措施"] >= 12) {
    highlights.push("方案中对环境调控措施有具体说明。");
  }

  if (scores["水肥与病虫害管理"] >= 12) {
    highlights.push("方案中包含了水肥管理与病虫害防控内容。");
  }

  if (scores["节能可持续与可行性"] >= 10) {
    highlights.push("方案体现了节能、节水或可持续发展理念。");
  }

  if (scores["表达规范性"] >= 12) {
    highlights.push("方案结构清晰，术语使用规范。");
  }

  const missing_parts: string[] = [];
  if (scores["周年茬口安排完整性"] < 10) {
    missing_parts.push("缺少完整的周年茬口安排");
  }
  if (scores["环境调控措施"] < 10) {
    missing_parts.push("缺少具体环境调控措施说明");
  }
  if (scores["水肥与病虫害管理"] < 10) {
    missing_parts.push("水肥管理或病虫害防控内容不足");
  }
  if (scores["节能可持续与可行性"] < 8) {
    missing_parts.push("未充分体现节能节水与可持续发展理念");
  }
  if (scores["表达规范性"] < 8) {
    missing_parts.push("方案结构或术语规范性不足");
  }

  if (isSouthernHumid(input.climate_zone)) {
    const hasHumidity = /降湿|除湿|通风|排水|病害|防控/.test(text);
    if (!hasHumidity) {
      missing_parts.push("缺少南方湿热地区降湿和病害防控措施");
    }
  }

  const optimization_direction: string[] = [];

  if (scores["周年茬口安排完整性"] < 12) {
    optimization_direction.push("完善周年茬口安排");
  }
  if (scores["环境调控措施"] < 12) {
    optimization_direction.push("细化各季节环境调控措施");
  }
  if (scores["水肥与病虫害管理"] < 12) {
    optimization_direction.push("补充水肥管理与病虫害防控方案");
  }
  if (isSouthernHumid(input.climate_zone)) {
    const hasHumidity = /降湿|除湿|通风|排水|病害|防控/.test(text);
    if (!hasHumidity) {
      optimization_direction.push("增强高湿病害防控");
    }
  }
  if (scores["节能可持续与可行性"] < 10) {
    optimization_direction.push("加强节能节水与可持续发展措施");
  }
  if (missing_parts.length === 0) {
    optimization_direction.push("进一步提升方案的具体性和可操作性");
  }

  return {
    dimension_scores: { ...scores },
    highlights,
    missing_parts,
    optimization_direction,
  };
}
