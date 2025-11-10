import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export interface ErrorAnalysisResult {
  isCritical: boolean;
  rootCause: string;
  suggestedFix: string;
  confidence: number;
}

export interface ErrorContext {
  timestamp?: Date;
  userId?: string;
  endpoint?: string;
  requestBody?: any;
  [key: string]: any;
}

const SYSTEM_PROMPT = `You are an expert software engineer analyzing errors in a fleet management system. Analyze the error and determine:
1) Is it critical? (will cause data loss, security issues, or app unavailability)
2) Root cause
3) Suggested fix (code changes)

Return JSON with { isCritical: boolean, rootCause: string, suggestedFix: string, confidence: number (0-100) }`;

export async function analyzeError(
  error: Error | string,
  context?: ErrorContext
): Promise<ErrorAnalysisResult> {
  const errorMessage = typeof error === "string" ? error : error.message;
  const errorStack = typeof error === "string" ? "" : error.stack || "";

  const userMessage = `
Error Message: ${errorMessage}

Stack Trace:
${errorStack}

Context:
${JSON.stringify(context || {}, null, 2)}

Please analyze this error and return ONLY a JSON object with the required fields.
`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userMessage },
      ],
      temperature: 0.3,
      response_format: { type: "json_object" },
    });

    const responseContent = completion.choices[0]?.message?.content;
    if (!responseContent) {
      throw new Error("No response from OpenAI");
    }

    const analysis = JSON.parse(responseContent) as ErrorAnalysisResult;

    // Validate the response structure
    if (
      typeof analysis.isCritical !== "boolean" ||
      typeof analysis.rootCause !== "string" ||
      typeof analysis.suggestedFix !== "string" ||
      typeof analysis.confidence !== "number"
    ) {
      throw new Error("Invalid response format from OpenAI");
    }

    // Ensure confidence is between 0 and 100
    analysis.confidence = Math.max(0, Math.min(100, analysis.confidence));

    return analysis;
  } catch (err) {
    console.error("Error analyzing with OpenAI:", err);
    
    // Return a safe default analysis if AI fails
    return {
      isCritical: true, // Err on the side of caution
      rootCause: "Unable to analyze error automatically",
      suggestedFix: "Manual review required. AI analysis failed.",
      confidence: 0,
    };
  }
}
