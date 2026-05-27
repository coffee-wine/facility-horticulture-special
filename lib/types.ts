/* ========== 通用类型 ========== */

export type Level = "pass" | "warning" | "high" | "uncertain";

export type Severity = "low" | "medium" | "high";

export interface Issue {
  category: string;
  severity: Severity;
  problem: string;
  evidence: string;
  suggestion: string;
  confidence?: number;
}

export interface ApiResponse<TData = Record<string, unknown>> {
  score: number;
  level: Level;
  summary: string;
  issues: Issue[];
  teacher_review_required: boolean;
  review_reason: string;
  data: TData;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

/* ========== 接口一：温室环境参数调控模拟器 ========== */

export interface SimulateEnvironmentRequest {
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

export interface PredictedEnvironment {
  temperature_status: string;
  humidity_status: string;
  light_status: string;
}

export interface OptimizedControls {
  suggestion: string;
}

export interface SimulateEnvironmentData {
  predicted_environment?: PredictedEnvironment;
  optimized_controls?: OptimizedControls;
}

/* ========== 接口二：周年生产方案智能评审与优化 ========== */

export interface ReviewProductionPlanRequest {
  climate_zone: string;
  greenhouse_type: string;
  main_crop: string;
  goal: string;
  plan_text: string;
  expected_output?: string;
  constraints?: string;
}

export interface ReviewProductionPlanData {
  dimension_scores: Record<string, number>;
  highlights?: string[];
  missing_parts?: string[];
  optimization_direction?: string[];
}

/* ========== 接口三：前沿技术体验演示（AI 作物长势监测） ========== */

export interface CropMonitorRequest {
  crop: string;
  image_source: "upload" | "sample";
  image?: string;
  sample_image?: string;
  scene_description?: string;
  growth_stage?: string;
  facility_type?: string;
  monitoring_goal?: string;
}

export interface CropMonitorData {
  growth_status?: string;
  possible_problems?: string[];
  management_suggestions?: string[];
  image_quality?: string;
  learning_points?: string[];
}

/* ========== 接口四：过程性评价与学习诊断看板 ========== */

export interface StudentData {
  student_id: string;
  name: string;
  learning_minutes: number;
  chapter_progress: number;
  quiz_score: number;
  assignment_score: number;
  simulation_count: number;
  interaction_count?: number;
  weak_points?: string[];
}

export interface EvaluateStudentRequest {
  students: StudentData[];
}

export interface ClassSummary {
  average_score: number;
  weak_knowledge_points?: string[];
  risk_student_count: number;
  teaching_suggestion?: string;
}

export interface StudentReport {
  student_id: string;
  name: string;
  process_score_suggestion: number;
  level: Level;
  weak_points?: string[];
  suggestion: string;
  teacher_review_required: boolean;
  review_reason: string;
}

export interface EvaluationData {
  class_summary: ClassSummary;
  student_reports: StudentReport[];
}
