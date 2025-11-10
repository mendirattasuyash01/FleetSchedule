import type { Request, Response, NextFunction } from "express";
import { analyzeError, type ErrorContext } from "@shared/aiClient";
import type { IStorage } from "./storage";
import type { InsertErrorEvent, InsertAiAnalysis } from "@shared/schema";

let storageInstance: IStorage | null = null;

export function setStorageInstance(storage: IStorage): void {
  storageInstance = storage;
}

export async function captureError(
  errorType: "server" | "database" | "frontend" | "websocket",
  severity: "critical" | "warning" | "info",
  message: string,
  stackTrace?: string,
  context?: ErrorContext
): Promise<string | null> {
  if (!storageInstance) {
    console.error("Storage instance not initialized for error monitoring");
    return null;
  }

  try {
    const errorEvent: InsertErrorEvent = {
      errorType,
      severity,
      message,
      stackTrace: stackTrace || null,
      context: context || null,
      status: "pending",
      isCritical: severity === "critical",
    };

    const savedError = await storageInstance.createErrorEvent(errorEvent);
    
    // Process error asynchronously (don't wait for it)
    processError(savedError.id).catch(err => {
      console.error("Error processing error event:", err);
    });

    return savedError.id;
  } catch (err) {
    console.error("Failed to capture error:", err);
    return null;
  }
}

export async function processError(errorEventId: string): Promise<void> {
  if (!storageInstance) {
    console.error("Storage instance not initialized for error processing");
    return;
  }

  try {
    const errorEvent = await storageInstance.getErrorEventById(errorEventId);
    if (!errorEvent) {
      console.error(`Error event ${errorEventId} not found`);
      return;
    }

    // Call AI to analyze the error
    const analysis = await analyzeError(
      errorEvent.message,
      errorEvent.context as ErrorContext
    );

    // Determine analysis type based on criticality and confidence
    const analysisType = 
      !analysis.isCritical && analysis.confidence > 70 
        ? "auto-fix" 
        : "suggestion";

    // Save AI analysis to database
    const aiAnalysis: InsertAiAnalysis = {
      errorEventId: errorEvent.id,
      analysisType,
      rootCause: analysis.rootCause,
      suggestedFix: analysis.suggestedFix,
      confidence: analysis.confidence.toString(),
      status: "pending",
      appliedAt: null,
      failureReason: null,
    };

    const savedAnalysis = await storageInstance.createAiAnalysis(aiAnalysis);

    // Update error event status
    await storageInstance.updateErrorEventStatus(
      errorEvent.id,
      "analyzed"
    );

    // If auto-fix, log the suggestion (in a real system, you'd apply the fix)
    if (analysisType === "auto-fix") {
      console.log(`[AI Auto-Fix Suggestion] ${errorEvent.id}:`);
      console.log(`  Root Cause: ${analysis.rootCause}`);
      console.log(`  Suggested Fix: ${analysis.suggestedFix}`);
      console.log(`  Confidence: ${analysis.confidence}%`);
      
      // In a real implementation, you would apply the fix here
      // For now, we just mark it as a suggestion that requires manual review
      await storageInstance.updateAiAnalysisStatus(
        savedAnalysis.id,
        "pending",
        undefined,
        "Auto-fix not implemented yet - requires manual review"
      );
    } else {
      console.log(`[AI Suggestion] ${errorEvent.id} requires manual review:`);
      console.log(`  Critical: ${analysis.isCritical}`);
      console.log(`  Confidence: ${analysis.confidence}%`);
      console.log(`  Root Cause: ${analysis.rootCause}`);
    }
  } catch (err) {
    console.error(`Error processing error event ${errorEventId}:`, err);
  }
}

export function errorMiddleware(storage: IStorage) {
  // Set the storage instance
  setStorageInstance(storage);

  return async (err: any, req: Request, res: Response, next: NextFunction) => {
    const errorType = "server";
    const severity = err.status >= 500 || !err.status ? "critical" : "warning";
    const message = err.message || "Internal Server Error";
    const stackTrace = err.stack;

    const context: ErrorContext = {
      timestamp: new Date(),
      userId: (req as any).user?.id,
      endpoint: `${req.method} ${req.path}`,
      requestBody: req.body,
    };

    // Capture the error
    await captureError(errorType, severity, message, stackTrace, context);

    // Continue with normal error handling
    next(err);
  };
}

export function setupUnhandledRejectionHandler(storage: IStorage): void {
  setStorageInstance(storage);

  process.on("unhandledRejection", (reason: any) => {
    console.error("Unhandled Rejection:", reason);
    
    const message = reason?.message || String(reason);
    const stackTrace = reason?.stack;

    captureError(
      "server",
      "critical",
      `Unhandled Rejection: ${message}`,
      stackTrace,
      { timestamp: new Date() }
    ).catch(err => {
      console.error("Failed to capture unhandled rejection:", err);
    });
  });

  process.on("uncaughtException", (error: Error) => {
    console.error("Uncaught Exception:", error);
    
    captureError(
      "server",
      "critical",
      `Uncaught Exception: ${error.message}`,
      error.stack,
      { timestamp: new Date() }
    ).catch(err => {
      console.error("Failed to capture uncaught exception:", err);
    });

    // Give some time for the error to be saved before exiting
    setTimeout(() => {
      process.exit(1);
    }, 1000);
  });
}
