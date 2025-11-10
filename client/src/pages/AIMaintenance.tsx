import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, CheckCircle, Clock, XCircle, AlertTriangle, Eye, EyeOff, CheckSquare, X } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

type ErrorEvent = {
  id: string;
  errorType: string;
  severity: string;
  message: string;
  stackTrace: string | null;
  context: any;
  status: string;
  isCritical: boolean;
  createdAt: string;
  analyses?: AiAnalysis[];
};

type AiAnalysis = {
  id: string;
  errorEventId: string;
  analysisType: string;
  rootCause: string | null;
  suggestedFix: string;
  confidence: number | null;
  appliedAt: string | null;
  status: string;
  failureReason: string | null;
  createdAt: string;
};

export default function AIMaintenance() {
  const { toast } = useToast();
  const [selectedError, setSelectedError] = useState<ErrorEvent | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectDialog, setShowRejectDialog] = useState<string | null>(null);

  const { data: errors, isLoading } = useQuery<ErrorEvent[]>({
    queryKey: ["/api/ai/errors"],
  });

  const ignoreErrorMutation = useMutation({
    mutationFn: async (errorId: string) => {
      return apiRequest("POST", `/api/ai/errors/${errorId}/ignore`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai/errors"] });
      toast({ title: "Error marked as ignored" });
    },
  });

  const applyFixMutation = useMutation({
    mutationFn: async (analysisId: string) => {
      return apiRequest("POST", `/api/ai/analyses/${analysisId}/apply`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai/errors"] });
      toast({ title: "Fix applied successfully", description: "The suggested fix has been marked as applied." });
    },
  });

  const rejectFixMutation = useMutation({
    mutationFn: async ({ analysisId, reason }: { analysisId: string; reason: string }) => {
      return apiRequest("POST", `/api/ai/analyses/${analysisId}/reject`, { reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai/errors"] });
      toast({ title: "Fix rejected" });
      setShowRejectDialog(null);
      setRejectReason("");
    },
  });

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "critical":
        return <AlertCircle className="h-4 w-4" />;
      case "warning":
        return <AlertTriangle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "destructive";
      case "warning":
        return "default";
      default:
        return "secondary";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "fixed":
        return <CheckCircle className="h-4 w-4" />;
      case "ignored":
        return <EyeOff className="h-4 w-4" />;
      case "analyzed":
        return <Eye className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getAnalysisStatusColor = (status: string) => {
    switch (status) {
      case "applied":
        return "default";
      case "rejected":
        return "destructive";
      case "failed":
        return "destructive";
      default:
        return "secondary";
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const pendingErrors = errors?.filter(e => e.status === "pending") || [];
  const analyzedErrors = errors?.filter(e => e.status === "analyzed") || [];
  const resolvedErrors = errors?.filter(e => ["fixed", "ignored"].includes(e.status)) || [];

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold" data-testid="heading-ai-maintenance">
          AI Maintenance Dashboard
        </h1>
        <p className="text-muted-foreground mt-1">
          Automated error detection and intelligent fix suggestions
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Analysis</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="count-pending-errors">{pendingErrors.length}</div>
            <p className="text-xs text-muted-foreground">Awaiting AI analysis</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Needs Review</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="count-analyzed-errors">{analyzedErrors.length}</div>
            <p className="text-xs text-muted-foreground">Requires manual decision</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resolved</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="count-resolved-errors">{resolvedErrors.length}</div>
            <p className="text-xs text-muted-foreground">Fixed or ignored</p>
          </CardContent>
        </Card>
      </div>

      {analyzedErrors.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Needs Review</CardTitle>
            <CardDescription>Critical errors or suggestions requiring your decision</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {analyzedErrors.map((error) => (
              <Card key={error.id} className="hover-elevate" data-testid={`error-card-${error.id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant={getSeverityColor(error.severity) as any}>
                          {getSeverityIcon(error.severity)}
                          <span className="ml-1">{error.severity}</span>
                        </Badge>
                        {error.isCritical && (
                          <Badge variant="destructive">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Critical
                          </Badge>
                        )}
                        <Badge variant="outline">{error.errorType}</Badge>
                      </div>
                      <CardTitle className="text-base">{error.message}</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(error.createdAt), "PPp")}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedError(error)}
                      data-testid={`button-view-details-${error.id}`}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                {error.analyses && error.analyses.length > 0 && (
                  <CardContent className="space-y-4">
                    {error.analyses.map((analysis) => (
                      <div key={analysis.id} className="space-y-3 p-4 bg-muted/50 rounded-lg">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge variant={getAnalysisStatusColor(analysis.status) as any}>
                              {analysis.status}
                            </Badge>
                            <Badge variant="outline">
                              {analysis.analysisType === "auto-fix" ? "Auto-Fix" : "Suggestion"}
                            </Badge>
                            {analysis.confidence && (
                              <Badge variant="secondary">
                                {Math.round(Number(analysis.confidence))}% confident
                              </Badge>
                            )}
                          </div>
                        </div>

                        {analysis.rootCause && (
                          <div>
                            <p className="text-sm font-medium mb-1">Root Cause:</p>
                            <p className="text-sm text-muted-foreground">{analysis.rootCause}</p>
                          </div>
                        )}

                        <div>
                          <p className="text-sm font-medium mb-1">Suggested Fix:</p>
                          <pre className="text-xs bg-background p-3 rounded border overflow-x-auto">
                            {analysis.suggestedFix}
                          </pre>
                        </div>

                        {analysis.status === "pending" && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => applyFixMutation.mutate(analysis.id)}
                              disabled={applyFixMutation.isPending}
                              data-testid={`button-apply-fix-${analysis.id}`}
                            >
                              <CheckSquare className="h-4 w-4 mr-2" />
                              Apply Fix
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setShowRejectDialog(analysis.id)}
                              disabled={rejectFixMutation.isPending}
                              data-testid={`button-reject-fix-${analysis.id}`}
                            >
                              <X className="h-4 w-4 mr-2" />
                              Reject
                            </Button>
                          </div>
                        )}

                        {analysis.status === "applied" && analysis.appliedAt && (
                          <p className="text-sm text-muted-foreground">
                            Applied on {format(new Date(analysis.appliedAt), "PPp")}
                          </p>
                        )}

                        {analysis.status === "rejected" && analysis.failureReason && (
                          <p className="text-sm text-muted-foreground">
                            Rejected: {analysis.failureReason}
                          </p>
                        )}
                      </div>
                    ))}
                  </CardContent>
                )}
              </Card>
            ))}
          </CardContent>
        </Card>
      )}

      {pendingErrors.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pending Analysis</CardTitle>
            <CardDescription>Errors waiting for AI analysis</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {pendingErrors.map((error) => (
              <div key={error.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg" data-testid={`pending-error-${error.id}`}>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={getSeverityColor(error.severity) as any}>
                      {getSeverityIcon(error.severity)}
                      <span className="ml-1">{error.severity}</span>
                    </Badge>
                    <Badge variant="outline">{error.errorType}</Badge>
                  </div>
                  <p className="text-sm font-medium">{error.message}</p>
                  <p className="text-xs text-muted-foreground">{format(new Date(error.createdAt), "PPp")}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => ignoreErrorMutation.mutate(error.id)}
                  disabled={ignoreErrorMutation.isPending}
                  data-testid={`button-ignore-${error.id}`}
                >
                  <EyeOff className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {resolvedErrors.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Resolved Errors</CardTitle>
            <CardDescription>Fixed or ignored errors</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {resolvedErrors.slice(0, 10).map((error) => (
              <div key={error.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg" data-testid={`resolved-error-${error.id}`}>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="secondary">
                      {getStatusIcon(error.status)}
                      <span className="ml-1">{error.status}</span>
                    </Badge>
                    <Badge variant="outline">{error.errorType}</Badge>
                  </div>
                  <p className="text-sm font-medium">{error.message}</p>
                  <p className="text-xs text-muted-foreground">{format(new Date(error.createdAt), "PPp")}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {errors?.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CheckCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium">No errors detected</p>
            <p className="text-sm text-muted-foreground">Your system is running smoothly</p>
          </CardContent>
        </Card>
      )}

      <Dialog open={!!selectedError} onOpenChange={() => setSelectedError(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Error Details</DialogTitle>
            <DialogDescription>Complete error information and context</DialogDescription>
          </DialogHeader>
          {selectedError && (
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium mb-1">Message:</p>
                <p className="text-sm">{selectedError.message}</p>
              </div>

              {selectedError.stackTrace && (
                <div>
                  <p className="text-sm font-medium mb-1">Stack Trace:</p>
                  <pre className="text-xs bg-muted p-3 rounded border overflow-x-auto max-h-60">
                    {selectedError.stackTrace}
                  </pre>
                </div>
              )}

              {selectedError.context && (
                <div>
                  <p className="text-sm font-medium mb-1">Context:</p>
                  <pre className="text-xs bg-muted p-3 rounded border overflow-x-auto max-h-40">
                    {JSON.stringify(selectedError.context, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!showRejectDialog} onOpenChange={() => setShowRejectDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Fix</DialogTitle>
            <DialogDescription>Provide a reason for rejecting this fix (optional)</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Why are you rejecting this fix?"
              rows={4}
              data-testid="input-reject-reason"
            />
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowRejectDialog(null);
                  setRejectReason("");
                }}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  if (showRejectDialog) {
                    rejectFixMutation.mutate({ 
                      analysisId: showRejectDialog, 
                      reason: rejectReason 
                    });
                  }
                }}
                disabled={rejectFixMutation.isPending}
                data-testid="button-confirm-reject"
              >
                Reject Fix
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
