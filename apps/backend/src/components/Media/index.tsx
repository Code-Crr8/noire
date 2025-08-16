'use client'

import React from 'react'
import Image from 'next/image'

import { getMediaUrl } from '@/utilities/getMediaUrl'
import { cn } from '@/utilities/ui'

import type { Media as MediaType } from '@/payload-types'

export interface MediaProps extends React.HTMLAttributes<HTMLDivElement> {
  resource: number | MediaType
  size?: string
  priority?: boolean
  className?: string
  imgClassName?: string
}

export const Media: React.FC<MediaProps> = ({
  resource,
  size,
  priority,
  className,
  imgClassName,
}) => {
  const mediaUrl =
    resource && typeof resource !== 'number' && getMediaUrl(resource)

  if (!mediaUrl) {
    return <div className="w-full h-full bg-gray-200" />
  }

  return (
    <div className={cn('relative w-full h-full', className)}>
      <Image
        src={mediaUrl}
        alt={(resource as MediaType).alt || 'Media'}
        sizes={size || '100vw'}
        priority={priority}
        className={cn('absolute inset-0 w-full h-full object-cover', imgClassName)}
        fill
      />
    </div>
  )
}
