/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { useEffect, useState } from "react";
import { AnimatedReferenceBall } from "./RealisticBall";

/* Accueil du chat vide (0.14.12) : le centre du chat étiré ne reste
   plus un gros trou noir. Affiché uniquement quand la conversation
   ne contient aucun message et que la configuration séparée est
   terminée ; disparaît dès le premier message. Position mesurée
   sur la colonne chat réelle, jusqu'à la limite de l'ordinateur,
   sans jamais le toucher. */
const SUGGESTIONS = [
  "Ouvre le navigateur et cherche…",
  "Crée un fichier dans l’espace de travail",
  "Explique-moi ce que tu peux faire sur cet ordinateur",
  "Résume ce document"
];

interface Rect { left: number; top: number; width: number; height: number }

export function ChatWelcome() {
  const [rect, setRect] = useState<Rect | null>(null);

  useEffect(() => {
    const measure = () => {
      const grid = document.querySelector(".sand-main-grid");
      const main = grid?.children[1] as HTMLElement | undefined;
      const configuring = document.querySelector('[data-first-launch-screen="separate"]');
      const composer = main?.querySelector('[contenteditable="true"], textarea');
      const hasMessage = main?.querySelector("[data-entry-id]");
      if (!main || configuring || !composer || hasMessage) {
        setRect(null);
        return;
      }
      const r = main.getBoundingClientRect();
      if (r.width < 420) {
        setRect(null);
        return;
      }
      setRect({ left: r.left, top: r.top, width: r.width, height: r.height });
    };
    measure();
    const timer = window.setInterval(measure, 600);
    window.addEventListener("resize", measure);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("resize", measure);
    };
  }, []);

  if (!rect) return null;

  const fillComposer = (text: string) => {
    const grid = document.querySelector(".sand-main-grid");
    const editor = grid?.children[1]?.querySelector<HTMLElement>('[contenteditable="true"], textarea');
    if (!editor) return;
    editor.focus();
    document.execCommand("insertText", false, text);
  };

  return (
    <div
      aria-label="Accueil de la discussion"
      data-chat-welcome="empty"
      style={{
        position: "fixed", left: rect.left, top: rect.top,
        width: rect.width, height: rect.height, zIndex: 40,
        display: "grid", placeItems: "center", pointerEvents: "none",
        padding: "72px 48px 180px", boxSizing: "border-box",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
      }}
    >
      <div style={{ display: "grid", gap: 18, justifyItems: "center", textAlign: "center", maxWidth: 560 }}>
        <AnimatedReferenceBall size={72} surface="accueil-chat" />
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 650, color: "#fcfcfc" }}>
          Que puis-je faire pour vous ?
        </h1>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "rgba(252,252,252,.62)" }}>
          Discussion et ordinateur partagés, entièrement en local.
          Décrivez la tâche, ou partez d’une suggestion.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", pointerEvents: "auto" }}>
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => fillComposer(suggestion)}
              style={{
                minHeight: 40, padding: "0 16px", borderRadius: 999,
                border: "1px solid rgba(252,252,252,.16)",
                background: "rgba(252,252,252,.06)", color: "#fcfcfc",
                fontSize: 13, fontWeight: 550, cursor: "pointer"
              }}
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
