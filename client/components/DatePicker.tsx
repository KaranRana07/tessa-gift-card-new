import React, { useState, useEffect } from 'react'
import { Popover, Transition } from '@headlessui/react'
import { Calendar, ChevronLeft, ChevronRight, X, ChevronDown } from 'lucide-react'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, startOfWeek, endOfWeek, isToday, setYear, setMonth } from 'date-fns'
import { cn } from '../lib/utils'

interface DatePickerProps {
  value?: string // YYYY-MM-DD format
  onChange?: (date: string) => void
  placeholder?: string
  label?: string
  error?: string
  disabled?: boolean
  className?: string
  minDate?: string | Date
  maxDate?: string | Date
}

export const DatePicker: React.FC<DatePickerProps> = ({
  value,
  onChange,
  placeholder = 'Select date',
  label,
  error,
  disabled = false,
  className,
  minDate,
  maxDate,
}) => {
  const [currentMonth, setCurrentMonth] = useState(() => {
    return value ? new Date(value) : new Date()
  })
  const [showYearPicker, setShowYearPicker] = useState(false)
  const [showMonthPicker, setShowMonthPicker] = useState(false)

  const selectedDate = value ? new Date(value) : null
  const minDateObj = minDate ? (typeof minDate === 'string' ? new Date(minDate) : minDate) : null
  const maxDateObj = maxDate ? (typeof maxDate === 'string' ? new Date(maxDate) : maxDate) : null

  // Update current month when value changes externally
  useEffect(() => {
    if (value) {
      setCurrentMonth(new Date(value))
    }
  }, [value])

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showYearPicker || showMonthPicker) {
        const target = event.target as HTMLElement
        if (!target.closest('.date-picker-dropdown')) {
          setShowYearPicker(false)
          setShowMonthPicker(false)
        }
      }
    }

    if (showYearPicker || showMonthPicker) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }
  }, [showYearPicker, showMonthPicker])

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 }) // Monday
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd })

  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  const handleDateSelect = (date: Date, close: () => void) => {
    if (onChange) {
      const dateString = format(date, 'yyyy-MM-dd')
      onChange(dateString)
    }
    close()
  }

  const handlePreviousMonth = () => {
    setCurrentMonth(subMonths(currentMonth, 1))
  }

  const handleNextMonth = () => {
    setCurrentMonth(addMonths(currentMonth, 1))
  }

  const handleYearSelect = (year: number) => {
    setCurrentMonth(setYear(currentMonth, year))
    setShowYearPicker(false)
  }

  const handleMonthSelect = (month: number) => {
    setCurrentMonth(setMonth(currentMonth, month))
    setShowMonthPicker(false)
  }

  // Generate years for dropdown (100 years back from current year)
  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 100 }, (_, i) => currentYear - i)
  
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  const isDateDisabled = (date: Date) => {
    if (minDateObj) {
      const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate())
      const minDateOnly = new Date(minDateObj.getFullYear(), minDateObj.getMonth(), minDateObj.getDate())
      if (dateOnly < minDateOnly) return true
    }
    if (maxDateObj) {
      const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate())
      const maxDateOnly = new Date(maxDateObj.getFullYear(), maxDateObj.getMonth(), maxDateObj.getDate())
      if (dateOnly > maxDateOnly) return true
    }
    return false
  }

  const formatDisplayDate = (dateString?: string) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return format(date, 'MMM dd, yyyy')
  }

  const clearDate = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (onChange) {
      onChange('')
    }
  }

  return (
    <div className={cn('space-y-2', className)}>
      {label && (
        <label className="text-sm font-lora font-medium leading-[22px] tracking-[-0.084px] text-[#313131]">
          {label}
        </label>
      )}
      <Popover className="relative">
        {({ open }) => (
          <>
            <Popover.Button
              disabled={disabled}
              className={cn(
                'w-full h-[52px] px-4 border border-[rgba(157,53,103,0.5)] rounded focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] text-[#322D29] font-hellix text-base leading-6 tracking-[-0.176px] bg-white flex items-center justify-between',
                'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100',
                error
                  ? 'border-red-300 focus:ring-red-500'
                  : '',
                open && 'border-[#9D3567] ring-2 ring-[#9D3567]/30'
              )}
            >
              <div className="flex items-center space-x-2 flex-1 text-left">
                <Calendar className="h-5 w-5 text-[#9D3567]" />
                <span className={cn('flex-1', !value && 'text-[#999]')}>
                  {value ? formatDisplayDate(value) : placeholder}
                </span>
              </div>
              {value && !disabled && (
                <button
                  onClick={clearDate}
                  className="ml-2 p-1 hover:bg-[#F6F2F0] rounded transition-colors"
                  type="button"
                >
                  <X className="h-4 w-4 text-[#999]" />
                </button>
              )}
            </Popover.Button>

            <Transition
              as={React.Fragment}
              enter="transition ease-out duration-200"
              enterFrom="opacity-0 translate-y-1"
              enterTo="opacity-100 translate-y-0"
              leave="transition ease-in duration-150"
              leaveFrom="opacity-100 translate-y-0"
              leaveTo="opacity-0 translate-y-1"
            >
              <Popover.Panel className="absolute z-50 mt-2 w-80 bg-white rounded-lg shadow-xl border border-[#E9EAEB] p-4">
                {({ close }) => (
                  <div className="space-y-4">
                    {/* Month Navigation */}
                    <div className="flex items-center justify-between">
                      <button
                        onClick={handlePreviousMonth}
                        className="p-1.5 hover:bg-[#F6F2F0] rounded-md transition-colors"
                        type="button"
                      >
                        <ChevronLeft className="h-5 w-5 text-[#322D29]" />
                      </button>
                      <div className="flex items-center gap-2">
                        {/* Month Selector */}
                        <div className="relative date-picker-dropdown">
                          <button
                            onClick={() => {
                              setShowMonthPicker(!showMonthPicker)
                              setShowYearPicker(false)
                            }}
                            className="px-2 py-1 text-base font-lora font-semibold text-[#322D29] hover:bg-[#F6F2F0] rounded-md transition-colors flex items-center gap-1"
                            type="button"
                          >
                            {format(currentMonth, 'MMMM')}
                            <ChevronDown className="h-3 w-3" />
                          </button>
                          {showMonthPicker && (
                            <div className="absolute top-full left-0 mt-1 w-40 bg-white border border-[#E9EAEB] rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto date-picker-dropdown">
                              {months.map((month, index) => (
                                <button
                                  key={index}
                                  onClick={() => handleMonthSelect(index)}
                                  className={cn(
                                    'w-full text-left px-3 py-2 text-sm font-hellix hover:bg-[#F6F2F0] transition-colors',
                                    currentMonth.getMonth() === index && 'bg-[#9D3567] text-white hover:bg-[#8B2F5C]'
                                  )}
                                  type="button"
                                >
                                  {month}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        
                        {/* Year Selector */}
                        <div className="relative date-picker-dropdown">
                          <button
                            onClick={() => {
                              setShowYearPicker(!showYearPicker)
                              setShowMonthPicker(false)
                            }}
                            className="px-2 py-1 text-base font-lora font-semibold text-[#322D29] hover:bg-[#F6F2F0] rounded-md transition-colors flex items-center gap-1"
                            type="button"
                          >
                            {format(currentMonth, 'yyyy')}
                            <ChevronDown className="h-3 w-3" />
                          </button>
                          {showYearPicker && (
                            <div className="absolute top-full left-0 mt-1 w-24 bg-white border border-[#E9EAEB] rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto date-picker-dropdown">
                              {years.map((year) => (
                                <button
                                  key={year}
                                  onClick={() => handleYearSelect(year)}
                                  className={cn(
                                    'w-full text-center px-3 py-2 text-sm font-hellix hover:bg-[#F6F2F0] transition-colors',
                                    currentMonth.getFullYear() === year && 'bg-[#9D3567] text-white hover:bg-[#8B2F5C]'
                                  )}
                                  type="button"
                                >
                                  {year}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={handleNextMonth}
                        className="p-1.5 hover:bg-[#F6F2F0] rounded-md transition-colors"
                        type="button"
                      >
                        <ChevronRight className="h-5 w-5 text-[#322D29]" />
                      </button>
                    </div>

                    {/* Week Days Header */}
                    <div className="grid grid-cols-7 gap-1">
                      {weekDays.map((day) => (
                        <div
                          key={day}
                          className="text-center text-xs font-hellix font-medium text-[#999] py-2"
                        >
                          {day}
                        </div>
                      ))}
                    </div>

                    {/* Calendar Days */}
                    <div className="grid grid-cols-7 gap-1">
                      {days.map((day, dayIdx) => {
                        const isCurrentMonth = isSameMonth(day, currentMonth)
                        const isSelected = selectedDate && isSameDay(day, selectedDate)
                        const isTodayDate = isToday(day)
                        const isDisabled = isDateDisabled(day)

                        return (
                          <button
                            key={dayIdx}
                            onClick={() => !isDisabled && handleDateSelect(day, close)}
                            disabled={isDisabled}
                            className={cn(
                              'h-9 w-9 rounded-md text-sm font-hellix transition-all',
                              'focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:ring-offset-1',
                              !isCurrentMonth && !isDisabled && 'text-[#999] opacity-50 hover:bg-[#F6F2F0]',
                              !isCurrentMonth && isDisabled && 'text-[#999] opacity-30 cursor-not-allowed',
                              isCurrentMonth && !isSelected && !isTodayDate && !isDisabled && 'text-[#322D29] hover:bg-[#F6F2F0]',
                              isTodayDate && !isSelected && !isDisabled && 'bg-[#F6F2F0] text-[#9D3567] font-semibold',
                              isSelected && 'bg-[#9D3567] text-white shadow-md hover:bg-[#8B2F5C]',
                              isDisabled && 'opacity-30 cursor-not-allowed hover:bg-transparent'
                            )}
                            type="button"
                          >
                            {format(day, 'd')}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </Popover.Panel>
            </Transition>
          </>
        )}
      </Popover>
      {error && (
        <p className="text-sm text-red-600 font-hellix">{error}</p>
      )}
    </div>
  )
}

export default DatePicker
