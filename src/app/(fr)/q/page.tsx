import { answerMetadata, resolveAnswerLink } from "../../answer-metadata";
import { HomePage } from "../../home-page";
import { InitialAnswerView } from "../../initial-answer";

export const instant = false;

export async function generateMetadata({ searchParams }: PageProps<"/q">) {
  return answerMetadata("fr", await searchParams);
}

export default async function AnswerLink({ searchParams }: PageProps<"/q">) {
  const resolved = await resolveAnswerLink("fr", await searchParams);

  return (
    <HomePage
      locale="fr"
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
