import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import type { CtaButton } from "@/entities/project/model/cta";
import { fetchCalendarEvents } from "@/entities/project/model/calendar";
import {
  buildCalendarWeeks,
  buildCalendarMonths,
  eventTypeOptions,
  getDayNumber,
  getWeekday,
  parseIsoDate,
  type EventType,
  type ScheduleEvent,
} from "@/entities/project/model/school-info";
import { trackCtaGoal } from "@/shared/lib/metrica";

import "./event-calendar.css";

const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const mobileWeeksPageSize = 6;
const popoverCloseDelay = 500;
const eventDateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

export function EventCalendar() {
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [selectedType, setSelectedType] = useState<EventType | "all">("all");
  const [activeMonthIndex, setActiveMonthIndex] = useState(0);
  const [activeDesktopEventId, setActiveDesktopEventId] = useState<string | null>(null);
  const [openMobileWeekKey, setOpenMobileWeekKey] = useState<string | null>(
    null,
  );
  const [visibleMobileWeekCount, setVisibleMobileWeekCount] =
    useState(mobileWeeksPageSize);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    fetchCalendarEvents()
      .then((nextEvents) => {
        if (cancelled) {
          return;
        }

        setEvents(nextEvents);
        setStatus("ready");
        setErrorMessage("");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }

        setStatus("error");
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Не удалось загрузить расписание. Попробуйте позже",
        );
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredEvents =
    selectedType === "all"
      ? events
      : events.filter((event) => event.type === selectedType);
  const months = buildCalendarMonths(filteredEvents);
  const weeks = buildCalendarWeeks(filteredEvents);
  const visibleMobileWeeks = weeks.slice(0, visibleMobileWeekCount);
  const visibleMobileWeekKey = openMobileWeekKey ?? weeks[0]?.key ?? "";

  const activeMonth = months[activeMonthIndex];
  const isFirstMonth = activeMonthIndex === 0;
  const isLastMonth = activeMonthIndex === months.length - 1;

  const selectEventType = (nextType: EventType | "all") => {
    setActiveDesktopEventId(null);
    setSelectedType(nextType);
    setActiveMonthIndex(0);
    setOpenMobileWeekKey(null);
    setVisibleMobileWeekCount(mobileWeeksPageSize);
  };

  return (
    <div className="event-calendar">
      <div className="schedule-filters" aria-label="Фильтр по типу событий">
        {eventTypeOptions.map((option) => (
          <button
            className={
              option.value === selectedType
                ? `schedule-filter schedule-filter--${option.value} schedule-filter--active`
                : `schedule-filter schedule-filter--${option.value}`
            }
            key={option.value}
            type="button"
            onClick={() => selectEventType(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {status === "loading" ? (
        <div
          className="schedule-state schedule-state--loading"
          role="status"
          aria-label="Загружаем мероприятия"
        >
          <span className="schedule-loader" aria-hidden="true" />
        </div>
      ) : null}

      {status === "error" ? (
        <div className="schedule-state schedule-state--error" role="alert">
          {errorMessage}
        </div>
      ) : null}

      {status === "ready" && months.length > 0 ? (
        <>
          <div className="calendar-controls" aria-label="Переключение месяца">
            <button
              className="calendar-button"
              type="button"
              onClick={() => {
                setActiveDesktopEventId(null);
                setActiveMonthIndex((index) => Math.max(0, index - 1));
              }}
              disabled={isFirstMonth}
              aria-label="Предыдущий месяц"
            >
              <span className="calendar-button__arrow" aria-hidden="true">
                &lt;
              </span>
            </button>
            <span>{activeMonth.title}</span>
            <button
              className="calendar-button"
              type="button"
              onClick={() => {
                setActiveDesktopEventId(null);
                setActiveMonthIndex((index) =>
                  Math.min(months.length - 1, index + 1),
                );
              }}
              disabled={isLastMonth}
              aria-label="Следующий месяц"
            >
              <span className="calendar-button__arrow" aria-hidden="true">
                &gt;
              </span>
            </button>
          </div>

          <div
            className="calendar"
            aria-label="Календарь событий Dance&Friends"
          >
            <article className="calendar-month" key={activeMonth.key}>
              <h3>{activeMonth.title}</h3>
              <div className="calendar-month__title">{activeMonth.title}</div>
              <div className="calendar-month__weekdays" aria-hidden="true">
                {weekdays.map((day) => (
                  <span key={day}>{day}</span>
                ))}
              </div>
              <div className="calendar-month__grid">
                {Array.from({ length: activeMonth.offset }, (_, index) => (
                  <span
                    className="calendar-day calendar-day--empty"
                    key={`${activeMonth.key}-empty-${index}`}
                  />
                ))}
                {activeMonth.days.map((day) => (
                  <div
                    className={
                      day.events.length > 0
                        ? `calendar-day calendar-day--event calendar-day--type-${day.events[0].type}`
                        : "calendar-day"
                    }
                    key={`${activeMonth.key}-${day.day}`}
                  >
                    <span className="calendar-day__number">{day.day}</span>
                    {day.events.map((event) => (
                      <DesktopCalendarEvent
                        event={event}
                        key={event.id}
                        active={activeDesktopEventId === event.id}
                        onOpen={() => setActiveDesktopEventId(event.id)}
                        onClose={() => setActiveDesktopEventId((current) =>
                          current === event.id ? null : current,
                        )}
                      />
                    ))}
                  </div>
                ))}
                {Array.from(
                  {
                    length:
                      (7 -
                        ((activeMonth.offset + activeMonth.days.length) %
                          7)) %
                      7,
                  },
                  (_, index) => (
                    <span
                      className="calendar-day calendar-day--empty"
                      key={`${activeMonth.key}-trailing-empty-${index}`}
                    />
                  ),
                )}
              </div>
            </article>
          </div>

          <div
            className="mobile-schedule"
            aria-label="Список событий Dance&Friends"
          >
            {visibleMobileWeeks.map((week) => (
              <article
                className={
                  week.key === visibleMobileWeekKey
                    ? "mobile-schedule__month mobile-schedule__month--open"
                    : "mobile-schedule__month"
                }
                key={week.key}
              >
                <button
                  className="mobile-schedule__summary"
                  type="button"
                  aria-expanded={week.key === visibleMobileWeekKey}
                  onClick={() =>
                    setOpenMobileWeekKey(
                      visibleMobileWeekKey === week.key ? "" : week.key,
                    )
                  }
                >
                  <span>{week.title}</span>
                  <span className="mobile-schedule__arrow" aria-hidden="true">
                    &gt;
                  </span>
                </button>
                {week.key === visibleMobileWeekKey ? (
                  <div className="mobile-schedule__events">
                    {week.events.map((event) => {
                      const hasDetails = hasEventDetails(event);
                      const className = `mobile-schedule__event mobile-schedule__event--${event.type}`;

                      return hasDetails ? (
                        <details className={className} key={event.id}>
                          <summary className="mobile-schedule__event-summary">
                            <MobileEventSummary event={event} showMore />
                          </summary>
                          <EventDetails
                            className="mobile-schedule__details"
                            event={event}
                          />
                        </details>
                      ) : (
                        <article className={className} key={event.id}>
                          <div className="mobile-schedule__event-summary">
                            <MobileEventSummary event={event} />
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : null}
              </article>
            ))}
            {visibleMobileWeeks.length < weeks.length ? (
              <button
                className="mobile-schedule__load-more"
                type="button"
                onClick={() =>
                  setVisibleMobileWeekCount(
                    (count) => count + mobileWeeksPageSize,
                  )
                }
              >
                Загрузить ещё
              </button>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}

type EventButtonStyle = CSSProperties & {
  "--event-button-color"?: string;
};

function DesktopCalendarEvent({ event, active, onOpen, onClose }: {
  event: ScheduleEvent;
  active: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const hasDetails = hasEventDetails(event);

  const cancelClose = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const keepOpen = () => {
    cancelClose();
    onOpen();
  };

  const closeLater = () => {
    cancelClose();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      const anchor = anchorRef.current;
      if (!anchor?.matches(":hover") && !anchor?.contains(document.activeElement)) {
        onClose();
      }
    }, popoverCloseDelay);
  };

  useEffect(() => () => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
  }, []);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const popover = anchor?.querySelector<HTMLElement>(".calendar-day__popover");
    if (!active || !anchor || !popover) return;

    let tallerThanViewport = false;
    const updatePosition = () => {
      const viewport = window.visualViewport;
      const gutter = 12;
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportLeft = viewport?.offsetLeft ?? 0;
      const headerBottom = document.querySelector(".app-header")
        ?.getBoundingClientRect().bottom ?? 0;
      const rootStyle = getComputedStyle(document.documentElement);
      const inset = (side: string) =>
        Math.max(0, parseFloat(rootStyle.getPropertyValue(`--vk-inset-${side}`)) || 0);
      const topEdge = Math.max(viewportTop, headerBottom) + gutter + inset("top");
      const bottomEdge = viewportTop + (viewport?.height ?? window.innerHeight)
        - gutter - inset("bottom");
      const leftEdge = viewportLeft + gutter + inset("left");
      const rightEdge = viewportLeft + (viewport?.width ?? document.documentElement.clientWidth)
        - gutter - inset("right");
      const availableHeight = Math.max(0, bottomEdge - topEdge);

      popover.style.maxWidth = `${Math.max(0, rightEdge - leftEdge)}px`;
      popover.style.width = "";
      const target = anchor.getBoundingClientRect();
      let popup = popover.getBoundingClientRect();
      if (popup.height > availableHeight) {
        // Give long descriptions more room without creating an inner scrollbar.
        popover.style.width = `${Math.min(480, Math.max(0, rightEdge - leftEdge))}px`;
        popup = popover.getBoundingClientRect();
      }
      tallerThanViewport = popup.height > availableHeight;
      const above = Math.max(0, target.top - topEdge);
      const below = Math.max(0, bottomEdge - target.bottom);
      const clamp = (value: number, min: number, max: number) =>
        Math.max(min, Math.min(value, Math.max(min, max)));
      let left = clamp(target.left, leftEdge, rightEdge - popup.width);
      let top: number;

      if (popup.height <= above) {
        top = target.top - popup.height;
      } else if (popup.height <= below) {
        top = target.bottom;
      } else if (rightEdge - target.right >= popup.width) {
        left = target.right;
        top = tallerThanViewport ? topEdge : clamp(target.top, topEdge, bottomEdge - popup.height);
      } else if (target.left - leftEdge >= popup.width) {
        left = target.left - popup.width;
        top = tallerThanViewport ? topEdge : clamp(target.top, topEdge, bottomEdge - popup.height);
      } else {
        top = tallerThanViewport
          ? Math.max(topEdge, target.bottom)
          : clamp(target.top, topEdge, bottomEdge - popup.height);
      }

      popover.style.left = `${left - target.left}px`;
      popover.style.top = `${top - target.top}px`;
    };

    updatePosition();
    const handleScroll = (scrollEvent: Event) => {
      // An oversized card follows the document so page scrolling reveals its end.
      if (tallerThanViewport || (scrollEvent.target instanceof Node && popover.contains(scrollEvent.target))) return;
      updatePosition();
    };
    const observer = new ResizeObserver(updatePosition);
    observer.observe(anchor);
    observer.observe(popover);
    const month = anchor.closest(".calendar-month");
    month?.addEventListener("animationend", updatePosition);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", updatePosition);
    window.visualViewport?.addEventListener("resize", updatePosition);
    window.visualViewport?.addEventListener("scroll", updatePosition);
    return () => {
      observer.disconnect();
      month?.removeEventListener("animationend", updatePosition);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", updatePosition);
      window.visualViewport?.removeEventListener("resize", updatePosition);
      window.visualViewport?.removeEventListener("scroll", updatePosition);
    };
  }, [active, event]);

  return (
    <div
      ref={anchorRef}
      className={`calendar-day__event calendar-day__event--${event.type} calendar-day__event--accent-${getCalendarEventAccent(event)}`}
      data-open={active ? "true" : undefined}
      tabIndex={hasDetails ? 0 : undefined}
      onMouseEnter={keepOpen}
      onMouseLeave={closeLater}
      onFocus={keepOpen}
      onBlur={(focusEvent) => {
        if (!focusEvent.currentTarget.contains(focusEvent.relatedTarget)
          && !focusEvent.currentTarget.matches(":hover")) closeLater();
      }}
    >
      <span className="calendar-day__label">
        <strong>{getEventStartTime(event.time)}</strong>
        <span className="calendar-day__title">{event.title}</span>
      </span>
      {hasDetails ? (
        <EventDetails
          className={`calendar-day__popover calendar-day__popover--${event.type}`}
          event={event}
          showDateTime
          showTitle
        />
      ) : null}
    </div>
  );
}

function hasEventDetails(event: ScheduleEvent) {
  return Boolean(event.text || event.buttons.length);
}

function getEventStartTime(time: string) {
  return time.split("–", 1)[0];
}

function getCalendarEventAccent(event: ScheduleEvent) {
  if (event.type === "event") {
    return "event";
  }

  const title = event.title.toLocaleLowerCase("ru-RU").replaceAll("ё", "е");

  if (title.includes("линди") || title.includes("lindy")) {
    return "lindy";
  }

  if (title.includes("блюз") || title.includes("blues")) {
    return "blues";
  }

  if (title.includes("бальбоа") || title.includes("balboa")) {
    return "balboa";
  }

  return "class";
}

function MobileEventSummary({
  event,
  showMore = false,
}: {
  event: ScheduleEvent;
  showMore?: boolean;
}) {
  return (
    <>
      <time dateTime={event.date}>
        <strong>{getDayNumber(event.date)}</strong>
        <span>{getWeekday(event.date)}</span>
      </time>
      <span className="mobile-schedule__event-copy">
        <span className="mobile-schedule__event-title">
          <strong>{event.time}</strong> {event.title}
        </span>
        {showMore ? (
          <span className="mobile-schedule__event-more">Подробнее</span>
        ) : null}
      </span>
    </>
  );
}

function EventDetails({
  className,
  event,
  showDateTime = false,
  showTitle = false,
}: {
  className: string;
  event: ScheduleEvent;
  showDateTime?: boolean;
  showTitle?: boolean;
}) {
  return (
    <div
      aria-label={`Подробности: ${event.title}`}
      className={`event-details ${className}`}
      role="region"
    >
      {showDateTime ? (
        <p className="event-details__datetime">
          <strong>
            {eventDateFormatter.format(parseIsoDate(event.date))}, {event.time}
          </strong>
        </p>
      ) : null}
      {showTitle ? <p className="event-details__title">{event.title}</p> : null}
      {event.text ? (
        <p className="event-details__text">
          {renderEventText(event.text, event.type)}
        </p>
      ) : null}
      {event.buttons.length > 0 ? (
        <div className="event-details__actions">
          {event.buttons.map((button) => (
            <EventButton
              button={button}
              key={`${button.label}-${button.link}`}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function EventButton({ button }: { button: CtaButton }) {
  const isExternalLink = /^https?:\/\//i.test(button.link);
  const style: EventButtonStyle | undefined = button.color
    ? { "--event-button-color": button.color }
    : undefined;

  return (
    <a
      className="event-details__button"
      href={button.link}
      onClick={() => trackCtaGoal(button)}
      rel={isExternalLink ? "noreferrer" : undefined}
      style={style}
      target={isExternalLink ? "_blank" : undefined}
    >
      {button.label}
    </a>
  );
}

function renderEventText(text: string, type: EventType) {
  return text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g).map((part, index) => {
    const isDoubleBold = part.startsWith("**") && part.endsWith("**");
    const isBold = isDoubleBold || (part.startsWith("*") && part.endsWith("*"));

    if (!isBold) {
      return part;
    }

    const edgeLength = isDoubleBold ? 2 : 1;

    return (
      <strong
        className={`event-details__highlight event-details__highlight--${type}`}
        key={`${part}-${index}`}
      >
        {part.slice(edgeLength, -edgeLength)}
      </strong>
    );
  });
}
