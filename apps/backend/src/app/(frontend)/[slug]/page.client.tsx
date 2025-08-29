'use client'

import React, { useEffect, useState } from 'react'
import { useInView } from 'react-intersection-observer'
import { useHeaderTheme } from '@/providers/HeaderTheme'

export const PageClient: React.FC<{
  initialSections: unknown[] // Raw data for initial sections
  lazyLoadSectionsUrl: string
}> = ({ initialSections: _initialSections, lazyLoadSectionsUrl }) => {
  const { setHeaderTheme } = useHeaderTheme()
  const [renderedSections, setRenderedSections] = useState('') // Will store HTML string
  const [hasFetched, setHasFetched] = useState(false)

  const { ref, inView } = useInView({
    threshold: 0,
    triggerOnce: true,
  })

  useEffect(() => {
    setHeaderTheme('light')
  }, [setHeaderTheme])

  useEffect(() => {
    if (inView && !hasFetched) {
      const fetchAndRenderSections = async () => {
        try {
          const req = await fetch(lazyLoadSectionsUrl)
          const newSections = await req.json() // Get raw data

          const renderReq = await fetch('/api/render-sections', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ sections: newSections }),
          })
          const newRenderedHtml = await renderReq.text() // Get rendered HTML

          setRenderedSections(prevHtml => prevHtml + newRenderedHtml)
          setHasFetched(true)
        } catch (error) {
          console.error(error)
        }
      }

      fetchAndRenderSections()
    }
  }, [inView, hasFetched, lazyLoadSectionsUrl])

  return (
    <React.Fragment>
      <div dangerouslySetInnerHTML={{ __html: renderedSections }} />
      <div ref={ref} />
    </React.Fragment>
  )
}

export default PageClient
