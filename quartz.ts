import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { ignoreOriginalLinks } from "./quartz/util/translations"

const config = await loadQuartzConfig()
config.plugins.transformers.unshift(ignoreOriginalLinks)

// `npm run preview` mostra também os rascunhos, para revisar antes de publicar.
if (process.env.QUARTZ_DRAFTS) {
  config.plugins.filters = config.plugins.filters.filter((f) => f.name !== "RemoveDrafts")
}

export default config
export const layout = await loadQuartzLayout()
