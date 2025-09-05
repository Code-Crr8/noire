'use client'

import React, { useState } from 'react'
import { useForm } from '@payloadcms/ui';
import './ThemeImporter.scss';

interface MaterialTheme {
  seed?: string
  schemes?: {
    light?: Record<string, string>
    dark?: Record<string, string>
  }
}

const ThemeImporter: React.FC = () => {
  const [jsonInput, setJsonInput] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  const { dispatchFields } = useForm()

  const importTheme = () => {
    setError('')
    setSuccess('')
    
    try {
      const themeData: MaterialTheme = JSON.parse(jsonInput)
      
      // Validate the JSON structure
      if (!themeData.schemes?.light && !themeData.schemes?.dark) {
        throw new Error('Invalid theme JSON: Missing schemes.light or schemes.dark')
      }

      const updates: Array<{ path: string; value: any }> = []

      // Import seed color if available
      if (themeData.seed) {
        updates.push({
          path: 'theme.seed',
          value: themeData.seed
        })
      }

      // Import light scheme colors
      if (themeData.schemes?.light) {
        Object.entries(themeData.schemes.light).forEach(([colorKey, colorValue]) => {
          updates.push({
            path: `theme.lightScheme.${colorKey}`,
            value: colorValue
          })
        })
      }

      // Import dark scheme colors
      if (themeData.schemes?.dark) {
        Object.entries(themeData.schemes.dark).forEach(([colorKey, colorValue]) => {
          updates.push({
            path: `theme.darkScheme.${colorKey}`,
            value: colorValue
          })
        })
      }

      // Dispatch all updates to the form
      updates.forEach(({ path, value }) => {
        dispatchFields({
          type: 'UPDATE',
          path,
          value
        })
      })

      setSuccess(`Successfully imported ${updates.length} color values!`)
      setJsonInput('') // Clear the input after successful import
      
    } catch (err) {
      setError(`Import failed: ${err instanceof Error ? err.message : 'Invalid JSON format'}`)
    }
  }

  const clearForm = () => {
    // Clear all theme fields
    const colorRoles = [
      'primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer',
      'secondary', 'onSecondary', 'secondaryContainer', 'onSecondaryContainer',
      'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer',
      'error', 'onError', 'errorContainer', 'onErrorContainer',
      'background', 'onBackground', 'surface', 'onSurface', 'surfaceVariant', 'onSurfaceVariant',
      'outline', 'outlineVariant', 'shadow', 'scrim',
      'inverseSurface', 'inverseOnSurface', 'inversePrimary',
      'surfaceTint', 'primaryFixed', 'onPrimaryFixed', 'primaryFixedDim', 'onPrimaryFixedVariant',
      'secondaryFixed', 'onSecondaryFixed', 'secondaryFixedDim', 'onSecondaryFixedVariant',
      'tertiaryFixed', 'onTertiaryFixed', 'tertiaryFixedDim', 'onTertiaryFixedVariant',
      'surfaceDim', 'surfaceBright',
      'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer', 'surfaceContainerHigh', 'surfaceContainerHighest',
    ]

    const updates: Array<{ path: string; value: any }> = []
    
    // Clear seed
    updates.push({ path: 'theme.seed', value: '' })
    
    // Clear all light scheme colors
    colorRoles.forEach(role => {
      updates.push({ path: `theme.lightScheme.${role}`, value: '' })
    })
    
    // Clear all dark scheme colors
    colorRoles.forEach(role => {
      updates.push({ path: `theme.darkScheme.${role}`, value: '' })
    })

    // Dispatch all clear updates
    updates.forEach(({ path, value }) => {
      dispatchFields({
        type: 'UPDATE',
        path,
        value
      })
    })

    setSuccess('All theme fields cleared!')
  }

  return (
    <div className="theme-importer">
      <h4 className="theme-importer__title">
        Import Material 3 Theme
      </h4>
      
      <p className="theme-importer__description">
        Paste your Material Theme Builder JSON export here to automatically populate all color fields.
        You can generate themes at <a href="https://m3.material.io/theme-builder" target="_blank" rel="noopener noreferrer">Material Theme Builder</a>.
      </p>

      <textarea
        className="theme-importer__textarea"
        value={jsonInput}
        onChange={(e) => setJsonInput(e.target.value)}
        placeholder='Paste your Material 3 theme JSON here...'
      />

      <div className="theme-importer__actions">
        <button
          type="button"
          onClick={importTheme}
          disabled={!jsonInput.trim()}
          className="theme-importer__button theme-importer__button--import"
        >
          Import Theme
        </button>
        
        <button
          type="button"
          onClick={clearForm}
          className="theme-importer__button theme-importer__button--clear"
        >
          Clear All Fields
        </button>
      </div>

      {error && (
        <div className="theme-importer__message theme-importer__message--error">
          {error}
        </div>
      )}

      {success && (
        <div className="theme-importer__message theme-importer__message--success">
          {success}
        </div>
      )}
    </div>
  )
}

export default ThemeImporter