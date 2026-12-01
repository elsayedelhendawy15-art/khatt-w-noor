export const POSES = {
  active_walk: {
    id: "active_walk",
    label: "سير وحركة + خطوط سرعة",
    torsoLean: 0.14,
    headTilt: 0.06,
    armMode: "walk",
    prop: "speed_lines",
    motion: {
      speed: 5.6,
      stride: 0.65,
      hop: 0.08,
      lookTarget: "forward"
    }
  },
  wake_surprise: {
    id: "wake_surprise",
    label: "صحوة ودهشة + موجات صوت",
    torsoLean: -0.06,
    headTilt: -0.14,
    armMode: "up_both",
    prop: "sound_waves",
    motion: {
      speed: 3.4,
      stride: 0.08,
      hop: 0.05,
      lookTarget: "source"
    }
  },
  frozen_time: {
    id: "frozen_time",
    label: "تجمّد الزمن + ساعة كبيرة",
    torsoLean: 0,
    headTilt: 0.04,
    armMode: "still",
    prop: "clock",
    motion: {
      speed: 0.25,
      stride: 0,
      hop: 0,
      lookTarget: "clock"
    }
  },
  deep_question: {
    id: "deep_question",
    label: "تساؤل وتفكير + علامة استفهام",
    torsoLean: 0.08,
    headTilt: 0.18,
    armMode: "chin",
    prop: "question_mark",
    motion: {
      speed: 1.8,
      stride: 0.04,
      hop: 0.015,
      lookTarget: "up_side"
    }
  },
  message_note: {
    id: "message_note",
    label: "رسالة وخطاب + ظرف واضح",
    torsoLean: 0.05,
    headTilt: 0.05,
    armMode: "hold_right",
    prop: "envelope",
    motion: {
      speed: 2.2,
      stride: 0.06,
      hop: 0.02,
      lookTarget: "envelope"
    }
  },
  awakening_light: {
    id: "awakening_light",
    label: "إشراقة ووعي + شمس وأشعة",
    torsoLean: -0.05,
    headTilt: -0.12,
    armMode: "raise_right",
    prop: "sun_rays",
    motion: {
      speed: 2.6,
      stride: 0.08,
      hop: 0.03,
      lookTarget: "light"
    }
  },
  commander_rally: {
    id: "commander_rally",
    label: "حشد وقيادة الصفوف + راية",
    torsoLean: 0.1,
    headTilt: -0.06,
    armMode: "raise_right",
    prop: "banner",
    motion: {
      speed: 3.8,
      stride: 0.18,
      hop: 0.04,
      lookTarget: "ranks"
    }
  },
  sword_salute: {
    id: "sword_salute",
    label: "عزم وثبات + سيف تاريخي",
    torsoLean: 0.08,
    headTilt: -0.04,
    armMode: "sword_up",
    prop: "sword",
    motion: {
      speed: 3.2,
      stride: 0.12,
      hop: 0.03,
      lookTarget: "front"
    }
  },
  shield_guard: {
    id: "shield_guard",
    label: "دفاع وصمود + ترس حربي",
    torsoLean: 0.12,
    headTilt: 0,
    armMode: "shield_guard",
    prop: "shield",
    motion: {
      speed: 3.0,
      stride: 0.16,
      hop: 0.025,
      lookTarget: "threat"
    }
  },
  archer_aim: {
    id: "archer_aim",
    label: "تصويب وتركيز + قوس وسهم",
    torsoLean: 0.1,
    headTilt: 0.02,
    armMode: "bow_aim",
    prop: "bow",
    motion: {
      speed: 1.6,
      stride: 0.05,
      hop: 0.01,
      lookTarget: "target"
    }
  },
  war_charge: {
    id: "war_charge",
    label: "اندفاع هجومي + خطوط حرب",
    torsoLean: 0.24,
    headTilt: 0.08,
    armMode: "charge",
    prop: "charge_lines",
    motion: {
      speed: 8.2,
      stride: 0.82,
      hop: 0.15,
      lookTarget: "enemy"
    }
  },
  siege_watch: {
    id: "siege_watch",
    label: "ترقب ومراقبة + أفق وراية",
    torsoLean: 0.04,
    headTilt: 0.1,
    armMode: "lookout",
    prop: "watch_beacon",
    motion: {
      speed: 1.5,
      stride: 0.03,
      hop: 0.01,
      lookTarget: "horizon"
    }
  },
  victory_raise: {
    id: "victory_raise",
    label: "نصر وفتح + راية وإشراقة",
    torsoLean: -0.08,
    headTilt: -0.15,
    armMode: "raise_both",
    prop: "victory_star",
    motion: {
      speed: 4.2,
      stride: 0.2,
      hop: 0.09,
      lookTarget: "sky"
    }
  },
  scholar_scroll: {
    id: "scholar_scroll",
    label: "تدوين وعلم + مخطوطة تاريخية",
    torsoLean: 0.09,
    headTilt: 0.12,
    armMode: "hold_right",
    prop: "scroll",
    motion: {
      speed: 1.9,
      stride: 0.05,
      hop: 0.015,
      lookTarget: "scroll"
    }
  },
  strategist_plan: {
    id: "strategist_plan",
    label: "تخطيط وخطوات + خريطة مسار",
    torsoLean: 0.11,
    headTilt: 0.08,
    armMode: "point_right",
    prop: "map_pin",
    motion: {
      speed: 2.3,
      stride: 0.08,
      hop: 0.02,
      lookTarget: "map"
    }
  },
  sentinel_stand: {
    id: "sentinel_stand",
    label: "حراسة وثبات + رمح طويل",
    torsoLean: 0.02,
    headTilt: 0,
    armMode: "spear_hold",
    prop: "spear",
    motion: {
      speed: 1.4,
      stride: 0.02,
      hop: 0.01,
      lookTarget: "gate"
    }
  },
  fear_cower: {
    id: "fear_cower",
    label: "خوف وتراجع وحذر",
    torsoLean: -0.14,
    headTilt: -0.08,
    armMode: "shield_guard",
    prop: null,
    motion: {
      speed: 3.1,
      stride: 0.14,
      hop: 0.02,
      lookTarget: "threat"
    }
  },
  sad_slump: {
    id: "sad_slump",
    label: "حزن وانكسار وهدوء",
    torsoLean: 0.24,
    headTilt: 0.3,
    armMode: "still",
    prop: null,
    motion: {
      speed: 0.85,
      stride: 0.02,
      hop: 0.005,
      lookTarget: "down"
    }
  },
  dialogue_speak: {
    id: "dialogue_speak",
    label: "حوار وإيماء وتعبير",
    torsoLean: 0.04,
    headTilt: -0.02,
    armMode: "point_right",
    prop: null,
    motion: {
      speed: 2.8,
      stride: 0.04,
      hop: 0.015,
      lookTarget: "companion"
    }
  },
  dialogue_listen: {
    id: "dialogue_listen",
    label: "إنصات وتفاعل حواري",
    torsoLean: 0.03,
    headTilt: 0.09,
    armMode: "chin",
    prop: null,
    motion: {
      speed: 1.4,
      stride: 0.02,
      hop: 0.01,
      lookTarget: "companion"
    }
  },
  discover_inspect: {
    id: "discover_inspect",
    label: "اكتشاف وتفحّص وتركيز",
    torsoLean: 0.16,
    headTilt: 0.08,
    armMode: "hold_right",
    prop: null,
    motion: {
      speed: 2.0,
      stride: 0.06,
      hop: 0.015,
      lookTarget: "prop"
    }
  },
  lie_wake: {
    id: "lie_wake",
    label: "استلقاء ثم نهوض وصحوة",
    torsoLean: -0.18,
    headTilt: -0.12,
    armMode: "up_both",
    prop: null,
    motion: {
      speed: 2.2,
      stride: 0.05,
      hop: 0.02,
      lookTarget: "horizon"
    }
  },
  run_sprint: {
    id: "run_sprint",
    label: "جري واندفاع ومطاردة سريعة",
    torsoLean: 0.28,
    headTilt: 0.04,
    armMode: "sprint",
    prop: null,
    motion: {
      speed: 9.8,
      stride: 0.92,
      hop: 0.14,
      lookTarget: "forward"
    }
  },
  jump_leap: {
    id: "jump_leap",
    label: "قفز وتخطّي عقبة",
    torsoLean: 0.18,
    headTilt: -0.1,
    armMode: "up_both",
    prop: null,
    motion: {
      speed: 3.6,
      stride: 0.55,
      hop: 0.42,
      lookTarget: "horizon"
    }
  },
  sit_rest: {
    id: "sit_rest",
    label: "جلوس وتأمل أو استراحة",
    torsoLean: 0.08,
    headTilt: 0.12,
    armMode: "rest_knees",
    prop: null,
    motion: {
      speed: 1.0,
      stride: 0.02,
      hop: 0,
      lookTarget: "horizon"
    }
  },
  fall_impact: {
    id: "fall_impact",
    label: "سقوط وارتطام بالأرض",
    torsoLean: -0.35,
    headTilt: 0.22,
    armMode: "flail",
    prop: null,
    motion: {
      speed: 4.5,
      stride: 0.12,
      hop: 0.05,
      lookTarget: "down"
    }
  },
  dodge_evade: {
    id: "dodge_evade",
    label: "مراوغة سريعة وتفادي ضربة",
    torsoLean: -0.22,
    headTilt: -0.14,
    armMode: "shield_guard",
    prop: null,
    motion: {
      speed: 7.4,
      stride: 0.55,
      hop: 0.08,
      lookTarget: "threat"
    }
  },
  interact_object: {
    id: "interact_object",
    label: "تفاعل ومدّ اليد لعنصر أو باب",
    torsoLean: 0.19,
    headTilt: 0.07,
    armMode: "reach_forward",
    prop: null,
    motion: {
      speed: 2.1,
      stride: 0.05,
      hop: 0.015,
      lookTarget: "prop"
    }
  },
  combat_strike: {
    id: "combat_strike",
    label: "هجوم وضربة قتالية حاسمة",
    torsoLean: 0.26,
    headTilt: -0.04,
    armMode: "strike_slash",
    prop: "sword",
    motion: {
      speed: 6.4,
      stride: 0.65,
      hop: 0.09,
      lookTarget: "enemy"
    }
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
