import React from 'react'

import { FilterProvider } from './FilterProvider'
import { HeaderThemeProvider } from './HeaderTheme'
import { ThemeProvider } from './Theme'

export const Providers: React.FC<{
  children: React.ReactNode
}> = ({ children }) => {
  return (
    <ThemeProvider>
      <HeaderThemeProvider>
        <FilterProvider>{children}</FilterProvider>
      </HeaderThemeProvider>
    </ThemeProvider>
  )
}
