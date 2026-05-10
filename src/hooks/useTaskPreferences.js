import { useEffect, useState } from 'react'

export const useTaskTheme = () => {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('appTheme') || localStorage.getItem('taskTheme') || 'dark'
  })


  useEffect(() => {
    localStorage.setItem('appTheme', theme)
    document.documentElement.dataset.theme = theme
    document.body.dataset.theme = theme
  }, [theme])

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'))
  }

  return {
    theme,
    isLightTheme: theme === 'light',
    toggleTheme
  }
}

export const useTaskViewMode = () => {
  const [viewMode, setViewMode] = useState(() => localStorage.getItem('taskViewMode') || 'card')

  useEffect(() => {
    localStorage.setItem('taskViewMode', viewMode)
  }, [viewMode])

  const showCardView = () => setViewMode('card')
  const showTableView = () => setViewMode('table')

  return {
    viewMode,
    isTableView: viewMode === 'table',
    showCardView,
    showTableView
  }
}
