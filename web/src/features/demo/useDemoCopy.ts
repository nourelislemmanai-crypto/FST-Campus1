import { useLanguage } from '../i18n'
import { demoTranslations } from '../i18n/demoTranslations'

export function useDemoCopy() {
  const { language, isRtl } = useLanguage()

  return {
    language,
    isRtl,
    copy: demoTranslations[language],
  }
}
