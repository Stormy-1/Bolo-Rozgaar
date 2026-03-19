import * as React from 'react';
import { format } from 'date-fns';
import { CalendarIcon, Clock } from 'lucide-react';
import { Calendar } from './calendar';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { cn } from './utils';

/**
 * DateTimePicker — shadcn-style calendar + time selector popover.
 * Props:
 *   date        {Date|null}     — selected date (controlled)
 *   onDateChange (date) => void — called when date changes
 *   time        {string}        — "HH:MM" format (controlled)
 *   onTimeChange (str) => void  — called when time changes
 *   placeholder {string}
 *   disabled    {boolean}
 */
export function DateTimePicker({
    date,
    onDateChange,
    time,
    onTimeChange,
    placeholder = 'Pick a date & time',
    disabled = false,
}) {
    const [open, setOpen] = React.useState(false);

    // Pre-built time slots every 30 min
    const timeSlots = React.useMemo(() => {
        const slots = [];
        for (let h = 6; h <= 22; h++) {
            for (const m of [0, 30]) {
                const hh = String(h).padStart(2, '0');
                const mm = String(m).padStart(2, '0');
                slots.push(`${hh}:${mm}`);
            }
        }
        return slots;
    }, []);

    const displayLabel = React.useMemo(() => {
        if (!date) return null;
        const dayStr = format(date, 'EEE, d MMM yyyy');
        if (!time) return dayStr;
        const [h, m] = time.split(':').map(Number);
        const ampm = h >= 12 ? 'PM' : 'AM';
        const h12 = h % 12 || 12;
        return `${dayStr} at ${h12}:${String(m).padStart(2, '0')} ${ampm}`;
    }, [date, time]);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    disabled={disabled}
                    className={cn(
                        'w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left transition-all hover:shadow-sm',
                        date
                            ? 'border-orange-400 bg-orange-50 text-gray-800'
                            : 'border-gray-200 bg-white text-gray-400',
                        'focus:outline-none focus:ring-2 focus:ring-orange-300',
                    )}
                >
                    <CalendarIcon className="w-5 h-5 flex-shrink-0" style={{ color: date ? '#EA580C' : '#9CA3AF' }} />
                    <span className={cn('flex-1 text-sm font-medium', !date && 'italic')}>
                        {displayLabel || placeholder}
                    </span>
                    {date && (
                        <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onDateChange(null); onTimeChange(''); }}
                            className="text-gray-400 hover:text-red-500 transition-colors text-lg leading-none"
                            title="Clear"
                        >
                            ×
                        </button>
                    )}
                </button>
            </PopoverTrigger>

            <PopoverContent
                align="start"
                sideOffset={8}
                className="w-auto p-0 shadow-2xl border-0 rounded-2xl overflow-hidden"
                style={{ background: 'white', border: '1px solid #E5E7EB' }}
            >
                <div className="flex flex-col sm:flex-row">
                    {/* Calendar */}
                    <div className="border-b sm:border-b-0 sm:border-r" style={{ borderColor: '#F3F4F6' }}>
                        <div className="px-4 pt-3 pb-1 text-xs font-bold uppercase tracking-wider" style={{ color: '#6B7280' }}>
                            Choose Date
                        </div>
                        <Calendar
                            mode="single"
                            selected={date || undefined}
                            onSelect={(d) => { onDateChange(d || null); }}
                            disabled={{ before: new Date() }}
                            initialFocus
                        />
                    </div>

                    {/* Time slots */}
                    <div className="w-full sm:w-36 flex flex-col">
                        <div className="px-4 pt-3 pb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: '#6B7280' }}>
                            <Clock className="w-3.5 h-3.5" />
                            Time
                        </div>
                        <div className="flex-1 overflow-y-auto max-h-64 sm:max-h-72 py-1">
                            {timeSlots.map((slot) => {
                                const [h, m] = slot.split(':').map(Number);
                                const ampm = h >= 12 ? 'PM' : 'AM';
                                const h12 = h % 12 || 12;
                                const label = `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
                                const isSelected = slot === time;
                                return (
                                    <button
                                        key={slot}
                                        type="button"
                                        onClick={() => { onTimeChange(slot); setOpen(false); }}
                                        className={cn(
                                            'w-full px-4 py-2 text-sm text-left transition-colors hover:bg-orange-50',
                                            isSelected && 'bg-orange-500 text-white hover:bg-orange-600 font-semibold',
                                        )}
                                    >
                                        {label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                {date && (
                    <div
                        className="px-4 py-2.5 border-t text-xs font-medium flex items-center justify-between"
                        style={{ borderColor: '#F3F4F6', background: '#FAFAFA', color: '#374151' }}
                    >
                        <span>
                            {format(date, 'd MMM yyyy')}
                            {time && ` · ${(() => {
                                const [h, m] = time.split(':').map(Number);
                                return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
                            })()}`}
                        </span>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="text-orange-600 font-bold hover:text-orange-700"
                        >
                            Done
                        </button>
                    </div>
                )}
            </PopoverContent>
        </Popover>
    );
}
