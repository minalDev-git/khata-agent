import type { FormEvent } from "react";
import { Loader2, Send, ShieldCheck, Sparkles } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { AgentPrepareResponse } from "@/types/khata";
import { AgentResponsePanel } from "./AgentResponsePanel";

const SAMPLE_PROMPTS = [
  "Ahmed bhai took 2 bags of flour on udhaar for Rs. 4,500",
  "Bilal ne 2,000 cash diye",
  "Usman ko 1,200 ki cheeni udhaar di",
  "What is Ali's balance?",
];

interface AgentComposerCardProps {
  input: string;
  onInputChange: (value: string) => void;
  isProcessing: boolean;
  response: AgentPrepareResponse | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onAddMissingCustomer: () => void;
}

export function AgentComposerCard({
  input,
  onInputChange,
  isProcessing,
  response,
  onSubmit,
  onAddMissingCustomer,
}: AgentComposerCardProps) {
  return (
    <Card className="border-primary/20 shadow-sm">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="size-4" />
            </div>
            <div>
              <CardTitle>Natural-Language Khata Entry</CardTitle>
              <CardDescription>
                Write naturally in English or Roman Urdu. Proposals require your
                approval before saving.
              </CardDescription>
            </div>
          </div>
          <Badge variant="default" className="gap-1">
            <ShieldCheck className="size-3" />
            Approval-First Workflow
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <form onSubmit={onSubmit} className="space-y-3">
          <Textarea
            value={input}
            onChange={(event) => onInputChange(event.target.value)}
            placeholder="e.g. Ahmed bhai took 2 bags of flour on udhaar for Rs. 4,500..."
            rows={3}
            disabled={isProcessing}
            className="resize-none text-sm"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Try:</span>
              {SAMPLE_PROMPTS.map((sample) => (
                <Button
                  key={sample}
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => onInputChange(sample)}
                  className="rounded-full text-muted-foreground hover:text-foreground"
                >
                  {sample}
                </Button>
              ))}
            </div>

            <Button
              type="submit"
              disabled={isProcessing || !input.trim()}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Send className="size-4" />
                  Send to Agent
                </>
              )}
            </Button>
          </div>
        </form>

        {response && !response.proposalId && (
          <AgentResponsePanel
            response={response}
            onAddMissingCustomer={onAddMissingCustomer}
          />
        )}
      </CardContent>
    </Card>
  );
}
