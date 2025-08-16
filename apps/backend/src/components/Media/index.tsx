import React from 'react';
import Image from 'next/image';

type MediaProps = {
  imgClassName?: string;
  resource: any;
  src?: any;
};

export const Media: React.FC<MediaProps> = ({ imgClassName, resource, src }) => {
  const isVideo = resource?.mimeType?.startsWith('video');

  if (isVideo) {
    return (
      <video controls className={imgClassName}>
        <source src={resource.url} type={resource.mimeType} />
        Your browser does not support the video tag.
      </video>
    );
  }

  return (
    <Image
      src={src || resource.url}
      alt={resource.alt || 'Media'}
      className={imgClassName}
      width={resource.width}
      height={resource.height}
    />
  );
};
