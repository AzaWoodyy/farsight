"use client";

import { useContext } from "react";
import type { Answer } from "@/lib/agent/types";
import { AnswerView } from "./answer-view";
import { AskContext } from "./ask-link";

export function InitialAnswerView({ answer }: { answer: Answer }) {
  const ask = useContext(AskContext);

  return <AnswerView answer={answer} onAsk={(q) => ask?.(q)} />;
}
