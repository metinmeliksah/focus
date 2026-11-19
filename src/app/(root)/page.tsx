import { PomodoroApp } from "@/components/pomodoro-app";
import { dictionaries } from "@/i18n/dictionaries";
import { LanguageRedirect } from "@/components/language-redirect";

export default function Home() {
  return (
    <>
      <LanguageRedirect />
      <PomodoroApp dict={dictionaries.en} locale="en" />
    </>
  );
}
