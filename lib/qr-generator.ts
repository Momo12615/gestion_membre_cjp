import { qrcodegen } from "./qrcodegen";
import { CJP_LOGO_BASE64 } from "./cjp-logo-base64";
import { formatPhoneNumber } from "./utils";

export interface GenerateQrOptions {
  border?: number;
  includeLogo?: boolean;
  logoBase64?: string;
}

/**
 * Génère un SVG sous forme de chaîne de caractères représentant le QR code avec le logo CJP au centre.
 */
export function generateQrSvgString(
  text: string,
  options: GenerateQrOptions = {}
): string {
  const { border = 2, includeLogo = true, logoBase64 = CJP_LOGO_BASE64 } = options;

  // Encodage QUARTILE (25% de redondance) : modules plus larges et plus faciles à scanner tout en supportant le logo central
  const qr = qrcodegen.QrCode.encodeText(text, qrcodegen.QrCode.Ecc.QUARTILE);
  const totalSize = qr.size + border * 2;

  let rects = "";
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      if (qr.getModule(x, y)) {
        rects += `<rect x="${x + border}" y="${y + border}" width="1" height="1" fill="#000000" />`;
      }
    }
  }

  // Zone centrale réservée pour le logo (~19% de la largeur, ~3.6% de la surface totale)
  let logoMarkup = "";
  if (includeLogo && logoBase64) {
    const logoSize = Math.max(5, Math.floor(qr.size * 0.19));
    const logoPos = (totalSize - logoSize) / 2;
    const padding = 0.6;
    logoMarkup = `
      <rect x="${logoPos - padding}" y="${logoPos - padding}" width="${logoSize + padding * 2}" height="${logoSize + padding * 2}" fill="#FFFFFF" rx="0.8" />
      <image href="${logoBase64}" x="${logoPos}" y="${logoPos}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet" />
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalSize} ${totalSize}" shape-rendering="crispEdges">
    <rect width="${totalSize}" height="${totalSize}" fill="#FFFFFF" />
    ${rects}
    ${logoMarkup}
  </svg>`;
}

/**
 * Retourne le Data URL SVG prêt à être utilisé dans une balise <img src="...">
 */
export function generateQrDataUrl(
  text: string,
  options: GenerateQrOptions = {}
): string {
  const svg = generateQrSvgString(text, options);
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Formate le texte standard encodé dans le QR code du membre selon les normes officielles CJP
 */
export function getMemberQrText(member: {
  first_name: string;
  last_name: string;
  email?: string | null;
  phone?: string | null;
  licence?: string | null;
  programme?: string | null;
  section?: string | null;
  type_inscription?: string | null;
}): string {
  const classe =
    member.licence && member.programme
      ? `${member.licence} - ${member.programme}`
      : member.licence || member.programme || "Non spécifié";

  return [
    "***CLUB DES JEUNES PROGRAMMEURS***",
    `Nom: ${member.last_name.toUpperCase()}`,
    `Prénom: ${member.first_name}`,
    `Classe: ${classe}`,
    `Section: ${member.section || "Dev Mobile & Site Web"}`,
    `Email: ${member.email || "Non renseigné"}`,
    `Téléphone: ${member.phone || "—"}`,
    `Statut: ${member.type_inscription === "reinscrit" ? "Réinscrit" : "Inscrit"}`,
    "https://club-jp.com",
  ].join("\n");
}

/**
 * Formate le texte standard encodé dans le QR code d'un membre du Comité CJP.
 * Toutes les données nominatives sont regroupées dans le QR code (seul le poste est affiché sur le badge).
 */
export function getOrganisateurQrText(
  organisateur: {
    first_name: string;
    last_name: string;
    role: string;
    email?: string | null;
    phone?: string | null;
  },
  isReinscrit?: boolean
): string {
  return [
    "***CLUB DES JEUNES PROGRAMMEURS***",
    "Statut: Comité d'Organisation",
    `Nom: ${organisateur.last_name.toUpperCase()}`,
    `Prénom: ${organisateur.first_name}`,
    `Poste: ${organisateur.role}`,
    `Email: ${organisateur.email || "Non renseigné"}`,
    `Téléphone: ${organisateur.phone ? formatPhoneNumber(organisateur.phone) : "Non renseigné"}`,
    `Adhésion: ${isReinscrit ? "À jour" : "En attente"}`,
    "https://club-jp.com",
  ].join("\n");
}
