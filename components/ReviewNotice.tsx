interface ReviewNoticeProps {
  teacherReviewRequired: boolean;
  reviewReason?: string;
  className?: string;
}

export default function ReviewNotice({ teacherReviewRequired, reviewReason, className = "" }: ReviewNoticeProps) {
  if (!teacherReviewRequired) return null;

  return (
    <div className={`rounded-xl border-2 border-red-300 bg-red-50 p-4 ${className}`}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-xl">⚠️</span>
        <div>
          <h4 className="font-semibold text-red-800">需要教师复核</h4>
          {reviewReason && (
            <p className="mt-1 text-sm leading-relaxed text-red-700">{reviewReason}</p>
          )}
          <p className="mt-2 text-xs text-red-500">
            本结果为教学辅助建议，请教师结合课程标准和学生实际情况进行最终判断。
          </p>
        </div>
      </div>
    </div>
  );
}
