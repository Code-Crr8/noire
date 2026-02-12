'use client'

import React from 'react';
import { cn } from '@/utilities/ui'
import './Material3ColorDiagram.scss';

// Define a type for the color object to avoid implicit 'any'
interface ColorInfo {
  name: string;
  bg: string;
  text: string;
}

interface Material3ColorDiagramProps {
  // We expect the colors from a scheme group, e.g., `lightScheme`
  colors: {
    [key: string]: string | undefined;
  };
}

const Material3ColorDiagram: React.FC<Material3ColorDiagramProps> = ({ colors }) => {
  // Helper to get color with a fallback, and ensure it's a valid hex for styling
  const getColor = (name: string, fallback: string) => {
    const color = colors[name];
    // Ensure the color is a valid hex string, otherwise use fallback
    return typeof color === 'string' && /^#(?:[0-9a-fA-F]{3}){1,2}$/.test(color) ? color : fallback;
  };

  const colorGroups = [
    {
      name: 'Primary',
      colors: [
        { name: 'Primary',              bg: getColor('primary', '#6750A4'),              text: getColor('onPrimary', '#FFFFFF') },
        { name: 'On Primary',           bg: getColor('onPrimary', '#FFFFFF'),           text: getColor('primary', '#6750A4') },
        { name: 'Primary Container',    bg: getColor('primaryContainer', '#EADDFF'),    text: getColor('onPrimaryContainer', '#21005D') },
        { name: 'On Primary Container', bg: getColor('onPrimaryContainer', '#21005D'), text: getColor('primaryContainer', '#EADDFF') },
      ]
    },
    {
      name: 'Secondary',
      colors: [
        { name: 'Secondary',            bg: getColor('secondary', '#625B71'),            text: getColor('onSecondary', '#FFFFFF') },
        { name: 'On Secondary',         bg: getColor('onSecondary', '#FFFFFF'),         text: getColor('secondary', '#625B71') },
        { name: 'Secondary Container',  bg: getColor('secondaryContainer', '#E8DEF8'),  text: getColor('onSecondaryContainer', '#1D192B') },
        { name: 'On Secondary Container', bg: getColor('onSecondaryContainer', '#1D192B'), text: getColor('secondaryContainer', '#E8DEF8') }
      ]
    },
    {
      name: 'Tertiary',
      colors: [
        { name: 'Tertiary',             bg: getColor('tertiary', '#7D5260'),             text: getColor('onTertiary', '#FFFFFF') },
        { name: 'On Tertiary',          bg: getColor('onTertiary', '#FFFFFF'),          text: getColor('tertiary', '#7D5260') },
        { name: 'Tertiary Container',   bg: getColor('tertiaryContainer', '#FFD8E4'),   text: getColor('onTertiaryContainer', '#31111D') },
        { name: 'On Tertiary Container',  bg: getColor('onTertiaryContainer', '#31111D'),  text: getColor('tertiaryContainer', '#FFD8E4') }
      ]
    },
    {
      name: 'Error',
      colors: [
        { name: 'Error',                bg: getColor('error', '#B3261E'),                text: getColor('onError', '#FFFFFF') },
        { name: 'On Error',             bg: getColor('onError', '#FFFFFF'),             text: getColor('error', '#B3261E') },
        { name: 'Error Container',      bg: getColor('errorContainer', '#F9DEDC'),      text: getColor('onErrorContainer', '#410E0B') },
        { name: 'On Error Container',   bg: getColor('onErrorContainer', '#410E0B'),   text: getColor('errorContainer', '#F9DEDC') }
      ]
    }
  ];

  const fixedColors = [
    { name: 'Primary Fixed',              bg: getColor('primaryFixed', '#EADDFF'),              text: getColor('onPrimaryFixed', '#21005D') },
    { name: 'Primary Fixed Dim',          bg: getColor('primaryFixedDim', '#D0BCFF'),          text: getColor('onPrimaryFixed', '#21005D') },
    { name: 'On Primary Fixed',           bg: getColor('onPrimaryFixed', '#21005D'),           text: getColor('primaryFixed', '#EADDFF') },
    { name: 'On Primary Fixed Variant',   bg: getColor('onPrimaryFixedVariant', '#4F378B'),   text: getColor('primaryFixed', '#EADDFF') },
    
    { name: 'Secondary Fixed',            bg: getColor('secondaryFixed', '#E8DEF8'),            text: getColor('onSecondaryFixed', '#1D192B') },
    { name: 'Secondary Fixed Dim',        bg: getColor('secondaryFixedDim', '#CCC2DC'),        text: getColor('onSecondaryFixed', '#1D192B') },
    { name: 'On Secondary Fixed',         bg: getColor('onSecondaryFixed', '#1D192B'),         text: getColor('secondaryFixed', '#E8DEF8') },
    { name: 'On Secondary Fixed Variant', bg: getColor('onSecondaryFixedVariant', '#4A4458'), text: getColor('secondaryFixed', '#E8DEF8') },
    
    { name: 'Tertiary Fixed',             bg: getColor('tertiaryFixed', '#FFD8E4'),             text: getColor('onTertiaryFixed', '#31111D') },
    { name: 'Tertiary Fixed Dim',         bg: getColor('tertiaryFixedDim', '#EFB8C8'),         text: getColor('onTertiaryFixed', '#31111D') },
    { name: 'On Tertiary Fixed',          bg: getColor('onTertiaryFixed', '#31111D'),          text: getColor('tertiaryFixed', '#FFD8E4') },
    { name: 'On Tertiary Fixed Variant',  bg: getColor('onTertiaryFixedVariant', '#633B48'),  text: getColor('tertiaryFixed', '#FFD8E4') }
  ];

  const surfaceColors = [
    { name: 'Surface Dim',        bg: getColor('surfaceDim', '#DED8E1'),        text: getColor('onSurface', '#1D1B20') },
    { name: 'Surface',            bg: getColor('surface', '#FEF7FF'),            text: getColor('onSurface', '#1D1B20') },
    { name: 'Surface Bright',     bg: getColor('surfaceBright', '#FEF7FF'),     text: getColor('onSurface', '#1D1B20') },
    { name: 'Inverse Surface',    bg: getColor('inverseSurface', '#322F35'),    text: getColor('inverseOnSurface', '#F5EFF7') },
    { name: 'Inverse On Surface', bg: getColor('inverseOnSurface', '#F5EFF7'), text: getColor('inverseSurface', '#322F35') },
    { name: 'Inverse Primary',    bg: getColor('inversePrimary', '#D0BCFF'),    text: getColor('onPrimaryContainer', '#21005D') }
  ];

  const surfaceContainerColors = [
    { name: 'Surface Container Lowest',  bg: getColor('surfaceContainerLowest', '#FFFFFF'),  text: getColor('onSurface', '#1D1B20') },
    { name: 'Surface Container Low',     bg: getColor('surfaceContainerLow', '#F7F2FA'),     text: getColor('onSurface', '#1D1B20') },
    { name: 'Surface Container',         bg: getColor('surfaceContainer', '#F3EDF7'),         text: getColor('onSurface', '#1D1B20') },
    { name: 'Surface Container High',    bg: getColor('surfaceContainerHigh', '#ECE6F0'),    text: getColor('onSurface', '#1D1B20') },
    { name: 'Surface Container Highest', bg: getColor('surfaceContainerHighest', '#E6E0E9'), text: getColor('onSurface', '#1D1B20') }
  ];

  const additionalColors = [
    { name: 'On Surface',         bg: getColor('onSurface', '#1D1B20'),         text: getColor('surface', '#FEF7FF') },
    { name: 'On Surface Variant', bg: getColor('onSurfaceVariant', '#49454F'), text: getColor('surfaceVariant', '#E7E0EC') },
    { name: 'Outline',            bg: getColor('outline', '#79747E'),            text: getColor('surface', '#FEF7FF') },
    { name: 'Outline Variant',    bg: getColor('outlineVariant', '#CAC4D0'),    text: getColor('onSurfaceVariant', '#49454F') },
    { name: 'Scrim',              bg: getColor('scrim', '#000000'),              text: '#FFFFFF' },
    { name: 'Shadow',             bg: getColor('shadow', '#000000'),             text: '#FFFFFF' }
  ];

  // Typed the props for ColorBlock and used cn for conditional classes
  const ColorBlock = ({ color }: { color: ColorInfo }) => (
    <div
      className={cn('color-block', { 'color-block--bordered': color.bg === '#FFFFFF' })}
      style={{ backgroundColor: color.bg, color: color.text }}
    >
      <div>{color.name}</div>
      <div className="color-block__hex">{color.bg}</div>
    </div>
  );

  return (
    <div className="m3-diagram">
      <h2 className="m3-diagram__main-title">
        Material 3 Color Scheme
      </h2>
      
      {/* Primary Color Groups */}
      <div className="m3-diagram__grid m3-diagram__grid--groups">
        {colorGroups.map((group) => (
          <div key={group.name}>
            <h3 className="m3-diagram__group-title">
              {group.name}
            </h3>
            <div className="m3-diagram__color-list">
              {group.colors.map((color) => (
                <ColorBlock key={color.name} color={color} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Fixed Colors */}
      <div className="m3-diagram__section">
        <h3 className="m3-diagram__section-title">
          Fixed Colors
        </h3>
        <div className="m3-diagram__grid">
          {fixedColors.map((color) => (
            <ColorBlock key={color.name} color={color} />
          ))}
        </div>
      </div>

      {/* Surface Colors */}
      <div className="m3-diagram__section">
        <h3 className="m3-diagram__section-title">
          Surface Colors
        </h3>
        <div className="m3-diagram__grid m3-diagram__grid--bottom-margin">
          {surfaceColors.map((color) => (
            <ColorBlock key={color.name} color={color} />
          ))}
        </div>
        
        <h4 className="m3-diagram__group-title">
          Surface Container Variants
        </h4>
        <div className="m3-diagram__grid">
          {surfaceContainerColors.map((color) => (
            <ColorBlock key={color.name} color={color} />
          ))}
        </div>
      </div>

      {/* Additional Colors */}
      <div className="m3-diagram__section">
        <h3 className="m3-diagram__section-title">
          Additional Colors
        </h3>
        <div className="m3-diagram__grid">
          {additionalColors.map((color) => (
            <ColorBlock key={color.name} color={color} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Material3ColorDiagram;