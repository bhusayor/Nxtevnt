export const recordingRegions = [
  { value: "Nigeria", language: "en-NG" },
  { value: "Ghana", language: "en-GH" },
  { value: "South Africa", language: "en-ZA" },
  { value: "United Kingdom", language: "en-GB" },
  { value: "United States", language: "en-US" },
  { value: "Canada", language: "en-CA" },
  { value: "Australia", language: "en-AU" },
] as const;

export function recordingLanguage(region?: string) {
  return recordingRegions.find(entry => entry.value === region)?.language ?? "en-NG";
}
export const accountCurrencies = [
  { value: "NGN", label: "₦ Naira" },
  { value: "USD", label: "$ US Dollar" },
  { value: "GBP", label: "£ British Pound" },
  { value: "EUR", label: "€ Euro" },
] as const;
export function countryOptions(current?: string) {
  const names = new Set<string>(["Nigeria", "Ghana", "South Africa", "Kenya", "United Kingdom", "United States", "Canada", "United Arab Emirates", "Australia"]);
  try {
    const display = new Intl.DisplayNames(["en"], { type: "region" });
    for (let first = 65; first <= 90; first++) for (let second = 65; second <= 90; second++) {
      const code = String.fromCharCode(first, second), name = display.of(code);
      if (name && name !== code && !["Unknown Region", "Pseudo-Accents", "Pseudo-Bidi"].includes(name)) names.add(name);
    }
  } catch { /* Keep the common regions available on older devices. */ }
  if (current) names.add(current);
  return [...names].sort((a, b) => a.localeCompare(b)).map(name => ({ value: name, label: name }));
}
