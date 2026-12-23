import { QuartzPluginData } from "../plugins/vfile"
import { QuartzTransformerPluginInstance } from "../plugins/types"
import { FilePath, FullSlug, slugifyFilePath } from "./path"

/**
 * Traduções de posts.
 *
 * Uma tradução é um arquivo comum com duas propriedades no frontmatter:
 *   lang: en
 *   original: "[[Nome do post em português]]"
 *
 * Posts sem `lang` são considerados escritos no idioma padrão. Rascunhos (`draft: true`)
 * são removidos antes da renderização, então só traduções aprovadas aparecem aqui.
 */
export const languages = {
  pt: { locale: "pt-BR", name: "Português" },
  en: { locale: "en-US", name: "English" },
  es: { locale: "es-ES", name: "Español" },
} as const

export type Language = keyof typeof languages
export const defaultLanguage: Language = "pt"

export interface Translation {
  lang: Language
  slug: FullSlug
  current: boolean
}

export function getLanguage(file: QuartzPluginData): Language {
  const lang = file.frontmatter?.lang
  return typeof lang === "string" && lang in languages ? (lang as Language) : defaultLanguage
}

// NFC porque o macOS pode devolver nomes de arquivo com acentos decompostos.
const normalize = (path: string) => path.normalize("NFC").replace(/\.md$/, "")

function getOriginalRef(file: QuartzPluginData): string | undefined {
  const original = file.frontmatter?.original
  if (typeof original !== "string" || original.trim() === "") return undefined
  return normalize(
    original
      .trim()
      .replace(/^\[\[|\]\]$/g, "")
      .split(/[|#]/)[0]
      .trim(),
  )
}

function findOriginal(
  file: QuartzPluginData,
  allFiles: QuartzPluginData[],
): QuartzPluginData | undefined {
  const ref = getOriginalRef(file)
  if (!ref) return file
  const candidates = allFiles.filter((f) => f.relativePath && !getOriginalRef(f))
  return (
    candidates.find((f) => normalize(f.relativePath!) === ref) ??
    candidates.find((f) => normalize(f.relativePath!).endsWith(`/${ref}`))
  )
}

/** Todas as versões publicadas de um post, ou lista vazia se só existir uma. */
export function getTranslations(
  file: QuartzPluginData,
  allFiles: QuartzPluginData[],
): Translation[] {
  const original = findOriginal(file, allFiles)
  if (!original?.slug) return []

  const versions = new Map<Language, FullSlug>([[getLanguage(original), original.slug]])
  for (const candidate of allFiles) {
    if (!candidate.slug || !getOriginalRef(candidate)) continue
    if (findOriginal(candidate, allFiles)?.slug !== original.slug) continue
    versions.set(getLanguage(candidate), candidate.slug)
  }
  if (versions.size < 2) return []

  return (Object.keys(languages) as Language[])
    .filter((lang) => versions.has(lang))
    .map((lang) => ({
      lang,
      slug: versions.get(lang)!,
      current: versions.get(lang) === file.slug,
    }))
}

/**
 * O link em `original` serve para navegar no Obsidian e ligar as versões no seletor de idioma. Sem isto,
 * cada tradução também viraria backlink (e aresta no grafo) do post em português.
 * Precisa rodar antes do crawl-links, que é quem lê `frontmatterLinks`.
 */
export const ignoreOriginalLinks: QuartzTransformerPluginInstance = {
  name: "IgnoreOriginalLinks",
  htmlPlugins: () => [
    () => (_tree, file) => {
      const ref = getOriginalRef(file.data)
      const data = file.data as { frontmatterLinks?: string[] }
      if (!ref || !data.frontmatterLinks) return
      const target = slugifyFilePath(`${ref}.md` as FilePath)
      data.frontmatterLinks = data.frontmatterLinks.filter(
        (link) => link.normalize("NFC") !== target,
      )
    },
  ],
}
