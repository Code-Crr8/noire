'use client'

import React, { useCallback } from 'react';
import { useField } from '@payloadcms/ui';
// Removed: import { Label } from '@payloadcms/ui/dist/forms';
import './ColorPickerField.scss';

// We define our own props interface to be safe
interface ColorPickerFieldProps {
  path: string;
  required?: boolean;
  field: {
    label?: string | React.ReactNode;
  };
}

const ColorPickerField: React.FC<ColorPickerFieldProps> = (props) => {
  const { path, required, field } = props;
  const { label } = field;
  const { value, setValue, showError, errorMessage } = useField<string>({ path });
  const isValidColor = typeof value === 'string' && /^#(?:[0-9a-fA-F]{3}){1,2}$/.test(value);

  const handleColorInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value);
  }, [setValue]);
  
  const handleTextInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    let newValue = e.target.value.trim();
    if (newValue && !newValue.startsWith('#') && /^[0-9a-fA-F]{3,6}$/.test(newValue)) {
      newValue = `#${newValue}`;
    }
    setValue(newValue);
  }, [setValue]);

  return (
    <div className="color-picker-field-container">
      {Boolean(label) && (
        <label htmlFor={path} className="field-label">
          {label}
          {required && <span className="required">*</span>}
        </label>
      )}
      
      <div className="color-picker-input-wrap">
        <input
          type="color"
          id={`${path}-color-input`}
          className="color-picker-input-widget"
          value={isValidColor ? value : '#000000'} 
          onChange={handleColorInputChange}
        />
        <input
          type="text"
          id={path}
          className="color-picker-input-text"
          value={value || ''}
          onChange={handleTextInputChange}
          placeholder="#RRGGBB"
        />
      </div>

      {showError && <div className="field-error">{errorMessage}</div>}
    </div>
  );
};

export default ColorPickerField;