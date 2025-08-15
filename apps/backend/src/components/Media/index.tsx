import React from 'react';

interface MediaProps {
  src: string;
  alt: string;
  lqip?: string;
}

const MediaComponent: React.FC<MediaProps> = ({
  src,
  alt,
  lqip,
}) => {
  const [loaded, setLoaded] = React.useState(false);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {lqip && !loaded && (
        <img
          src={lqip}
          alt={alt}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            filter: 'blur(16px)',
            transition: 'filter 0.5s ease-out',
            objectFit: 'cover',
          }}
        />
      )}
      <img
        src={src}
        alt={alt}
        onLoad={() => setLoaded(true)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: loaded ? 1 : 0,
          transition: 'opacity 0.5s ease-in',
        }}
      />
    </div>
  );
};

export default MediaComponent;
