import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { resolveRelative } from "../util/path"
import { defaultLanguage, getTranslations, languages } from "../util/translations"
import style from "./styles/languageSwitcher.scss"

const LanguageSwitcher: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
  const translations = getTranslations(fileData, allFiles)
  if (translations.length === 0) return null

  return (
    <nav class="language-switcher" aria-label="Idioma / Language / Idioma">
      {translations.map(({ lang, slug, current }) => (
        <a
          href={resolveRelative(fileData.slug!, slug)}
          lang={lang}
          hreflang={lang}
          title={languages[lang].name}
          aria-label={languages[lang].name}
          aria-current={current ? "true" : undefined}
          data-no-popover="true"
        >
          {lang.toUpperCase()}
        </a>
      ))}
    </nav>
  )
}

LanguageSwitcher.css = style
// A navegação SPA troca só o <body>, então o idioma do <html> precisa ser atualizado à parte.
LanguageSwitcher.afterDOMLoaded = `
document.addEventListener("nav", () => {
  const current = document.querySelector(".language-switcher [aria-current]")
  document.documentElement.lang = current?.lang ?? "${defaultLanguage}"
})
`

export default (() => LanguageSwitcher) satisfies QuartzComponentConstructor
