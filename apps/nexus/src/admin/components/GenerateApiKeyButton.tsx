'use client'

import React, { useCallback } from 'react'
import { Button, TextInput } from '@payloadcms/ui'
import { useField, useAuth } from '@payloadcms/ui'
import type { FieldClientComponent } from 'payload'

// Simple utility to generate a random string for the API key
const generateRandomString = (length = 32) => {
  let result = ''
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  const charactersLength = characters.length
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength))
  }
  return result
}

const GenerateApiKeyButton: FieldClientComponent = (props) => {
  const { path, label, required, readOnly } = props
  const { user } = useAuth()
  
  // Ensure path is a string, fallback to 'apiKey' if not provided or invalid
  const fieldPath = typeof path === 'string' ? path : 'apiKey'
  
  // Type guard the other props
  const fieldLabel = typeof label === 'string' ? label : 'API Key'
  const isRequired = typeof required === 'boolean' ? required : false
  const isReadOnly = typeof readOnly === 'boolean' ? readOnly : false
  
  const { value, setValue } = useField({ path: fieldPath })

  const handleGenerateApiKey = useCallback(() => {
    const newApiKey = generateRandomString(48) // Generate a longer key
    setValue(newApiKey)
  }, [setValue])

  // Only show to admins
  if (!user || user.role !== 'admin') {
    return null
  }

  return (
    <div style={{ marginBottom: '20px' }}>
      <TextInput
        path={fieldPath}
        label={fieldLabel}
        readOnly={isReadOnly}
        required={isRequired}
        onChange={() => {}}
        value={typeof value === 'string' ? value : ''}
      />
      <Button 
        onClick={handleGenerateApiKey} 
        buttonStyle="secondary" 
      >
        Generate API Key
      </Button>
    </div>
  )
}

export default GenerateApiKeyButton