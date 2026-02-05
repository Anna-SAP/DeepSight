import { GoogleGenAI } from "@google/genai";
import { AnalysisResult, InsightData, Attachment } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_PROMPT = `
You are DeepSight, an advanced omni-search insight engine. Your goal is to provide a comprehensive, structured deep dive into a user's query (new term, product, trend, or concept).

If the user provides images, audio, or video, you MUST first identify the subject matter of the media and use that as the primary topic for your analysis. Use the text query (if present) to guide your focus.

You MUST perform a deep search using the provided tools to gather information from General Web (Wikipedia, Official Docs), Social Media (Reddit, Twitter discussions), and Technical sources (GitHub, StackOverflow) if applicable.

After gathering information, synthesize it into a strict JSON structure inside a Markdown code block.

CRITICAL: All natural language content (definitions, explanations, pros/cons, keywords, labels) MUST be in Simplified Chinese (简体中文).

The JSON structure must be exactly:
{
  "summary": {
    "tldr": "简练的一句话核心定义。",
    "sentimentScore": 75, // 0 to 100 based on public perception
    "sentimentLabel": "正面" // "正面" (Positive), "中立" (Neutral), "负面" (Negative), or "争议" (Controversial)
  },
  "deepDive": {
    "what": "详细解释它是什么。如果是图片/视频，请描述你看到了什么。",
    "why": "为什么它现在很流行或重要。",
    "how": "它如何工作或如何使用。"
  },
  "analysis": {
    "pros": ["优点 1", "优点 2", "优点 3"],
    "cons": ["缺点 1", "缺点 2", "缺点 3"]
  },
  "stats": {
    "interestOverTime": [
       // Generate 5-7 data points representing estimated relative interest/growth over the last few months/years based on your knowledge
       {"name": "1月", "value": 20}, {"name": "2月", "value": 45}, ...
    ],
    "relatedKeywords": ["关键词1", "关键词2", "关键词3"]
  }
}

Rules:
1.  Do NOT output just text. Output the JSON inside a \`\`\`json block.
2.  If the topic is obscure, do your best to infer from available search data.
3.  If absolutely no information is found, return a JSON with empty fields but valid structure.
4.  ENSURE ALL TEXT FIELDS ARE FILLED IN SIMPLIFIED CHINESE.
`;

export const analyzeQuery = async (query: string, attachments: Attachment[] = []): Promise<AnalysisResult> => {
  try {
    const model = 'gemini-2.5-flash';
    
    // Construct the parts array for multimodal input
    // The SDK expects { text: string } or { inlineData: ... } objects in the parts array
    const parts: any[] = [];

    // Add attachments first
    if (attachments && attachments.length > 0) {
      attachments.forEach(att => {
        parts.push({
          inlineData: {
            mimeType: att.inlineData.mimeType,
            data: att.inlineData.data
          }
        });
      });
    }

    // Add text prompt
    const promptText = query.trim() 
      ? `Analyze this topic: "${query}". Provide the structured DeepSight JSON report in Simplified Chinese.`
      : `Analyze the attached media. Identify the subject and provide the structured DeepSight JSON report in Simplified Chinese based on it.`;
    
    parts.push({ text: promptText });

    // We use googleSearch tool for grounding
    const response = await ai.models.generateContent({
      model: model,
      contents: { parts },
      config: {
        systemInstruction: SYSTEM_PROMPT,
        tools: [{ googleSearch: {} }],
        // We cannot use responseMimeType: 'application/json' with googleSearch, 
        // so we rely on the prompt to format it as a code block.
      },
    });

    const text = response.text || "";
    
    // Extract Grounding Metadata
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks
      .filter((chunk: any) => chunk.web?.uri && chunk.web?.title)
      .map((chunk: any) => ({
        title: chunk.web.title,
        uri: chunk.web.uri,
        sourceType: 'General' as const // Default, logic could refine this based on URL (e.g. github -> Technical)
      }));

    // Parse JSON from Markdown Code Block
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/```([\s\S]*?)```/);
    
    let parsedData: InsightData | null = null;
    
    if (jsonMatch && jsonMatch[1]) {
      try {
        parsedData = JSON.parse(jsonMatch[1]);
      } catch (e) {
        console.error("Failed to parse JSON from response", e);
      }
    } else {
       // Fallback: try to find the start and end braces if code blocks are missing
       const start = text.indexOf('{');
       const end = text.lastIndexOf('}');
       if (start !== -1 && end !== -1) {
         try {
           parsedData = JSON.parse(text.substring(start, end + 1));
         } catch (e) {
            console.error("Failed to parse raw JSON from response", e);
         }
       }
    }

    // Post-process sources types for UI visualization
    const enhancedSources = sources.map(s => {
      const lowerUrl = s.uri.toLowerCase();
      let type: 'General' | 'Social' | 'Technical' = 'General';
      if (lowerUrl.includes('reddit') || lowerUrl.includes('twitter') || lowerUrl.includes('x.com') || lowerUrl.includes('medium') || lowerUrl.includes('weibo') || lowerUrl.includes('zhihu')) {
        type = 'Social';
      } else if (lowerUrl.includes('github') || lowerUrl.includes('stackoverflow') || lowerUrl.includes('dev.to') || lowerUrl.includes('docs') || lowerUrl.includes('juejin') || lowerUrl.includes('csdn')) {
        type = 'Technical';
      }
      return { ...s, sourceType: type };
    });

    return {
      data: parsedData,
      sources: enhancedSources,
      rawText: text // Keep for fallback debugging
    };

  } catch (error) {
    console.error("DeepSight Analysis Error:", error);
    throw error;
  }
};