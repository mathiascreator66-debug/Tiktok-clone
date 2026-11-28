"use client";

import Link from "next/link";
import { useEffect } from "react";
import {
  X,
  Settings,
  Wallet,
  Sparkles,
  Info,
  HelpCircle,
  BarChart3,
  UserX,
  Flame,
  FileText,
  Activity,
  History,
  QrCode,
  Database,
  Download,
  Clapperboard,
  Rocket,
  ChevronRight,
} from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function SettingsDrawer({ open, onClose }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80]">
      <button
        type="button"
        className="absolute inset-0 bg-black/50 dark:bg-black/60"
        aria-label="Fermer"
        onClick={onClose}
      />
      <aside className="absolute top-0 right-0 h-full w-[85%] max-w-sm bg-white text-zinc-900 border-l border-zinc-200 shadow-2xl flex flex-col animate-in slide-in-from-right dark:bg-[#121212] dark:text-white dark:border-white/10">
        <div className="flex items-center justify-between px-4 h-14 border-b border-zinc-200 dark:border-white/10">
          <h2 className="font-bold text-base text-zinc-900 dark:text-white">Menu</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-white/10 text-zinc-700 dark:text-white"
            aria-label="Fermer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 py-3">
          <Section title="Outils personnels">
            <LinkItem
              href="/activite"
              onClick={onClose}
              icon={<Activity size={20} />}
              label="Centre des activités"
            />
            <LinkItem
              href="/historique"
              onClick={onClose}
              icon={<History size={20} />}
              label="Historique de visionnage"
            />
            <LinkItem
              href="/parametres/qr"
              onClick={onClose}
              icon={<QrCode size={20} />}
              label="Ton code QR"
            />
            <LinkItem
              href="/api/me/export"
              onClick={onClose}
              icon={<Database size={20} />}
              label="Télécharger tes données"
            />
          </Section>


          <Section title="Monétisation">
            <LinkItem
              href="/solde"
              onClick={onClose}
              icon={<Wallet size={20} />}
              label="Solde"
            />
            <LinkItem
              href="/pro"
              onClick={onClose}
              icon={<Sparkles size={20} />}
              label="AfriVoix Pro"
            />
            <LinkItem
              href="/pro#promouvoir"
              onClick={onClose}
              icon={<Rocket size={20} />}
              label="Promouvoir"
            />
          </Section>
          <Section title="Création">
            <LinkItem
              href="/studio"
              onClick={onClose}
              icon={<BarChart3 size={20} />}
              label="Statistiques"
            />
            <LinkItem
              href="/studio"
              onClick={onClose}
              icon={<Clapperboard size={20} />}
              label="AfriVoix Studio"
            />
            <LinkItem
              href="/telecharger?tab=story"
              onClick={onClose}
              icon={<Download size={20} />}
              label="Ajouter une story"
            />
          </Section>

          <Section title="AfriVoix">
            <LinkItem href="/a-propos" onClick={onClose} icon={<Info size={20} />} label="À propos" />
            <LinkItem href="/aide" onClick={onClose} icon={<HelpCircle size={20} />} label="Centre d'aide" />
            <LinkItem href="/parametres/bloques" onClick={onClose} icon={<UserX size={20} />} label="Comptes bloqués" />
            <LinkItem href="/afripulse" onClick={onClose} icon={<Flame size={20} />} label="AfriPulse" />
            <LinkItem href="/voix-du-jour" onClick={onClose} icon={<Sparkles size={20} />} label="Voix du jour" />
            <LinkItem href="/fil" onClick={onClose} icon={<FileText size={20} />} label="Publications" />
            <LinkItem href="/cgu" onClick={onClose} icon={<Info size={20} />} label="CGU" />
          </Section>

          <div className="mt-2 border-t border-zinc-200 dark:border-white/10 pt-2">
            <Link
              href="/parametres"
              onClick={onClose}
              className="flex items-center gap-3 px-3 py-3.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5"
            >
              <Settings size={20} className="text-zinc-600 dark:text-white/80" />
              <span className="flex-1 font-semibold text-[15px] text-zinc-900 dark:text-white">
                Paramètres et confidentialité
              </span>
              <ChevronRight size={18} className="text-zinc-400 dark:text-white/30" />
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-3">
      <p className="px-3 py-1.5 text-[11px] uppercase tracking-wide text-zinc-500 dark:text-white/40 font-medium">
        {title}
      </p>
      <div>{children}</div>
    </div>
  );
}

function LinkItem({
  href,
  icon,
  label,
  onClick,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex items-center gap-3 px-3 py-3.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5"
    >
      <span className="text-zinc-700 dark:text-white/80">{icon}</span>
      <span className="flex-1 font-medium text-[15px] text-zinc-900 dark:text-white">{label}</span>
      <ChevronRight size={18} className="text-zinc-400 dark:text-white/30" />
    </Link>
  );
}
