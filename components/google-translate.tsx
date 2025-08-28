"use client"

import { useEffect } from "react"

declare global {
  interface Window {
    googleTranslateElementInit?: () => void
    google?: {
      translate?: {
        TranslateElement?: {
          new (
            options: {
              pageLanguage: string
              layout: string
              multilanguagePage: boolean
              autoDisplay: boolean
            },
            element: string,
          ): unknown
          InlineLayout?: {
            HORIZONTAL?: string
          }
        }
      }
    }
    adminModeChange?: (enabled: boolean) => void
  }
}

export function GoogleTranslate() {
  useEffect(() => {
    // 번역 스크립트 삽입
    const script = document.createElement("script")
    script.src = "//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
    script.async = true
    document.head.appendChild(script)

    // 위젯 초기화
    window.googleTranslateElementInit = () => {
      const target = document.getElementById("google_translate_element")
      if (!target) return

      if (typeof window.google === "undefined" || !window.google.translate) return

      new window.google.translate.TranslateElement(
        {
          pageLanguage: "ko",
          layout: window.google.translate.TranslateElement!.InlineLayout!.HORIZONTAL!,
          multilanguagePage: true,
          autoDisplay: false,
        },
        "google_translate_element",
      )
    }

    // 언어 매핑 + 피드백 제거
    function startLanguageMapping() {
      const languageMap: { [key: string]: string } = {
        Korean: "Korea - 한국어",
        English: "USA - English",
        Spanish: "Spain - Español",
        French: "France - Français",
        German: "Germany - Deutsch",
        Italian: "Italy - Italiano",
        Portuguese: "Portugal - Português",
        Russian: "Russia - Русский",
        Japanese: "Japan - 日本語",
        "Chinese (Simplified)": "China - 中文(简体)",
        "Chinese (Traditional)": "Taiwan - 中文(繁體)",
        Arabic: "Saudi Arabia - العربية",
        Hindi: "India - हिन्दी",
        Bengali: "Bangladesh - বাংলা",
        Urdu: "Pakistan - اردو",
        Turkish: "Turkey - Türkçe",
        Vietnamese: "Vietnam - Tiếng Việt",
        Persian: "Iran - فارسی",
        Polish: "Poland - Polski",
        Dutch: "Netherlands - Nederlands",
        Indonesian: "Indonesia - Bahasa Indonesia",
        Thai: "Thailand - ไทย",
        Malay: "Malaysia - Bahasa Melayu",
        Hebrew: "Israel - עברית",
        Swedish: "Sweden - Svenska",
        Norwegian: "Norway - Norsk",
        Danish: "Denmark - Dansk",
        Finnish: "Finland - Suomi",
        Czech: "Czech Republic - Čeština",
        Hungarian: "Hungary - Magyar",
        Romanian: "Romania - Română",
        Bulgarian: "Bulgaria - Български",
        Greek: "Greece - Ελληνικά",
        Ukrainian: "Ukraine - Українська",
        Slovak: "Slovakia - Slovenčina",
        Croatian: "Croatia - Hrvatski",
        Serbian: "Serbia - Српски",
        Slovenian: "Slovenia - Slovenščina",
        Lithuanian: "Lithuania - Lietuvių",
        Latvian: "Latvia - Latviešu",
        Estonian: "Estonia - Eesti",
        Georgian: "Georgia - ქართული",
        Armenian: "Armenia - Հայերեն",
        Azerbaijani: "Azerbaijan - Azərbaycan",
        Kazakh: "Kazakhstan - Қазақ тілі",
        Uzbek: "Uzbekistan - Oʻzbek",
        Mongolian: "Mongolia - Монгол",
        Swahili: "Kenya - Kiswahili",
        Afrikaans: "South Africa - Afrikaans",
        Zulu: "South Africa - isiZulu",
        Xhosa: "South Africa - isiXhosa",
        Amharic: "Ethiopia - አማርኛ",
        Filipino: "Philippines - Filipino",
        Tamil: "India - தமிழ்",
        Telugu: "India - తెలుగు",
        Kannada: "India - ಕನ್ನಡ",
        Marathi: "India - मराठी",
      }

      function updateLanguageOptions() {
        try {
          const combo = document.querySelector(".goog-te-combo") as HTMLSelectElement
          if (combo && combo.options) {
            Array.from(combo.options).forEach((option) => {
              const text = option.text.trim()
              const matchKey = Object.keys(languageMap).find((key) => text.startsWith(key) || text.includes(key))

              if (matchKey && !(option as HTMLOptionElement).dataset.updated) {
                option.text = languageMap[matchKey]
                ;(option as HTMLOptionElement).dataset.updated = "true"
              }
            })
          }
        } catch (error) {
          console.error("Language options update error:", error)
        }
      }

      function hideFeedbackElements() {
        const feedbackSelectors = [
          ".goog-te-balloon-frame",
          ".goog-te-ftab",
          ".goog-te-ftab-float",
          ".goog-tooltip",
          ".goog-tooltip-popup",
          ".goog-te-banner-frame",
          ".goog-te-spinner-pos",
        ]
        feedbackSelectors.forEach((selector) => {
          document.querySelectorAll(selector).forEach((el) => {
            ;(el as HTMLElement).style.display = "none"
            ;(el as HTMLElement).style.visibility = "hidden"
            ;(el as HTMLElement).style.opacity = "0"
          })
        })
      }

      function retryLanguageMapping() {
        const combo = document.querySelector(".goog-te-combo")
        if (combo && (combo as HTMLSelectElement).options.length > 1) {
          startLanguageMapping()
        } else {
          setTimeout(retryLanguageMapping, 3000)
        }
      }

      // 첫 실행
      setTimeout(() => {
        updateLanguageOptions()
        hideFeedbackElements()
      }, 1000)

      // 반복 차단
      setInterval(hideFeedbackElements, 2000)

      // 클릭 후에도 차단
      document.addEventListener("click", (e) => {
        if ((e.target as Element)?.closest(".goog-te-combo, .goog-te-menu2")) {
          setTimeout(hideFeedbackElements, 200)
        }
      })
    }

    // 관리자 모드 토글
    function handleAdminModeChange(enabled: boolean) {
      if (enabled) {
        // 관리자 모드 → 번역기 제거
        try {
          document.documentElement.setAttribute("translate", "no")
          document.body.setAttribute("translate", "no")

          const elements = document.querySelectorAll(
            ".goog-te-combo, .goog-te-gadget, .skiptranslate, iframe[src*='translate']",
          )
          elements.forEach((el) => {
            const e = el as HTMLElement
            e.style.display = "none"
            e.style.visibility = "hidden"
            e.style.opacity = "0"
            e.style.pointerEvents = "none"
          })

          if (window.google) {
            ;(window.google as any).translate = {
              TranslateElement: () => null,
            }
          }
        } catch (error) {
          console.error("Admin mode enable error:", error)
        }
      } else {
        // 일반 사용자 → 복원
        try {
          document.documentElement.removeAttribute("translate")
          document.body.removeAttribute("translate")

          const elements = document.querySelectorAll(".goog-te-combo, .goog-te-gadget, .skiptranslate")
          elements.forEach((el) => {
            const e = el as HTMLElement
            e.style.display = ""
            e.style.visibility = ""
            e.style.opacity = ""
            e.style.pointerEvents = ""
          })

          setTimeout(() => {
            if (typeof window.googleTranslateElementInit === "function") {
              window.googleTranslateElementInit()
            }
          }, 500)
        } catch (error) {
          console.error("Admin mode disable error:", error)
        }
      }
    }

    window.adminModeChange = handleAdminModeChange

    function retryLanguageMapping() {
      const combo = document.querySelector(".goog-te-combo")
      if (combo && (combo as HTMLSelectElement).options.length > 1) {
        startLanguageMapping()
      } else {
        setTimeout(retryLanguageMapping, 3000)
      }
    }

    // 페이지 로드 시 위젯 존재하면 시작
    window.addEventListener("load", () => {
      setTimeout(() => {
        retryLanguageMapping()
      }, 2000)
    })

    return () => {
      const existingScript = document.querySelector('script[src*="translate.google.com"]')
      if (existingScript) document.head.removeChild(existingScript)
    }
  }, [])

  return null
}
