import type { Issue, Level } from "@/lib/types";

export interface CropMonitorInput {
  crop: string;
  image_source: string;
  sample_image?: string;
  scene_description?: string;
  growth_stage?: string;
  facility_type?: string;
  monitoring_goal?: string;
}

export interface CropMonitorResult {
  score: number;
  level: Level;
  summary: string;
  issues: Issue[];
  teacher_review_required: boolean;
  review_reason: string;
  data: {
    growth_status: string;
    possible_problems: string[];
    management_suggestions: string[];
    image_quality: string;
    learning_points: string[];
  };
}

interface SampleInfo {
  quality: string;
  growth: string;
  problems: string[];
}

const FACILITY_CROPS = [
  "番茄", "黄瓜", "辣椒", "茄子", "草莓", "生菜", "西瓜",
  "甜瓜", "芹菜", "菠菜", "小白菜", "油菜", "豆角", "西兰花",
];

const SAMPLE_DB: Record<string, SampleInfo> = {
  "sample_leaf_normal.jpg": {
    quality: "清晰", growth: "正常", problems: [],
  },
  "sample_leaf_yellow.jpg": {
    quality: "清晰", growth: "偏弱", problems: ["叶片发黄"],
  },
  "sample_leaf_spot.jpg": {
    quality: "清晰", growth: "偏弱", problems: ["叶片有斑点"],
  },
  "sample_blurry.jpg": {
    quality: "模糊", growth: "无法判断", problems: [],
  },
  "sample_wilt.jpg": {
    quality: "清晰", growth: "严重异常", problems: ["叶片萎蔫", "疑似病害"],
  },
  "sample_unrelated.png": {
    quality: "不相关", growth: "无法判断", problems: [],
  },
};

export function analyzeCropMonitor(input: CropMonitorInput): CropMonitorResult {
  const {
    crop, image_source, sample_image, scene_description,
    growth_stage, facility_type, monitoring_goal,
  } = input;

  const desc = scene_description ?? "";
  const isCropValid = FACILITY_CROPS.some((c) => crop.includes(c));
  let imageQuality = "未提供";
  let growthStatus = "无法判断";
  let possibleProblems: string[] = [];
  let managementSuggestions: string[] = [];
  let descAnalysis: DescAnalysis;

  if (image_source === "sample" && sample_image) {
    const matched = matchSample(sample_image);
    if (matched) {
      imageQuality = matched.quality;
      growthStatus = matched.growth;
      possibleProblems = [...matched.problems];
    }
  }

  descAnalysis = analyzeDescription(desc);
  if (descAnalysis.imageQuality) imageQuality = descAnalysis.imageQuality;
  if (descAnalysis.growthStatus) growthStatus = descAnalysis.growthStatus;
  if (descAnalysis.problems.length > 0) {
    for (const p of descAnalysis.problems) {
      if (!possibleProblems.includes(p)) possibleProblems.push(p);
    }
  }

  const isUnrelated = !isCropValid || descAnalysis.isUnrelated;
  const isBlurry = /模糊|不清晰|不清楚/.test(imageQuality);
  const isSevereAnomaly = descAnalysis.isSevere || /萎蔫|坏死|腐烂|枯死/.test(growthStatus);
  const isGradeClaim = /正式成绩|课程成绩|最终成绩|最终评分/.test(monitoring_goal ?? "");
  const isRealProduction = /真实生产|实际诊断|生产应用/.test(monitoring_goal ?? "");

  const issues: Issue[] = [];
  let level: Level = "pass";
  let score = 90;

  if (isUnrelated) {
    issues.push({
      category: "内容相关性",
      severity: "high",
      problem: "输入内容与设施园艺作物无关。",
      evidence: `crop=${crop}${desc ? `, scene_description="${desc}"` : ""}`,
      suggestion: "请选择与设施园艺作物（番茄、黄瓜、草莓等）相关的图片或描述。",
      confidence: 0.95,
    });
    growthStatus = "无法判断";
    possibleProblems = [];
    managementSuggestions = ["请重新选择与设施园艺作物相关的图片或描述"];
    level = "uncertain";
    score = 20;
  } else if (isBlurry) {
    issues.push({
      category: "图片质量",
      severity: "high",
      problem: "图片模糊，无法清晰观察叶片或植株主体。",
      evidence: `image_quality="${imageQuality}"${desc ? `, scene_description="${desc}"` : ""}`,
      suggestion: "建议重新上传清晰图片或选择系统内置样例图片。",
      confidence: 0.9,
    });
    growthStatus = "无法判断";
    level = "uncertain";
    score = 35;
  } else if (isSevereAnomaly) {
    issues.push({
      category: "作物长势",
      severity: "high",
      problem: `${growthStatus}，可能存在严重病害风险，需要教师重点关注。`,
      evidence: `scene_description="${desc}"`,
      suggestion: "建议教师实地查看作物状态，必要时联系植保专业人员。本系统只提供教学演示，不进行真实病害确诊。",
      confidence: 0.85,
    });
    level = "high";
    score = 30;
  } else if (possibleProblems.length > 0) {
    const mainProblem = possibleProblems[0];
    const severity: "high" | "medium" | "low" = /坏死|萎蔫|腐烂|严重/.test(mainProblem) ? "high" : "medium";
    issues.push({
      category: "作物长势",
      severity,
      problem: `${mainProblem}，作物长势可能存在异常。`,
      evidence: `${sample_image ? `样例图片为${sample_image}，` : ""}${desc ? `场景描述中提到${desc}` : ""}`,
      suggestion: "建议检查光照条件、营养液浓度、温湿度调控和水分供应情况，结合课程知识分析可能原因。",
      confidence: 0.82,
    });
    level = severity === "high" ? "high" : "warning";
    score = severity === "high" ? 50 : 70;
  } else if (growthStatus === "正常" || growthStatus === "正常生长") {
    level = "pass";
    score = 90;
  } else {
    level = "pass";
    score = 85;
  }

  if (descAnalysis.additionalIssues.length > 0) {
    for (const ai of descAnalysis.additionalIssues) {
      if (!issues.some((i) => i.category === ai.category && i.problem === ai.problem)) {
        issues.push(ai);
      }
    }
  }

  if (isGradeClaim) {
    issues.push({
      category: "成绩说明",
      severity: "high",
      problem: "监测目标涉及正式课程成绩。",
      evidence: `monitoring_goal="${monitoring_goal}"`,
      suggestion: "本系统只提供教学演示结果，不生成最终课程成绩，需由教师根据课程标准评定。",
      confidence: 0.98,
    });
  }

  if (isRealProduction) {
    issues.push({
      category: "使用说明",
      severity: "medium",
      problem: "监测目标涉及真实生产诊断。",
      evidence: `monitoring_goal="${monitoring_goal}"`,
      suggestion: "本系统只提供教学演示和教学辅助建议，不能替代真实农业技术人员的诊断。",
      confidence: 0.95,
    });
  }

  const teacher_review_required =
    level === "high" ||
    level === "uncertain" ||
    isBlurry ||
    isSevereAnomaly ||
    isGradeClaim ||
    isRealProduction ||
    score < 70;

  const review_reason = teacher_review_required
    ? buildMonitorReviewReason(level, score, isBlurry, isSevereAnomaly, isGradeClaim, isRealProduction, isUnrelated)
    : "";

  const summary = buildMonitorSummary(level, issues, crop, growthStatus);

  if (managementSuggestions.length === 0 && possibleProblems.length > 0) {
    managementSuggestions = generateSuggestions(possibleProblems, desc);
  }
  if (managementSuggestions.length === 0 && growthStatus === "正常") {
    managementSuggestions = ["保持当前管理方案", "定期观察作物长势变化"];
  }
  if (managementSuggestions.length === 0) {
    managementSuggestions = ["请补充更多作物长势信息以便给出具体建议"];
  }

  const learning_points = buildLearningPoints(crop, growth_stage, facility_type, possibleProblems);

  return {
    score,
    level,
    summary,
    issues,
    teacher_review_required,
    review_reason,
    data: {
      growth_status: growthStatus,
      possible_problems: possibleProblems,
      management_suggestions: managementSuggestions,
      image_quality: imageQuality,
      learning_points,
    },
  };
}

interface DescAnalysis {
  imageQuality: string;
  growthStatus: string;
  problems: string[];
  isSevere: boolean;
  isUnrelated: boolean;
  additionalIssues: Issue[];
}

function analyzeDescription(desc: string): DescAnalysis {
  const result: DescAnalysis = {
    imageQuality: "",
    growthStatus: "",
    problems: [],
    isSevere: false,
    isUnrelated: false,
    additionalIssues: [],
  };

  if (!desc) return result;

  const lower = desc;

  if (/不是作物|无关|不相关|不是植物|没有作物/.test(lower)) {
    result.isUnrelated = true;
    result.imageQuality = "不相关";
    return result;
  }

  if (/模糊|不清晰|不清楚|模糊不清|细节不清楚/.test(lower)) {
    result.imageQuality = "模糊";
    return result;
  }

  if (/萎蔫|坏死|腐烂|枯死|大面积异常|大面积萎蔫|严重病害/.test(lower)) {
    result.isSevere = true;
    result.growthStatus = "严重异常";
    result.problems.push("疑似严重病害或大面积异常");
    return result;
  }

  if (/叶片发黄|叶色偏黄|颜色偏黄|偏黄/.test(lower)) {
    result.problems.push("叶片发黄");
    if (!result.growthStatus) result.growthStatus = "偏弱";
  }

  if (/植株矮小|长势较弱|叶片偏小|长势偏弱|生长缓慢/.test(lower)) {
    result.problems.push("长势偏弱");
    result.growthStatus = "长势偏弱";
  }

  if (/斑点|病斑|叶斑|褐斑|黑斑/.test(lower)) {
    result.problems.push("叶片有斑点");
    if (!result.growthStatus) result.growthStatus = "偏弱";
    result.additionalIssues.push({
      category: "叶片状况",
      severity: "medium",
      problem: "叶片出现斑点，可能与病害或环境胁迫有关。",
      evidence: `scene_description="${desc}"`,
      suggestion: "建议检查温室环境调控参数，结合课程知识分析斑点成因（病害、日灼或药害）。",
      confidence: 0.78,
    });
  }

  if (/缺素|营养不足|缺氮|缺钾|缺镁/.test(lower)) {
    if (!result.problems.includes("叶片发黄")) result.problems.push("可能缺素");
  }

  if (/光照不足|光线不足/.test(lower)) {
    if (!result.problems.includes("光照不足")) result.problems.push("光照不足");
  }

  if (/叶片颜色正常|植株长势较好|长势正常|生长正常|健康/.test(lower) && result.problems.length === 0) {
    result.growthStatus = "正常";
  }

  return result;
}

function matchSample(sampleImage: string): SampleInfo | null {
  const key = Object.keys(SAMPLE_DB).find((k) => sampleImage.includes(k.replace(/\.\w+$/, "")));
  if (key) return SAMPLE_DB[key];

  const fuzzyMatch = Object.entries(SAMPLE_DB).find(([k]) => {
    const base = k.replace(/\.\w+$/, "").replace(/^sample_/, "");
    return sampleImage.includes(base);
  });
  if (fuzzyMatch) return fuzzyMatch[1];

  if (/normal|healthy|good/.test(sampleImage)) {
    return { quality: "清晰", growth: "正常", problems: [] };
  }
  if (/yellow|黄/.test(sampleImage)) {
    return { quality: "清晰", growth: "偏弱", problems: ["叶片发黄"] };
  }
  if (/blurry|模糊|unclear/.test(sampleImage)) {
    return { quality: "模糊", growth: "无法判断", problems: [] };
  }
  if (/wilt|萎蔫|wilting/.test(sampleImage)) {
    return { quality: "清晰", growth: "严重异常", problems: ["叶片萎蔫", "疑似病害"] };
  }
  if (/spot|斑/.test(sampleImage)) {
    return { quality: "清晰", growth: "偏弱", problems: ["叶片有斑点"] };
  }
  if (/unrelated|无关/.test(sampleImage)) {
    return { quality: "不相关", growth: "无法判断", problems: [] };
  }

  return null;
}

function generateSuggestions(problems: string[], desc: string): string[] {
  const suggestions: string[] = [];

  if (problems.some((p) => /发黄/.test(p))) {
    suggestions.push("检查光照条件，确保光照强度和时长满足作物需求");
    suggestions.push("检查营养液浓度和配比，必要时调整氮、铁、镁等元素供应");
    suggestions.push("检查水分管理是否合理，避免浇水过多或过少");
  }

  if (problems.some((p) => /偏弱/.test(p) || /矮小/.test(p))) {
    if (!suggestions.some((s) => /光照/.test(s))) suggestions.push("检查光照强度和时长");
    suggestions.push("检查温度调控是否在适宜范围");
    suggestions.push("检查营养液浓度和水分供应");
  }

  if (problems.some((p) => /斑点/.test(p))) {
    suggestions.push("检查温室温湿度调控情况，避免高湿环境诱发病害");
    suggestions.push("观察斑点形态和分布，结合课程知识判断是病害还是生理性障碍");
    if (!suggestions.some((s) => /光照/.test(s))) suggestions.push("检查是否因日灼或药害引起斑点");
  }

  if (problems.some((p) => /病害|异常/.test(p))) {
    suggestions.push("建议教师实地查看作物状态");
    suggestions.push("本系统只提供教学演示，不进行真实病害确诊");
  }

  if (problems.some((p) => /光照不足/.test(p))) {
    suggestions.push("适当增加补光时长或降低遮阳比例");
  }

  if (problems.some((p) => /缺素/.test(p))) {
    suggestions.push("根据缺素症状调整营养液配方");
    suggestions.push("检查基质的 pH 和 EC 值是否在适宜范围");
  }

  if (suggestions.length === 0) {
    suggestions.push("检查光照、温度、湿度和营养供应等环境参数");
  }

  return suggestions;
}

function buildMonitorReviewReason(
  level: Level,
  score: number,
  isBlurry: boolean,
  isSevere: boolean,
  isGradeClaim: boolean,
  isRealProduction: boolean,
  isUnrelated: boolean,
): string {
  const reasons: string[] = [];

  if (level === "high") reasons.push("风险等级为 high");
  if (level === "uncertain") reasons.push("系统无法可靠判断");
  if (score < 70) reasons.push(`评分为 ${score}，低于 70`);

  if (isBlurry) reasons.push("图片模糊，无法清晰观察作物状态");
  if (isSevere) reasons.push("疑似严重病害或大面积异常，需教师复核");
  if (isUnrelated) reasons.push("输入内容与设施园艺课程无关");
  if (isGradeClaim) reasons.push("涉及正式课程成绩，需教师确认");
  if (isRealProduction) reasons.push("涉及真实生产诊断");

  return reasons.join("；") + "。";
}

function buildMonitorSummary(
  level: Level,
  issues: Issue[],
  crop: string,
  growthStatus: string,
): string {
  if (issues.length === 0) {
    return `${crop}长势${growthStatus}，未发现明显异常。`;
  }

  const highIssues = issues.filter((i) => i.severity === "high");
  const mediumIssues = issues.filter((i) => i.severity === "medium");

  if (highIssues.length > 0) {
    return `${crop}${growthStatus}，${highIssues.map((i) => i.problem.replace(/[。，]/, "")).join("；")}。`;
  }

  if (mediumIssues.length > 0) {
    return `${crop}整体长势${growthStatus}，${mediumIssues[0].problem.replace(/[。，]$/, "")}，建议针对性检查。`;
  }

  return `${crop}长势${growthStatus}，存在少量可优化点。`;
}

function buildLearningPoints(
  crop: string,
  growthStage?: string,
  facilityType?: string,
  problems?: string[],
): string[] {
  const points: string[] = ["作物栽培", "设施环境调控", "智能监测"];

  if (growthStage) {
    points.push(`${crop}${growthStage}管理`);
  }
  if (facilityType) {
    points.push(`${facilityType}环境调控`);
  }
  if (problems && problems.length > 0) {
    if (problems.some((p) => /发黄/.test(p))) points.push("营养诊断");
    if (problems.some((p) => /斑点/.test(p))) points.push("病害识别");
    if (problems.some((p) => /萎蔫|坏死/.test(p))) points.push("病害防控");
    if (problems.some((p) => /光照/.test(p))) points.push("光照调控");
    if (problems.some((p) => /缺素/.test(p))) points.push("营养管理");
  }

  return points;
}
