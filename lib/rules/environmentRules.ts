import type { Issue, Level } from "@/lib/types";

export interface SimulationInput {
  climate_zone: string;
  season: string;
  greenhouse_type: string;
  crop: string;
  growth_stage: string;
  ventilation: number;
  shading: number;
  irrigation: string;
  heating_temperature?: number;
  lighting_hours?: number;
  co2?: number;
}

export interface SimulationResult {
  score: number;
  level: Level;
  summary: string;
  issues: Issue[];
  teacher_review_required: boolean;
  review_reason: string;
  data: {
    predicted_environment: {
      temperature_status: string;
      humidity_status: string;
      light_status: string;
    };
    optimized_controls: {
      suggestion: string;
    };
  };
}

export function analyzeEnvironment(input: SimulationInput): SimulationResult {
  const issues: Issue[] = [];

  const r1 = checkGreenhouseCompatibility(input);
  if (r1) issues.push(r1);

  const r2 = checkCropSeason(input);
  if (r2) issues.push(r2);

  const r3 = checkWinterHeating(input);
  if (r3) issues.push(r3);

  const r4 = checkSummerHeatRisk(input);
  if (r4) issues.push(r4);

  const r5 = checkShadingLight(input);
  if (r5) issues.push(r5);

  const r6 = checkHumidityRisk(input);
  if (r6) issues.push(r6);

  const r7 = checkIrrigationLevel(input);
  if (r7) issues.push(r7);

  const r8 = checkCo2Anomaly(input);
  if (r8) issues.push(r8);

  const issuesHigh = issues.filter((i) => i.severity === "high");
  const issuesMedium = issues.filter((i) => i.severity === "medium");
  const issuesLow = issues.filter((i) => i.severity === "low");

  const baseScore = 100;
  const deductionHigh = issuesHigh.length * 25;
  const deductionMedium = issuesMedium.length * 12;
  const deductionLow = issuesLow.length * 5;
  const score = Math.max(0, Math.min(100, baseScore - deductionHigh - deductionMedium - deductionLow));

  let level: Level = "pass";
  if (issuesHigh.length > 0) {
    level = "high";
  } else if (issuesMedium.length > 0 || score < 85) {
    level = "warning";
  }
  if (score < 70) {
    level = "high";
  }

  const teacher_review_required =
    level === "high" ||
    score < 70 ||
    hasCo2HighRisk(input) ||
    hasEquipmentSafetyIssue(input);

  const review_reason = buildReviewReason(level, score, issues, teacher_review_required);

  const summary = buildSummary(level, issues, input);

  const predictedEnvironment = predictEnvironment(input);

  const suggestion = buildSuggestion(issues, input);

  return {
    score,
    level,
    summary,
    issues,
    teacher_review_required,
    review_reason,
    data: {
      predicted_environment: predictedEnvironment,
      optimized_controls: { suggestion },
    },
  };
}

function isWinter(season: string): boolean {
  return /冬/.test(season);
}

function isSummer(season: string): boolean {
  return /夏/.test(season);
}

function isSpringOrAutumn(season: string): boolean {
  return /春|秋/.test(season);
}

function isNorthernCold(climateZone: string): boolean {
  return /北方寒冷|北方/.test(climateZone);
}

function isSouthernHotHumid(climateZone: string): boolean {
  return /南方湿热|南方/.test(climateZone);
}

function hasGreenhouseType(type: string, keyword: string): boolean {
  return new RegExp(keyword).test(type);
}

function checkGreenhouseCompatibility(input: SimulationInput): Issue | null {
  const { climate_zone, season, greenhouse_type } = input;

  if (isNorthernCold(climate_zone) && isWinter(season)) {
    if (hasGreenhouseType(greenhouse_type, "简易|塑料棚|小棚")) {
      return {
        category: "设施选型",
        severity: "high",
        problem: "北方寒冷地区冬季使用简易设施，保温能力不足。",
        evidence: `climate_zone=${climate_zone}, season=${season}, greenhouse_type=${greenhouse_type}`,
        suggestion: "建议改用日光温室或加温温室，并加强保温覆盖。",
        confidence: 0.9,
      };
    }
    if (!hasGreenhouseType(greenhouse_type, "日光温室|加温|暖棚")) {
      return {
        category: "设施选型",
        severity: "medium",
        problem: "北方寒冷地区冬季可能需要加温设施保障生产。",
        evidence: `climate_zone=${climate_zone}, season=${season}, greenhouse_type=${greenhouse_type}`,
        suggestion: "建议评估温室保温性能，必要时配置加温设备。",
        confidence: 0.75,
      };
    }
  }

  if (isSouthernHotHumid(climate_zone) && isSummer(season)) {
    if (hasGreenhouseType(greenhouse_type, "日光温室|暖棚")) {
      return {
        category: "设施选型",
        severity: "medium",
        problem: "南方湿热地区夏季使用日光温室或暖棚，易导致高温积聚。",
        evidence: `climate_zone=${climate_zone}, season=${season}, greenhouse_type=${greenhouse_type}`,
        suggestion: "建议改用连栋温室或塑料大棚，配合外遮阳和强制通风。",
        confidence: 0.8,
      };
    }
  }

  return null;
}

function checkCropSeason(input: SimulationInput): Issue | null {
  const { crop, season, growth_stage } = input;

  const warmSeasonCrops = ["番茄", "黄瓜", "辣椒", "茄子", "西瓜", "甜瓜", "豆角"];
  const coolSeasonCrops = ["草莓", "生菜", "菠菜", "芹菜", "小白菜", "油菜"];

  if (isWinter(season)) {
    if (warmSeasonCrops.some((c) => crop.includes(c))) {
      const seriousStages = ["营养生长期", "苗期"];
      const isSerious = seriousStages.some((s) => growth_stage.includes(s));

      if (!["开花坐果期", "结果期", "采收期"].some((s) => growth_stage.includes(s))) {
        return {
          category: "作物与季节匹配",
          severity: isSerious ? "high" : "medium",
          problem: `${crop}为喜温作物，${season}不加温生产存在低温障碍风险。`,
          evidence: `crop=${crop}, season=${season}, growth_stage=${growth_stage}`,
          suggestion: "冬季生产喜温作物必须配备加温设备，建议保持夜间温度在15℃以上。",
          confidence: 0.85,
        };
      }
    }
  }

  return null;
}

function checkWinterHeating(input: SimulationInput): Issue | null {
  if (!isWinter(input.season)) return null;

  const ht = input.heating_temperature;

  if (ht === undefined || ht === null) {
    if (isNorthernCold(input.climate_zone)) {
      return {
        category: "温度调控",
        severity: "high",
        problem: "北方寒冷地区冬季未设置加温目标，存在严重低温风险。",
        evidence: "heating_temperature=未设置",
        suggestion: "必须设置加温目标，建议日光温室夜间保持15℃以上。",
        confidence: 0.92,
      };
    }
    return {
      category: "温度调控",
      severity: "medium",
      problem: "冬季未设置加温目标，可能存在低温风险。",
      evidence: "heating_temperature=未设置",
      suggestion: "建议设置加温目标，根据作物类型调整夜间温度。",
      confidence: 0.8,
    };
  }

  if (ht < 10) {
    return {
      category: "温度调控",
      severity: "high",
      problem: `加温目标${ht}℃过低，无法满足作物基本生长需求。`,
      evidence: `heating_temperature=${ht}`,
      suggestion: "建议将加温目标提高至15℃以上，喜温作物夜间不低于15℃。",
      confidence: 0.9,
    };
  }

  if (ht < 15) {
    return {
      category: "温度调控",
      severity: "medium",
      problem: `冬季加温目标${ht}℃偏低，可能影响作物生长和坐果。`,
      evidence: `heating_temperature=${ht}`,
      suggestion: "建议将夜间加温目标提高至15-18℃，并结合保温被等措施。",
      confidence: 0.86,
    };
  }

  return null;
}

function checkSummerHeatRisk(input: SimulationInput): Issue | null {
  if (!isSummer(input.season)) return null;

  const { ventilation, shading } = input;

  if (ventilation < 20 && shading === 0) {
    return {
      category: "温度调控",
      severity: "high",
      problem: "夏季通风严重不足且无遮阳，存在高温热害风险。",
      evidence: `ventilation=${ventilation}, shading=${shading}`,
      suggestion: "建议加大通风开度至50%以上，并开启外遮阳（遮阳率30-50%）。",
      confidence: 0.92,
    };
  }

  if (ventilation < 30 && shading < 30) {
    return {
      category: "温度调控",
      severity: "medium",
      problem: "夏季通风量偏低，遮阳不足，可能导致温室内温度偏高。",
      evidence: `ventilation=${ventilation}, shading=${shading}`,
      suggestion: "建议增加通风开度至40%以上，适当开启遮阳网。",
      confidence: 0.82,
    };
  }

  if (ventilation < 40) {
    return {
      category: "温度调控",
      severity: "low",
      problem: "夏季通风开度偏低，建议适当加大。",
      evidence: `ventilation=${ventilation}`,
      suggestion: "建议夏季通风开度保持在40%以上，配合遮阳降温。",
      confidence: 0.7,
    };
  }

  return null;
}

function checkShadingLight(input: SimulationInput): Issue | null {
  const { season, shading, lighting_hours } = input;

  if (isWinter(season)) {
    if (shading > 40) {
      return {
        category: "光照调控",
        severity: "medium",
        problem: `冬季遮阳比例${shading}%偏高，可能影响作物光合作用。`,
        evidence: `season=${season}, shading=${shading}`,
        suggestion: "冬季应尽量减少遮阳，遮阳比例建议控制在20%以下。",
        confidence: 0.8,
      };
    }

    if (lighting_hours === undefined || lighting_hours === null) {
      return {
        category: "光照调控",
        severity: "low",
        problem: "冬季未设置补光时长，可能存在光照不足风险。",
        evidence: "lighting_hours=未设置",
        suggestion: "冬季日照时间短，建议补光4-8小时/天。",
        confidence: 0.7,
      };
    }

    if (lighting_hours < 4) {
      return {
        category: "光照调控",
        severity: "medium",
        problem: `冬季补光时长${lighting_hours}小时/天不足，可能影响作物光合积累。`,
        evidence: `lighting_hours=${lighting_hours}`,
        suggestion: "冬季建议补光6-8小时/天，阴天可适当延长。",
        confidence: 0.8,
      };
    }

    if (lighting_hours > 14) {
      return {
        category: "光照调控",
        severity: "low",
        problem: `补光时长${lighting_hours}小时/天偏长，可能增加能耗。`,
        evidence: `lighting_hours=${lighting_hours}`,
        suggestion: "补光时长建议控制在8-12小时/天。",
        confidence: 0.7,
      };
    }
  }

  if (isSummer(season)) {
    if (shading > 70) {
      return {
        category: "光照调控",
        severity: "medium",
        problem: `夏季遮阳比例${shading}%过高，可能导致光照不足。`,
        evidence: `season=${season}, shading=${shading}`,
        suggestion: "夏季遮阳比例建议控制在30-50%，避免过度遮阳影响光合作用。",
        confidence: 0.8,
      };
    }

    if (shading === 0 && input.ventilation < 30) {
      return null;
    }
  }

  return null;
}

function checkHumidityRisk(input: SimulationInput): Issue | null {
  const { irrigation, ventilation, climate_zone, season } = input;

  const isHighIrrigation = /高/.test(irrigation);
  const isLowVentilation = ventilation < 30;
  const isVeryLowVentilation = ventilation < 20;

  if (isHighIrrigation && isVeryLowVentilation) {
    const isSouthern = isSouthernHotHumid(climate_zone);
    const isSummerSeason = isSummer(season);

    return {
      category: "湿度调控",
      severity: isSouthern && isSummerSeason ? "high" : "high",
      problem: `高灌溉（${irrigation}）配合极低通风（${ventilation}），易导致温室内高湿环境，诱发灰霉病、霜霉病等病害。`,
      evidence: `irrigation=${irrigation}, ventilation=${ventilation}, climate_zone=${climate_zone}, season=${season}`,
      suggestion: "建议减少灌溉量或增加通风开度至40%以上，结合除湿措施降低病害风险。",
      confidence: 0.9,
    };
  }

  if (isHighIrrigation && isLowVentilation) {
    return {
      category: "湿度调控",
      severity: "medium",
      problem: "灌溉量偏高且通风不足，温室内湿度可能偏高。",
      evidence: `irrigation=${irrigation}, ventilation=${ventilation}`,
      suggestion: "建议适当减少灌溉量或增加通风，保持室内相对湿度在60-75%。",
      confidence: 0.82,
    };
  }

  if (isHighIrrigation && ventilation < 50) {
    return {
      category: "湿度调控",
      severity: "low",
      problem: "灌溉量偏高，建议配合充足通风以控制湿度。",
      evidence: `irrigation=${irrigation}, ventilation=${ventilation}`,
      suggestion: "高灌溉条件下建议保持通风开度在50%以上。",
      confidence: 0.7,
    };
  }

  return null;
}

function checkIrrigationLevel(input: SimulationInput): Issue | null {
  const { irrigation, crop, season } = input;

  if (/过高|过大|很高/.test(irrigation)) {
    return {
      category: "灌溉管理",
      severity: "high",
      problem: `灌溉量"${irrigation}"明显过大，可能导致沤根或根系缺氧。`,
      evidence: `irrigation=${irrigation}`,
      suggestion: "建议减少灌溉量，采用少量多次方式，保持基质含水量在60-80%。",
      confidence: 0.85,
    };
  }

  if (/低/.test(irrigation) && isSummer(season)) {
    const highWaterCrops = ["黄瓜", "芹菜", "生菜", "小白菜"];
    if (highWaterCrops.some((c) => crop.includes(c))) {
      return {
        category: "灌溉管理",
        severity: "medium",
        problem: `${crop}为需水量较大的作物，夏季灌溉量"${irrigation}"可能不足。`,
        evidence: `crop=${crop}, season=${season}, irrigation=${irrigation}`,
        suggestion: "夏季高温应适当增加灌溉频率和水量，避免作物缺水萎蔫。",
        confidence: 0.78,
      };
    }
  }

  return null;
}

function checkCo2Anomaly(input: SimulationInput): Issue | null {
  const co2 = input.co2;

  if (co2 === undefined || co2 === null) return null;

  if (co2 >= 2000) {
    return {
      category: "气体调控",
      severity: "high",
      problem: `CO₂ 浓度${co2}ppm 明显过高，可能对人员安全造成隐患。`,
      evidence: `co2=${co2}`,
      suggestion: "CO₂ 教学模拟建议设置在 800-1200ppm 范围，最高不宜超过 1500ppm。",
      confidence: 0.95,
    };
  }

  if (co2 > 1500) {
    return {
      category: "气体调控",
      severity: "medium",
      problem: `CO₂ 浓度${co2}ppm 偏高，超出一般教学推荐范围。`,
      evidence: `co2=${co2}`,
      suggestion: "建议将 CO₂ 浓度调整至 800-1200ppm。",
      confidence: 0.85,
    };
  }

  if (co2 > 1200) {
    return {
      category: "气体调控",
      severity: "low",
      problem: `CO₂ 浓度${co2}ppm 略偏高。`,
      evidence: `co2=${co2}`,
      suggestion: "建议将 CO₂ 浓度控制在 800-1200ppm 范围。",
      confidence: 0.7,
    };
  }

  if (co2 < 300) {
    return {
      category: "气体调控",
      severity: "high",
      problem: `CO₂ 浓度${co2}ppm 过低，无法满足作物光合作用需求。`,
      evidence: `co2=${co2}`,
      suggestion: "建议将 CO₂ 浓度提升至 800ppm 以上。",
      confidence: 0.9,
    };
  }

  return null;
}

function predictEnvironment(input: SimulationInput): {
  temperature_status: string;
  humidity_status: string;
  light_status: string;
} {
  const temperature_status = predictTemperature(input);
  const humidity_status = predictHumidity(input);
  const light_status = predictLight(input);
  return { temperature_status, humidity_status, light_status };
}

function predictTemperature(input: SimulationInput): string {
  const { season, climate_zone, ventilation, shading, heating_temperature } = input;

  if (isWinter(season)) {
    if (heating_temperature === undefined || heating_temperature === null) {
      return isNorthernCold(climate_zone) ? "过低（未设加温）" : "可能偏低（未设加温）";
    }
    if (heating_temperature < 10) return "过低";
    if (heating_temperature < 15) return "偏低";
    if (heating_temperature <= 18) return "基本合理";
    return "基本合理";
  }

  if (isSummer(season)) {
    if (ventilation < 20 && shading === 0) return "过高（存在热害风险）";
    if (ventilation < 30 && shading < 30) return "偏高";
    if (ventilation < 40) return "偏高";
    return "基本合理";
  }

  return "基本合理";
}

function predictHumidity(input: SimulationInput): string {
  const { irrigation, ventilation, climate_zone, season } = input;

  const isHigh = /高/.test(irrigation);
  const isLow = /低/.test(irrigation);

  if (isHigh && ventilation < 20) return "过高（存在高湿病害风险）";
  if (isHigh && ventilation < 30) return "偏高";
  if (isHigh && ventilation < 50) return "偏高";
  if (isLow && ventilation > 70) return "可能偏低";
  return "需观察";
}

function predictLight(input: SimulationInput): string {
  const { season, shading, lighting_hours } = input;

  if (isWinter(season)) {
    if (lighting_hours === undefined || lighting_hours === null) return "可能不足（未设补光）";
    if (lighting_hours >= 8) return "充足";
    if (lighting_hours >= 4) return "基本合理";
    return "不足";
  }

  if (isSummer(season)) {
    if (shading > 70) return "可能不足（遮阳过度）";
    if (shading >= 30) return "基本合理";
    return "基本合理";
  }

  return "基本合理";
}

function hasCo2HighRisk(input: SimulationInput): boolean {
  const co2 = input.co2;
  if (co2 === undefined || co2 === null) return false;
  return co2 >= 2000 || co2 < 300;
}

function hasEquipmentSafetyIssue(input: SimulationInput): boolean {
  return false;
}

function buildReviewReason(
  level: Level,
  score: number,
  issues: Issue[],
  needReview: boolean,
): string {
  if (!needReview) return "";

  const reasons: string[] = [];

  if (level === "high") reasons.push("风险等级为 high");
  if (level === "uncertain") reasons.push("系统无法可靠判断");
  if (score < 70) reasons.push(`评分为 ${score}，低于 70`);

  const hasCo2Issue = issues.some(
    (i) => i.category === "气体调控" && i.severity === "high",
  );
  if (hasCo2Issue) reasons.push("CO₂ 浓度异常，可能存在安全隐患");

  const hasHeatingIssue = issues.some(
    (i) =>
      i.category === "温度调控" &&
      i.severity === "high" &&
      /加温/.test(i.problem),
  );
  if (hasHeatingIssue) reasons.push("冬季低温风险突出，需教师确认调控方案");

  const hasHumidityHigh = issues.some(
    (i) => i.category === "温度调控" && /通风.*不足.*无遮阳|高温热害/.test(i.problem),
  );
  if (hasHumidityHigh) reasons.push("夏季高温风险突出，需教师确认调控方案");

  const hasHumidityHighRisk = issues.some(
    (i) => i.category === "湿度调控" && i.severity === "high",
  );
  if (hasHumidityHighRisk) reasons.push("高湿病害风险突出，需教师确认调控方案");

  if (reasons.length === 0) reasons.push("需要教师复核确认");

  return reasons.join("；") + "。";
}

function buildSummary(level: Level, issues: Issue[], input: SimulationInput): string {
  if (issues.length === 0) {
    return `当前${input.climate_zone}${input.season}${input.greenhouse_type}${input.crop}${input.growth_stage}调控方案整体合理，各项参数基本满足作物生长需求。`;
  }

  const highIssues = issues.filter((i) => i.severity === "high");
  const mediumIssues = issues.filter((i) => i.severity === "medium");

  if (highIssues.length > 0) {
    const categories = Array.from(new Set(highIssues.map((i) => i.category))).join("、");
    return `当前调控方案存在严重${categories}问题，${highIssues.map((i) => i.problem.replace(/[。，]/, "")).join("；")}，需及时调整。`;
  }

  if (mediumIssues.length > 0) {
    const mainProblem = mediumIssues[0].problem;
    return `当前方案基本可行，但${mainProblem.replace(/[。，]$/, "")}，建议针对性优化。`;
  }

  return `当前方案整体可行，存在少量可优化项，${issues.map((i) => i.problem.replace(/[。，]$/, "")).join("；")}。`;
}

function buildSuggestion(issues: Issue[], input: SimulationInput): string {
  const parts: string[] = [];

  const hasHeating = issues.some(
    (i) => i.category === "温度调控" && /加温/.test(i.problem),
  );
  if (hasHeating) {
    const heatingIssue = issues.find(
      (i) => i.category === "温度调控" && /加温/.test(i.problem),
    );
    if (heatingIssue) parts.push(heatingIssue.suggestion.replace(/[。]$/, ""));
  }

  const hasVent = issues.some(
    (i) =>
      i.category === "温度调控" && /通风/.test(i.problem),
  );
  if (hasVent && !hasHeating) {
    const ventIssue = issues.find(
      (i) => i.category === "温度调控" && /通风/.test(i.problem),
    );
    if (ventIssue) parts.push(ventIssue.suggestion.replace(/[。]$/, ""));
  }

  const humidityIssues = issues.filter((i) => i.category === "湿度调控");
  if (humidityIssues.length > 0) {
    parts.push(humidityIssues[0].suggestion.replace(/[。]$/, ""));
  }

  const co2Issues = issues.filter((i) => i.category === "气体调控");
  if (co2Issues.length > 0) {
    parts.push(co2Issues[0].suggestion.replace(/[。]$/, ""));
  }

  const lightIssues = issues.filter((i) => i.category === "光照调控");
  if (lightIssues.length > 0) {
    parts.push(lightIssues[0].suggestion.replace(/[。]$/, ""));
  }

  const irrigationIssues = issues.filter((i) => i.category === "灌溉管理");
  if (irrigationIssues.length > 0) {
    parts.push(irrigationIssues[0].suggestion.replace(/[。]$/, ""));
  }

  if (parts.length === 0) {
    return "当前调控方案整体合理，建议根据作物不同生育阶段微调环境参数。";
  }

  const unique = Array.from(new Set(parts));
  return unique.join("；") + "。";
}
