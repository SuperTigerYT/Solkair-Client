import { useState } from "react";
import { formatError } from "../i18n";
import { getModrinthMessages } from "./modrinthMessages";

export function ModrinthAttribution({ project, type, locale }: {
  project: ModrinthProject;
  type: ModrinthContentType;
  locale: LauncherLocale;
}): JSX.Element {
  const [error, setError] = useState<string | null>(null);
  const t = getModrinthMessages(locale);
  return <div className="mt-2 text-[10px] text-slate-400">
    <p>{t.author}: {project.author ?? t.unavailable} · {t.license}: {project.license ?? t.unavailable}</p>
    <button type="button" className="text-emerald-300 underline" onClick={() => {
      setError(null);
      void window.solkair.openModrinthProject(project.projectId, type).catch((cause: unknown) => {
        setError(formatError(t.openFailed, cause));
      });
    }}>{t.projectLink}</button>
    {error && <p role="alert" className="text-amber-300">{error}</p>}
  </div>;
}
