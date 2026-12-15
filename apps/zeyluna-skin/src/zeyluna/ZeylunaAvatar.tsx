/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { useEffect, useState } from "react";
// Avatar exact haute qualité 0.13.1, source nette 1600x1600,
// fond extérieur transparent, pixels opaques inchangés, source unique
// AVATAR_REFERENCE_IMAGE. Aucun motif lune, ni croissant ni
// étoile, malgré le nom Zeyluna. Les animations connectées
// (repos, écoute, réflexion, travail, approbation, fini, échec)
// déplacent le corps entier ; les yeux suivent le mouvement sans
// que le corps soit modifié.
import { AnimatedReferenceBall } from "./RealisticBall";

// États synchronisés du même bot : idle, listening, thinking,
// searching, working, streaming, approval, finished, failed,
// waking, sleeping. L'état sûr vient de l'application/Gateway,
// jamais d'un accès direct au modèle.

interface Placement {
  visible: boolean;
  left: number;
  top: number;
  size: number;
}

const HIDDEN: Placement = { visible: false, left: 0, top: 0, size: 34 };

export function ZeylunaAvatar() {
  const [placement, setPlacement] = useState<Placement>(HIDDEN);

  useEffect(() => {
    const check = () => {
      const chat = document.querySelector(".sand-chat-stage");
      const anchor = document.querySelector(".sand-chat-header__avatar");
      const blocking = document.querySelector(
        '[role="dialog"]:not(.zc-window):not([data-first-launch-screen]), [role="alertdialog"], [role="menu"], [data-dune-surface="overlay"], .sand-command-palette, .sand-settings-dialog, .sand-plugins-dialog, .sand-plugins, .zc-dialog'
      );
      if (!chat || !anchor || blocking) {
        setPlacement((current) => current.visible ? HIDDEN : current);
        return;
      }
      const rect = anchor.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20 || rect.bottom < 0 || rect.top > window.innerHeight) {
        setPlacement((current) => current.visible ? HIDDEN : current);
        return;
      }
      // Emplacement précis et réservé : exactement la case avatar de
      // l'en-tête du chat. Aucun flottement sur le compositeur, les
      // messages, Plugins, le profil ou les paramètres.
      const size = Math.round(Math.max(rect.width, rect.height));
      const next = {
        visible: true,
        left: Math.round(rect.left + (rect.width - size) / 2),
        top: Math.round(rect.top + (rect.height - size) / 2),
        size
      };
      setPlacement((current) =>
        current.visible && current.left === next.left && current.top === next.top && current.size === next.size
          ? current
          : next
      );
    };
    check();
    const timer = window.setInterval(check, 250);
    window.addEventListener("resize", check);
    window.addEventListener("scroll", check, true);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("resize", check);
      window.removeEventListener("scroll", check, true);
    };
  }, []);

  return (
    <div
      aria-label="Zeyluna AI, boule animée dans l’en-tête de la discussion"
      data-zeyluna-ball="reference-exacte"
      role="img"
      style={{
        position: "fixed",
        left: placement.left,
        top: placement.top,
        width: placement.size,
        height: placement.size,
        zIndex: 40,
        pointerEvents: "none",
        display: placement.visible ? "block" : "none",
      }}
    >
      <AnimatedReferenceBall size={placement.size} surface="en-tete-chat" />
    </div>
  );
}
