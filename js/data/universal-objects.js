import { normalizeAr } from "../core/normalize-ar.js";

const COLOR_MAP = {
  ازرق: "#2563EB",
  زرقاء: "#2563EB",
  احمر: "#DC2626",
  حمراء: "#DC2626",
  اخضر: "#16A34A",
  خضراء: "#16A34A",
  اصفر: "#EAB308",
  صفراء: "#EAB308",
  اسود: "#1E293B",
  سوداء: "#1E293B",
  ابيض: "#F8FAFC",
  بيضاء: "#F8FAFC",
  بني: "#8B5E3C",
  بنيه: "#8B5E3C",
  رمادي: "#64748B",
  ذهبي: "#D97706",
  فضي: "#94A3B8",
  برتقالي: "#EA580C",
  بنفسجي: "#7C3AED",
  وردي: "#EC4899"
};

/**
 * Universal Entity & Object Registry
 * Each entry describes visual form, spatial placement rule, category, behaviors, and honest asset provenance.
 */
export const UNIVERSAL_OBJECT_REGISTRY = {
  // === أ. الشخصيات (Characters & Beings) ===
  human: {
    id: "human",
    label: "شخصية إنسان",
    category: "character",
    subType: "human",
    assetStatus: "library_ready",
    keywords: ["رجل", "امراه", "امرأة", "شخص", "فتى", "فتاه", "فتاة", "صديق", "بطل", "حارس", "شاب"],
    visualSpec: { shape: "biped_rig", width: 70, height: 220, defaultColor: "#334155", placementRule: "floor" },
    behaviors: ["walk", "run", "sit", "lie_down", "stand_up", "reach", "grasp", "look_at", "speak"],
    defaultState: { pose: "idle", x: 0.45, layer: 0.5 }
  },
  child: {
    id: "child",
    label: "طفل",
    category: "character",
    subType: "child",
    assetStatus: "library_ready",
    keywords: ["طفل", "طفله", "طفلة", "ولد", "صغير", "صبي", "تلميذ"],
    visualSpec: { shape: "biped_rig", width: 52, height: 155, defaultColor: "#0EA5E9", placementRule: "floor" },
    behaviors: ["walk", "run", "jump", "sit", "play", "reach"],
    defaultState: { pose: "idle", scale: 0.72 }
  },
  elder: {
    id: "elder",
    label: "رجل مسن / حكيم",
    category: "character",
    subType: "elder",
    assetStatus: "library_ready",
    keywords: ["مسن", "شيخ", "عجوز", "حكيم", "جد", "جده", "جدة"],
    visualSpec: { shape: "biped_rig", width: 72, height: 210, defaultColor: "#78716C", placementRule: "floor" },
    behaviors: ["walk_slow", "sit", "speak", "point", "look_at"],
    defaultState: { pose: "idle" }
  },
  animal: {
    id: "animal",
    label: "حيوان",
    category: "character",
    subType: "animal",
    assetStatus: "library_ready",
    keywords: ["حيوان", "قط", "قطه", "قطة", "كلب", "حصان", "فرس", "جواد", "جمل", "طائر", "عصفور", "ذئب", "اسد", "أسد"],
    visualSpec: { shape: "quadruped_or_bird", width: 110, height: 95, defaultColor: "#8B5A2B", placementRule: "floor" },
    behaviors: ["walk", "run", "sit", "leap"],
    defaultState: { gait: "idle" }
  },
  creature: {
    id: "creature",
    label: "كائن خيالي",
    category: "character",
    subType: "creature",
    assetStatus: "library_ready",
    keywords: ["كائن خيالي", "مخلوق", "تنين", "عنقاء", "جني", "طيف", "شبح"],
    visualSpec: { shape: "silhouette_aura", width: 95, height: 180, defaultColor: "#7C3AED", placementRule: "floating" },
    behaviors: ["hover", "glow", "appear", "fade"],
    defaultState: { aura: 0.8 }
  },
  robot: {
    id: "robot",
    label: "روبوت",
    category: "character",
    subType: "robot",
    assetStatus: "library_ready",
    keywords: ["روبوت", "الي", "آلي", "انسان الي", "إنسان آلي", "سايبورغ", "ميكانيكي"],
    visualSpec: { shape: "robot_rig", width: 74, height: 205, defaultColor: "#64748B", placementRule: "floor" },
    behaviors: ["walk", "scan", "blink_visor", "lift", "operate"],
    defaultState: { visorColor: "#38BDF8", active: true }
  },

  // === ب. الأثاث والأشياء المنزلية ===
  wall_clock: {
    id: "wall_clock",
    label: "ساعة حائط",
    category: "furniture",
    subType: "timepiece",
    assetStatus: "library_ready",
    keywords: ["ساعه الحائط", "ساعة الحائط", "ساعه حائط", "ساعة حائط", "ساعه الجدار", "ساعة الجدار", "الساعه المعلقه"],
    visualSpec: { shape: "circular_clock", width: 68, height: 68, defaultColor: "#FAF6F0", placementRule: "wall" },
    behaviors: ["rotate_hands", "stop_time", "tick", "chime"],
    defaultState: { hour: 7, minute: 0, stopped: false, broken: false }
  },
  wardrobe: {
    id: "wardrobe",
    label: "دولاب ملابس",
    category: "furniture",
    subType: "storage",
    assetStatus: "library_ready",
    keywords: ["دولاب", "دولاب الملابس", "خزانه", "خزانة", "خزانه ملابس", "خزانة ملابس", "كومود"],
    visualSpec: { shape: "cabinet_double_door", width: 135, height: 235, defaultColor: "#7C5234", placementRule: "floor_back" },
    behaviors: ["open_doors", "close_doors", "pull_drawer", "store_item"],
    defaultState: { openProgress: 0, drawerProgress: 0, containsClothes: true }
  },
  bed: {
    id: "bed",
    label: "سرير",
    category: "furniture",
    subType: "sleeping",
    assetStatus: "library_ready",
    keywords: ["سرير", "فراش", "تخت", "مضجع"],
    visualSpec: { shape: "bed_with_pillow", width: 220, height: 100, defaultColor: "#8D6E63", placementRule: "floor" },
    behaviors: ["lie_on", "rise_from", "ruffle_sheet"],
    defaultState: { occupied: false, blanketColor: "#C89B6E" }
  },
  chair: {
    id: "chair",
    label: "كرسي",
    category: "furniture",
    subType: "seating",
    assetStatus: "library_ready",
    keywords: ["كرسي", "كراسي", "مقعد"],
    visualSpec: { shape: "wooden_chair", width: 72, height: 112, defaultColor: "#78350F", placementRule: "floor" },
    behaviors: ["pull_chair", "sit_on", "push"],
    defaultState: { offsetX: 0, occupied: false }
  },
  table: {
    id: "table",
    label: "طاولة",
    category: "furniture",
    subType: "surface",
    assetStatus: "library_ready",
    keywords: ["طاوله", "طاولة", "منضده", "منضدة", "مائده", "مائدة", "ترابيزه"],
    visualSpec: { shape: "table_surface", width: 175, height: 92, defaultColor: "#6D4C3D", placementRule: "floor" },
    behaviors: ["hold_items", "slide"],
    defaultState: { hasCloth: false }
  },
  sofa: {
    id: "sofa",
    label: "أريكة",
    category: "furniture",
    subType: "seating",
    assetStatus: "library_ready",
    keywords: ["اريكه", "أريكة", "كنبه", "كنبة", "مقعد طويل"],
    visualSpec: { shape: "cushioned_sofa", width: 205, height: 96, defaultColor: "#475569", placementRule: "floor" },
    behaviors: ["sit_on", "lie_on"],
    defaultState: { occupied: false }
  },
  door: {
    id: "door",
    label: "باب",
    category: "furniture",
    subType: "portal",
    assetStatus: "library_ready",
    keywords: ["باب", "ابواب", "أبواب", "بوابه", "بوابة"],
    visualSpec: { shape: "hinged_door", width: 105, height: 240, defaultColor: "#5C3A21", placementRule: "wall_floor" },
    behaviors: ["open", "close", "swing_hinge", "lock", "knock"],
    defaultState: { openProgress: 0, locked: false }
  },
  window: {
    id: "window",
    label: "نافذة",
    category: "furniture",
    subType: "opening",
    assetStatus: "library_ready",
    keywords: ["نافذه", "نافذة", "نوافذ", "شباك", "شبابيك"],
    visualSpec: { shape: "framed_window", width: 120, height: 130, defaultColor: "#93C5FD", placementRule: "wall" },
    behaviors: ["open", "close", "let_sunlight", "look_through"],
    defaultState: { openProgress: 0, sunlightEntering: false }
  },
  mirror: {
    id: "mirror",
    label: "مرآة",
    category: "furniture",
    subType: "reflective",
    assetStatus: "library_ready",
    keywords: ["مراه", "مرآة", "مرايه", "مراية"],
    visualSpec: { shape: "framed_mirror", width: 66, height: 112, defaultColor: "#BAE6FD", placementRule: "wall" },
    behaviors: ["reflect", "crack"],
    defaultState: { broken: false }
  },
  lamp: {
    id: "lamp",
    label: "مصباح",
    category: "furniture",
    subType: "lighting",
    assetStatus: "library_ready",
    keywords: ["مصباح", "اباجوره", "أباجورة", "فانوس", "نجفه", "نجفة", "نور الغرفه", "لمبه"],
    visualSpec: { shape: "lamp_shade", width: 48, height: 78, defaultColor: "#FBBF24", placementRule: "tabletop" },
    behaviors: ["turn_on", "turn_off", "dim", "flicker"],
    defaultState: { powerOn: true, intensity: 0.85 }
  },
  drawer: {
    id: "drawer",
    label: "درج",
    category: "furniture",
    subType: "storage",
    assetStatus: "library_ready",
    keywords: ["درج", "ادراج", "أدراج"],
    visualSpec: { shape: "pull_drawer", width: 64, height: 34, defaultColor: "#78350F", placementRule: "attached_to_furniture" },
    behaviors: ["pull_open", "push_close", "search"],
    defaultState: { openProgress: 0 }
  },
  shelf: {
    id: "shelf",
    label: "رف",
    category: "furniture",
    subType: "storage",
    assetStatus: "library_ready",
    keywords: ["رف", "رفوف", "ارفف", "أرفف", "مكتبه", "مكتبة"],
    visualSpec: { shape: "wall_shelf", width: 130, height: 22, defaultColor: "#78350F", placementRule: "wall" },
    behaviors: ["hold_items"],
    defaultState: {}
  },
  curtain: {
    id: "curtain",
    label: "ستارة",
    category: "furniture",
    subType: "fabric",
    assetStatus: "library_ready",
    keywords: ["ستاره", "ستارة", "ستائر"],
    visualSpec: { shape: "draped_curtain", width: 58, height: 145, defaultColor: "#D97706", placementRule: "wall" },
    behaviors: ["sway_wind", "draw_open", "draw_close"],
    defaultState: { openProgress: 0.35 }
  },
  fan: {
    id: "fan",
    label: "مروحة",
    category: "furniture",
    subType: "appliance",
    assetStatus: "library_ready",
    keywords: ["مروحه", "مروحة", "مراوح"],
    visualSpec: { shape: "rotating_fan", width: 70, height: 70, defaultColor: "#CBD5E1", placementRule: "ceiling" },
    behaviors: ["spin_blades", "stop"],
    defaultState: { powerOn: true, speed: 4.5 }
  },

  // === ج. الأدوات والأشياء الصغيرة ===
  phone: {
    id: "phone",
    label: "هاتف",
    category: "tool",
    subType: "electronics",
    assetStatus: "library_ready",
    keywords: ["هاتف", "موبايل", "جوال", "تليفون", "محمول", "هاتفه"],
    visualSpec: { shape: "smartphone", width: 22, height: 40, defaultColor: "#0F172A", placementRule: "handheld" },
    behaviors: ["screen_glow", "vibrate", "ring", "hold", "look_at", "call"],
    defaultState: { powerOn: true, vibrating: false, ringing: false }
  },
  wristwatch: {
    id: "wristwatch",
    label: "ساعة يد",
    category: "tool",
    subType: "wearable_timepiece",
    assetStatus: "library_ready",
    keywords: ["ساعه يد", "ساعة يد", "ساعه يده", "ساعة يده", "معصم", "معصمه"],
    visualSpec: { shape: "wristwatch", width: 24, height: 28, defaultColor: "#CBD5E1", placementRule: "tabletop_or_wrist" },
    behaviors: ["pick_up", "wear_on_wrist", "look_at", "rotate_hands"],
    defaultState: { wornBy: null, hour: 7, minute: 0 }
  },
  shirt_item: {
    id: "shirt_item",
    label: "قميص / ملابس",
    category: "tool",
    subType: "clothing",
    assetStatus: "library_ready",
    keywords: ["قميص", "قميصا", "تيشيرت", "بلوزه", "بلوزة", "معطف", "جاكيت", "ستره", "سترة", "ثوب", "ملابس", "ملابسه", "ملابسها", "ثيابه"],
    visualSpec: { shape: "folded_or_hung_shirt", width: 46, height: 54, defaultColor: "#2563EB", placementRule: "inside_wardrobe" },
    behaviors: ["take_out", "hold", "wear_garment"],
    defaultState: { wornBy: null, takenOut: false }
  },
  bag: {
    id: "bag",
    label: "حقيبة",
    category: "tool",
    subType: "container",
    assetStatus: "library_ready",
    keywords: ["حقيبه", "حقيبة", "شنطه", "شنطة", "حقيبته", "حقيبه سفر"],
    visualSpec: { shape: "leather_bag", width: 48, height: 42, defaultColor: "#78350F", placementRule: "floor_or_hand" },
    behaviors: ["lift", "carry", "open", "drop"],
    defaultState: { carriedBy: null }
  },
  key: {
    id: "key",
    label: "مفتاح",
    category: "tool",
    subType: "key",
    assetStatus: "library_ready",
    keywords: ["مفتاح", "مفاتيح", "مفتاحه"],
    visualSpec: { shape: "metallic_key", width: 28, height: 14, defaultColor: "#EAB308", placementRule: "handheld" },
    behaviors: ["pick_up", "turn_lock", "glint"],
    defaultState: { glint: true }
  },
  book: {
    id: "book",
    label: "كتاب",
    category: "tool",
    subType: "reading",
    assetStatus: "library_ready",
    keywords: ["كتاب", "دفتر", "مذكره", "مذكرة", "مجلد", "كتب", "مخطوط", "خريطه", "خريطة"],
    visualSpec: { shape: "open_or_closed_book", width: 46, height: 32, defaultColor: "#991B1B", placementRule: "tabletop" },
    behaviors: ["open", "flip_pages", "close", "read"],
    defaultState: { isOpen: false, pagePhase: 0 }
  },
  pen: {
    id: "pen",
    label: "قلم",
    category: "tool",
    subType: "writing",
    assetStatus: "library_ready",
    keywords: ["قلم", "اقلام", "أقلام", "ريشه", "ريشة"],
    visualSpec: { shape: "pen", width: 28, height: 6, defaultColor: "#1E293B", placementRule: "tabletop" },
    behaviors: ["write", "hold"],
    defaultState: {}
  },
  cup: {
    id: "cup",
    label: "كوب",
    category: "tool",
    subType: "vessel",
    assetStatus: "library_ready",
    keywords: ["كوب", "فنجان", "كاس", "كأس", "قدح", "شاي", "قهوه", "قهوة"],
    visualSpec: { shape: "ceramic_cup", width: 24, height: 28, defaultColor: "#F8FAFC", placementRule: "tabletop" },
    behaviors: ["grasp", "lift", "drink", "place_down", "break"],
    defaultState: { broken: false, steam: true }
  },
  bottle: {
    id: "bottle",
    label: "زجاجة",
    category: "tool",
    subType: "vessel",
    assetStatus: "library_ready",
    keywords: ["زجاجه", "زجاجة", "قاروره", "قارورة", "مياه"],
    visualSpec: { shape: "glass_bottle", width: 18, height: 42, defaultColor: "#38BDF8", placementRule: "tabletop" },
    behaviors: ["pour", "hold", "break"],
    defaultState: { broken: false }
  },
  plate: {
    id: "plate",
    label: "طبق",
    category: "tool",
    subType: "vessel",
    assetStatus: "library_ready",
    keywords: ["طبق", "صحن", "اطباق", "أطباق"],
    visualSpec: { shape: "dish_plate", width: 44, height: 12, defaultColor: "#F1F5F9", placementRule: "tabletop" },
    behaviors: ["place_down", "break"],
    defaultState: { broken: false }
  },
  glasses: {
    id: "glasses",
    label: "نظارة",
    category: "tool",
    subType: "eyewear",
    assetStatus: "library_ready",
    keywords: ["نظاره", "نظارة", "نظارات", "نظارته"],
    visualSpec: { shape: "eyeglasses", width: 32, height: 12, defaultColor: "#1E293B", placementRule: "tabletop" },
    behaviors: ["wear", "remove", "glint"],
    defaultState: { wornBy: null }
  },
  weapon: {
    id: "weapon",
    label: "سلاح",
    category: "tool",
    subType: "weapon",
    assetStatus: "library_ready",
    keywords: ["سيف", "رمح", "قوس", "سهم", "خنجر", "سلاح", "مسدس", "بندقيه", "بندقية", "درع", "ترس"],
    visualSpec: { shape: "blade_or_shield", width: 22, height: 78, defaultColor: "#94A3B8", placementRule: "handheld" },
    behaviors: ["brandish", "strike", "guard", "holster"],
    defaultState: {}
  },
  radio: {
    id: "radio",
    label: "جهاز اتصال",
    category: "tool",
    subType: "communication",
    assetStatus: "library_ready",
    keywords: ["جهاز اتصال", "لاسلكي", "راديو", "ميكروفون", "جهاز"],
    visualSpec: { shape: "handheld_radio", width: 26, height: 48, defaultColor: "#334155", placementRule: "handheld" },
    behaviors: ["signal_wave", "light_blink", "speak"],
    defaultState: { active: true }
  },

  // === د. المركبات والآلات ===
  car: {
    id: "car",
    label: "سيارة",
    category: "vehicle",
    subType: "ground_vehicle",
    assetStatus: "library_ready",
    keywords: ["سياره", "سيارة", "سيارات", "تاكسي", "ميكروباص", "شاحنه", "شاحنة", "مركبه", "مركبة"],
    visualSpec: { shape: "sedan_car", width: 245, height: 95, defaultColor: "#334155", placementRule: "road" },
    behaviors: ["drive", "brake", "rotate_wheels", "headlights_on", "open_door"],
    defaultState: { speed: 1, wheelAngle: 0, headlights: true, parked: false }
  },
  bicycle: {
    id: "bicycle",
    label: "دراجة",
    category: "vehicle",
    subType: "two_wheeler",
    assetStatus: "library_ready",
    keywords: ["دراجه", "دراجة", "عجله", "عجلة", "بسكليت"],
    visualSpec: { shape: "bicycle", width: 135, height: 78, defaultColor: "#0EA5E9", placementRule: "road" },
    behaviors: ["pedal", "rotate_wheels", "park"],
    defaultState: { speed: 1 }
  },
  airplane: {
    id: "airplane",
    label: "طائرة",
    category: "vehicle",
    subType: "aircraft",
    assetStatus: "library_ready",
    keywords: ["طائره", "طائرة", "طائرات", "طياره"],
    visualSpec: { shape: "airplane", width: 180, height: 55, defaultColor: "#F1F5F9", placementRule: "sky" },
    behaviors: ["fly_across", "tilt"],
    defaultState: { altitude: 0.2 }
  },
  helicopter: {
    id: "helicopter",
    label: "مروحية",
    category: "vehicle",
    subType: "aircraft",
    assetStatus: "library_ready",
    keywords: ["مروحيه", "مروحية", "هليكوبتر"],
    visualSpec: { shape: "helicopter", width: 155, height: 64, defaultColor: "#475569", placementRule: "sky" },
    behaviors: ["hover", "spin_rotor", "fly_across"],
    defaultState: { rotorSpeed: 12 }
  },
  train: {
    id: "train",
    label: "قطار",
    category: "vehicle",
    subType: "rail",
    assetStatus: "library_ready",
    keywords: ["قطار", "عربه قطار", "مترو"],
    visualSpec: { shape: "train_locomotive", width: 320, height: 110, defaultColor: "#1E293B", placementRule: "road" },
    behaviors: ["drive", "smoke_puff", "rotate_wheels"],
    defaultState: { speed: 1.2 }
  },
  ship: {
    id: "ship",
    label: "سفينة / قارب",
    category: "vehicle",
    subType: "marine",
    assetStatus: "library_ready",
    keywords: ["سفينه", "سفينة", "قارب", "مركب", "يخت"],
    visualSpec: { shape: "boat_or_ship", width: 230, height: 120, defaultColor: "#78350F", placementRule: "water" },
    behaviors: ["bob_waves", "sail_across"],
    defaultState: {}
  },
  machine: {
    id: "machine",
    label: "آلة ومعدات",
    category: "vehicle",
    subType: "machinery",
    assetStatus: "library_ready",
    keywords: ["اله", "آلة", "ماكينه", "ماكينة", "معدات", "محرك", "تروس", "روبوت صناعي"],
    visualSpec: { shape: "gear_machine", width: 110, height: 115, defaultColor: "#64748B", placementRule: "floor" },
    behaviors: ["turn_gears", "vibrate", "steam"],
    defaultState: { running: true }
  },

  // === هـ. البيئة والطبيعة ===
  tree: {
    id: "tree",
    label: "شجرة",
    category: "nature",
    subType: "flora",
    assetStatus: "library_ready",
    keywords: ["شجره", "شجرة", "اشجار", "أشجار", "نخله", "نخلة", "غابه", "غابة"],
    visualSpec: { shape: "swaying_tree", width: 125, height: 220, defaultColor: "#15803D", placementRule: "floor_back" },
    behaviors: ["sway_wind", "rustle_leaves"],
    defaultState: { windSway: 0.4 }
  },
  plant: {
    id: "plant",
    label: "نبات / أصيص",
    category: "nature",
    subType: "flora",
    assetStatus: "library_ready",
    keywords: ["نبات", "نباتات", "ورده", "وردة", "زهره", "زهرة", "اصيص", "أصيص", "عشب"],
    visualSpec: { shape: "potted_plant", width: 42, height: 64, defaultColor: "#16A34A", placementRule: "floor_or_tabletop" },
    behaviors: ["sway_wind"],
    defaultState: {}
  },
  mountain: {
    id: "mountain",
    label: "جبل",
    category: "nature",
    subType: "landform",
    assetStatus: "library_ready",
    keywords: ["جبل", "جبال", "تله", "تل", "صخر"],
    visualSpec: { shape: "mountain_ridge", width: 320, height: 190, defaultColor: "#475569", placementRule: "horizon" },
    behaviors: ["parallax"],
    defaultState: {}
  },
  river: {
    id: "river",
    label: "نهر",
    category: "nature",
    subType: "waterbody",
    assetStatus: "library_ready",
    keywords: ["نهر", "انهار", "أنهار", "جدول"],
    visualSpec: { shape: "flowing_water", width: 380, height: 70, defaultColor: "#0284C7", placementRule: "ground" },
    behaviors: ["flow_ripples"],
    defaultState: {}
  },
  sea: {
    id: "sea",
    label: "بحر",
    category: "nature",
    subType: "waterbody",
    assetStatus: "library_ready",
    keywords: ["بحر", "محيط", "شاطئ", "موج", "امواج", "أمواج"],
    visualSpec: { shape: "sea_waves", width: 600, height: 140, defaultColor: "#0369A1", placementRule: "ground" },
    behaviors: ["wave_motion"],
    defaultState: {}
  },
  sun: {
    id: "sun",
    label: "شمس / ضوء شمس",
    category: "nature",
    subType: "celestial",
    assetStatus: "library_ready",
    keywords: ["شمس", "ضوء الشمس", "اشعه الشمس", "أشعة الشمس", "شروق", "فجر"],
    visualSpec: { shape: "sun_and_rays", width: 95, height: 95, defaultColor: "#F59E0B", placementRule: "sky" },
    behaviors: ["rise", "radiate", "beam_through_window"],
    defaultState: { intensity: 1.0 }
  },
  moon: {
    id: "moon",
    label: "قمر",
    category: "nature",
    subType: "celestial",
    assetStatus: "library_ready",
    keywords: ["قمر", "هلال", "بدر"],
    visualSpec: { shape: "crescent_or_full_moon", width: 70, height: 70, defaultColor: "#FEF08A", placementRule: "sky" },
    behaviors: ["glow"],
    defaultState: {}
  },
  star: {
    id: "star",
    label: "نجوم",
    category: "nature",
    subType: "celestial",
    assetStatus: "library_ready",
    keywords: ["نجم", "نجمه", "نجمة", "نجوم"],
    visualSpec: { shape: "twinkling_stars", width: 18, height: 18, defaultColor: "#FEF08A", placementRule: "sky" },
    behaviors: ["twinkle"],
    defaultState: {}
  },
  cloud: {
    id: "cloud",
    label: "سحب",
    category: "nature",
    subType: "weather",
    assetStatus: "library_ready",
    keywords: ["سحابه", "سحابة", "سحب", "غيم", "غيوم"],
    visualSpec: { shape: "cloud_cluster", width: 150, height: 55, defaultColor: "#E2E8F0", placementRule: "sky" },
    behaviors: ["drift"],
    defaultState: {}
  },
  rain: {
    id: "rain",
    label: "مطر",
    category: "nature",
    subType: "weather",
    assetStatus: "library_ready",
    keywords: ["مطر", "امطار", "أمطار", "شتاء", "ممطر", "غيث", "قطرات"],
    visualSpec: { shape: "rain_streaks_puddles", width: 600, height: 600, defaultColor: "#60A5FA", placementRule: "atmosphere" },
    behaviors: ["fall_streaks", "splash_ripples"],
    defaultState: { intensity: 0.85 }
  },
  snow: {
    id: "snow",
    label: "ثلج",
    category: "nature",
    subType: "weather",
    assetStatus: "library_ready",
    keywords: ["ثلج", "ثلوج", "صقيع"],
    visualSpec: { shape: "snowflakes", width: 600, height: 600, defaultColor: "#F8FAFC", placementRule: "atmosphere" },
    behaviors: ["fall_drift"],
    defaultState: { intensity: 0.7 }
  },
  fire: {
    id: "fire",
    label: "نار",
    category: "nature",
    subType: "element",
    assetStatus: "library_ready",
    keywords: ["نار", "نيران", "لهب", "حريق", "انفجار"],
    visualSpec: { shape: "flickering_flames", width: 70, height: 95, defaultColor: "#F97316", placementRule: "floor" },
    behaviors: ["flicker", "sparks"],
    defaultState: { intensity: 1 }
  },
  smoke: {
    id: "smoke",
    label: "دخان",
    category: "nature",
    subType: "element",
    assetStatus: "library_ready",
    keywords: ["دخان", "غبار", "ضباب", "عاصفه"],
    visualSpec: { shape: "rising_smoke_plumes", width: 90, height: 140, defaultColor: "#94A3B8", placementRule: "atmosphere" },
    behaviors: ["rise_curl"],
    defaultState: {}
  },
  sand: {
    id: "sand",
    label: "رمال / صحراء",
    category: "nature",
    subType: "terrain",
    assetStatus: "library_ready",
    keywords: ["رمال", "رمل", "صحراء", "كثبان"],
    visualSpec: { shape: "sand_dunes", width: 600, height: 150, defaultColor: "#E8D2AD", placementRule: "ground" },
    behaviors: ["blow_particles"],
    defaultState: {}
  },

  // === و. المباني والعناصر المعمارية ===
  room: {
    id: "room",
    label: "غرفة",
    category: "architecture",
    subType: "interior",
    assetStatus: "library_ready",
    keywords: ["غرفه", "غرفة", "حجره", "حجرة", "صاله", "صالة"],
    visualSpec: { shape: "perspective_room", width: 1000, height: 900, defaultColor: "#F6EBD6", placementRule: "enclosure" },
    behaviors: ["lit_by_window_or_lamp"],
    defaultState: { lighting: "indoor" }
  },
  house: {
    id: "house",
    label: "منزل",
    category: "architecture",
    subType: "building",
    assetStatus: "library_ready",
    keywords: ["منزل", "بيت", "بيوت", "منازل", "دار"],
    visualSpec: { shape: "house_facade", width: 220, height: 240, defaultColor: "#E2D5C1", placementRule: "horizon" },
    behaviors: ["window_glow"],
    defaultState: {}
  },
  kitchen: {
    id: "kitchen",
    label: "مطبخ",
    category: "architecture",
    subType: "interior",
    assetStatus: "library_ready",
    keywords: ["مطبخ"],
    visualSpec: { shape: "kitchen_counters", width: 1000, height: 900, defaultColor: "#EFE6D5", placementRule: "enclosure" },
    behaviors: ["steam"],
    defaultState: {}
  },
  office: {
    id: "office",
    label: "مكتب",
    category: "architecture",
    subType: "interior",
    assetStatus: "library_ready",
    keywords: ["مكتب", "شركه", "شركة"],
    visualSpec: { shape: "office_desk_room", width: 1000, height: 900, defaultColor: "#E2E8F0", placementRule: "enclosure" },
    behaviors: ["screen_glow"],
    defaultState: {}
  },
  school: {
    id: "school",
    label: "مدرسة / فصل",
    category: "architecture",
    subType: "building",
    assetStatus: "library_ready",
    keywords: ["مدرسه", "مدرسة", "فصل", "جامعه", "جامعة"],
    visualSpec: { shape: "school_facade", width: 260, height: 220, defaultColor: "#F5DEB3", placementRule: "horizon" },
    behaviors: [],
    defaultState: {}
  },
  hospital: {
    id: "hospital",
    label: "مستشفى",
    category: "architecture",
    subType: "building",
    assetStatus: "library_ready",
    keywords: ["مستشفى", "عياده", "عيادة"],
    visualSpec: { shape: "hospital_facade", width: 260, height: 240, defaultColor: "#F8FAFC", placementRule: "horizon" },
    behaviors: [],
    defaultState: {}
  },
  street: {
    id: "street",
    label: "شارع / طريق",
    category: "architecture",
    subType: "outdoor_urban",
    assetStatus: "library_ready",
    keywords: ["شارع", "طريق", "رصيف", "ميدان", "حي", "زقاق"],
    visualSpec: { shape: "urban_street", width: 1000, height: 420, defaultColor: "#334155", placementRule: "ground" },
    behaviors: ["parallax", "wet_reflection"],
    defaultState: { wet: false }
  },
  bridge: {
    id: "bridge",
    label: "جسر",
    category: "architecture",
    subType: "structure",
    assetStatus: "library_ready",
    keywords: ["جسر", "كوبري", "قنطره", "قنطرة"],
    visualSpec: { shape: "arched_bridge", width: 420, height: 140, defaultColor: "#78716C", placementRule: "midground" },
    behaviors: [],
    defaultState: {}
  },
  tower: {
    id: "tower",
    label: "برج / حصن",
    category: "architecture",
    subType: "structure",
    assetStatus: "library_ready",
    keywords: ["برج", "حصن", "قلعه", "قلعة", "مناره", "منارة", "مئذنه", "مئذنة"],
    visualSpec: { shape: "tall_tower", width: 120, height: 320, defaultColor: "#94A3B8", placementRule: "horizon" },
    behaviors: [],
    defaultState: {}
  },
  station: {
    id: "station",
    label: "محطة",
    category: "architecture",
    subType: "building",
    assetStatus: "library_ready",
    keywords: ["محطه", "محطة", "مطار", "ميناء"],
    visualSpec: { shape: "station_canopy", width: 320, height: 190, defaultColor: "#475569", placementRule: "horizon" },
    behaviors: [],
    defaultState: {}
  },
  factory: {
    id: "factory",
    label: "مصنع",
    category: "architecture",
    subType: "building",
    assetStatus: "library_ready",
    keywords: ["مصنع", "ورشه", "ورشة"],
    visualSpec: { shape: "factory_sawtooth", width: 290, height: 220, defaultColor: "#64748B", placementRule: "horizon" },
    behaviors: ["smoke_chimney"],
    defaultState: {}
  },
  tunnel: {
    id: "tunnel",
    label: "نفق / ممر",
    category: "architecture",
    subType: "structure",
    assetStatus: "library_ready",
    keywords: ["نفق", "انفاق", "أنفاق", "ممر"],
    visualSpec: { shape: "tunnel_arch", width: 300, height: 240, defaultColor: "#1E293B", placementRule: "midground" },
    behaviors: [],
    defaultState: {}
  }
};

const STOP_NOUNS = new Set([
  "من", "في", "على", "الي", "عن", "مع", "وسط", "عند", "قبل", "بعد", "خلف", "امام", "تحت",
  "فوق", "نحو", "بين", "حول", "ثم", "فجاه", "هنا", "هناك", "كل", "بعض", "نفس", "سريع", "بطيء",
  "صغيره", "صغير", "كبيره", "كبير", "قديمه", "قديم", "جديد", "جديده", "صباحا", "مساء", "ليلا",
  "الصباح", "المساء", "السابعه", "الثامنه", "التاسعه", "العشره", "الواحده", "معصمه", "غادر", "دخل",
  "وجدها", "تشير", "نهض", "ارتداه", "وضعها", "خلفه", "انطلق", "استيقظ"
]);

function extractColorFromContext(normSnippet) {
  for (const [word, hex] of Object.entries(COLOR_MAP)) {
    if (normSnippet.includes(word)) {
      return { colorName: word, colorHex: hex };
    }
  }
  return null;
}

function extractClockTimeFromText(normText) {
  const wordsToHour = [
    { re: /السابعه|سابعه|\b7\b/, hour: 7 },
    { re: /الثامنه|ثامنه|\b8\b/, hour: 8 },
    { re: /التاسعه|تاسعه|\b9\b/, hour: 9 },
    { re: /العاشره|عاشره|\b10\b/, hour: 10 },
    { re: /الحاديه عشر|\b11\b/, hour: 11 },
    { re: /الثانيه عشر|\b12\b/, hour: 12 },
    { re: /السادسه|سادسه|\b6\b/, hour: 6 },
    { re: /الخامسه|خامسه|\b5\b/, hour: 5 },
    { re: /الرابعه|رابعه|\b4\b/, hour: 4 },
    { re: /الثالثه|ثالثه|\b3\b/, hour: 3 },
    { re: /الثانيه|ثانيه|\b2\b/, hour: 2 },
    { re: /الواحده|واحده|\b1\b/, hour: 1 }
  ];
  for (const item of wordsToHour) {
    if (item.re.test(normText)) {
      const half = /النصف|ونصف/.test(normText) ? 30 : /الربع|وربع/.test(normText) ? 15 : 0;
      return { hour: item.hour, minute: half };
    }
  }
  return null;
}

function inferUnknownObjectSpec(noun) {
  const n = normalizeAr(noun);
  let category = "tool";
  let placementRule = "tabletop";
  let shape = "procedural_prop";
  let assetStatus = "procedural";

  if (/اله|ماكينه|جهاز|معد|روبوت|طاءره|درون|مسير|صاروخ|قطار|قارب/.test(n)) {
    category = /درون|صاروخ|قطار|قارب|طاءره|مسير/.test(n) ? "vehicle" : "tool";
    placementRule = /درون|صاروخ|طاءره|مسير/.test(n) ? "sky" : "floor";
    shape = "procedural_machine";
  } else if (/شجر|زهر|نبات|صخر|بحير|غيم/.test(n)) {
    category = "nature";
    placementRule = "floor_back";
    shape = "procedural_nature";
  } else if (/خزان|مقعد|مكتب|اريك|سرير|سجاد|مكتبه|لوح/.test(n)) {
    category = "furniture";
    placementRule = "floor";
    shape = "procedural_furniture";
  } else if (/معبد|قصر|كنيس|محل|متجر|مقهي|مخبز|مبني/.test(n)) {
    category = "architecture";
    placementRule = "horizon";
    shape = "procedural_building";
  }

  return {
    id: `proc_${n.replace(/\s+/g, "_")}`,
    label: noun,
    category,
    subType: "inferred",
    assetStatus,
    visualSpec: {
      shape,
      width: category === "architecture" ? 210 : category === "furniture" ? 120 : 48,
      height: category === "architecture" ? 200 : category === "furniture" ? 95 : 44,
      defaultColor: "#94A3B8",
      placementRule
    },
    behaviors: ["inspect", "interact", "pulse_highlight"],
    defaultState: { inferredFromText: true }
  };
}

/**
 * Extracts ALL physical entities from a story or scene sentence (known + unknown nouns),
 * capturing color modifiers, clock times, and initial state cues.
 */
export function extractUniversalEntitiesFromText(rawText = "") {
  const plain = String(rawText || "").replace(/[*/{}]/g, " ");
  const norm = normalizeAr(plain);
  const foundMap = new Map();

  // Handle "الساعة" disambiguation on normalized Arabic (ئ -> ء, ة -> ه): "ساعه يد / معصم" vs "ساعه حاءط / الساعه"
  const hasWristwatch = /ساعه يد|معصم/.test(norm);
  const hasWallClock = /ساعه حاءط|ساعه الحاءط|ساعه الجدار|الساعه/.test(norm);

  const entries = Object.values(UNIVERSAL_OBJECT_REGISTRY);
  // Sort longest keyword first so compound nouns ("ساعة حائط", "ساعة يد", "جهاز اتصال") match before shorter ones
  const sortedMatchers = [];
  for (const spec of entries) {
    for (const kw of spec.keywords || []) {
      sortedMatchers.push({ spec, kw: normalizeAr(kw) });
    }
  }
  sortedMatchers.sort((a, b) => b.kw.length - a.kw.length);

  for (const { spec, kw } of sortedMatchers) {
    if (!kw) continue;
    // Word-boundary-safe check in Arabic normalized text
    const re = new RegExp(`(?:^|\\s|و|ف|ب|ل|ك)${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|\\s|[،.!؟:])`);
    const match = re.exec(norm);
    if (!match) continue;

    if (spec.id === "wall_clock" && !hasWallClock && hasWristwatch) continue;
    if (spec.id === "wristwatch" && !hasWristwatch) continue;

    if (!foundMap.has(spec.id)) {
      const idx = match.index;
      const windowSlice = norm.slice(Math.max(0, idx - 12), Math.min(norm.length, idx + kw.length + 28));
      const colorInfo = extractColorFromContext(windowSlice);
      const clockTime = (spec.id === "wall_clock" || spec.id === "wristwatch")
        ? extractClockTimeFromText(norm)
        : null;

      const state = { ...(spec.defaultState || {}) };
      if (clockTime) {
        state.hour = clockTime.hour;
        state.minute = clockTime.minute;
        state.timeDisplay = `${String(clockTime.hour).padStart(2, "0")}:${String(clockTime.minute).padStart(2, "0")}`;
      } else if (spec.id === "wall_clock" || spec.id === "wristwatch") {
        state.timeDisplay = `${String(state.hour ?? 7).padStart(2, "0")}:${String(state.minute ?? 0).padStart(2, "0")}`;
      }
      if ((spec.id === "wall_clock" || spec.id === "wristwatch") && /توقف|متوقف|معطل/.test(windowSlice)) {
        state.stopped = true;
      }
      if (spec.id === "cup" && /كسر|انكسر|مكسور|تحطم/.test(windowSlice)) {
        state.broken = true;
      }

      foundMap.set(spec.id, {
        id: spec.id,
        label: colorInfo ? `${spec.label} ${colorInfo.colorName}` : spec.label,
        category: spec.category,
        subType: spec.subType,
        assetStatus: spec.assetStatus,
        color: colorInfo ? colorInfo.colorHex : spec.visualSpec.defaultColor,
        colorName: colorInfo?.colorName || null,
        visualSpec: { ...spec.visualSpec },
        behaviors: [...spec.behaviors],
        state
      });
    }
  }

  // Fallback check if "ساعة" appeared alone without "حائط" or "يد"
  if (!foundMap.has("wall_clock") && !foundMap.has("wristwatch") && /(?:^|\s)ساعه(?=$|\s)/.test(norm)) {
    const spec = UNIVERSAL_OBJECT_REGISTRY.wall_clock;
    const clockTime = extractClockTimeFromText(norm);
    const hour = clockTime?.hour ?? spec.defaultState.hour ?? 7;
    const minute = clockTime?.minute ?? spec.defaultState.minute ?? 0;
    foundMap.set("wall_clock", {
      id: "wall_clock",
      label: spec.label,
      category: spec.category,
      subType: spec.subType,
      assetStatus: spec.assetStatus,
      color: spec.visualSpec.defaultColor,
      visualSpec: { ...spec.visualSpec },
      behaviors: [...spec.behaviors],
      state: {
        ...spec.defaultState,
        hour,
        minute,
        timeDisplay: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
      }
    });
  }

  // Open-vocabulary dynamic noun inference for unfamiliar tangible objects following action verbs
  const openVerbRe = /(?:فتح|اغلق|امسك|حمل|اخذ|التقط|وضع|نظر الي|شغل|اطفا|ركب|قاد)\s+(?:ال)?([\u0600-\u06FF]{3,16})/g;
  let m;
  while ((m = openVerbRe.exec(norm)) !== null) {
    const candidate = normalizeAr(m[1]);
    if (!candidate || STOP_NOUNS.has(candidate)) continue;
    // Check if already matched by known keyword
    const alreadyKnown = Array.from(foundMap.values()).some((ent) => {
      const reg = UNIVERSAL_OBJECT_REGISTRY[ent.id];
      return reg?.keywords?.some((k) => normalizeAr(k).includes(candidate) || candidate.includes(normalizeAr(k)));
    });
    if (alreadyKnown) continue;

    // Also skip obvious pronouns or verb forms ending with ه / ها
    if (/(?:ها|هم|هن)$/.test(candidate)) continue;

    const proc = inferUnknownObjectSpec(m[1]);
    if (!foundMap.has(proc.id)) {
      foundMap.set(proc.id, {
        id: proc.id,
        label: proc.label,
        category: proc.category,
        subType: proc.subType,
        assetStatus: proc.assetStatus,
        color: proc.visualSpec.defaultColor,
        visualSpec: proc.visualSpec,
        behaviors: proc.behaviors,
        state: proc.defaultState
      });
    }
  }

  return Array.from(foundMap.values());
}

export function getObjectCatalogSummary() {
  const items = Object.values(UNIVERSAL_OBJECT_REGISTRY).map((item) => ({
    id: item.id,
    label: item.label,
    category: item.category,
    assetStatus: item.assetStatus,
    placementRule: item.visualSpec.placementRule,
    behaviors: item.behaviors
  }));
  const byStatus = {
    library_ready: items.filter((i) => i.assetStatus === "library_ready").length,
    procedural: items.filter((i) => i.assetStatus === "procedural").length,
    missing: items.filter((i) => i.assetStatus === "missing").length
  };
  return {
    total: items.length,
    byStatus,
    items
  };
}
