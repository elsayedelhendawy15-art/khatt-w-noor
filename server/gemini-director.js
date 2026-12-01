import { GoogleGenAI, Type } from "@google/genai";

const MODEL_NAME = "gemini-4-hydrogen";
const STT_MODEL_NAME = "gemini-3.5-transcribe";
const MAX_STORY_CHARS = 15000;
const MAX_AUDIO_BYTES = 15 * 1024 * 1024;
const ALLOWED_AUDIO_MIMES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/aac",
  "audio/flac"
]);

const ALLOWED_POSES = [
  "active_walk",
  "wake_surprise",
  "frozen_time",
  "deep_question",
  "message_note",
  "awakening_light",
  "commander_rally",
  "sword_salute",
  "shield_guard",
  "archer_aim",
  "war_charge",
  "siege_watch",
  "victory_raise",
  "scholar_scroll",
  "strategist_plan",
  "sentinel_stand",
  "fear_cower",
  "sad_slump",
  "dialogue_speak",
  "dialogue_listen",
  "discover_inspect",
  "lie_wake",
  "run_sprint",
  "jump_leap",
  "sit_rest",
  "fall_impact",
  "dodge_evade",
  "interact_object",
  "combat_strike"
];

const ALLOWED_LOCATIONS = [
  "tent_interior",
  "camp_exterior",
  "battlefield",
  "desert",
  "mosque",
  "city",
  "valley",
  "mountain_pass",
  "hidden_city",
  "throne_hall",
  "room",
  "kitchen",
  "office",
  "street",
  "house",
  "school",
  "hospital",
  "station"
];

const ALLOWED_SHOT_TYPES = [
  "establishing_shot",
  "wide_shot",
  "medium_shot",
  "close_up",
  "extreme_close_up",
  "over_the_shoulder",
  "low_angle",
  "high_angle",
  "tracking_shot"
];

const ALLOWED_CAMERAS = [
  "dolly_in",
  "dolly_out",
  "pan_left",
  "pan_right",
  "tilt_up",
  "tilt_down",
  "tracking_shot",
  "zoom_in",
  "punch_in",
  "dramatic_pull"
];

const ALLOWED_EXPRESSIONS = [
  "neutral",
  "fear",
  "sad",
  "angry",
  "surprise",
  "determined",
  "joy",
  "thoughtful"
];

const ALLOWED_BGS = ["cream", "peach", "sand", "navy", "night"];

function createClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !String(apiKey).trim()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: String(apiKey).trim(),
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}

const CHARACTER_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING, description: "Stable ASCII snake_case character ID" },
    name: { type: Type.STRING, description: "Character name in Arabic" },
    role: { type: Type.STRING, description: "protagonist | mentor | antagonist | guard | companion" },
    gender: { type: Type.STRING, description: "male | female | unisex" },
    archetype: { type: Type.STRING, description: "Closest visual archetype ID" },
    dress: { type: Type.STRING, description: "Wardrobe ID such as thobe, abaya, armor, arab_bedouin_male, ancient_sage_male, modern_casual_male" },
    appearance: { type: Type.STRING, description: "Brief visual appearance summary in Arabic" },
    personality: { type: Type.STRING, description: "Personality traits in Arabic" },
    motivation: { type: Type.STRING, description: "Core motivation in Arabic" }
  },
  required: ["id", "name", "role", "gender", "dress", "appearance", "motivation"]
};

const CHARACTER_STATE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    characterId: { type: Type.STRING },
    emotionalState: { type: Type.STRING, description: "Psychological/emotional state in Arabic" },
    pose: { type: Type.STRING, description: `One of: ${ALLOWED_POSES.join(", ")}` },
    facialExpression: { type: Type.STRING, description: `One of: ${ALLOWED_EXPRESSIONS.join(", ")}` },
    action: { type: Type.STRING, description: "Physical action description in Arabic" },
    gazeTarget: { type: Type.STRING, description: "camera | companion | prop | horizon | down | up" },
    blocking: { type: Type.STRING, description: "left | center | right | background" },
    heldProps: {
      type: Type.ARRAY,
      items: { type: Type.STRING }
    }
  },
  required: ["characterId", "emotionalState", "pose", "facialExpression", "action", "gazeTarget", "blocking"]
};

const SCENE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    sceneId: { type: Type.STRING },
    title: { type: Type.STRING },
    dramaticGoal: { type: Type.STRING },
    emotionCategory: { type: Type.STRING, description: "fear | discovery | sadness | pursuit | dialogue | confrontation | awakening | mystery" },
    locationName: { type: Type.STRING },
    locationType: { type: Type.STRING, description: `One of: ${ALLOWED_LOCATIONS.join(", ")}` },
    timeOfDay: { type: Type.STRING, description: "night | dawn | day | dusk" },
    weather: { type: Type.STRING, description: "clear | wind | sandstorm | cold | calm" },
    bg: { type: Type.STRING, description: `One of: ${ALLOWED_BGS.join(", ")}` },
    environmentDesc: { type: Type.STRING },
    narrationText: { type: Type.STRING, description: "Arabic caption text faithfully reflecting the story events without inventing new plot" },
    dialogue: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          speaker: { type: Type.STRING },
          line: { type: Type.STRING }
        },
        required: ["speaker", "line"]
      }
    },
    events: {
      type: Type.ARRAY,
      items: { type: Type.STRING }
    },
    characterStates: {
      type: Type.ARRAY,
      items: CHARACTER_STATE_SCHEMA
    },
    importantProps: {
      type: Type.ARRAY,
      items: { type: Type.STRING }
    },
    detectedObjects: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "All physical objects in the scene (furniture, tools, vehicles, nature, architecture)"
    },
    objectRelations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Physical relationships e.g. wall_clock mounted_on wall, sun enters_through window"
    },
    recommendedRenderMode: {
      type: Type.STRING,
      description: "2d | 2.5d | 3d (prefer 2d for story/character/room scenes, 3d only for complex spatial/battle scenes)"
    },
    hasHorse: { type: Type.BOOLEAN },
    gateOpen: { type: Type.BOOLEAN },
    shotType: { type: Type.STRING, description: `One of: ${ALLOWED_SHOT_TYPES.join(", ")}` },
    cameraMovement: { type: Type.STRING, description: `One of: ${ALLOWED_CAMERAS.join(", ")}` },
    cameraAngle: { type: Type.STRING, description: "eye_level | low_angle | high_angle | over_the_shoulder" },
    lightingMood: { type: Type.STRING, description: "low_key | golden_dawn | harsh_sun | dramatic_contrast | moonlit | warm_torch" },
    colorPalette: { type: Type.STRING },
    vfx: {
      type: Type.ARRAY,
      items: { type: Type.STRING }
    },
    sfx: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          timeOffset: { type: Type.NUMBER },
          type: { type: Type.STRING, description: "footstep | hoof | door | wind | water | impact | chime | sparkle | whoosh | tension | silence" },
          gainDb: { type: Type.NUMBER }
        },
        required: ["timeOffset", "type"]
      }
    },
    duration: { type: Type.NUMBER },
    pacing: { type: Type.STRING, description: "slow | measured | dynamic | urgent" },
    transitionToNext: { type: Type.STRING, description: "cut | fade | wipe | iris" },
    continuityRequirements: { type: Type.STRING },
    confidence: { type: Type.NUMBER }
  },
  required: [
    "sceneId",
    "title",
    "dramaticGoal",
    "emotionCategory",
    "locationName",
    "locationType",
    "timeOfDay",
    "bg",
    "narrationText",
    "events",
    "characterStates",
    "shotType",
    "cameraMovement",
    "lightingMood",
    "sfx",
    "duration",
    "transitionToNext",
    "continuityRequirements"
  ]
};

const FULL_PLAN_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    genre: { type: Type.STRING },
    tone: { type: Type.STRING },
    logline: { type: Type.STRING },
    overallConfidence: { type: Type.NUMBER },
    assumptions: {
      type: Type.ARRAY,
      items: { type: Type.STRING }
    },
    characters: {
      type: Type.ARRAY,
      items: CHARACTER_SCHEMA
    },
    dramaticMap: {
      type: Type.OBJECT,
      properties: {
        setup: { type: Type.STRING },
        incitingIncident: { type: Type.STRING },
        risingAction: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        },
        climax: { type: Type.STRING },
        resolution: { type: Type.STRING },
        mainConflict: { type: Type.STRING },
        subConflicts: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      },
      required: ["setup", "incitingIncident", "risingAction", "climax", "resolution", "mainConflict"]
    },
    scenes: {
      type: Type.ARRAY,
      items: SCENE_SCHEMA
    }
  },
  required: ["title", "genre", "tone", "logline", "overallConfidence", "characters", "dramaticMap", "scenes"]
};

function buildSystemInstruction(style) {
  return `You are the CINEMATIC INTELLIGENCE CORE — an integrated team of story analyst, screenwriter, film director, cinematographer, production designer, lighting artist, sound designer, editor, and continuity supervisor.

Analyze the user's Arabic story and convert it into a structured, cohesive, faithful cinematic production plan in JSON matching the exact schema.

CRITICAL RULES:
1. Faithfulness: Never invent new plot twists or events that alter the story's meaning. Preserve every important event in exact chronological order.
2. Scene Grouping: Do NOT blindly make every single short phrase a separate scene, nor compress crucial turning points. Group coherent dramatic beats into clear scenes (each with beginning, middle, and end).
3. Sentence Roles: Distinguish between action/events, emotional/internal states, environmental descriptions, and dialogue.
4. Directing Style: Apply style "${style || "auto"}" thoughtfully. Vary shot types, camera angles, lighting, pacing, and acting by dramatic context (fear, discovery, sadness, pursuit, dialogue, confrontation, awakening).
5. Continuity & Physical World: Keep each character's identity, gender, wardrobe ID, held props, physical object states (open/closed doors, broken items, worn garments), and location consistent across consecutive scenes unless explicitly changed. Extract all physical objects in detectedObjects and their spatial links in objectRelations.
6. Visual Mode: Choose "2d" by default for clean illustrated 2D storytelling, "2.5d" for layered parallax depth, and "3d" only when spatial/battlefield staging explicitly benefits from 3D.
7. Ambiguity: If details are ambiguous, make cautious inferences and log them in "assumptions" with an honest overallConfidence (0.0-1.0).
8. Allowed values:
   - poses: ${ALLOWED_POSES.join(", ")}
   - locationType: ${ALLOWED_LOCATIONS.join(", ")}
   - shotType: ${ALLOWED_SHOT_TYPES.join(", ")}
   - cameraMovement: ${ALLOWED_CAMERAS.join(", ")}
   - facialExpression: ${ALLOWED_EXPRESSIONS.join(", ")}
   - bg: ${ALLOWED_BGS.join(", ")}
   - sfx types: footstep, hoof, door, wind, water, impact, chime, sparkle, whoosh, tension, silence.`;
}

function mapGeminiError(err) {
  const raw = String(err?.message || err || "Gemini API request failed");
  const status = Number(err?.status || err?.code) || 502;
  if (status === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(raw)) {
    return {
      status: 403,
      code: "GEMINI_AUTH_ERROR",
      message: "تعذر المصادقة مع Gemini API. تحقق من مفتاح GEMINI_API_KEY في لوحة Settings > Secrets."
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(raw)) {
    return {
      status: 429,
      code: "GEMINI_QUOTA_EXCEEDED",
      message: "تم تجاوز حد الاستخدام الحالي لـ Gemini API. حاول مجددًا لاحقًا أو راجع إعدادات الحصة في Settings > Secrets."
    };
  }
  if (status === 404 || /NOT_FOUND/i.test(raw)) {
    return {
      status: 404,
      code: "GEMINI_MODEL_NOT_FOUND",
      message: `النموذج ${MODEL_NAME} غير متاح حاليًا لهذا المفتاح.`
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 502,
    code: "GEMINI_UPSTREAM_ERROR",
    message: "حدث خطأ أثناء الاتصال بخدمة Gemini API.",
    detail: raw
  };
}

export function getAiHealth() {
  return {
    ok: true,
    aiAvailable: Boolean(process.env.GEMINI_API_KEY && String(process.env.GEMINI_API_KEY).trim()),
    model: MODEL_NAME
  };
}

export async function analyzeStoryWithGemini({ story, style = "auto" }) {
  if (typeof story !== "string" || !story.trim()) {
    return { ok: false, status: 400, code: "INVALID_STORY", message: "النص القصصي مطلوب ولا يمكن أن يكون فارغًا." };
  }
  if (story.length > MAX_STORY_CHARS) {
    return { ok: false, status: 400, code: "STORY_TOO_LONG", message: `الحد الأقصى لطول القصة هو ${MAX_STORY_CHARS} حرفًا.` };
  }

  const ai = createClient();
  if (!ai) {
    return {
      ok: false,
      status: 503,
      code: "GEMINI_KEY_MISSING",
      message: "مفتاح GEMINI_API_KEY غير مضبوط في بيئة الخادم. أضف المفتاح في Settings > Secrets لتفعيل التحليل السحابي، أو استخدم المحرك الإخراجي المحلي."
    };
  }

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `حلل القصة التالية وأنشئ مخطط الإنتاج السينمائي الكامل:\n\n${story.trim()}`,
      config: {
        systemInstruction: buildSystemInstruction(style),
        responseMimeType: "application/json",
        responseSchema: FULL_PLAN_SCHEMA
      }
    });

    const jsonText = (response.text ?? "").trim();
    if (!jsonText) {
      return {
        ok: false,
        status: 502,
        code: "EMPTY_AI_RESPONSE",
        message: "أعاد نموذج الذكاء الاصطناعي استجابة فارغة."
      };
    }

    const parsed = JSON.parse(jsonText);
    return {
      ok: true,
      status: 200,
      model: MODEL_NAME,
      plan: parsed
    };
  } catch (err) {
    const mapped = mapGeminiError(err);
    return { ok: false, ...mapped };
  }
}

export async function regenerateSceneWithGemini({ story, scene, sceneIndex, characters = [], surroundingScenes = [], style = "auto" }) {
  if (typeof story !== "string" || !story.trim() || !scene || typeof scene !== "object") {
    return { ok: false, status: 400, code: "INVALID_INPUT", message: "بيانات المشهد أو القصة غير صالحة." };
  }

  const ai = createClient();
  if (!ai) {
    return {
      ok: false,
      status: 503,
      code: "GEMINI_KEY_MISSING",
      message: "مفتاح GEMINI_API_KEY غير مضبوط في بيئة الخادم."
    };
  }

  try {
    const prompt = JSON.stringify({
      task: "Regenerate and improve directing/cinematography/acting for this specific scene while maintaining strict continuity with characters and neighboring scenes.",
      sceneIndex,
      style,
      characters,
      surroundingScenes,
      targetScene: scene,
      fullStoryContext: story.slice(0, MAX_STORY_CHARS)
    });

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: buildSystemInstruction(style),
        responseMimeType: "application/json",
        responseSchema: SCENE_SCHEMA
      }
    });

    const jsonText = (response.text ?? "").trim();
    if (!jsonText) {
      return { ok: false, status: 502, code: "EMPTY_AI_RESPONSE", message: "أعاد النموذج استجابة فارغة للمشهد." };
    }

    return {
      ok: true,
      status: 200,
      model: MODEL_NAME,
      scene: JSON.parse(jsonText)
    };
  } catch (err) {
    const mapped = mapGeminiError(err);
    return { ok: false, ...mapped };
  }
}

const TRANSCRIPT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    language: { type: Type.STRING },
    fullTranscript: { type: Type.STRING },
    overallConfidence: { type: Type.NUMBER },
    segments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          startTime: { type: Type.NUMBER },
          endTime: { type: Type.NUMBER },
          text: { type: Type.STRING },
          speakerType: { type: Type.STRING, description: "narrator | character | sfx_cue" },
          speakerName: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
          needsReview: { type: Type.BOOLEAN },
          uncertainWords: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["startTime", "endTime", "text", "speakerType", "confidence", "needsReview"]
      }
    }
  },
  required: ["fullTranscript", "overallConfidence", "segments"]
};

export async function transcribeAndDirectAudioWithGemini({
  audioBase64,
  mimeType = "audio/mpeg",
  fileName = "audio",
  durationSec = 0,
  style = "auto"
}) {
  if (typeof audioBase64 !== "string" || !audioBase64.trim()) {
    return { ok: false, status: 400, code: "INVALID_AUDIO", message: "ملف الصوت غير صالح أو فارغ." };
  }

  const cleanMime = String(mimeType || "").split(";")[0].trim().toLowerCase();
  if (!ALLOWED_AUDIO_MIMES.has(cleanMime)) {
    return {
      ok: false,
      status: 415,
      code: "UNSUPPORTED_AUDIO_TYPE",
      message: `صيغة الصوت (${cleanMime || "غير معروفة"}) غير مدعومة.`
    };
  }

  const approxBytes = Math.floor((audioBase64.length * 3) / 4);
  if (approxBytes > MAX_AUDIO_BYTES) {
    return {
      ok: false,
      status: 413,
      code: "AUDIO_TOO_LARGE",
      message: "حجم الملف الصوتي يتجاوز الحد المسموح (15 ميجابايت)."
    };
  }

  const ai = createClient();
  if (!ai) {
    return {
      ok: false,
      status: 503,
      code: "GEMINI_KEY_MISSING",
      message: "مفتاح GEMINI_API_KEY غير مضبوط في الخادم؛ تعذر التفريغ الصوتي السحابي."
    };
  }

  try {
    // Step 1: Speech-to-Text with exact timestamps and uncertainty markers
    let transcriptData = null;
    try {
      const sttResponse = await ai.models.generateContent({
        model: STT_MODEL_NAME,
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `قم بتفريغ هذا المقطع الصوتي (${fileName}، المدة التقريبية ${Number(durationSec || 0).toFixed(1)} ثانية) بدقة باللغة العربية إلى مقاطع زمنية متسلسلة من 0 حتى نهاية الصوت.
ميّز بين صوت الراوي (narrator)، حوار الشخصيات (character)، والمؤثرات الصوتية الواضحة (sfx_cue).
إذا كانت أي كلمة غير واضحة، اذكرها في uncertainWords واضبط needsReview=true ولا تخمّن كلامًا غير مسموع.`
              },
              {
                inlineData: {
                  mimeType: cleanMime,
                  data: audioBase64
                }
              }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: TRANSCRIPT_SCHEMA
        }
      });
      transcriptData = JSON.parse((sttResponse.text ?? "").trim());
    } catch (sttErr) {
      // Fallback to multimodal MODEL_NAME if dedicated transcribe alias unavailable
      const fallbackStt = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `فرّغ هذا الملف الصوتي باللغة العربية إلى مقاطع زمنية دقيقة (startTime, endTime) مع التمييز بين الراوي (narrator) والشخصيات (character) وتحديد أي مقطع مشكوك فيه بـ needsReview=true.`
              },
              {
                inlineData: {
                  mimeType: cleanMime,
                  data: audioBase64
                }
              }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: TRANSCRIPT_SCHEMA
        }
      });
      transcriptData = JSON.parse((fallbackStt.text ?? "").trim());
    }

    const segments = Array.isArray(transcriptData?.segments) ? transcriptData.segments : [];
    const fullStoryText = segments.map((s) => s.text).filter(Boolean).join("\n") || transcriptData?.fullTranscript || "";

    // Step 2: Direct cinematic scenes strictly timed to transcribed segments
    const directRes = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `أنشئ خطة الإنتاج السينمائي الكاملة بناءً على التفريغ الصوتي التالي مع الالتزام التام بالتسلسل الزمني للمقاطع (لا تغير التوقيت ولا تخترع أحداثًا غير موجودة):\n\n${JSON.stringify({
        durationSec,
        segments,
        fullTranscript: fullStoryText
      })}`,
      config: {
        systemInstruction: buildSystemInstruction(style),
        responseMimeType: "application/json",
        responseSchema: FULL_PLAN_SCHEMA
      }
    });

    const directedPlan = JSON.parse((directRes.text ?? "").trim());

    // Bind exact audio segment timestamps back onto directed scenes
    if (Array.isArray(directedPlan?.scenes) && segments.length > 0) {
      directedPlan.scenes = directedPlan.scenes.map((sc, idx) => {
        const seg = segments[Math.min(idx, segments.length - 1)];
        const st = Number(seg?.startTime ?? sc.startTime ?? 0);
        const en = Number(seg?.endTime ?? st + (sc.duration || 3));
        const lockedDur = Math.max(0.8, Number((en - st).toFixed(2)) || Number(sc.duration) || 3);
        return {
          ...sc,
          duration: lockedDur,
          audioCue: {
            lockedTiming: true,
            startTime: Number(st.toFixed(2)),
            endTime: Number(en.toFixed(2)),
            speakerType: seg?.speakerType || "narrator",
            speakerName: seg?.speakerName || "",
            confidence: Number(seg?.confidence ?? transcriptData?.overallConfidence ?? 0.85),
            needsReview: Boolean(seg?.needsReview),
            uncertainWords: Array.isArray(seg?.uncertainWords) ? seg.uncertainWords : []
          }
        };
      });
    }

    return {
      ok: true,
      status: 200,
      model: `${STT_MODEL_NAME} + ${MODEL_NAME}`,
      transcript: transcriptData,
      plan: directedPlan
    };
  } catch (err) {
    const mapped = mapGeminiError(err);
    return { ok: false, ...mapped };
  }
}
