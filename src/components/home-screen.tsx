return (
  <div className="flex flex-col gap-4 sm:gap-6">
    <section className="card-rim rounded-2xl border border-line bg-card px-4 py-3 text-xs leading-relaxed text-silver sm:text-sm">
      <div className="sm:hidden">
        {!introOpen ? (
          <p>
            {shortIntro}{" "}
            <button
              type="button"
              onClick={() => setIntroOpen(true)}
              className="font-semibold text-[#6366F1] hover:underline"
            >
              {locale === "en" ? "Expand ▼" : "Развернуть ▼"}
            </button>
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <p>
              {t.homeIntro}{" "}
              <Link
                href="/about"
                className="font-medium text-fg underline decoration-line underline-offset-4 hover:text-[#6366F1]"
              >
                {locale === "ru" ? "О проекте →" : "About →"}
              </Link>
            </p>
            <div>
              <button
                type="button"
                onClick={() => setIntroOpen(false)}
                className="font-semibold text-[#6366F1] hover:underline"
              >
                {locale === "en" ? "Hide ▲" : "Свернуть ▲"}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="hidden sm:block">
        {t.homeIntro}{" "}
        <Link href="/about" className="font-medium text-fg underline decoration-line underline-offset-4 hover:text-[#6366F1]">
          {locale === "ru" ? "О проекте →" : "About →"}
        </Link>
      </div>
    </section>

    {/* Десктопная версия счётчиков: друг над другом перед Главным событием дня */}
    <section className="hidden md:grid md:grid-cols-1 md:gap-3">
      <article className="card-rim flex items-center justify-between rounded-2xl border border-line bg-card px-4 py-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-silver">{t.totalEvents}</p>
          <p className="text-xs text-silver/70">{t.liveCount}</p>
        </div>
        <p className="text-2xl font-bold tabular-nums sm:text-3xl">{load ? events.length : "—"}</p>
      </article>
      <article className="card-rim flex items-center justify-between rounded-2xl border border-line bg-card px-4 py-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-silver">{t.totalPeople}</p>
          <p className="text-xs text-silver/70">{t.liveCount}</p>
        </div>
        <p className="text-2xl font-bold tabular-nums sm:text-3xl">{load ? people : "—"}</p>
      </article>
    </section>

    {!load ? <SunLoader locale={locale} /> : null}

    {featured && featuredVisible ? (
      <section className="card-rim rounded-2xl border border-line bg-card p-4 sm:p-6">
        <p className="text-xs uppercase tracking-[0.2em] text-silver">{t.featured}</p>
        <h1 className="mt-2.5 font-display text-3xl leading-tight text-fg sm:mt-3 sm:text-6xl">{featured.title}</h1>
        {featured.preview ? (
          <p className="mt-3 max-w-3xl text-sm font-semibold leading-relaxed text-[#38BDF8] sm:mt-4 sm:text-base">
            {featured.preview}
          </p>
        ) : null}
        <p className="mt-2.5 text-xs text-fg sm:mt-3 sm:text-sm">{formatWhen(featured.starts_at, locale)}</p>
        <div className="mt-4 sm:mt-5">
          {featuredPhase === "before" ? (
            <>
              <Countdown startsAt={featured.starts_at} now={now} labels={t} />
              <p
                className={`mt-3 text-xs leading-relaxed transition-opacity sm:text-sm ${
                  now !== null && new Date(featured.starts_at).getTime() - now <= 60000 && new Date(featured.starts_at).getTime() - now > 0
                    ? "animate-pulse text-[#6366F1]"
                    : "text-[#6366F1]"
                }`}
              >
                <span className="mr-1 font-bold text-fg dark:text-white">
                  {locale === "ru" ? "Внимание:" : "Attention:"}
                </span>
                <span style={{ color: "#6366F1" }}>
                  {locale === "en"
                    ? " once the countdown ends, a 15-second window will open—get ready in advance to tap the button and seal your presence."
                    : " по окончании обратного отсчёта откроется окно с 15-секундным интервалом — приготовьтесь заранее нажать на кнопку, чтобы зафиксировать своё присутствие."}
                </span>
              </p>
            </>
          ) : (
            <p className="rounded-xl border border-line px-4 py-6 text-center text-2xl font-bold">
              {featuredPhase === "live" ? t.liveNow : t.windowClosed}
            </p>
          )}
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:mt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-silver">
            <span className="mr-2 text-2xl font-bold tabular-nums text-fg sm:text-3xl">
              {featuredPhase === "before" ? featured.intent_count : featured.participation_count}
            </span>
            {featuredPhase === "before" ? t.ready : t.hereNow}
          </p>
          <Link href={`/event/${featured.id}`} className={`${buttonPrimary} w-full sm:w-auto`}>
            {t.openEvent}
          </Link>
        </div>
      </section>
    ) : null}

    {/* Мобильная версия счётчиков: строго рядом в 2 колонки под Главным событием дня */}
    <section className="grid grid-cols-2 gap-2.5 md:hidden">
      <article className="card-rim flex items-center justify-between rounded-2xl border border-line bg-card px-3 py-2.5">
        <div className="min-w-0 pr-1">
          <p className="truncate text-[10px] uppercase tracking-[0.14em] text-silver">{t.totalEvents}</p>
          <p className="truncate text-[11px] text-silver/70">{t.liveCount}</p>
        </div>
        <p className="shrink-0 text-xl font-bold tabular-nums">{load ? events.length : "—"}</p>
      </article>
      <article className="card-rim flex items-center justify-between rounded-2xl border border-line bg-card px-3 py-2.5">
        <div className="min-w-0 pr-1">
          <p className="truncate text-[10px] uppercase tracking-[0.14em] text-silver">{t.totalPeople}</p>
          <p className="truncate text-[11px] text-silver/70">{t.liveCount}</p>
        </div>
        <p className="shrink-0 text-xl font-bold tabular-nums">{load ? people : "—"}</p>
      </article>
    </section>
    <section className="flex flex-col gap-4">
        {statusFilter !== "past" ? (
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-2xl sm:text-3xl">
              {locale === "en" ? "Upcoming events" : "Предстоящие события"}
            </h2>
            {rest.length > 1 ? (
              <span className="text-xs text-silver sm:hidden">
                {locale === "en" ? "Swipe →" : "Листайте →"}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-12">
          <label className="text-sm text-silver sm:col-span-5">
            {t.search}
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="mt-2 min-h-12 w-full rounded-xl border border-line bg-card px-3 text-base text-fg"
            />
          </label>
          <label className="text-sm text-silver sm:col-span-2">
            {locale === "en" ? "Status" : "Статус"}
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as "all" | "upcoming" | "past")}
              className="mt-2 min-h-12 w-full rounded-xl border border-line bg-card px-3 text-base text-fg"
            >
              <option value="all">{locale === "en" ? "All" : "Все"}</option>
              <option value="upcoming">{locale === "en" ? "Upcoming" : "Грядущие"}</option>
              <option value="past">{locale === "en" ? "Past" : "Прошедшие"}</option>
            </select>
          </label>
          <label className="text-sm text-silver sm:col-span-2">
            {locale === "en" ? "Language" : "Язык"}
            <select
              value={langFilter}
              onChange={(event) => setLangFilter(event.target.value as "all" | "ru" | "en" | "global")}
              className="mt-2 min-h-12 w-full rounded-xl border border-line bg-card px-3 text-base text-fg"
            >
              <option value="all">{locale === "en" ? "All" : "Все"}</option>
              <option value="ru">{t.langRu}</option>
              <option value="en">{t.langEn}</option>
              <option value="global">{t.langGlobal}</option>
            </select>
          </label>
          <label className="text-sm text-silver sm:col-span-3">
            {t.sort}
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value === "people" ? "people" : "time")}
              className="mt-2 min-h-12 w-full rounded-xl border border-line bg-card px-3 text-base text-fg"
            >
              <option value="time">{t.sortTime}</option>
              <option value="people">{t.sortPeople}</option>
            </select>
          </label>
        </div>

        {statusFilter !== "past" ? (
          <>
            {load && rest.length === 0 ? (
              needle || langFilter !== "all" ? (
                <p className="text-silver">{t.noMatch}</p>
              ) : (
                <div className="card-rim flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-card p-5 sm:flex-row sm:items-center">
                  <p className="text-sm leading-relaxed text-silver">
                    {locale === "en"
                      ? "Want to gather people around your own question or moment?"
                      : "Хотите собрать людей вокруг своего вопроса или момента?"}
                  </p>
                  <Link href="/create" className={`${buttonPrimary} shrink-0 px-5 py-2.5 text-sm`}>
                    + {t.create}
                  </Link>
                </div>
              )
            ) : null}

            {rest.length > 0 ? (
              <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
                {rest.map((event) => (
                  <div key={event.id} className="w-[86vw] max-w-[360px] shrink-0 snap-center sm:w-auto sm:max-w-none">
                    <EventCard event={event} now={now} />
                  </div>
                ))}
              </div>
            ) : null}
          </>
        ) : null}
      </section>

      {load && past.length > 0 ? (
        <section className="mt-1 border-t border-line/60 pt-4 sm:mt-2 sm:pt-6">
          <button
            type="button"
            onClick={() => setArchiveOpen((prev) => !prev)}
            className="card-rim flex w-full items-center justify-between rounded-2xl border border-line bg-card px-4 py-3.5 text-left transition-colors hover:border-[#6366F1]/60 sm:px-5 sm:py-4"
          >
            <div className="flex items-center gap-2.5 sm:gap-3">
              <h2 className="font-display text-lg text-fg sm:text-2xl">
                {locale === "en" ? "Past events" : "Минувшие события"}
              </h2>
              <span className="rounded-md border border-line px-2 py-0.5 font-mono text-xs text-silver">
                {past.length}
              </span>
            </div>
            <span className="text-xs font-medium text-[#6366F1] sm:text-sm">
              {isArchiveExpanded
                ? locale === "en"
                  ? "Hide ▲"
                  : "Свернуть ▲"
                : locale === "en"
                  ? "Show ▼"
                  : "Развернуть ▼"}
            </span>
          </button>

          {isArchiveExpanded ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {past.map((event) => (
                <EventCard key={event.id} event={event} now={now} />
              ))}
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
