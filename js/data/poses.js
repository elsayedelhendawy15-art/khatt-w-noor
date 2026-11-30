// وضعيات متنوعة للشخصية الخطية لمنع التكرار بين المشاهد المتتالية
export const POSES = {
  wake_look: {
    id: "wake_look",
    label: "استيقاظ والتفات",
    torsoTilt: -0.06,
    headTilt: 0.14,
    leftArmAngle: 0.55,
    rightArmAngle: -0.45,
    leftLegAngle: 0.08,
    rightLegAngle: -0.08,
    prop: "none"
  },
  frozen_clock: {
    id: "frozen_clock",
    label: "تأمل ساعة متوقفة",
    torsoTilt: 0.04,
    headTilt: -0.08,
    leftArmAngle: -0.35,
    rightArmAngle: -0.85,
    leftLegAngle: 0.14,
    rightLegAngle: -0.14,
    prop: "clock"
  },
  step_forward: {
    id: "step_forward",
    label: "خطوة وسط السكون",
    torsoTilt: 0.12,
    headTilt: 0.04,
    leftArmAngle: 0.65,
    rightArmAngle: -0.6,
    leftLegAngle: 0.45,
    rightLegAngle: -0.38,
    prop: "ripple"
  },
  reflect_choice: {
    id: "reflect_choice",
    label: "تساؤل وتأمل",
    torsoTilt: -0.03,
    headTilt: 0.18,
    leftArmAngle: -0.25,
    rightArmAngle: 1.15,
    leftLegAngle: 0.05,
    rightLegAngle: -0.05,
    prop: "hourglass"
  },
  awaken_end: {
    id: "awaken_end",
    label: "وعي ونور النهاية",
    torsoTilt: 0,
    headTilt: 0,
    leftArmAngle: -0.5,
    rightArmAngle: -0.5,
    leftLegAngle: 0,
    rightLegAngle: 0,
    prop: "sun_beam"
  }
};

export const POSE_SEQUENCE = [
  "wake_look",
  "frozen_clock",
  "step_forward",
  "reflect_choice",
  "awaken_end"
];
