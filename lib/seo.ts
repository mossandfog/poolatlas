// Search snippets: Google shows about 155 characters, so longer copy is cut at a sentence,
// or failing that at a word, instead of letting Google cut or rewrite it.
export function snippet(text: string, max = 155): string {
  if (text.length <= max) return text
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g) || []
  let out = ""
  for (const s of sentences) {
    if ((out + s).trim().length > max) break
    out += s
  }
  if (out.trim().length >= 70) return out.trim()
  const cut = text.slice(0, max - 1)
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "") + "\u2026"
}
