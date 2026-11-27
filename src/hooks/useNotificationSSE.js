import { useEffect, useRef } from 'react'
import { fetchEventSource } from '@microsoft/fetch-event-source'

/**
 * Custom hook untuk mengelola koneksi Server-Sent Events (SSE) notifikasi
 * @param {Object} options
 * @param {Function} options.onNotification - Callback yang dipanggil saat ada event notification.created
 * @param {boolean} options.enabled - Status apakah koneksi SSE harus aktif (misal user sudah login)
 */
export function useNotificationSSE({ onNotification, enabled = true }) {
  const onNotificationRef = useRef(onNotification)
  onNotificationRef.current = onNotification

  const abortControllerRef = useRef(null)
  const retryTimeoutRef = useRef(null)
  const retryDelayRef = useRef(1000) // Jeda awal reconnect 1 detik

  useEffect(() => {
    const token = localStorage.getItem('inotal_token')

    if (!enabled || !token) {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
        abortControllerRef.current = null
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current)
        retryTimeoutRef.current = null
      }
      return
    }

    let isSubscribed = true
    const abortController = new AbortController()
    abortControllerRef.current = abortController

    const connectSSE = async () => {
      try {
        await fetchEventSource('/api/notifications/stream', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'text/event-stream',
          },
          signal: abortController.signal,
          openWhenHidden: true,
          async onopen(response) {
            if (response.ok && response.headers.get('content-type')?.includes('text/event-stream')) {
              // Koneksi berhasil, reset jeda reconnect
              retryDelayRef.current = 1000
              return
            }
            if (response.status === 401 || response.status === 403) {
              // Token kedaluwarsa atau tidak valid, hentikan reconnect
              abortController.abort()
              return
            }
            throw new Error(`SSE stream failed with status ${response.status}`)
          },
          onmessage(event) {
            if (event.event === 'notification.created') {
              try {
                const data = JSON.parse(event.data)
                if (onNotificationRef.current) {
                  onNotificationRef.current(data)
                }
              } catch (err) {
                console.error('[SSE] Gagal parse event data:', err)
              }
            }
          },
          onclose() {
            if (!isSubscribed) return
            // Reconnect jika server menutup koneksi secara tak terduga
            scheduleReconnect()
          },
          onerror(err) {
            if (!isSubscribed) return
            // Tangani reconnect bertahap (exponential backoff)
            scheduleReconnect()
            // Throw agar fetchEventSource tidak melakukan retry internal default tanpa kontrol
            throw err
          },
        })
      } catch {
        if (isSubscribed) {
          scheduleReconnect()
        }
      }
    }

    const scheduleReconnect = () => {
      if (!isSubscribed) return
      if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current)

      const delay = retryDelayRef.current
      // Exponential backoff dengan batasan maksimum 30 detik
      retryDelayRef.current = Math.min(retryDelayRef.current * 2, 30000)

      retryTimeoutRef.current = setTimeout(() => {
        if (isSubscribed && localStorage.getItem('inotal_token')) {
          connectSSE()
        }
      }, delay)
    }

    connectSSE()

    return () => {
      isSubscribed = false
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
        abortControllerRef.current = null
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current)
        retryTimeoutRef.current = null
      }
    }
  }, [enabled])
}
