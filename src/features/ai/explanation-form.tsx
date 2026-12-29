"use client";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { ExplanationState } from "@/domain/ai-explanation";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Card } from "@/components/ui/card";
import { ConfirmCheckbox, Field, Textarea } from "@/components/ui/field";
import { TextLink } from "@/components/ui/text-link";

const noUpdates = () => () => {};

type State = ExplanationState<
  { time_zone: string },
  { paragraphs: string[]; sources: string[] }
>;
const copy = {
  goals: {
    legend: "Deine Zielseite einordnen lassen",
    label: "Deine Frage zu diesen Zielen (optional)",
    placeholder: "Welche meiner angezeigten Ziele brauchen Aufmerksamkeit?",
    unavailable: "Zieldaten",
    reload: "Zielseite neu laden",
    disclosure:
      "An OpenAI werden nur die oben angezeigten Kürzel A bis F, Zielarten, Beträge, Zieldaten, Prognosen, Terminstatus und Meilensteinanzahlen sowie Datenstand, Zeitzone, Währung, Seiten- und Gesamtanzahl und deine Frage gesendet. Zielnamen und interne Kennungen bleiben in LifeOS, sofern du sie nicht selbst in deine Frage schreibst.",
    help: "Andere Zielseiten, Finanzen, Aufgaben und Termine werden nicht zusätzlich abgerufen.",
    scope:
      "Diese Einordnung bezieht sich nur auf die angezeigte Zielseite. Sie prüft weder gemeinsame Finanzierbarkeit noch verfügbare Zeit.",
  },
  plan: {
    legend: "Deine Woche einordnen lassen",
    label: "Deine Frage zu Aufgaben und Terminen (optional)",
    placeholder: "Was sollte ich diese Woche erledigen?",
    unavailable: "Aufgaben und Termine",
    reload: "Aufgaben und Termine neu laden",
    disclosure:
      "An OpenAI werden nur die oben angezeigten Titel, Prioritäten, Fälligkeiten, Terminzeiten, Überfällig-/Läuft-Status, Gesamtanzahlen, Zeitraum und Profilzeitzone sowie deine Frage gesendet. Die Titel können persönliche Informationen enthalten. Interne Kennungen, Finanzen und Ziele werden nicht mitgesendet.",
    help: "Andere Wochen und Datenbereiche werden nicht zusätzlich abgerufen.",
    scope:
      "Die Einordnung betrifft ausschließlich die angezeigten Aufgaben und Termine. Sie ist kein vollständiger Wochenplan.",
  },
  month: {
    legend: "Deinen Monat erklären lassen",
    label: "Deine Frage zum Monat (optional)",
    placeholder: "Wie läuft mein Monat?",
    unavailable: "Monatsdaten",
    reload: "Monatsdaten neu laden",
    disclosure:
      "An OpenAI werden nur die oben angezeigten Monatssummen, Buchungsanzahlen, Budget- und Fehlangaben, Monat, Zeitzone sowie deine Frage gesendet. Namen einzelner Buchungen, Kontodaten, Ziele und Termine bleiben außerhalb dieser Anfrage.",
    help: "Andere Monate und Datenbereiche werden nicht zusätzlich abgerufen.",
    scope: "Diese Erklärung bezieht sich nur auf den ausgewählten Finanzmonat.",
  },
  goal: {
    legend: "Deine Sparprognose erklären lassen",
    label: "Deine Frage zum Sparziel (optional)",
    placeholder: "Wann erreiche ich mein Sparziel?",
    unavailable: "Prognosedaten",
    reload: "Prognosedaten neu laden",
    disclosure:
      "An OpenAI werden nur die oben angezeigten Beträge, berechneten Termine, Beitragsanzahl, Prognose- und Terminstatus, Datenstand und Zeitzone sowie deine Frage gesendet. Zielname, Einzahlungsnotizen, andere Ziele, Monatsbudget und Kontodaten bleiben außerhalb dieser Anfrage.",
    help: "Andere Ziele und Datenbereiche werden nicht zusätzlich abgerufen.",
    scope:
      "Diese Erklärung bezieht sich nur auf die ausgewählte Sparprognose. Ob dein Monatsbudget dafür ausreicht, wird hier nicht geprüft.",
  },
};
export function ExplanationForm<S extends State>({
  configured,
  fingerprint,
  hiddenFields,
  subject,
  sources,
  reloadHref,
  initialState,
  submit,
  children,
}: {
  configured: boolean;
  fingerprint: string;
  hiddenFields: Record<string, string>;
  subject: keyof typeof copy;
  sources: Record<string, { href: string; label: string }>;
  reloadHref: string;
  initialState: Awaited<S>;
  submit: (previous: S, form: FormData) => Promise<S>;
  children: ReactNode;
}) {
  const [question, setQuestion] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, action, pending] = useActionState(
    (previous: Awaited<S>, form: FormData) => {
      // Consent counts for one request only.
      setConsent(false);
      return submit(previous, form);
    },
    initialState,
  );
  const text = copy[subject];
  // Consent covers the final question, so it waits until changes are noticed.
  const interactive = useSyncExternalStore(
    noUpdates,
    () => true,
    () => false,
  );
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.status !== "idle") {
      result.current?.focus();
    }
  }, [state]);
  return (
    <div className="space-y-6">
      {!configured && (
        <Callout role="status" tone="info">
          Die KI-Verbindung ist noch nicht eingerichtet. Du kannst deine{" "}
          {text.unavailable} prüfen; das Senden an OpenAI ist noch nicht
          verfügbar.
        </Callout>
      )}
      {children}
      <form action={action} autoComplete="off" className="space-y-4">
        {Object.entries(hiddenFields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <input type="hidden" name="fingerprint" value={fingerprint} />
        <fieldset
          disabled={pending || !configured}
          className="min-w-0 space-y-4"
        >
          <legend className="mb-3 text-lg font-semibold">{text.legend}</legend>
          <p id="ai-data-info" className="text-sm text-muted-foreground">
            {text.disclosure}
          </p>
          <Field
            id="ai-question"
            helpId="ai-question-help"
            label={text.label}
            help={
              <>
                Höchstens 600 Zeichen. Gib hier keine Zugangsdaten ein.{" "}
                {text.help}
              </>
            }
          >
            {(control) => (
              <Textarea
                {...control}
                name="question"
                value={question}
                onChange={(event) => {
                  setQuestion(event.target.value);
                  setConsent(false);
                }}
                rows={3}
                maxLength={600}
                placeholder={text.placeholder}
              />
            )}
          </Field>
          <ConfirmCheckbox
            name="consent"
            value="yes"
            checked={consent}
            disabled={!interactive}
            onChange={(event) => setConsent(event.target.checked)}
            aria-describedby="ai-data-info"
          >
            Ich möchte die angezeigten Daten und meine Frage zur Erklärung an
            OpenAI senden.
          </ConfirmCheckbox>
          <p className="text-xs leading-relaxed text-muted-foreground">
            LifeOS speichert keinen Chatverlauf. OpenAI kann Inhalte für
            Missbrauchsschutz verarbeiten und aufbewahren.{" "}
            <TextLink
              href="https://developers.openai.com/api/docs/guides/your-data"
              target="_blank"
              rel="noreferrer"
              reload
            >
              Datennutzung bei OpenAI
            </TextLink>
          </p>
          <Button
            size="lg"
            disabled={!consent || pending}
            className="w-full sm:w-auto"
          >
            {pending ? "Erklärung wird erstellt …" : "Mit OpenAI erklären"}
          </Button>
        </fieldset>
        {pending && (
          <Callout role="status">
            Deine freigegebenen {text.unavailable} werden geprüft und erklärt …
          </Callout>
        )}
      </form>
      <div ref={result} tabIndex={-1} aria-live="polite">
        {!pending && state.status === "error" && (
          <Callout role="alert" tone="destructive">
            <p>{state.message}</p>
            <TextLink href={reloadHref} reload>
              {text.reload}
            </TextLink>
          </Callout>
        )}
        {!pending && state.status === "success" && (
          <section aria-label="KI-Erklärung">
            <Card>
              <h2 className="text-lg font-semibold">KI-Einordnung</h2>
              <p className="text-xs text-muted-foreground">
                Datenstand:{" "}
                {new Intl.DateTimeFormat("de-DE", {
                  dateStyle: "short",
                  timeStyle: "short",
                  timeZone: state.facts.time_zone,
                }).format(new Date(state.observedAt))}{" "}
                · {state.facts.time_zone}
              </p>
              {state.answer.paragraphs.map((text, index) => (
                <p key={index} className="text-sm leading-relaxed break-words">
                  {text}
                </p>
              ))}
              <p className="text-xs text-muted-foreground">
                KI-Texte können sich irren. Prüfe die Einordnung anhand deiner
                oben angezeigten Originalwerte. {text.scope}
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                {state.answer.sources
                  .filter((key) => sources[key])
                  .map((key) => (
                    <TextLink key={key} href={sources[key]!.href}>
                      Quelle: {sources[key]!.label}
                    </TextLink>
                  ))}
              </div>
            </Card>
          </section>
        )}
        {!pending && configured && state.status === "idle" && (
          <p className="text-sm text-muted-foreground">
            Noch keine KI-Erklärung. Prüfe zuerst die Daten und entscheide dann,
            ob du sie senden möchtest.
          </p>
        )}
      </div>
    </div>
  );
}
