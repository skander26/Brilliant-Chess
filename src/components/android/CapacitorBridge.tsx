"use client"

import { useEffect } from "react"
import { Capacitor } from "@capacitor/core"
import { App } from "@capacitor/app"
import { StatusBar, Style } from "@capacitor/status-bar"

export default function CapacitorBridge() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return

    let removeListener: (() => Promise<void>) | undefined

    ;(async () => {
      try {
        await StatusBar.setStyle({ style: Style.Dark })
        await StatusBar.setBackgroundColor({ color: "#302E2B" })
      } catch {
        // Ignore if status bar styling is unsupported on this Android version
      }

      try {
        const handle = await App.addListener("backButton", ({ canGoBack }) => {
          if (canGoBack && window.location.pathname !== "/") {
            window.history.back()
          } else {
            App.exitApp()
          }
        })
        removeListener = () => handle.remove()
      } catch {
        // Ignore listener registration errors outside native runtime
      }
    })()

    return () => {
      removeListener?.()
    }
  }, [])

  return null
}
