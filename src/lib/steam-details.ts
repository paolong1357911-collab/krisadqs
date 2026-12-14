import { parseDocument } from "htmlparser2";

/** Convert Steam markup to readable text; never execute or render remote HTML. */
export function steamReadableText(html: unknown): string {
  if (typeof html !== "string") return "";
  const document = parseDocument(html.slice(0, 200_000));
  function visit(node: (typeof document.children)[number]): string {
    if (node.type === "text") return node.data;
    if (!("children" in node)) return "";
    if ("name" in node && ["script", "style", "iframe", "object"].includes(node.name)) return "";
    const content = node.children.map(visit).join("");
    if (!("name" in node)) return content;
    if (node.name === "br") return "\n";
    if (node.name === "li") return `\n• ${content.trim()}\n`;
    if (["p", "div", "ul", "ol", "h1", "h2", "h3", "h4"].includes(node.name)) return `\n${content}\n`;
    return content;
  }
  return document.children.map(visit).join("").replace(/[\t \r]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

export interface SteamDetailsSource {
  pc_requirements?: { minimum?: string; recommended?: string } | unknown[];
  categories?: Array<{ id?: number; description?: string }>;
  about_the_game?: string;
}

export function steamGameDetails(source: SteamDetailsSource) {
  const requirements = Array.isArray(source.pc_requirements) ? undefined : source.pc_requirements;
  return {
    minimumRequirements: steamReadableText(requirements?.minimum),
    recommendedRequirements: steamReadableText(requirements?.recommended),
    aboutTheGame: steamReadableText(source.about_the_game),
    steamFeatures: [...new Set((source.categories ?? []).map(item => steamReadableText(item.description)).filter(Boolean))].slice(0, 60),
  };
}