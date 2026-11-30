export const POSES = {
  active_walk: {
    id: "active_walk",
    label: "سير وحركة + خطوط سرعة",
    torsoLean: 0.14,
    headTilt: 0.06,
    armMode: "walk",
    prop: "speed_lines"
  },
  wake_surprise: {
    id: "wake_surprise",
    label: "صحوة ودهشة + موجات صوت",
    torsoLean: -0.06,
    headTilt: -0.14,
    armMode: "up_both",
    prop: "sound_waves"
  },
  frozen_time: {
    id: "frozen_time",
    label: "تجمّد الزمن + ساعة كبيرة",
    torsoLean: 0,
    headTilt: 0.04,
    armMode: "still",
    prop: "clock"
  },
  deep_question: {
    id: "deep_question",
    label: "تساؤل وتفكير + علامة استفهام",
    torsoLean: 0.08,
    headTilt: 0.18,
    armMode: "chin",
    prop: "question_mark"
  },
  message_note: {
    id: "message_note",
    label: "رسالة وخطاب + ظرف واضح",
    torsoLean: 0.05,
    headTilt: 0.05,
    armMode: "hold_right",
    prop: "envelope"
  },
  awakening_light: {
    id: "awakening_light",
    label: "إشراقة ووعي + شمس وأشعة",
    torsoLean: -0.05,
    headTilt: -0.12,
    armMode: "raise_right",
    prop: "sun_rays"
  },
  commander_rally: {
    id: "commander_rally",
    label: "حشد وقيادة الصفوف + راية",
    torsoLean: 0.1,
    headTilt: -0.06,
    armMode: "raise_right",
    prop: "banner"
  },
  sword_salute: {
    id: "sword_salute",
    label: "عزم وثبات + سيف تاريخي",
    torsoLean: 0.08,
    headTilt: -0.04,
    armMode: "sword_up",
    prop: "sword"
  },
  shield_guard: {
    id: "shield_guard",
    label: "دفاع وصمود + ترس حربي",
    torsoLean: 0.12,
    headTilt: 0,
    armMode: "shield_guard",
    prop: "shield"
  },
  archer_aim: {
    id: "archer_aim",
    label: "تصويب وتركيز + قوس وسهم",
    torsoLean: 0.1,
    headTilt: 0.02,
    armMode: "bow_aim",
    prop: "bow"
  },
  war_charge: {
    id: "war_charge",
    label: "اندفاع هجومي + خطوط حرب",
    torsoLean: 0.24,
    headTilt: 0.08,
    armMode: "charge",
    prop: "charge_lines"
  },
  siege_watch: {
    id: "siege_watch",
    label: "ترقب ومراقبة + أفق وراية",
    torsoLean: 0.04,
    headTilt: 0.1,
    armMode: "lookout",
    prop: "watch_beacon"
  },
  victory_raise: {
    id: "victory_raise",
    label: "نصر وفتح + راية وإشراقة",
    torsoLean: -0.08,
    headTilt: -0.15,
    armMode: "raise_both",
    prop: "victory_star"
  },
  scholar_scroll: {
    id: "scholar_scroll",
    label: "تدوين وعلم + مخطوطة تاريخية",
    torsoLean: 0.09,
    headTilt: 0.12,
    armMode: "hold_right",
    prop: "scroll"
  },
  strategist_plan: {
    id: "strategist_plan",
    label: "تخطيط وخطوات + خريطة مسار",
    torsoLean: 0.11,
    headTilt: 0.08,
    armMode: "point_right",
    prop: "map_pin"
  },
  sentinel_stand: {
    id: "sentinel_stand",
    label: "حراسة وثبات + رمح طويل",
    torsoLean: 0.02,
    headTilt: 0,
    armMode: "spear_hold",
    prop: "spear"
  }
};

export const POSE_SEQUENCE = Object.keys(POSES);

export const CHARACTER_ARCHETYPES = [
  { id: "auto", label: "شخصية: تلقائي ذكي" },
  { id: "salah_al_din", label: "صلاح الدين (قائد وعمامة)" },
  { id: "khalid_bn_waleed", label: "خالد بن الوليد (فارس حربي)" },
  { id: "tariq_bn_ziyad", label: "طارق بن زياد (قائد عبور)" },
  { id: "qutuz", label: "قطز (عزم وحسم)" },
  { id: "al_khwarizmi", label: "الخوارزمي / مؤرخ (مخطوطة)" },
  { id: "ibn_battuta", label: "ابن بطوطة (رحالة ومستكشف)" },
  { id: "pharaoh_sage", label: "حكيم/قائد مصري قديم" },
  { id: "roman_commander", label: "قائد روماني (خوذة وترس)" },
  { id: "armored_knight", label: "فارس مدرّع (خوذة ودرع)" },
  { id: "modern_thinker", label: "شخصية معاصرة (تساؤل/حياة)" }
];
