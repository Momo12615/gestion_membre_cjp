/**
 * Utilitaire de concaténation de classes CSS pour le Design System CJP
 */
export function cn(...inputs: (string | boolean | undefined | null | { [key: string]: boolean | undefined | null })[]): string {
  const classes: string[] = [];

  for (const input of inputs) {
    if (!input) continue;

    if (typeof input === "string") {
      classes.push(input);
    } else if (typeof input === "object") {
      for (const key of Object.keys(input)) {
        if (input[key]) {
          classes.push(key);
        }
      }
    }
  }

  return classes.join(" ").trim();
}

/**
 * Formate un numéro de téléphone guinéen au format international officiel :
 * +224 6XX XX XX XX
 */
export function formatPhoneNumber(phone?: string | null): string {
  if (!phone || !phone.trim()) return "—";

  // Supprimer les espaces, tirets, points, parenthèses et préfixes
  let cleaned = phone.replace(/[\s\-\.\(\)]/g, "").trim();

  if (cleaned.startsWith("+224")) {
    cleaned = cleaned.substring(4);
  } else if (cleaned.startsWith("00224")) {
    cleaned = cleaned.substring(5);
  } else if (cleaned.startsWith("224") && cleaned.length >= 12) {
    cleaned = cleaned.substring(3);
  }

  // Format guinéen standard à 9 chiffres : +224 6XX XX XX XX
  if (cleaned.length === 9) {
    return `+224 ${cleaned.slice(0, 3)} ${cleaned.slice(3, 5)} ${cleaned.slice(5, 7)} ${cleaned.slice(7, 9)}`;
  }

  return phone.trim();
}
