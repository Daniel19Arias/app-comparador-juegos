import { icsEvent, type CalendarEvent } from '../features/calendar';
import { track } from '../services/track';
import { Ico } from './icons';

/** Descarga el evento: el móvil o el ordenador lo abren con su propio calendario. */
function download(event: CalendarEvent) {
  const url = URL.createObjectURL(new Blob([icsEvent(event, Date.now())], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'gangazo-recordatorio.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function CalendarButton({ event, text = 'Añadir al calendario', label }: { event: CalendarEvent; text?: string; label: string }) {
  return (
    <button type="button" className="btn btn-s btn-m" aria-label={label} onClick={() => { track('calendar_add'); download(event); }}>
      <Ico name="calendar-days" size={16} />{text}
    </button>
  );
}
