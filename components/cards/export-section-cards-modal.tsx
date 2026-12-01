"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  CreditCard,
  Printer,
  X,
  Filter,
  GraduationCap,
  Users,
  Layers,
  Sparkles,
  Info,
  CheckCircle2,
} from "lucide-react";
import { Membre, SECTIONS_FORMATION } from "@/lib/types";
import { CARTE_DEVANT_BASE64, CARTE_DERRIERE_BASE64 } from "@/lib/card-templates-base64";
import { generateQrDataUrl, getMemberQrText } from "@/lib/qr-generator";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ExportSectionCardsModalProps {
  members: Membre[];
  trigger?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function ExportSectionCardsModal({
  members,
  trigger,
  size = "md",
  className,
}: ExportSectionCardsModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [selectedSection, setSelectedSection] = useState<string>("ALL");
  const [selectedClass, setSelectedClass] = useState<string>("ALL");
  const [printLayout, setPrintLayout] = useState<"duo" | "front_only">("duo");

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

  // Liste unique des classes pour le sous-filtre
  const uniqueClasses = useMemo(() => {
    const classSet = new Set<string>();
    members.forEach((m) => {
      const cls =
        m.licence && m.programme
          ? `${m.licence} - ${m.programme}`
          : m.licence || m.programme || "Classe non spécifiée";
      classSet.add(cls);
    });
    return Array.from(classSet).sort();
  }, [members]);

  // Filtrage des membres selon la section et la classe
  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const matchSection =
        selectedSection === "ALL" || m.section === selectedSection;
      const cls =
        m.licence && m.programme
          ? `${m.licence} - ${m.programme}`
          : m.licence || m.programme || "Classe non spécifiée";
      const matchClass = selectedClass === "ALL" || cls === selectedClass;
      return matchSection && matchClass;
    });
  }, [members, selectedSection, selectedClass]);

  // Pré-génération d'un dictionnaire des QR codes pour chaque membre filtré
  const qrMap = useMemo(() => {
    const map = new Map<number, string>();
    filteredMembers.forEach((m) => {
      const qrText = getMemberQrText(m);
      map.set(m.id, generateQrDataUrl(qrText));
    });
    return map;
  }, [filteredMembers]);

  const sectionLabel =
    selectedSection === "ALL"
      ? "Toutes les Sections de Formation"
      : `Section : ${selectedSection}`;

  // Déclenchement de l'impression PDF de la planche A4
  const handlePrintCards = () => {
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

    // Découpage en pages fixes (5 membres par page en Duo, 8 en Recto seul)
    const perPage = printLayout === "duo" ? 5 : 8;
    const pages: Membre[][] = [];
    for (let i = 0; i < filteredMembers.length; i += perPage) {
      pages.push(filteredMembers.slice(i, i + perPage));
    }

    const pagesHtml = pages
      .map((pageMembers, pageIndex) => {
        const cardsHtml = pageMembers
          .map((m) => {
            const qrUrl = qrMap.get(m.id) || "";

            if (printLayout === "duo") {
              // Format Duo : Recto et Verso côte à côte sans texte d'en-tête pour tenir 5 par page A4
              return `
                <div class="duo-row">
                  <div class="card-unit">
                    <div class="card-box card-front">
                      <div class="qr-box">
                        <img class="qr-img" src="${qrUrl}" alt="QR Code" />
                      </div>
                    </div>
                  </div>

                  <div class="card-unit">
                    <div class="card-box card-back"></div>
                  </div>
                </div>
              `;
            } else {
              // Format Planche Recto 8 cartes
              return `
                <div class="card-unit">
                  <div class="card-box card-front">
                    <div class="qr-box">
                      <img class="qr-img" src="${qrUrl}" alt="QR Code" />
                    </div>
                  </div>
                  <div class="card-sub-info">${m.last_name.toUpperCase()} ${m.first_name} • ${m.licence || ""}</div>
                </div>
              `;
            }
          })
          .join("");

        const headerHtml =
          pageIndex === 0
            ? `
              <div class="sheet-header">
                <div>
                  <span class="sheet-title">Club des Jeunes Programmeurs</span>
                  <span class="sheet-section"> • ${sectionLabel} (${filteredMembers.length} adhérent(s))</span>
                </div>
                <div class="sheet-meta">Format CR-80 (85.6 × 54 mm) • 300 DPI</div>
              </div>
            `
            : "";

        return `
          <div class="print-page">
            ${headerHtml}
            <div class="cards-container">
              ${cardsHtml}
            </div>
          </div>
        `;
      })
      .join("");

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
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            color: #0F172A;
            background: #FFFFFF;
            margin: 0;
            padding: 0;
          }
          .print-page {
            width: 210mm;
            padding: 4.5mm 10mm;
            page-break-after: always;
            break-after: page;
          }
          .print-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }
          .sheet-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1.5px solid #FEAC03;
            padding-bottom: 1.5mm;
            margin-bottom: 2mm;
            line-height: 1.2;
          }
          .sheet-title {
            font-size: 11px;
            font-weight: 800;
            color: #0F172A;
            text-transform: uppercase;
          }
          .sheet-section {
            font-size: 9.5px;
            font-weight: 700;
            color: #D97706;
          }
          .sheet-meta {
            color: #64748B;
            font-size: 8.5px;
            text-align: right;
            white-space: nowrap;
          }

          /* GRILLE D'IMPRESSION DES CARTES */
          ${
            printLayout === "duo"
              ? `
            .cards-container {
              display: flex;
              flex-direction: column;
              gap: 1.5mm;
            }
            .duo-row {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 1mm 2.5mm;
              border: 1px dashed #CBD5E1;
              border-radius: 5px;
              page-break-inside: avoid;
              break-inside: avoid;
              background: #FAFAFA;
            }
            .card-unit {
              display: flex;
              align-items: center;
              justify-content: center;
            }
          `
              : `
            .cards-container {
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 3mm 4mm;
            }
            .card-unit {
              text-align: center;
              page-break-inside: avoid;
              break-inside: avoid;
              padding: 1.5mm;
              border: 1px dashed #CBD5E1;
              border-radius: 6px;
            }
            .card-sub-info {
              font-size: 8.5px;
              font-weight: 700;
              color: #0F172A;
              margin-top: 3px;
            }
          `
          }

          /* CARTE STANDARD CR-80 */
          .card-box {
            position: relative;
            width: 85.6mm;
            height: calc(85.6mm * 591 / 1005);
            border-radius: 3.5mm;
            overflow: hidden;
            border: 0.5px solid #CBD5E1;
            background-size: 100% 100%;
            background-position: center;
            background-repeat: no-repeat;
            display: block;
          }
          .card-front {
            background-image: url('${CARTE_DEVANT_BASE64}');
          }
          .card-back {
            background-image: url('${CARTE_DERRIERE_BASE64}');
          }
          .qr-box {
            position: absolute;
            right: 3.5%;
            top: 18.5%;
            width: 26%;
            aspect-ratio: 1;
            background: #FFFFFF;
            padding: 1.5px;
            border-radius: 1px;
          }
          .qr-img {
            width: 100%;
            height: 100%;
            display: block;
          }
        </style>
      </head>
      <body>
        ${pagesHtml}
      </body>
      </html>
    `;

    doc.open();
    doc.write(htmlContent);
    doc.close();

    setTimeout(() => {
      try {
        printFrame.contentWindow?.focus();
        printFrame.contentWindow?.print();
      } catch (err) {
        console.error("Erreur impression cartes:", err);
      } finally {
        setTimeout(() => {
          document.body.removeChild(printFrame);
        }, 1500);
      }
    }, 450);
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
          <CreditCard className="w-4 h-4 text-[#FEAC03]" />
          <span>Cartes Membres (Planche)</span>
        </Button>
      )}

      {mounted &&
        isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
            aria-labelledby="section-cards-title"
          >
            <div
              className="fixed inset-0"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />

            <div className="relative w-full max-w-4xl max-h-[92vh] sm:max-h-[88vh] flex flex-col bg-white dark:bg-[#161616] rounded-2xl sm:rounded-3xl border border-[#E5E5E5] dark:border-[#383838] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 text-[#0F172A] dark:text-white">
              {/* EN-TÊTE MODAL */}
              <div className="flex items-center justify-between p-4 sm:p-5 border-b border-[#E5E5E5] dark:border-[#2b2b2b] shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FEAC03]/15 flex items-center justify-center text-[#FEAC03] shrink-0 border border-[#FEAC03]/30">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h3
                      id="section-cards-title"
                      className="font-heading font-bold text-base sm:text-lg leading-tight flex items-center gap-2"
                    >
                      <span>Génération des Cartes d&apos;Adhérents par Section</span>
                      <Badge variant="cjp" size="sm">
                        Planche A4
                      </Badge>
                    </h3>
                    <p className="text-xs text-[#737373] dark:text-[#A3A3A3] mt-0.5">
                      Génération en lot avec QR code et templates officiels CJP prêts pour impression & plastification.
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

              {/* FILTRES & OPTIONS DE MISE EN PAGE */}
              <div className="p-3 sm:p-4 bg-[#F8FAFC]/80 dark:bg-[#1d1d1d]/80 border-b border-[#E5E5E5] dark:border-[#2b2b2b] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shrink-0">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
                  {/* FILTRE SECTION DE FORMATION */}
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

                  {/* FILTRE CLASSE OPTIONNEL */}
                  <div className="space-y-1 sm:max-w-[200px]">
                    <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#A3A3A3]">
                      Filtrer par Classe
                    </label>
                    <select
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value)}
                      className="w-full h-8 px-2.5 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#383838] bg-white dark:bg-[#1a1a1a] text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FEAC03]/40 cursor-pointer"
                    >
                      <option value="ALL">Toutes les classes ({uniqueClasses.length})</option>
                      {uniqueClasses.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* MODE DE MISE EN PAGE PLANCHE */}
                  <div className="space-y-1 sm:max-w-[200px]">
                    <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#A3A3A3]">
                      Disposition Planche
                    </label>
                    <select
                      value={printLayout}
                      onChange={(e) => setPrintLayout(e.target.value as any)}
                      className="w-full h-8 px-2.5 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#383838] bg-white dark:bg-[#1a1a1a] text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FEAC03]/40 cursor-pointer font-medium"
                    >
                      <option value="duo">Recto &amp; Verso côte à côte (5/page)</option>
                      <option value="front_only">Planche Recto uniquement (8/page)</option>
                    </select>
                  </div>
                </div>

                {/* STATS DE SÉLECTION */}
                <div className="flex items-center gap-2 self-start md:self-auto shrink-0 bg-white dark:bg-[#222222] px-3 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#333333] shadow-xs">
                  <div className="text-right">
                    <span className="text-[10px] text-[#64748B] dark:text-[#A3A3A3] block">
                      Cartes à générer
                    </span>
                    <span className="font-mono font-bold text-xs text-[#FEAC03]">
                      {filteredMembers.length} carte(s) • {Math.ceil(filteredMembers.length / (printLayout === "duo" ? 5 : 8))} feuille(s) A4
                    </span>
                  </div>
                </div>
              </div>

              {/* APERÇU EN TEMPS RÉEL DE LA PLANCHE */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#E2E8F0]/40 dark:bg-[#111111] space-y-4">
                {filteredMembers.length === 0 ? (
                  <div className="py-16 text-center text-xs text-[#64748B] bg-white dark:bg-[#1a1a1a] rounded-2xl border border-dashed border-[#CBD5E1] dark:border-[#333333]">
                    Aucun membre ne correspond à cette sélection.
                  </div>
                ) : (
                  <div className="max-w-3xl mx-auto space-y-3">
                    <div className="text-xs text-[#64748B] dark:text-[#A3A3A3] flex items-center justify-between">
                      <span>Aperçu de la première feuille (échantillon des premières cartes) :</span>
                      <span className="text-[11px] font-bold text-[#FEAC03]">{filteredMembers.length} adhérent(s) sélectionné(s)</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {filteredMembers.slice(0, 4).map((m) => {
                        const qr = qrMap.get(m.id);
                        return (
                          <div
                            key={m.id}
                            className="bg-white dark:bg-[#1c1c1c] p-3 rounded-2xl border border-[#E2E8F0] dark:border-[#333333] shadow-sm space-y-2"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-[#0F172A] dark:text-white truncate">
                                {m.last_name.toUpperCase()} {m.first_name}
                              </span>
                              <Badge variant="cjp" size="sm" className="text-[9px]">
                                {m.licence || "CJP"}
                              </Badge>
                            </div>

                            <div
                              className="relative w-full aspect-[1005/591] rounded-xl overflow-hidden shadow-md border border-black/10"
                              style={{
                                backgroundImage: `url('${CARTE_DEVANT_BASE64}')`,
                                backgroundSize: "100% 100%",
                                backgroundPosition: "center",
                                backgroundRepeat: "no-repeat",
                              }}
                            >
                              {qr && (
                                <div
                                  className="absolute bg-white p-0.5 rounded-xs"
                                  style={{
                                    right: "3.5%",
                                    top: "18.5%",
                                    width: "26%",
                                    aspectRatio: "1",
                                  }}
                                >
                                  <img src={qr} alt="QR Code" className="w-full h-full object-contain block" />
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* PIED DU MODAL AVEC ACTIONS */}
              <div className="p-3.5 sm:p-4 border-t border-[#E5E5E5] dark:border-[#2b2b2b] shrink-0 bg-[#F8FAFC]/95 dark:bg-[#161616]/95 backdrop-blur-md flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#A3A3A3]">
                  <Info className="w-3.5 h-3.5 text-[#FEAC03] shrink-0" />
                  <span>
                    Chaque carte est générée aux dimensions officielles <strong>85.6 × 54 mm</strong> avec son QR code CJP scannable.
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
                    onClick={handlePrintCards}
                    disabled={filteredMembers.length === 0}
                    className="cursor-pointer font-semibold gap-2 shadow-xs bg-[#FEAC03] hover:bg-[#FEAC03]/90 text-[#0F172A]"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimer / Exporter Planche ({filteredMembers.length} cartes)</span>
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
