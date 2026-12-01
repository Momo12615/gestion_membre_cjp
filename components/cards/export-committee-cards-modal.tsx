"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { CreditCard, Printer, X, Info, UserCheck } from "lucide-react";
import { Organisateur, Membre } from "@/lib/types";
import { CARTE_COMITE_BASE64 } from "@/lib/card-templates-base64";
import { generateQrDataUrl, getOrganisateurQrText } from "@/lib/qr-generator";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ExportCommitteeCardsModalProps {
  organisateurs: Organisateur[];
  orgaMembershipMap: Map<number, Membre>;
  trigger?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  className?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function ExportCommitteeCardsModal({
  organisateurs,
  orgaMembershipMap,
  trigger,
  size = "sm",
  className,
}: ExportCommitteeCardsModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "REINSCRIT" | "NON_REINSCRIT">("ALL");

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

  const filteredOrganisateurs = useMemo(() => {
    return organisateurs.filter((o) => {
      const isReinscrit = orgaMembershipMap.has(o.id);
      if (statusFilter === "REINSCRIT") return isReinscrit;
      if (statusFilter === "NON_REINSCRIT") return !isReinscrit;
      return true;
    });
  }, [organisateurs, orgaMembershipMap, statusFilter]);

  const qrMap = useMemo(() => {
    const map = new Map<number, string>();
    filteredOrganisateurs.forEach((o) => {
      const qrText = getOrganisateurQrText(o, orgaMembershipMap.has(o.id));
      map.set(o.id, generateQrDataUrl(qrText));
    });
    return map;
  }, [filteredOrganisateurs, orgaMembershipMap]);

  const filterLabel =
    statusFilter === "ALL"
      ? "Tout le Comité d'Organisation"
      : statusFilter === "REINSCRIT"
      ? "Comité • Membres à jour"
      : "Comité • En attente de réinscription";

  // Impression A4 Portrait : 4 badges grand format par page (2 colonnes × 2 lignes, 88 × 134,6 mm)
  const handlePrintCommitteeCards = () => {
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

    const perPage = 4;
    const pages: Organisateur[][] = [];
    for (let i = 0; i < filteredOrganisateurs.length; i += perPage) {
      pages.push(filteredOrganisateurs.slice(i, i + perPage));
    }

    const pagesHtml = pages
      .map((pageOrgas, pageIndex) => {
        const cardsHtml = pageOrgas
          .map((o) => {
            const qrUrl = qrMap.get(o.id) || "";
            const roleUpper = o.role.trim().toUpperCase();
            const roleFontSize =
              roleUpper.length <= 13 ? "14px" : roleUpper.length <= 22 ? "11.5px" : "9.5px";

            return `
              <div class="badge-unit">
                <div class="badge-box">
                  <div class="poste-overlay" style="font-size: ${roleFontSize};">
                    ${escapeHtml(roleUpper)}
                  </div>
                  <div class="qr-box">
                    <img class="qr-img" src="${qrUrl}" alt="QR Code" />
                  </div>
                </div>
              </div>
            `;
          })
          .join("");

        const headerHtml =
          pageIndex === 0
            ? `
              <div class="sheet-header">
                <div>
                  <span class="sheet-title">Club des Jeunes Programmeurs</span>
                  <span class="sheet-section"> • ${escapeHtml(filterLabel)} (${filteredOrganisateurs.length} badge(s))</span>
                </div>
                <div class="sheet-meta">Format Portrait Comité (88 × 134,6 mm) • Recto seul</div>
              </div>
            `
            : "";

        return `
          <div class="print-page">
            ${headerHtml}
            <div class="badges-grid">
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
            margin-bottom: 2.5mm;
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
          .badges-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 3mm 6mm;
            justify-items: center;
          }
          .badge-unit {
            padding: 1mm;
            border: 1px dashed #CBD5E1;
            border-radius: 5px;
            page-break-inside: avoid;
            break-inside: avoid;
            background: #FAFAFA;
          }
          /* GRAND FORMAT PORTRAIT COMITÉ (88 × 134,6 mm, Recto uniquement) */
          .badge-box {
            position: relative;
            width: 88mm;
            height: calc(88mm * 1040 / 680);
            border-radius: 3.5mm;
            overflow: hidden;
            border: 0.5px solid #CBD5E1;
            background-image: url('${CARTE_COMITE_BASE64}');
            background-size: 100% 100%;
            background-position: center;
            background-repeat: no-repeat;
            display: block;
          }
          .poste-overlay {
            position: absolute;
            left: 8%;
            right: 8%;
            top: 32.3%;
            height: 6.2%;
            display: flex;
            align-items: center;
            justify-content: center;
            text-align: center;
            font-weight: 900;
            line-height: 1.1;
            color: #090909;
            letter-spacing: 0.02em;
            white-space: nowrap;
          }
          .qr-box {
            position: absolute;
            left: 27.5%;
            top: 42.3%;
            width: 45%;
            aspect-ratio: 1;
            background: #FFFFFF;
            padding: 1.5px;
            border-radius: 3px;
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
        console.error("Erreur impression badges comité:", err);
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
          <span>Cartes Comité (Planche)</span>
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
            aria-labelledby="committee-cards-sheet-title"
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
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3
                      id="committee-cards-sheet-title"
                      className="font-heading font-bold text-base sm:text-lg leading-tight flex items-center gap-2 flex-wrap"
                    >
                      <span>Planche de Badges Comité CJP</span>
                      <Badge variant="cjp" size="sm">
                        Portrait • Recto Seul (4/page)
                      </Badge>
                    </h3>
                    <p className="text-xs text-[#737373] dark:text-[#A3A3A3] mt-0.5">
                      Grand format portrait (88 × 134,6 mm) affichant uniquement le poste et le QR code complet.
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

              {/* FILTRE & COMPTEUR */}
              <div className="p-3 sm:p-4 bg-[#F8FAFC]/80 dark:bg-[#1d1d1d]/80 border-b border-[#E5E5E5] dark:border-[#2b2b2b] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
                <div className="space-y-1 sm:max-w-xs flex-1">
                  <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#A3A3A3]">
                    Filtrer les responsables
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className="w-full h-8 px-2.5 text-xs rounded-lg border border-[#FEAC03]/50 bg-white dark:bg-[#1a1a1a] text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FEAC03]/40 cursor-pointer font-medium"
                  >
                    <option value="ALL">🌟 Tous les membres du comité ({organisateurs.length})</option>
                    <option value="REINSCRIT">✅ Réinscrits / À jour uniquement</option>
                    <option value="NON_REINSCRIT">⏳ En attente de réinscription</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 bg-white dark:bg-[#222222] px-3 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#333333] shadow-xs">
                  <div className="text-right">
                    <span className="text-[10px] text-[#64748B] dark:text-[#A3A3A3] block">
                      Badges à générer
                    </span>
                    <span className="font-mono font-bold text-xs text-[#FEAC03]">
                      {filteredOrganisateurs.length} badge(s) • {Math.ceil(filteredOrganisateurs.length / 4)} feuille(s) A4
                    </span>
                  </div>
                </div>
              </div>

              {/* APERÇU EN TEMPS RÉEL */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#E2E8F0]/40 dark:bg-[#111111] space-y-4">
                {filteredOrganisateurs.length === 0 ? (
                  <div className="py-16 text-center text-xs text-[#64748B] bg-white dark:bg-[#1a1a1a] rounded-2xl border border-dashed border-[#CBD5E1] dark:border-[#333333]">
                    Aucun membre du comité ne correspond à ce filtre.
                  </div>
                ) : (
                  <div className="max-w-3xl mx-auto space-y-3">
                    <div className="text-xs text-[#64748B] dark:text-[#A3A3A3] flex items-center justify-between">
                      <span>Aperçu de la première page (4 badges portrait/page) :</span>
                      <span className="text-[11px] font-bold text-[#FEAC03]">
                        {filteredOrganisateurs.length} responsable(s)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      {filteredOrganisateurs.slice(0, 4).map((o) => {
                        const qr = qrMap.get(o.id);
                        const previewRoleClass =
                          o.role.length <= 13
                            ? "text-[11px]"
                            : o.role.length <= 22
                            ? "text-[9px]"
                            : "text-[7.5px]";

                        return (
                          <div
                            key={o.id}
                            className="bg-white dark:bg-[#1c1c1c] p-2.5 rounded-2xl border border-[#E2E8F0] dark:border-[#333333] shadow-sm space-y-2"
                          >
                            <div className="flex items-center justify-between gap-1 text-[11px]">
                              <span className="font-bold text-[#0F172A] dark:text-white truncate">
                                {o.first_name} {o.last_name}
                              </span>
                            </div>

                            <div
                              className="relative w-full aspect-[680/1040] rounded-xl overflow-hidden shadow-md border border-black/10"
                              style={{
                                backgroundImage: `url('${CARTE_COMITE_BASE64}')`,
                                backgroundSize: "100% 100%",
                                backgroundPosition: "center",
                                backgroundRepeat: "no-repeat",
                              }}
                            >
                              <div
                                className={`absolute flex items-center justify-center text-center font-black uppercase text-[#090909] tracking-tight px-1 leading-none whitespace-nowrap ${previewRoleClass}`}
                                style={{
                                  left: "7.5%",
                                  right: "7.5%",
                                  top: "32.3%",
                                  height: "6.2%",
                                }}
                              >
                                {o.role}
                              </div>

                              {qr && (
                                <div
                                  className="absolute bg-white p-0.5 rounded-xs"
                                  style={{
                                    left: "27.5%",
                                    top: "42.3%",
                                    width: "45%",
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

              {/* PIED DU MODAL */}
              <div className="p-3.5 sm:p-4 border-t border-[#E5E5E5] dark:border-[#2b2b2b] shrink-0 bg-[#F8FAFC]/95 dark:bg-[#161616]/95 backdrop-blur-md flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#A3A3A3]">
                  <Info className="w-3.5 h-3.5 text-[#FEAC03] shrink-0" />
                  <span>
                    Format grand badge portrait <strong>88 × 134,6 mm</strong> (Recto uniquement • 4 badges/feuille A4).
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
                    onClick={handlePrintCommitteeCards}
                    disabled={filteredOrganisateurs.length === 0}
                    className="cursor-pointer font-semibold gap-2 shadow-xs bg-[#FEAC03] hover:bg-[#FEAC03]/90 text-[#0F172A]"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimer Planche ({filteredOrganisateurs.length} badges)</span>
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
