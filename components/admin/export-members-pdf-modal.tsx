"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  FileText,
  Printer,
  X,
  GraduationCap,
  Users,
  CheckCircle2,
  Calendar,
  Layers,
  Sparkles,
  Info,
} from "lucide-react";
import { Membre, SECTIONS_FORMATION } from "@/lib/types";
import { CJP_LOGO_BASE64 } from "@/lib/cjp-logo-base64";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, formatPhoneNumber } from "@/lib/utils";

interface ExportMembersPdfModalProps {
  members: Membre[];
  trigger?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  className?: string;
}

interface GroupedCategory {
  groupKey: string;
  licence: string;
  programme: string;
  members: Membre[];
}

interface SectionGroup {
  sectionName: string;
  totalMembers: number;
  classes: GroupedCategory[];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function ExportMembersPdfModal({
  members,
  trigger,
  size = "md",
  className,
}: ExportMembersPdfModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [selectedSection, setSelectedSection] = useState<string>("ALL");
  const [selectedType, setSelectedType] = useState<string>("ALL");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Filtrage des membres selon la section et le type
  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const matchSection =
        selectedSection === "ALL" || m.section === selectedSection;
      const matchType =
        selectedType === "ALL" || m.type_inscription === selectedType;
      return matchSection && matchType;
    });
  }, [members, selectedSection, selectedType]);

  // Regroupement hiérarchique Option A : Section de Formation -> Licence & Programme
  const sectionGroups: SectionGroup[] = useMemo(() => {
    const licenceOrder: Record<string, number> = {
      L1: 1,
      "Licence 1": 1,
      L2: 2,
      "Licence 2": 2,
      L3: 3,
      "Licence 3": 3,
      L4: 4,
      "Licence 4": 4,
      "Master 1": 5,
      "Master 2": 6,
    };

    const sectionsMap = new Map<string, Membre[]>();
    filteredMembers.forEach((m) => {
      const sec = m.section?.trim() || "Dev Mobile & Site Web";
      const existing = sectionsMap.get(sec);
      if (existing) {
        existing.push(m);
      } else {
        sectionsMap.set(sec, [m]);
      }
    });

    const result: SectionGroup[] = Array.from(sectionsMap.entries()).map(
      ([sectionName, secMembers]) => {
        const classMap = new Map<
          string,
          { licence: string; programme: string; list: Membre[] }
        >();

        secMembers.forEach((m) => {
          const lic = m.licence?.trim() || "Non spécifié";
          const prog = m.programme?.trim() || "Non spécifié";
          const key = `${lic} - ${prog}`;
          const existing = classMap.get(key);
          if (existing) {
            existing.list.push(m);
          } else {
            classMap.set(key, { licence: lic, programme: prog, list: [m] });
          }
        });

        const classes: GroupedCategory[] = Array.from(classMap.entries()).map(
          ([groupKey, data]) => ({
            groupKey,
            licence: data.licence,
            programme: data.programme,
            members: [...data.list].sort((a, b) =>
              `${a.last_name} ${a.first_name}`.localeCompare(`${b.last_name} ${b.first_name}`)
            ),
          })
        );

        classes.sort((a, b) => {
          const rankA = licenceOrder[a.licence] || 99;
          const rankB = licenceOrder[b.licence] || 99;
          if (rankA !== rankB) return rankA - rankB;
          return a.programme.localeCompare(b.programme);
        });

        return {
          sectionName,
          totalMembers: secMembers.length,
          classes,
        };
      }
    );

    // Respecter l'ordre officiel des sections CJP
    result.sort((a, b) => {
      const idxA = SECTIONS_FORMATION.indexOf(a.sectionName as any);
      const idxB = SECTIONS_FORMATION.indexOf(b.sectionName as any);
      const orderA = idxA === -1 ? 99 : idxA;
      const orderB = idxB === -1 ? 99 : idxB;
      if (orderA !== orderB) return orderA - orderB;
      return a.sectionName.localeCompare(b.sectionName);
    });

    return result;
  }, [filteredMembers]);

  const totalClassGroups = useMemo(
    () => sectionGroups.reduce((acc, s) => acc + s.classes.length, 0),
    [sectionGroups]
  );

  const totalInscrits = useMemo(
    () => filteredMembers.filter((m) => m.type_inscription === "inscrit").length,
    [filteredMembers]
  );
  const totalReinscrits = useMemo(
    () => filteredMembers.filter((m) => m.type_inscription === "reinscrit").length,
    [filteredMembers]
  );

  const currentDateFormatted = useMemo(() => {
    return new Date().toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }, []);

  const currentYear = new Date().getFullYear();

  const sectionLabel =
    selectedSection === "ALL"
      ? "Toutes les Sections de Formation"
      : `Section : ${selectedSection}`;

  // Fonction d'impression / Enregistrement PDF via un iframe isolé
  const handlePrint = () => {
    const printFrame = document.createElement("iframe");
    printFrame.style.position = "fixed";
    printFrame.style.right = "0";
    printFrame.style.bottom = "0";
    printFrame.style.width = "0";
    printFrame.style.height = "0";
    printFrame.style.border = "none";
    document.body.appendChild(printFrame);

    const doc = printFrame.contentWindow?.document;
    if (!doc) return;

    // Construction du HTML complet pour l'impression A4
    // Utilisation de @page { margin: 0 !important; } pour supprimer localhost/URL et date par défaut du navigateur
    const htmlContent = `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="utf-8">
        <title>&nbsp;</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 0 !important;
          }
          @media print {
            html, body {
              margin: 0 !important;
              padding: 0 !important;
              background: #FFFFFF !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
          }
          * {
            box-sizing: border-box;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            color: #0F172A;
            background: #FFFFFF;
            margin: 0;
            padding: 0;
            font-size: 10.5px;
            line-height: 1.45;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .print-sheet {
            padding: 12mm 14mm 14mm 14mm;
            width: 100%;
            box-sizing: border-box;
          }

          /* EN-TÊTE OFFICIEL CJP */
          .official-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding-bottom: 12px;
            border-bottom: 3px solid #FEAC03;
            margin-bottom: 14px;
            position: relative;
          }
          .official-header::after {
            content: "";
            position: absolute;
            left: 0;
            bottom: -5px;
            right: 0;
            height: 1px;
            background-color: #E2E8F0;
          }
          .brand-left {
            display: flex;
            align-items: center;
            gap: 12px;
          }
          .logo-wrapper {
            width: 64px;
            height: 64px;
            border-radius: 50%;
            background: #FFFFFF;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 2px solid #FEAC03;
            padding: 2px;
            box-shadow: 0 2px 6px rgba(254, 172, 3, 0.15);
            flex-shrink: 0;
          }
          .logo-img {
            width: 100%;
            height: 100%;
            object-fit: contain;
            border-radius: 50%;
          }
          .brand-text-col {
            display: flex;
            flex-direction: column;
          }
          .club-name {
            font-size: 16px;
            font-weight: 800;
            color: #0F172A;
            letter-spacing: -0.2px;
            margin: 0;
            text-transform: uppercase;
            line-height: 1.2;
          }
          .club-motto {
            font-size: 9px;
            color: #64748B;
            font-weight: 500;
            margin-top: 2px;
          }
          .doc-nature {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            margin-top: 4px;
            font-size: 10px;
            font-weight: 700;
            color: #FEAC03;
            letter-spacing: 0.6px;
            text-transform: uppercase;
          }

          .header-meta {
            text-align: right;
            display: flex;
            flex-direction: column;
            align-items: flex-end;
          }
          .ref-pill {
            font-size: 8.5px;
            font-weight: 600;
            color: #64748B;
            background: #F1F5F9;
            border: 1px solid #E2E8F0;
            padding: 2px 7px;
            border-radius: 4px;
            margin-bottom: 5px;
          }
          .section-badge {
            display: inline-block;
            background-color: #FFFBEB;
            color: #B45309;
            border: 1.5px solid #FEAC03;
            padding: 4px 10px;
            border-radius: 6px;
            font-weight: 700;
            font-size: 10.5px;
            text-transform: uppercase;
            letter-spacing: 0.2px;
          }
          .doc-date {
            font-size: 9px;
            color: #64748B;
            margin-top: 5px;
            font-weight: 500;
          }

          /* BANDEAU KPI STATISTIQUES */
          .kpi-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
            margin-bottom: 16px;
          }
          .kpi-card {
            background-color: #F8FAFC;
            border: 1px solid #E2E8F0;
            border-radius: 6px;
            padding: 7px 9px;
            text-align: center;
          }
          .kpi-label {
            font-size: 8px;
            font-weight: 700;
            color: #64748B;
            text-transform: uppercase;
            letter-spacing: 0.3px;
          }
          .kpi-value {
            font-size: 13px;
            font-weight: 800;
            color: #0F172A;
            margin: 2px 0 1px 0;
          }
          .kpi-card.kpi-highlight .kpi-value {
            color: #B45309;
          }
          .kpi-sub {
            font-size: 7.5px;
            color: #94A3B8;
            font-weight: 500;
          }

          /* EN-TÊTE DE CHAPITRE PAR SECTION (OPTION A) */
          .section-chapter {
            margin-top: 18px;
            margin-bottom: 10px;
            padding: 7px 12px;
            background: linear-gradient(90deg, #FFFBEB 0%, #FFFFFF 100%);
            border-left: 4px solid #FEAC03;
            border-top: 1px solid #FDE68A;
            border-right: 1px solid #E2E8F0;
            border-bottom: 1px solid #E2E8F0;
            border-radius: 0 6px 6px 0;
            display: flex;
            justify-content: space-between;
            align-items: center;
            page-break-after: avoid;
            break-after: avoid;
          }
          .section-chapter:first-of-type {
            margin-top: 4px;
          }
          .section-chapter-title {
            font-size: 12px;
            font-weight: 800;
            color: #0F172A;
            text-transform: uppercase;
            letter-spacing: 0.2px;
          }
          .section-chapter-meta {
            font-size: 9px;
            font-weight: 700;
            color: #B45309;
            background: #FEF3C7;
            border: 1px solid #FCD34D;
            padding: 2px 8px;
            border-radius: 4px;
            white-space: nowrap;
          }

          /* BLOCS DE GROUPES (CLASSES) */
          .group-block {
            margin-bottom: 12px;
            border: 1px solid #E2E8F0;
            border-radius: 6px;
          }
          .group-header {
            background-color: #0F172A;
            color: #FFFFFF;
            padding: 5px 10px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-weight: 700;
            font-size: 11px;
            border-radius: 5px 5px 0 0;
            page-break-after: avoid;
            break-after: avoid;
          }
          .group-title {
            display: flex;
            align-items: center;
            gap: 6px;
          }
          .group-title-icon {
            color: #FEAC03;
          }
          .group-count-badge {
            font-size: 8.5px;
            font-weight: 600;
            background-color: rgba(254, 172, 3, 0.2);
            color: #FEAC03;
            border: 1px solid rgba(254, 172, 3, 0.4);
            padding: 1px 7px;
            border-radius: 4px;
          }

          /* TABLEAU */
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 9.5px;
          }
          thead {
            display: table-header-group;
            background-color: #F1F5F9;
            border-bottom: 1.5px solid #CBD5E1;
          }
          tbody {
            display: table-row-group;
          }
          tr {
            page-break-inside: avoid;
            break-inside: avoid;
          }
          th {
            padding: 5px 7px;
            text-align: left;
            font-size: 8px;
            font-weight: 700;
            color: #475569;
            text-transform: uppercase;
            letter-spacing: 0.3px;
            border-right: 1px solid #E2E8F0;
          }
          th:last-child {
            border-right: none;
          }
          td {
            padding: 4.5px 7px;
            border-bottom: 1px solid #E2E8F0;
            border-right: 1px solid #F1F5F9;
            color: #1E293B;
          }
          td:last-child {
            border-right: none;
          }
          tr:nth-child(even) td {
            background-color: #F8FAFC;
          }
          tr:last-child td {
            border-bottom: none;
          }

          .badge-reinscrit {
            display: inline-block;
            font-size: 8px;
            font-weight: 700;
            color: #B45309;
            background: #FFFBEB;
            border: 1px solid #FDE68A;
            padding: 1px 5px;
            border-radius: 3px;
            white-space: nowrap;
          }
          .badge-inscrit {
            display: inline-block;
            font-size: 8px;
            font-weight: 700;
            color: #047857;
            background: #ECFDF5;
            border: 1px solid #A7F3D0;
            padding: 1px 5px;
            border-radius: 3px;
            white-space: nowrap;
          }
          .tag-section-col {
            font-size: 8.5px;
            color: #0F172A;
            font-weight: 600;
          }

          /* PIED DE PAGE & SIGNATURES */
          .footer-section {
            margin-top: 24px;
            padding-top: 12px;
            border-top: 1px dashed #CBD5E1;
            page-break-inside: avoid;
            break-inside: avoid;
          }
          .certif-notice {
            font-size: 8px;
            color: #94A3B8;
            text-align: center;
            margin-bottom: 16px;
            font-style: italic;
          }
          .signatures-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 20px;
            margin-top: 10px;
          }
          .sig-card {
            border: 1px solid #E2E8F0;
            border-radius: 6px;
            padding: 8px;
            text-align: center;
            background: #FAFAFA;
          }
          .sig-role {
            font-size: 9.5px;
            font-weight: 700;
            color: #0F172A;
            text-transform: uppercase;
            letter-spacing: 0.2px;
          }
          .sig-sub {
            font-size: 7.5px;
            color: #64748B;
            margin-top: 1px;
            margin-bottom: 40px;
          }
          .sig-line {
            border-top: 1px solid #94A3B8;
            padding-top: 4px;
            font-size: 8px;
            color: #64748B;
            font-weight: 500;
          }
        </style>
      </head>
      <body>
        <div class="print-sheet">
          <!-- 1. EN-TÊTE OFFICIEL DU DOCUMENT -->
          <div class="official-header">
            <div class="brand-left">
              <div class="logo-wrapper">
                <img class="logo-img" src="${CJP_LOGO_BASE64}" alt="Logo CJP" />
              </div>
              <div class="brand-text-col">
                <h1 class="club-name">Club des Jeunes Programmeurs</h1>
                <div class="club-motto">Association Estudiantine & Académique • Innovation & Excellence Technologique</div>
                <div class="doc-nature">
                  <span>★</span>
                  <span>Registre Officiel des Membres Adhérents</span>
                </div>
              </div>
            </div>
            <div class="header-meta">
              <div class="ref-pill">RÉF : CJP-ADH-${currentYear}</div>
              <div class="section-badge">${sectionLabel}</div>
              <div class="doc-date">Édité le ${currentDateFormatted}</div>
            </div>
          </div>

          <!-- 2. CARTES KPI STATISTIQUES RÉCAPITULATIVES -->
          <div class="kpi-grid">
            <div class="kpi-card">
              <div class="kpi-label">Total Membres</div>
              <div class="kpi-value">${filteredMembers.length}</div>
              <div class="kpi-sub">Adhérents répertoriés</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Nouvelles Inscriptions</div>
              <div class="kpi-value">${totalInscrits}</div>
              <div class="kpi-sub">Adhésions annuelles</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Réinscriptions</div>
              <div class="kpi-value">${totalReinscrits}</div>
              <div class="kpi-sub">Renouvellements</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">${selectedSection === "ALL" ? "Sections • Classes" : "Filières / Classes"}</div>
              <div class="kpi-value">${selectedSection === "ALL" ? `${sectionGroups.length} • ${totalClassGroups}` : totalClassGroups}</div>
              <div class="kpi-sub">${selectedSection === "ALL" ? "Sections & groupes" : "Groupes académiques"}</div>
            </div>
          </div>

          <!-- 3. LISTE DES MEMBRES REGROUPÉS PAR SECTION PUIS PAR CLASSE (OPTION A) -->
          ${
            sectionGroups.length === 0
              ? '<p style="text-align:center; padding: 40px; color: #64748B; background: #F8FAFC; border: 1px dashed #CBD5E1; border-radius: 8px;">Aucun adhérent ne correspond aux filtres sélectionnés.</p>'
              : sectionGroups
                  .map(
                    (secGroup, secIdx) => `
            ${
              selectedSection === "ALL"
                ? `
              <div class="section-chapter">
                <div class="section-chapter-title">
                  <span style="color: #D97706;">${secIdx + 1}.</span> Section : ${escapeHtml(secGroup.sectionName)}
                </div>
                <div class="section-chapter-meta">
                  ${secGroup.totalMembers} adhérent(s) • ${secGroup.classes.length} classe(s)
                </div>
              </div>
            `
                : ""
            }
            ${secGroup.classes
              .map(
                (group) => `
              <div class="group-block">
                <div class="group-header">
                  <div class="group-title">
                    <span class="group-title-icon">🎓</span>
                    <span>${escapeHtml(group.licence)} &nbsp;•&nbsp; ${escapeHtml(group.programme)}</span>
                  </div>
                  <span class="group-count-badge">${group.members.length} adhérent(s)</span>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th style="width: 26px; text-align: center;">N°</th>
                      <th>Nom &amp; Prénom</th>
                      <th style="width: 112px;">Téléphone</th>
                      <th style="width: 160px;">Email</th>
                      <th style="width: 82px; text-align: center;">Adhésion</th>
                      <th style="width: 100px;">Enregistré Par</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${group.members
                      .map(
                        (m, idx) => `
                      <tr>
                        <td style="text-align: center; font-weight: 700; color: #64748B;">${idx + 1}</td>
                        <td style="font-weight: 700; color: #0F172A;">
                          ${escapeHtml(m.last_name.toUpperCase())} ${escapeHtml(m.first_name)}
                        </td>
                        <td style="font-family: monospace; font-size: 8.5px; color: #334155; white-space: nowrap;">
                          ${escapeHtml(formatPhoneNumber(m.phone))}
                        </td>
                        <td style="font-family: monospace; font-size: 8.5px; color: #64748B;">
                          ${escapeHtml(m.email || "—")}
                        </td>
                        <td style="text-align: center;">
                          ${
                            m.type_inscription === "reinscrit"
                              ? '<span class="badge-reinscrit">Réinscription</span>'
                              : '<span class="badge-inscrit">Inscription</span>'
                          }
                        </td>
                        <td style="color: #64748B; font-size: 8.5px; font-weight: 500;">
                          ${escapeHtml(m.added_by_name || "Admin CJP")}
                        </td>
                      </tr>
                    `
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
            `
              )
              .join("")}
          `
                  )
                  .join("")
          }

          <!-- 4. SIGNATURES OFFICIELLES ET ATTESTATION -->
          <div class="footer-section">
            <div class="certif-notice">
              Document officiel certifié conforme émis par le Club des Jeunes Programmeurs (CJP). Toute falsification ou usage abusif est passible de poursuites disciplinaires.
            </div>
            <div class="signatures-grid">
              <div class="sig-card">
                <div class="sig-role">Le Responsable des Formations</div>
                <div class="sig-sub">Contrôle académique & sections</div>
                <div class="sig-line">Date & Signature</div>
              </div>
              <div class="sig-card">
                <div class="sig-role">Le Secrétaire Général</div>
                <div class="sig-sub">Registre & validation des effectifs</div>
                <div class="sig-line">Date & Signature</div>
              </div>
              <div class="sig-card">
                <div class="sig-role">Le Président du CJP</div>
                <div class="sig-sub">Approbation générale & cachet officiel</div>
                <div class="sig-line">Date, Signature & Cachet</div>
              </div>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    doc.open();
    doc.write(htmlContent);
    doc.close();

    // Attendre le chargement complet des polices et images avant d'imprimer
    setTimeout(() => {
      try {
        printFrame.contentWindow?.focus();
        printFrame.contentWindow?.print();
      } catch (err) {
        console.error("Erreur lors de l'impression:", err);
      } finally {
        setTimeout(() => {
          document.body.removeChild(printFrame);
        }, 1200);
      }
    }, 350);
  };

  return (
    <>
      {trigger ? (
        <span onClick={() => setIsOpen(true)}>{trigger}</span>
      ) : (
        <Button
          type="button"
          variant="outline"
          size={size}
          onClick={() => setIsOpen(true)}
          className={cn(
            "font-semibold border-[#FEAC03]/60 text-[#FEAC03] hover:bg-[#FEAC03]/10 hover:border-[#FEAC03] gap-2 cursor-pointer shadow-xs",
            className
          )}
        >
          <FileText className="w-4 h-4 text-[#FEAC03]" />
          <span>Exporter PDF</span>
        </Button>
      )}

      {mounted &&
        isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-pdf-title"
          >
            <div
              className="fixed inset-0"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />

            <div className="relative w-full max-w-4xl max-h-[92vh] sm:max-h-[88vh] flex flex-col bg-white dark:bg-[#161616] rounded-2xl sm:rounded-3xl border border-[#E5E5E5] dark:border-[#383838] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 text-[#0F172A] dark:text-white">
              {/* EN-TÊTE DU MODAL */}
              <div className="flex items-center justify-between p-4 sm:p-5 border-b border-[#E5E5E5] dark:border-[#2b2b2b] shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FEAC03]/15 flex items-center justify-center text-[#FEAC03] shrink-0 border border-[#FEAC03]/30">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3
                      id="export-pdf-title"
                      className="font-heading font-bold text-base sm:text-lg leading-tight flex items-center gap-2"
                    >
                      <span>Export PDF Officiel du Registre des Membres</span>
                      <Badge variant="cjp" size="sm">
                        CJP Officiel
                      </Badge>
                    </h3>
                    <p className="text-xs text-[#737373] dark:text-[#A3A3A3] mt-0.5">
                      Filtré par section de formation • Groupé par licence & filière académique
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 sm:p-2 rounded-xl text-[#737373] hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F7F7F7] dark:hover:bg-[#262626] transition-colors cursor-pointer shrink-0"
                  aria-label="Fermer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* BARRE DE CONTRÔLE DES FILTRES DE L'EXPORT */}
              <div className="p-3 sm:p-4 bg-[#F8FAFC]/80 dark:bg-[#1d1d1d]/80 border-b border-[#E5E5E5] dark:border-[#2b2b2b] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
                  {/* SÉLECTEUR DE SECTION DE FORMATION */}
                  <div className="space-y-1 flex-1 sm:max-w-xs">
                    <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#A3A3A3]">
                      Section de Formation
                    </label>
                    <select
                      value={selectedSection}
                      onChange={(e) => setSelectedSection(e.target.value)}
                      className="w-full h-8 px-2.5 text-xs rounded-lg border border-[#FEAC03]/50 bg-white dark:bg-[#1a1a1a] text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FEAC03]/40 cursor-pointer font-medium"
                    >
                      <option value="ALL">🌟 Toutes les sections de formation</option>
                      {SECTIONS_FORMATION.map((sec) => (
                        <option key={sec} value={sec}>
                          💻 {sec}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* SÉLECTEUR DE TYPE D'INSCRIPTION */}
                  <div className="space-y-1 sm:max-w-[200px]">
                    <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#A3A3A3]">
                      Type d&apos;adhésion
                    </label>
                    <select
                      value={selectedType}
                      onChange={(e) => setSelectedType(e.target.value)}
                      className="w-full h-8 px-2.5 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#383838] bg-white dark:bg-[#1a1a1a] text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FEAC03]/40 cursor-pointer"
                    >
                      <option value="ALL">Tous les types</option>
                      <option value="inscrit">Inscriptions (20K)</option>
                      <option value="reinscrit">Réinscriptions (10K)</option>
                    </select>
                  </div>
                </div>

                {/* STATS RAPIDES */}
                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 bg-white dark:bg-[#222222] px-3 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#333333] shadow-xs">
                  <div className="text-right">
                    <span className="text-[10px] text-[#64748B] dark:text-[#A3A3A3] block">
                      Sélection actuelle
                    </span>
                    <span className="font-mono font-bold text-xs text-[#FEAC03]">
                      {filteredMembers.length} membres •{" "}
                      {selectedSection === "ALL"
                        ? `${sectionGroups.length} sections • ${totalClassGroups} classes`
                        : `${totalClassGroups} groupe(s)`}
                    </span>
                  </div>
                </div>
              </div>

              {/* APERÇU DU DOCUMENT EN TEMPS RÉEL (FEUILLE A4 VIRTUELLE ÉLÉGANTE) */}
              <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-[#E2E8F0]/40 dark:bg-[#111111]">
                <div className="max-w-2xl mx-auto bg-white text-[#0F172A] p-5 sm:p-7 rounded-xl shadow-lg border border-[#E2E8F0] space-y-4 text-xs font-sans">
                  {/* EN-TÊTE APERÇU */}
                  <div className="flex items-center justify-between border-b-2 border-[#FEAC03] pb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full border-2 border-[#FEAC03] p-1 flex items-center justify-center shrink-0">
                        <img
                          src={CJP_LOGO_BASE64}
                          alt="Logo CJP"
                          className="w-full h-full object-contain rounded-full"
                        />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm uppercase text-[#0F172A] tracking-tight">
                          Club des Jeunes Programmeurs
                        </h4>
                        <p className="text-[10px] text-[#64748B]">
                          Association Estudiantine & Académique • Innovation & Excellence
                        </p>
                        <p className="text-[9.5px] font-bold text-[#FEAC03] uppercase tracking-wide mt-0.5">
                          Registre Officiel des Membres Adhérents
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="inline-block px-2 py-0.5 rounded bg-[#FFFBEB] text-[#B45309] font-bold text-[10px] border border-[#FEAC03]">
                        {sectionLabel}
                      </span>
                      <p className="text-[8.5px] text-[#64748B] mt-1">{currentDateFormatted}</p>
                    </div>
                  </div>

                  {/* CARTES KPI APERÇU */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-2 rounded-lg">
                      <div className="text-[9px] text-[#64748B] uppercase font-bold">Total Membres</div>
                      <div className="text-sm font-extrabold text-[#0F172A]">{filteredMembers.length}</div>
                    </div>
                    <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-2 rounded-lg">
                      <div className="text-[9px] text-[#64748B] uppercase font-bold">Inscriptions</div>
                      <div className="text-sm font-extrabold text-emerald-700">{totalInscrits}</div>
                    </div>
                    <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-2 rounded-lg">
                      <div className="text-[9px] text-[#64748B] uppercase font-bold">Réinscriptions</div>
                      <div className="text-sm font-extrabold text-amber-700">{totalReinscrits}</div>
                    </div>
                    <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-2 rounded-lg">
                      <div className="text-[9px] text-[#64748B] uppercase font-bold">
                        {selectedSection === "ALL" ? "Sections • Classes" : "Filières / Classes"}
                      </div>
                      <div className="text-sm font-extrabold text-[#0F172A]">
                        {selectedSection === "ALL"
                          ? `${sectionGroups.length} • ${totalClassGroups}`
                          : totalClassGroups}
                      </div>
                    </div>
                  </div>

                  {/* GROUPES PAR SECTION PUIS PAR LICENCE ET PROGRAMME (OPTION A) */}
                  {sectionGroups.length === 0 ? (
                    <div className="py-12 text-center text-xs text-[#64748B] bg-[#F8FAFC] rounded-lg border border-dashed border-[#CBD5E1]">
                      Aucun membre ne correspond à cette sélection.
                    </div>
                  ) : (
                    sectionGroups.map((secGroup, secIdx) => (
                      <div key={secGroup.sectionName} className="space-y-2.5">
                        {selectedSection === "ALL" && (
                          <div className="bg-gradient-to-r from-[#FFFBEB] to-white border border-[#E2E8F0] border-l-4 border-l-[#FEAC03] px-3 py-1.5 rounded-r-lg flex items-center justify-between">
                            <span className="font-extrabold text-[11px] uppercase text-[#0F172A]">
                              <span className="text-[#D97706] mr-1">{secIdx + 1}.</span>
                              Section : {secGroup.sectionName}
                            </span>
                            <span className="text-[9px] font-bold bg-[#FEF3C7] text-[#B45309] border border-[#FCD34D] px-2 py-0.5 rounded">
                              {secGroup.totalMembers} adhérent(s) • {secGroup.classes.length} classe(s)
                            </span>
                          </div>
                        )}

                        {secGroup.classes.map((group) => (
                          <div
                            key={`${secGroup.sectionName}-${group.groupKey}`}
                            className="border border-[#E2E8F0] rounded-lg overflow-hidden shadow-2xs"
                          >
                            <div className="bg-[#0F172A] text-white px-3 py-1.5 font-bold text-[11px] flex items-center justify-between">
                              <span className="flex items-center gap-1.5">
                                <span className="text-[#FEAC03]">🎓</span>
                                <span>
                                  {group.licence} • {group.programme}
                                </span>
                              </span>
                              <span className="text-[9.5px] font-semibold bg-[#FEAC03]/20 text-[#FEAC03] border border-[#FEAC03]/40 px-2 py-0.5 rounded">
                                {group.members.length} adhérent(s)
                              </span>
                            </div>
                            <table className="w-full text-left text-[9.5px]">
                              <thead className="bg-[#F1F5F9] text-[#475569] uppercase font-bold text-[8px] border-b border-[#E2E8F0]">
                                <tr>
                                  <th className="p-1.5 w-6 text-center">N°</th>
                                  <th className="p-1.5">Nom &amp; Prénom</th>
                                  <th className="p-1.5 w-32">Téléphone</th>
                                  <th className="p-1.5">Email</th>
                                  <th className="p-1.5 text-center">Type</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#E2E8F0]">
                                {group.members.map((m, idx) => (
                                  <tr key={m.id} className="hover:bg-slate-50">
                                    <td className="p-1.5 text-center text-[#64748B] font-semibold">
                                      {idx + 1}
                                    </td>
                                    <td className="p-1.5 font-bold text-[#0F172A]">
                                      {m.last_name.toUpperCase()} {m.first_name}
                                    </td>
                                    <td className="p-1.5 font-mono text-[8.5px] text-[#334155] whitespace-nowrap">
                                      {formatPhoneNumber(m.phone)}
                                    </td>
                                    <td className="p-1.5 font-mono text-[8.5px] text-[#64748B] truncate max-w-[140px]">
                                      {m.email || "—"}
                                    </td>
                                    <td className="p-1.5 text-center">
                                      <span
                                        className={`text-[8px] font-bold px-1.5 py-0.5 rounded ${
                                          m.type_inscription === "reinscrit"
                                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                                            : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                        }`}
                                      >
                                        {m.type_inscription === "reinscrit" ? "Réinscrit" : "Inscrit"}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ))}
                      </div>
                    ))
                  )}

                  {/* PIED DE DOCUMENT */}
                  <div className="pt-3 border-t border-dashed border-[#CBD5E1] flex justify-between text-[9px] text-[#64748B]">
                    <span>Club des Jeunes Programmeurs (CJP) • Innovation & Excellence</span>
                    <span>Document académique officiel</span>
                  </div>
                </div>
              </div>

              {/* PIED DU MODAL AVEC ACTIONS ET ASTUCE D'IMPRESSION NETTE */}
              <div className="p-3.5 sm:p-4 border-t border-[#E5E5E5] dark:border-[#2b2b2b] shrink-0 bg-[#F8FAFC]/95 dark:bg-[#161616]/95 backdrop-blur-md flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#A3A3A3]">
                  <Info className="w-3.5 h-3.5 text-[#FEAC03] shrink-0" />
                  <span>
                    Pour un PDF 100% net sans URL en marge, laissez décochée l&apos;option <strong>« En-têtes et pieds de page »</strong> du navigateur.
                  </span>
                </div>
                <div className="flex items-center gap-2 ml-auto">
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={() => setIsOpen(false)}
                    className="cursor-pointer"
                  >
                    Fermer
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={handlePrint}
                    disabled={filteredMembers.length === 0}
                    className="cursor-pointer font-semibold gap-2 shadow-xs bg-[#FEAC03] hover:bg-[#FEAC03]/90 text-[#0F172A]"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Télécharger / Imprimer en PDF</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
