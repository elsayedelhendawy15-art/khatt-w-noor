export const WARDROBE = {
  // === توافق الأسماء القديمة الأساسية ===
  thobe: {
    id: "thobe",
    label: "ثوب وقور (عربي/تراثي)",
    gender: "male",
    era: "islamic_arab",
    culture: "arab",
    palette: { robe: 0x475569, trim: 0xe6b66c, cloak: 0x334155, sash: 0xc99a50, headwear: 0xe8e1d3 }
  },
  abaya: {
    id: "abaya",
    label: "عباءة قيادة (تراثية)",
    gender: "unisex",
    era: "islamic_arab",
    culture: "arab",
    palette: { robe: 0x172333, trim: 0xc99a50, cloak: 0x1e293b, sash: 0xd97724, headwear: 0xe8e1d3 }
  },
  armor: {
    id: "armor",
    label: "درع حربي (قتالي/قديم)",
    gender: "male",
    era: "ancient",
    culture: "classical_military",
    palette: { robe: 0x526071, trim: 0xd2a15b, cloak: 0x3b281e, sash: 0xb45309, headwear: 0x94a3b8 }
  },
  shirt: {
    id: "shirt",
    label: "قميص عملي (حديث)",
    gender: "unisex",
    era: "modern",
    culture: "modern",
    palette: { robe: 0x3b6e5c, trim: 0xd7b06b, cloak: 0x2f5849, sash: 0xc99a50, headwear: 0xf8fafc }
  },
  hoodie: {
    id: "hoodie",
    label: "هودي شبابي (حديث)",
    gender: "unisex",
    era: "modern",
    culture: "modern",
    palette: { robe: 0x334155, trim: 0xb9a17b, cloak: 0x1e293b, sash: 0xee7b30, headwear: 0x475569 }
  },

  // === خليجي وعربي (ذكور وإناث) ===
  gulf_thobe_male: {
    id: "gulf_thobe_male",
    label: "ثوب خليجي رجالي وغترة",
    gender: "male",
    era: "regional",
    culture: "gulf",
    palette: { robe: 0xf1f5f9, trim: 0xc99a50, cloak: 0x334155, sash: 0xd97724, headwear: 0xffffff }
  },
  gulf_bisht_male: {
    id: "gulf_bisht_male",
    label: "بشت خليجي ملكي (ذكر)",
    gender: "male",
    era: "regional",
    culture: "gulf",
    palette: { robe: 0x1e293b, trim: 0xd4a14a, cloak: 0x292524, sash: 0xeab308, headwear: 0xf8fafc }
  },
  gulf_abaya_female: {
    id: "gulf_abaya_female",
    label: "عباية خليجية وشيلة (أنثى)",
    gender: "female",
    era: "regional",
    culture: "gulf",
    palette: { robe: 0x111827, trim: 0xc99a50, cloak: 0x1f2937, sash: 0xd97724, headwear: 0x111827 }
  },
  gulf_jalabiya_female: {
    id: "gulf_jalabiya_female",
    label: "جلابية خليجية مطرزة (أنثى)",
    gender: "female",
    era: "regional",
    culture: "gulf",
    palette: { robe: 0x4c1d95, trim: 0xeab308, cloak: 0x3b0764, sash: 0xf59e0b, headwear: 0xf3e8ff }
  },
  arab_classical_male: {
    id: "arab_classical_male",
    label: "رداء عربي كلاسيكي وعمامة (ذكر)",
    gender: "male",
    era: "islamic_arab",
    culture: "arab",
    palette: { robe: 0x3f4e63, trim: 0xc99a50, cloak: 0x273242, sash: 0xd97724, headwear: 0xf8fafc }
  },
  arab_classical_female: {
    id: "arab_classical_female",
    label: "رداء عربي تراثي وخمار (أنثى)",
    gender: "female",
    era: "islamic_arab",
    culture: "arab",
    palette: { robe: 0x3b354a, trim: 0xd4a14a, cloak: 0x282333, sash: 0xc99a50, headwear: 0xe2e8f0 }
  },
  arab_bedouin_male: {
    id: "arab_bedouin_male",
    label: "زي بدوي صحراوي (ذكر)",
    gender: "male",
    era: "islamic_arab",
    culture: "bedouin",
    palette: { robe: 0x7c5838, trim: 0xc99a50, cloak: 0x573c24, sash: 0x9a3412, headwear: 0xfef3c7 }
  },
  arab_bedouin_female: {
    id: "arab_bedouin_female",
    label: "زي بدوي نسائي تراثي (أنثى)",
    gender: "female",
    era: "islamic_arab",
    culture: "bedouin",
    palette: { robe: 0x1e293b, trim: 0xe11d48, cloak: 0x0f172a, sash: 0xd97724, headwear: 0x1e293b }
  },

  // === مصري (تراثي، شعبي، حديث — ذكور وإناث) ===
  egyptian_galabiya_male: {
    id: "egyptian_galabiya_male",
    label: "جلابية مصرية تقليدية (ذكر)",
    gender: "male",
    era: "regional",
    culture: "egyptian",
    palette: { robe: 0x475569, trim: 0xc99a50, cloak: 0x334155, sash: 0x92400e, headwear: 0xe2e8f0 }
  },
  egyptian_baladi_female: {
    id: "egyptian_baladi_female",
    label: "ملحفة وزي مصري تراثي (أنثى)",
    gender: "female",
    era: "regional",
    culture: "egyptian",
    palette: { robe: 0x1e293b, trim: 0xd97724, cloak: 0x0f172a, sash: 0xc99a50, headwear: 0x1e293b }
  },
  egyptian_modern_male: {
    id: "egyptian_modern_male",
    label: "زي مصري عصري حديث (ذكر)",
    gender: "male",
    era: "modern",
    culture: "egyptian",
    palette: { robe: 0x2c4c6b, trim: 0xe2e8f0, cloak: 0x1e354b, sash: 0xd97724, headwear: 0xf8fafc }
  },
  egyptian_modern_female: {
    id: "egyptian_modern_female",
    label: "زي مصري عصري حديث (أنثى)",
    gender: "female",
    era: "modern",
    culture: "egyptian",
    palette: { robe: 0x4a5568, trim: 0xeab308, cloak: 0x2d3748, sash: 0xd97724, headwear: 0xe2e8f0 }
  },

  // === فرعوني (مصر القديمة — ذكور وإناث) ===
  pharaonic_king_male: {
    id: "pharaonic_king_male",
    label: "زي ملكي فرعوني ونمس ذهبي (ذكر)",
    gender: "male",
    era: "ancient",
    culture: "pharaonic",
    palette: { robe: 0xf8fafc, trim: 0xd4a017, cloak: 0x1d4ed8, sash: 0xd4a017, headwear: 0xd4a017 }
  },
  pharaonic_warrior_male: {
    id: "pharaonic_warrior_male",
    label: "زي محارب فرعوني ودرع صدري (ذكر)",
    gender: "male",
    era: "ancient",
    culture: "pharaonic",
    palette: { robe: 0xb45309, trim: 0xeab308, cloak: 0x78350f, sash: 0xd97706, headwear: 0xeab308 }
  },
  pharaonic_priest_male: {
    id: "pharaonic_priest_male",
    label: "رداء كاهن/حكيم فرعوني كتاني (ذكر)",
    gender: "male",
    era: "ancient",
    culture: "pharaonic",
    palette: { robe: 0xfefce8, trim: 0xca8a04, cloak: 0xfef3c7, sash: 0xca8a04, headwear: 0xfefce8 }
  },
  pharaonic_queen_female: {
    id: "pharaonic_queen_female",
    label: "زي ملكة فرعونية وتاج ذهبي (أنثى)",
    gender: "female",
    era: "ancient",
    culture: "pharaonic",
    palette: { robe: 0xf8fafc, trim: 0xeab308, cloak: 0x0284c7, sash: 0xeab308, headwear: 0xeab308 }
  },
  pharaonic_lady_female: {
    id: "pharaonic_lady_female",
    label: "زي سيدة مصرية قديمة (أنثى)",
    gender: "female",
    era: "ancient",
    culture: "pharaonic",
    palette: { robe: 0xf5f5f4, trim: 0xd97706, cloak: 0xd6d3d1, sash: 0xd97706, headwear: 0xf5f5f4 }
  },

  // === روماني (ذكور وإناث) ===
  roman_centurion_male: {
    id: "roman_centurion_male",
    label: "زي قائد/جندي روماني مدرّع (ذكر)",
    gender: "male",
    era: "classical",
    culture: "roman",
    palette: { robe: 0x991b1b, trim: 0xd4a017, cloak: 0x7f1d1d, sash: 0xd4a017, headwear: 0x94a3b8 }
  },
  roman_senator_male: {
    id: "roman_senator_male",
    label: "توجا رومانية رسمية (ذكر)",
    gender: "male",
    era: "classical",
    culture: "roman",
    palette: { robe: 0xf8fafc, trim: 0x7e22ce, cloak: 0xe2e8f0, sash: 0x7e22ce, headwear: 0xf8fafc }
  },
  roman_tunic_female: {
    id: "roman_tunic_female",
    label: "ستولا ورداء روماني نسائي (أنثى)",
    gender: "female",
    era: "classical",
    culture: "roman",
    palette: { robe: 0xfdf2f8, trim: 0xb45309, cloak: 0x9d174d, sash: 0xd4a017, headwear: 0xfdf2f8 }
  },

  // === قبطي (ذكور وإناث) ===
  coptic_monk_male: {
    id: "coptic_monk_male",
    label: "زي راهب قبطي وقلنسوة (ذكر)",
    gender: "male",
    era: "classical",
    culture: "coptic",
    palette: { robe: 0x1c1917, trim: 0x78716c, cloak: 0x0c0a09, sash: 0x44403c, headwear: 0x1c1917 }
  },
  coptic_tunics_male: {
    id: "coptic_tunics_male",
    label: "رداء قبطي مطرز بزخارف (ذكر)",
    gender: "male",
    era: "classical",
    culture: "coptic",
    palette: { robe: 0x44403c, trim: 0xb45309, cloak: 0x292524, sash: 0xd97706, headwear: 0xe7e5e4 }
  },
  coptic_robe_female: {
    id: "coptic_robe_female",
    label: "رداء قبطي نسائي ووشاح (أنثى)",
    gender: "female",
    era: "classical",
    culture: "coptic",
    palette: { robe: 0x312e81, trim: 0xc99a50, cloak: 0x1e1b4b, sash: 0xd97706, headwear: 0xf1f5f9 }
  },

  // === عصور قديمة وأجنبي ===
  ancient_knight_male: {
    id: "ancient_knight_male",
    label: "فارس مدرّع من العصور القديمة/الوسطى (ذكر)",
    gender: "male",
    era: "ancient",
    culture: "knight",
    palette: { robe: 0x64748b, trim: 0xe2e8f0, cloak: 0x991b1b, sash: 0x475569, headwear: 0x94a3b8 }
  },
  ancient_sage_male: {
    id: "ancient_sage_male",
    label: "حكيم ومؤرخ قديم برداء طويل (ذكر)",
    gender: "male",
    era: "ancient",
    culture: "classical",
    palette: { robe: 0x57534e, trim: 0xc99a50, cloak: 0x44403c, sash: 0xb45309, headwear: 0xe7e5e4 }
  },
  foreign_western_male: {
    id: "foreign_western_male",
    label: "زي أجنبي/غربي كلاسيكي بمعطف (ذكر)",
    gender: "male",
    era: "modern",
    culture: "western",
    palette: { robe: 0x1f2937, trim: 0x9ca3af, cloak: 0x374151, sash: 0x4b5563, headwear: 0x111827 }
  },
  foreign_western_female: {
    id: "foreign_western_female",
    label: "زي أجنبي/غربي نسائي عصري (أنثى)",
    gender: "female",
    era: "modern",
    culture: "western",
    palette: { robe: 0x3f3f46, trim: 0xf4f4f5, cloak: 0x27272a, sash: 0xa1a1aa, headwear: 0x52525b }
  },

  // === العصر الحديث (ذكور وإناث) ===
  modern_suit_male: {
    id: "modern_suit_male",
    label: "بدلة حديثة رسمية (ذكر)",
    gender: "male",
    era: "modern",
    culture: "modern",
    palette: { robe: 0x1e293b, trim: 0xe2e8f0, cloak: 0x0f172a, sash: 0x334155, headwear: 0xf8fafc }
  },
  modern_casual_male: {
    id: "modern_casual_male",
    label: "إطلالة حديثة كاجوال (ذكر)",
    gender: "male",
    era: "modern",
    culture: "modern",
    palette: { robe: 0x2563eb, trim: 0xf8fafc, cloak: 0x1d4ed8, sash: 0x3b82f6, headwear: 0xf8fafc }
  },
  modern_formal_female: {
    id: "modern_formal_female",
    label: "زي حديث رسمي عملي (أنثى)",
    gender: "female",
    era: "modern",
    culture: "modern",
    palette: { robe: 0x334155, trim: 0xeab308, cloak: 0x1e293b, sash: 0x475569, headwear: 0xf8fafc }
  },
  modern_casual_female: {
    id: "modern_casual_female",
    label: "إطلالة حديثة كاجوال (أنثى)",
    gender: "female",
    era: "modern",
    culture: "modern",
    palette: { robe: 0x7e22ce, trim: 0xfef08a, cloak: 0x6b21a8, sash: 0x9333ea, headwear: 0xf3e8ff }
  }
};

export const WARDROBE_SEQUENCE = Object.keys(WARDROBE);

export const DRESS_OPTIONS = [
  { id: "auto", label: "زيّ: تلقائي حسب النص والعصر والنوع" },
  ...WARDROBE_SEQUENCE.map((id) => ({
    id,
    label: WARDROBE[id].label
  }))
];

export function hasDress(dressId) {
  return Boolean(dressId && WARDROBE[dressId]);
}

export function getDressPalette(dressId = "abaya") {
  const entry = WARDROBE[dressId] || WARDROBE.abaya;
  return { ...entry.palette };
}

export function detectGenderFromText(normText = "", explicitGender = "auto") {
  if (explicitGender === "male" || explicitGender === "female") {
    return explicitGender;
  }
  const padded = ` ${normText} `;
  if (/(?:\s)(?:انثي|امراه|امراة|سيده|سيدة|ملكه|ملكة|فتاه|فتاة|بنت|زوجه|زوجة|اخت|هي|البطله|فاطمه|عائشه|مريم|ليلي|ساره|سلمي)(?=\s)/.test(padded)) {
    return "female";
  }
  if (/(?:\s)(?:ذكر|رجل|قائد|فارس|جندي|ملك|كاهن|راهب|شيخ|هو|سليم|طارق|خالد|عمر|سالم|البطل)(?=\s)/.test(padded)) {
    return "male";
  }
  return "unisex";
}

export function resolveDressFromContext({
  normText = "",
  pose = "active_walk",
  archetype = "",
  storyContext = "history",
  gender = "auto",
  preferredDress = "auto",
  lockedDress = null,
  explicitDressChange = false,
  index = 0
} = {}) {
  if (preferredDress && preferredDress !== "auto" && hasDress(preferredDress)) {
    return preferredDress;
  }

  if (!explicitDressChange && lockedDress && hasDress(lockedDress)) {
    return lockedDress;
  }

  const detectedGender = detectGenderFromText(normText, gender);
  const isFemale = detectedGender === "female";

  // 1. فرعوني / مصر القديمة
  if (/فرعون|مصري قديم|نمس|معبد فرعوني|اهرام|كاهن|كاهنه|ملكه فرعونيه/.test(normText) || archetype === "pharaoh_sage") {
    if (isFemale) {
      return /ملك|عرش|تاج/.test(normText) ? "pharaonic_queen_female" : "pharaonic_lady_female";
    }
    if (/حرب|معرك|سيف|درع|جيش/.test(normText) || pose === "war_charge" || pose === "shield_guard") {
      return "pharaonic_warrior_male";
    }
    if (/كاهن|حكم|مخطوط|علم|تدوين/.test(normText) || pose === "scholar_scroll") {
      return "pharaonic_priest_male";
    }
    return "pharaonic_king_male";
  }

  // 2. روماني
  if (/رومان|توجا|قيصر|ساح روماني|امبراطوريه رومانيه/.test(normText) || archetype === "roman_commander") {
    if (isFemale) return "roman_tunic_female";
    if (/مجلس|خطب|حكم|سياس|قانون/.test(normText) || pose === "strategist_plan") {
      return "roman_senator_male";
    }
    return "roman_centurion_male";
  }

  // 3. قبطي
  if (/قبط|دير|رهبان|راهب|قلنسو|كنيس قبطي/.test(normText)) {
    if (isFemale) return "coptic_robe_female";
    if (/دير|صومع|خلو|عزل|تامل/.test(normText) || pose === "frozen_time") {
      return "coptic_monk_male";
    }
    return "coptic_tunics_male";
  }

  // 4. خليجي
  if (/خليج|غتر|عقال|بشت|شماغ|دشداش|نجد|الرياض|دبي|الكويت|قطر|عمان|البحرين/.test(normText)) {
    if (isFemale) {
      return /مطرز|احتفال|عباي|شيل/.test(normText) ? "gulf_jalabiya_female" : "gulf_abaya_female";
    }
    return /ملك|امير|وقار|مجلس|قائد/.test(normText) ? "gulf_bisht_male" : "gulf_thobe_male";
  }

  // 5. مصري (تراثي أو حديث)
  if (/مصر|القاهر|الاسكندري|صعيد|جلابي|ملحف|بلد/.test(normText)) {
    const modernEgypt = /حديث|عصر|اليوم|المدين الحديث|مكتب|شرك|جامع|ميكروباص/.test(normText) || storyContext === "daily";
    if (isFemale) {
      return modernEgypt ? "egyptian_modern_female" : "egyptian_baladi_female";
    }
    return modernEgypt ? "egyptian_modern_male" : "egyptian_galabiya_male";
  }

  // 6. أجنبي / غربي
  if (/اجنب|غرب|اوروب|معطف|بدل|شارع غربي/.test(normText)) {
    return isFemale ? "foreign_western_female" : "foreign_western_male";
  }

  // 7. العصر الحديث والمعاصر
  if (/حديث|عصر|تكنولوج|مختبر|مكتب|هاتف|سيار|مدين حديث|معاصر/.test(normText) || storyContext === "daily" || archetype === "modern_thinker") {
    if (isFemale) {
      return /رسم|عمل|اجتماع|قائد|مدير/.test(normText) ? "modern_formal_female" : "modern_casual_female";
    }
    if (detectedGender === "male") {
      return /رسم|عمل|اجتماع|بدل/.test(normText) ? "modern_suit_male" : "modern_casual_male";
    }
    return index % 2 === 0 ? "shirt" : "hoodie";
  }

  // 8. عربي / إسلامي / عصور قديمة وحربية
  if (isFemale) {
    if (/صحر|بدو|خيم|رحل/.test(normText)) return "arab_bedouin_female";
    return "arab_classical_female";
  }

  if (
    archetype === "khalid_bn_waleed" ||
    archetype === "armored_knight" ||
    pose === "war_charge" ||
    pose === "shield_guard" ||
    pose === "archer_aim"
  ) {
    return archetype === "armored_knight" ? "ancient_knight_male" : "armor";
  }

  if (archetype === "al_khwarizmi" || pose === "scholar_scroll" || pose === "strategist_plan") {
    return "ancient_sage_male";
  }

  if (/بدو|صحر|كثبان|خيم/.test(normText)) {
    return "arab_bedouin_male";
  }

  if (
    archetype === "salah_al_din" ||
    archetype === "tariq_bn_ziyad" ||
    archetype === "qutuz" ||
    pose === "commander_rally" ||
    pose === "victory_raise"
  ) {
    return "abaya";
  }

  return index % 2 === 0 ? "arab_classical_male" : "thobe";
}
