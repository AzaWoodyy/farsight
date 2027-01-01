import { answerMetadata, resolveAnswerLink } from "../../answer-metadata";
import { HomePage } from "../../home-page";
import { InitialAnswerView } from "../../initial-answer";

export const instant = false;

export async function generateMetadata({ searchParams }: PageProps<"/en/q">) {
  return answerMetadata("en", await searchParams);
}

export default async function AnswerLink({ searchParams }: PageProps<"/en/q">) {
  const resolved = await resolveAnswerLink("en", await searchParams);

  return (
    <HomePage
      locale="en"
      initial={
        resolved
          ? {
              question: resolved.question,
              answer: resolved.shared.answer,
              steps: resolved.shared.steps,
              view: <InitialAnswerView answer={resolved.shared.answer} />,
            }
          : undefined
      }
    />
  );
}
