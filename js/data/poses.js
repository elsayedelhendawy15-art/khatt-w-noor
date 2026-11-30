// وضعيات مفصلية كاملة (رأس، جذع، كتف، كوع، ورك، ركبة، تعبير وجه، وعنصر بصري لكل مشهد)
export const POSES = {
  wake_surprise: {
    id: "wake_surprise",
    expression: "surprised",
    torsoAngle: -0.08,
    headAngle: 0.14,
    lShoulder: 0.65,
    lElbow: 0.85,
    rShoulder: -0.75,
    rElbow: -0.95,
    lHip: 0.12,
    lKnee: 0.1,
    rHip: -0.14,
    rKnee: 0.12,
    walkSpeed: 0,
    prop: "sound_waves"
  },
  frozen_time: {
    id: "frozen_time",
    expression: "focused",
    torsoAngle: 0.06,
    headAngle: -0.14,
    lShoulder: -0.25,
    lElbow: 0.35,
    rShoulder: -1.15,
    rElbow: -0.45,
    lHip: 0.16,
    lKnee: 0.08,
    rHip: -0.16,
    rKnee: 0.08,
    walkSpeed: 0,
    prop: "giant_clock"
  },
  active_walk: {
    id: "active_walk",
    expression: "determined",
    torsoAngle: 0.14,
    headAngle: 0.04,
    lShoulder: 0.55,
    lElbow: 0.5,
    rShoulder: -0.55,
    rElbow: 0.5,
    lHip: 0.42,
    lKnee: 0.35,
    rHip: -0.42,
    rKnee: 0.35,
    walkSpeed: 1,
    prop: "motion_trail"
  },
  deep_question: {
    id: "deep_question",
    expression: "thinking",
    torsoAngle: -0.04,
    headAngle: 0.18,
    lShoulder: -0.35,
    lElbow: 1.2,
    rShoulder: 0.45,
    rElbow: 1.55,
    lHip: 0.08,
    lKnee: 0.05,
    rHip: -0.12,
    rKnee: 0.18,
    walkSpeed: 0,
    prop: "hourglass"
  },
  awakening_light: {
    id: "awakening_light",
    expression: "awake",
    torsoAngle: 0,
    headAngle: -0.05,
    lShoulder: -2.35,
    lElbow: 0.3,
    rShoulder: -2.35,
    rElbow: 0.3,
    lHip: 0.1,
    lKnee: 0.04,
    rHip: -0.1,
    rKnee: 0.04,
    walkSpeed: 0,
    prop: "sunrise_halo"
  },
  message_note: {
    id: "message_note",
    expression: "focused",
    torsoAngle: 0.05,
    headAngle: 0.12,
    lShoulder: -0.35,
    lElbow: 0.75,
    rShoulder: -0.95,
    rElbow: 0.65,
    lHip: 0.1,
    lKnee: 0.08,
    rHip: -0.1,
    rKnee: 0.08,
    walkSpeed: 0,
    prop: "letter_note"
  }
};

export const POSE_SEQUENCE = [
  "wake_surprise",
  "frozen_time",
  "active_walk",
  "deep_question",
  "awakening_light"
];

export function getPoseSafe(poseKey) {
  return POSES[poseKey] || POSES.wake_surprise;
}
