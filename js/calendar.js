let calendarEvents = [];
let calendarDataLoaded = false;
let calendarClockInterval = null;

const CALENDAR_CONFIG = {
    /* 12 hours update basis for cache  */
    cacheDuration: 12 * 60 * 60 * 1000,
    hebcalVersion: "6.9.2",
    hinduFestivalVersion: "1.0.1"
};

/* =========================================================
   DATE HELPERS
   ========================================================= */

function createDate(year, month, day) {
    return new Date(year, month, day);
}

function dateOnly(date) {
    return new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
    );
}

function dateKey(date) {
    return (
        date.getFullYear() +
        "-" +
        String(date.getMonth() + 1).padStart(2, "0") +
        "-" +
        String(date.getDate()).padStart(2, "0")
    );
}

function createEventId(date, title) {
    return (
        dateKey(date) +
        "-" +
        title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "")
    );
}

function addEvent(events, year, month, day, title, category) {
    const date = createDate(year, month, day);

    if (isNaN(date.getTime())) {
        return;
    }

    events.push({
        id: createEventId(date, title),
        title: title,
        category: category || "Holiday",
        start: date,
        end: new Date(year, month, day + 1)
    });
}

function addDateEvent(events, date, title, category) {
    if (!date || isNaN(date.getTime())) {
        return;
    }

    events.push({
        id: createEventId(date, title),
        title: title,
        category: category || "Holiday",
        start: dateOnly(date),
        end: addDays(dateOnly(date), 1)
    });
}

function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

function getNthWeekdayOfMonth(
    year,
    month,
    weekday,
    occurrence
) {
    const first = new Date(year, month, 1);

    const offset =
        (weekday - first.getDay() + 7) % 7;

    return new Date(
        year,
        month,
        1 + offset + (occurrence - 1) * 7
    );
}

/* =========================================================
   EASTER CALCULATION
   ========================================================= */

function getEasterSunday(year) {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);

    const h =
        (19 * a + b - d - g + 15) % 30;

    const i = Math.floor(c / 4);
    const k = c % 4;

    const l =
        (32 + 2 * e + 2 * i - h - k) % 7;

    const m =
        Math.floor((a + 11 * h + 22 * l) / 451);

    const month =
        Math.floor((h + l - 7 * m + 114) / 31);

    const day =
        ((h + l - 7 * m + 114) % 31) + 1;

    return new Date(
        year,
        month - 1,
        day
    );
}

/* =========================================================
   UK BANK HOLIDAYS
   ENGLAND & WALES
   ========================================================= */

function addUKBankHoliday(
    events,
    occupiedDates,
    date,
    title
) {
    const cleanDate = dateOnly(date);
    const key = dateKey(cleanDate);

    events.push({
        id: createEventId(cleanDate, title),
        title: title,
        category: "UK Bank Holiday",
        start: cleanDate,
        end: addDays(cleanDate, 1)
    });

    occupiedDates.add(key);
}

function getNextAvailableWeekday(
    startDate,
    occupiedDates
) {
    let date = dateOnly(startDate);

    while (
        date.getDay() === 0 ||
        date.getDay() === 6 ||
        occupiedDates.has(dateKey(date))
    ) {
        date = addDays(date, 1);
    }

    return date;
}

function loadUKHolidays(year) {
    const events = [];
    const occupiedDates = new Set();

    const easter = getEasterSunday(year);

    const newYear =
        createDate(year, 0, 1);

    const earlyMay =
        getNthWeekdayOfMonth(
            year,
            4,
            1,
            1
        );

    const springBankHoliday =
        getNthWeekdayOfMonth(
            year,
            4,
            1,
            4
        );

    const summerBankHoliday =
        getNthWeekdayOfMonth(
            year,
            7,
            1,
            5
        );

    const christmas =
        createDate(year, 11, 25);

    const boxingDay =
        createDate(year, 11, 26);

    /*
     * New Year's Day
     */
    if (
        newYear.getDay() === 0 ||
        newYear.getDay() === 6
    ) {
        const substitute =
            getNextAvailableWeekday(
                addDays(newYear, 1),
                occupiedDates
            );

        addUKBankHoliday(
            events,
            occupiedDates,
            substitute,
            "New Year's Day (substitute day)"
        );
    } else {
        addUKBankHoliday(
            events,
            occupiedDates,
            newYear,
            "New Year's Day"
        );
    }

    /*
     * Good Friday
     */
    addUKBankHoliday(
        events,
        occupiedDates,
        addDays(easter, -2),
        "Good Friday"
    );

    /*
     * Easter Monday
     */
    addUKBankHoliday(
        events,
        occupiedDates,
        addDays(easter, 1),
        "Easter Monday"
    );

    /*
     * Early May Bank Holiday
     */
    addUKBankHoliday(
        events,
        occupiedDates,
        earlyMay,
        "Early May Bank Holiday"
    );

    /*
     * Spring Bank Holiday
     */
    addUKBankHoliday(
        events,
        occupiedDates,
        springBankHoliday,
        "Spring Bank Holiday"
    );

    /*
     * Summer Bank Holiday
     */
    addUKBankHoliday(
        events,
        occupiedDates,
        summerBankHoliday,
        "Summer Bank Holiday"
    );

    /*
     * Christmas Day
     */
    if (
        christmas.getDay() !== 0 &&
        christmas.getDay() !== 6
    ) {
        addUKBankHoliday(
            events,
            occupiedDates,
            christmas,
            "Christmas Day"
        );
    }

    /*
     * Boxing Day
     */
    if (
        boxingDay.getDay() !== 0 &&
        boxingDay.getDay() !== 6
    ) {
        addUKBankHoliday(
            events,
            occupiedDates,
            boxingDay,
            "Boxing Day"
        );
    }

    /*
     * Christmas substitute
     */
    if (
        christmas.getDay() === 0 ||
        christmas.getDay() === 6
    ) {
        const substitute =
            getNextAvailableWeekday(
                addDays(christmas, 1),
                occupiedDates
            );

        addUKBankHoliday(
            events,
            occupiedDates,
            substitute,
            "Christmas Day (substitute day)"
        );
    }

    /*
     * Boxing Day substitute
     */
    if (
        boxingDay.getDay() === 0 ||
        boxingDay.getDay() === 6
    ) {
        const substitute =
            getNextAvailableWeekday(
                addDays(boxingDay, 1),
                occupiedDates
            );

        addUKBankHoliday(
            events,
            occupiedDates,
            substitute,
            "Boxing Day (substitute day)"
        );
    }

    return events;
}

/* =========================================================
   INTERNATIONAL / CULTURAL HOLIDAYS
   ========================================================= */

function loadInternationalHolidays(year) {
    const events = [];

    addEvent(
        events,
        year,
        0,
        1,
        "New Year's Day",
        "International"
    );

    addEvent(
        events,
        year,
        1,
        14,
        "Valentine's Day",
        "Cultural"
    );

    addEvent(
        events,
        year,
        2,
        8,
        "International Women's Day",
        "International"
    );

    addEvent(
        events,
        year,
        2,
        17,
        "St Patrick's Day",
        "Cultural"
    );

    addEvent(
        events,
        year,
        3,
        1,
        "April Fools' Day",
        "Cultural"
    );

    addEvent(
        events,
        year,
        4,
        1,
        "International Workers' Day",
        "International"
    );

    /*
     * UK Mother's Day / Mothering Sunday
     * = 21 days before Easter Sunday.
     */
    const easter =
        getEasterSunday(year);

    addDateEvent(
        events,
        addDays(easter, -21),
        "Mother's Day",
        "Cultural"
    );

    /*
     * Father's Day
     * = third Sunday of June.
     */
    const fathersDay =
        getNthWeekdayOfMonth(
            year,
            5,
            0,
            3
        );

    addDateEvent(
        events,
        fathersDay,
        "Father's Day",
        "Cultural"
    );

    /*
     * Black Friday
     * = Friday after the fourth Thursday of November.
     */
    const blackFriday =
        getNthWeekdayOfMonth(
            year,
            10,  // November (0-based)
            5,   // Friday
            4    // Fourth occurrence
        );
    
    addDateEvent(
        events,
        blackFriday,
        "Black Friday",
        "Cultural"
    );

    addEvent(
        events,
        year,
        9,
        31,
        "Halloween",
        "Cultural"
    );

    addEvent(
        events,
        year,
        10,
        5,
        "Bonfire Night",
        "UK Cultural"
    );

    addEvent(
        events,
        year,
        11,
        24,
        "Christmas Eve",
        "Cultural"
    );

    addEvent(
        events,
        year,
        11,
        25,
        "Christmas Day",
        "International"
    );

    addEvent(
        events,
        year,
        11,
        26,
        "Boxing Day",
        "Cultural"
    );

    addEvent(
        events,
        year,
        11,
        31,
        "New Year's Eve",
        "International"
    );

    // February 11
    addEvent(
        events,
        year,
        1,
        11,
        "International Day of Women and Girls in Science",
        "International"
    );
    
    // April 4
    addEvent(
        events,
        year,
        3,
        4,
        "International Women in Tech Day",
        "Technology"
    );
    
    // October 1
    addEvent(
        events,
        year,
        9,
        1,
        "Cybersecurity Awareness Month",
        "Cybersecurity"
    );
    
    // November 8 
    addEvent(
        events,
        year,
        10,
        8,
        "STEM Day",
        "Technology"
    );

    // March 20 – International Day of Happiness
    addEvent(
        events,
        year,
        2,
        20,
        "International Day of Happiness",
        "International"
    );
    
    // June 5 – World Environment Day
    addEvent(
        events,
        year,
        5,
        5,
        "World Environment Day",
        "International"
    );
    
    // September 21 – International Day of Peace
    addEvent(
        events,
        year,
        8,
        21,
        "International Day of Peace",
        "International"
    );
    
    // October 10 – World Mental Health Day
    addEvent(
        events,
        year,
        9,
        10,
        "World Mental Health Day",
        "International"
    );
    
    // November 11 – Remembrance Day
    addEvent(
        events,
        year,
        10,
        11,
        "Remembrance Day",
        "UK Cultural"
    );

    // September 8 – International Literacy Day
    addEvent(
        events,
        year,
        8,
        8,
        "International Literacy Day",
        "International"
    );
    
    // September 27 – World Tourism Day
    addEvent(
        events,
        year,
        8,
        27,
        "World Tourism Day",
        "International"
    );
    
    // October 5 – World Teachers' Day
    addEvent(
        events,
        year,
        9,
        5,
        "World Teachers' Day",
        "International"
    );
    
    // October 16 – World Food Day
    addEvent(
        events,
        year,
        9,
        16,
        "World Food Day",
        "International"
    );
    
    // December 5 – International Volunteer Day
    addEvent(
        events,
        year,
        11,
        5,
        "International Volunteer Day",
        "International"
    );


    // January 28 – Data Protection Day / Data Privacy Day
    addEvent(
        events,
        year,
        0,
        28,
        "Data Privacy Day",
        "International"
    );

    // February 21 – International Mother Language Day
    addEvent(
        events,
        year,
        1,
        21,
        "International Mother Language Day",
        "International"
    );

    // June 14 – World Blood Donor Day
    addEvent(
        events,
        year,
        5,
        14,
        "World Blood Donor Day",
        "International"
    );

    // December 2 – International Day for the Abolition of Slavery
    addEvent(
        events,
        year,
        11,
        2,
        "International Day for the Abolition of Slavery",
        "International"
    );

    // December 18 – International Migrants Day
    addEvent(
        events,
        year,
        11,
        18,
        "International Migrants Day",
        "International"
    );

    // November 25 – International Day for the Elimination of Violence Against Women
    addEvent(
        events,
        year,
        10,
        25,
        "International Day for the Elimination of Violence Against Women",
        "International"
    );

    // December 3 – International Day of Persons with Disabilities
    addEvent(
        events,
        year,
        11,
        3,
        "International Day of Persons with Disabilities",
        "International"
    );

    // November 19 – International Men's Day
    addEvent(
        events,
        year,
        10,
        19,
        "International Men's Day",
        "International"
    );

    /*
     * Cyber Monday
     * = Monday after Black Friday.
     */
    const cyberMonday = new Date(blackFriday);
    cyberMonday.setDate(cyberMonday.getDate() + 3);

    addDateEvent(
        events,
        cyberMonday,
        "Cyber Monday",
        "Cultural"
    );

    return events;
}

/* =========================================================
   CHRISTIAN OBSERVANCES
   EXACTLY 5
   ========================================================= */

function loadChristianHolidays(year) {
    const events = [];
    const easter =
        getEasterSunday(year);

    addDateEvent(
        events,
        addDays(easter, -2),
        "Good Friday",
        "Christian"
    );

    addDateEvent(
        events,
        easter,
        "Easter Sunday",
        "Christian"
    );

    addDateEvent(
        events,
        addDays(easter, 39),
        "Ascension Day",
        "Christian"
    );

    addDateEvent(
        events,
        addDays(easter, 49),
        "Pentecost",
        "Christian"
    );

    addEvent(
        events,
        year,
        11,
        25,
        "Christmas Day",
        "Christian"
    );

    return events;
}

/* =========================================================
   MUSLIM OBSERVANCES
   EXACTLY 5
   ========================================================= */

async function loadMuslimHolidays(year) {
    const events = [];

    try {
        const module = await import(
            "https://cdn.jsdelivr.net/npm/islamic-date/+esm"
        );

        const gregorianToHijri =
            module.gregorianToHijri;

        if (
            typeof gregorianToHijri !==
            "function"
        ) {
            throw new Error(
                "islamic-date gregorianToHijri() was not found."
            );
        }

        /*
         * The five selected major Muslim observances.
         *
         * Hijri:
         * 1/10  = Ashura
         * 3/12  = Mawlid al-Nabi
         * 9/1   = Ramadan
         * 10/1  = Eid al-Fitr
         * 12/10 = Eid al-Adha
         */
        const targets = [
            {
                month: 1,
                day: 10,
                title: "Ashura"
            },
            {
                month: 3,
                day: 12,
                title: "Mawlid al-Nabi"
            },
            {
                month: 9,
                day: 1,
                title: "Ramadan"
            },
            {
                month: 10,
                day: 1,
                title: "Eid al-Fitr"
            },
            {
                month: 12,
                day: 10,
                title: "Eid al-Adha"
            }
        ];

        const found = new Set();

        /*
         * Scan every Gregorian date in the year.
         *
         * IMPORTANT:
         * gregorianToHijri expects:
         *
         * gregorianToHijri(
         *     year,
         *     month,
         *     day,
         *     language
         * )
         *
         * Month is 1-12.
         */
        for (
            let month = 0;
            month < 12;
            month++
        ) {
            const daysInMonth =
                new Date(
                    year,
                    month + 1,
                    0
                ).getDate();

            for (
                let day = 1;
                day <= daysInMonth;
                day++
            ) {
                if (
                    found.size ===
                    targets.length
                ) {
                    break;
                }

                const hijri =
                    gregorianToHijri(
                        year,
                        month + 1,
                        day,
                        "en"
                    );

                if (
                    !hijri ||
                    hijri.success === false
                ) {
                    continue;
                }

                const hijriMonth =
                    Number(hijri.month);

                const hijriDay =
                    Number(hijri.day);

                const target =
                    targets.find(function(item) {
                        return (
                            !found.has(
                                item.title
                            ) &&
                            hijriMonth ===
                                item.month &&
                            hijriDay ===
                                item.day
                        );
                    });

                if (!target) {
                    continue;
                }

                addEvent(
                    events,
                    year,
                    month,
                    day,
                    target.title,
                    "Muslim"
                );

                found.add(
                    target.title
                );
            }
        }

        /*
         * Diagnostic output.
         */
        
        /* console.log(
            "Muslim observances loaded:",
            events
        );*/

        /*
         * Warn if any of the five could not
         * be found.
         */
        targets.forEach(function(target) {
            if (
                !found.has(target.title)
            ) {
                console.warn(
                    "Muslim observance not found:",
                    target.title,
                    year
                );
            }
        });

        return events;
    } catch (error) {
        console.error(
            "Unable to load Muslim observances:",
            error
        );

        //return [];
        return events;
    }
}

/* =========================================================
   JEWISH OBSERVANCES
   EXACTLY 5
   ========================================================= */

async function loadJewishHolidays(year) {
    const events = [];

    try {
        const {
            calendar
        } = await import(
            "https://cdn.jsdelivr.net/npm/@hebcal/core@" +
            CALENDAR_CONFIG.hebcalVersion +
            "/+esm"
        );

        const hebcalEvents =
            calendar({
                year: year,
                isHebrewYear: false,
                noMinorFast: true,
                noModern: true,
                noRoshChodesh: true
            });

        const targets = [
            {
                test: /rosh hashana/i,
                title: "Rosh Hashanah"
            },
            {
                test: /yom kippur/i,
                title: "Yom Kippur"
            },
            {
                test: /pesach|passover/i,
                title: "Passover"
            },
            {
                test: /sukkot/i,
                title: "Sukkot"
            },
            {
                test: /chanukah|hanukkah/i,
                title: "Hanukkah"
            }
        ];

        const found = new Set();

        for (const event of hebcalEvents) {
            if (
                !event ||
                typeof event.getDesc !==
                    "function" ||
                typeof event.getDate !==
                    "function"
            ) {
                continue;
            }

            const description =
                event.getDesc();

            const target =
                targets.find(function(item) {
                    return (
                        !found.has(
                            item.title
                        ) &&
                        item.test.test(
                            description
                        )
                    );
                });

            if (!target) {
                continue;
            }

            const gregorianDate =
                event.getDate().greg();

            if (
                !gregorianDate ||
                isNaN(
                    gregorianDate.getTime()
                )
            ) {
                continue;
            }

            if (
                gregorianDate.getFullYear() !==
                year
            ) {
                continue;
            }

            addDateEvent(
                events,
                gregorianDate,
                target.title,
                "Jewish"
            );

            found.add(
                target.title
            );
        }

        return events;
    } catch (error) {
        console.error(
            "Unable to load Jewish observances:",
            error
        );

        //return [];
        return events;
    }
}

/* =========================================================
   HINDU OBSERVANCES
   EXACTLY 5
   ========================================================= */

async function loadHinduHolidays(year) {
    const events = [];

    try {
        const module = await import(
            "https://cdn.jsdelivr.net/npm/@aryanjsx/indian-festivals@" +
            CALENDAR_CONFIG.hinduFestivalVersion +
            "/+esm"
        );

        const getFestivalBySlug =
            module.getFestivalBySlug;

        if (
            typeof getFestivalBySlug !==
            "function"
        ) {
            throw new Error(
                "getFestivalBySlug() was not found."
            );
        }

        const targets = [
            {
                slug: "diwali",
                title: "Diwali"
            },
            {
                slug: "holi",
                title: "Holi"
            },
            {
                slug: "navratri",
                title: "Navratri"
            },
            {
                slug: "janmashtami",
                title: "Krishna Janmashtami"
            },
            {
                slug: "maha-shivaratri",
                title: "Maha Shivaratri"
            }
        ];

        for (const target of targets) {
            const festival =
                getFestivalBySlug(
                    target.slug
                );

            if (!festival) {
                console.warn(
                    "Hindu festival not found:",
                    target.slug
                );

                continue;
            }

            const dateString =
                festival.dates &&
                festival.dates[year];

            if (!dateString) {
                console.warn(
                    "No date for " +
                        target.title +
                        " in " +
                        year
                );

                continue;
            }

            const parts =
                dateString
                    .split("-")
                    .map(Number);

            if (parts.length !== 3) {
                continue;
            }

            const date = new Date(
                parts[0],
                parts[1] - 1,
                parts[2]
            );

            if (
                isNaN(date.getTime()) ||
                date.getFullYear() !== year
            ) {
                continue;
            }

            addDateEvent(
                events,
                date,
                target.title,
                "Hindu"
            );
        }

        return events;
    } catch (error) {
        console.error(
            "Unable to load Hindu observances:",
            error
        );

        //return [];
        return events;
    }
}

/* =========================================================
   DUPLICATE REMOVAL
   ========================================================= */

function removeDuplicateEvents(events) {
    const seen = new Set();

    return events.filter(function(event) {
        const key =
            dateKey(event.start) +
            "|" +
            event.title
                .toLowerCase()
                .replace(/\s+/g, " ")
                .trim();

        if (seen.has(key)) {
            return false;
        }

        seen.add(key);
        return true;
    });
}

/* =========================================================
   LOAD ALL EVENTS WITH INDEPENDENT SOURCE FALLBACK   
   ========================================================= */

async function loadCalendarEvents() {

    /*
    // TEMPORARY TEST
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    calendarEvents = [
        {
            id: "test-cybersecurity-awareness-month",
            title: "cybersecurity awareness month",
            category: "Cybersecurity",
            start: new Date(today),
            end: new Date(today)
        },
        {
            id: "test2-cybersecurity-awareness-month",
            title: "cybersecurity day",
            category: "Cybersecurity",
            start: new Date(today),
            end: new Date(today)
        },
        {
            id: "test3-cybersecurity-awareness-month",
            title: "Another day",
            category: "Cybersecurity",
            start: new Date(tomorrow),
            end: new Date(tomorrow)
        }
    ];


    calendarDataLoaded = true;
    
    displayNextEvent();
    displayCalendarEvents();
    handleTodayHoliday();
    
    return calendarEvents; 
    */

    
    if (calendarDataLoaded) {
        return calendarEvents;
    }

    const cachedEvents =
        getCachedCalendarEvents();

        if (cachedEvents && cachedEvents.length > 0) {
        calendarEvents = cachedEvents;
        calendarDataLoaded = true;

        displayNextEvent();
        displayCalendarEvents();
        handleTodayHoliday();

        return calendarEvents;
    }

    const year = new Date().getFullYear();

    /*
     * Each source runs independently.
     * A synchronous error or rejected promise from one source
     * will not prevent the other sources from running.
     */
    const sources = [
        {
            name: "UK bank holidays",
            load: () => loadUKHolidays(year)
        },
        {
            name: "International and cultural holidays",
            load: () => loadInternationalHolidays(year)
        },
        {
            name: "Christian observances",
            load: () => loadChristianHolidays(year)
        },
        {
            name: "Muslim observances",
            load: () => loadMuslimHolidays(year)
        },
        {
            name: "Jewish observances",
            load: () => loadJewishHolidays(year)
        },
        {
            name: "Hindu observances",
            load: () => loadHinduHolidays(year)
        }
    ];

    /*
     * Run all sources concurrently without allowing one
     * failure to reject the entire loading operation.
     */
    const results = await Promise.allSettled(
        sources.map(source =>
            Promise.resolve().then(source.load)
        )
    );

    const collectedEvents = [];

    results.forEach((result, index) => {
        const sourceName = sources[index].name;

        if (result.status === "fulfilled") {
            const events = Array.isArray(result.value)
                ? result.value
                : [];

            //collectedEvents.push(...events);
            collectedEvents.push(
                ...events.map(event => ({
                    ...event,
                    category: event.category || sourceName
                }))
            );

            if (events.length > 0) {
                console.log(
                    `${sourceName}: loaded ${events.length} events.`
                );
            } else {
                console.warn(
                    `${sourceName}: returned no events.`
                );
            }
        } else {
            console.error(
                `${sourceName} failed. Continuing with other sources:`,
                result.reason
            );
        }
    });

    /*
     * Remove duplicates and sort the combined results.
     */
    calendarEvents = removeDuplicateEvents(collectedEvents);

    calendarEvents.sort((a, b) => a.start - b.start);

    /*
     * Only show a complete loading error if every source
     * failed to produce usable events.
     */
    if (calendarEvents.length === 0) {
        console.error(
            "No calendar events could be loaded from any source."
        );

        const container = document.getElementById("calendarEvents");

        if (container) {
            container.innerHTML = `
                <p class="calendar-error">
                    Unable to load holidays and observances.
                    Please try again later.
                </p>
            `;
        }

        return [];
    }

    /*
     * Save the successful results, even if one or more
     * external sources failed.
     */
    calendarDataLoaded = true;
    cacheCalendarEvents(calendarEvents);

    displayNextEvent();
    displayCalendarEvents();
    handleTodayHoliday();

    const failedSources = results.filter(
        result => result.status === "rejected"
    ).length;

    console.log(
        `Calendar loaded: ${calendarEvents.length} unique events for ${year}.`,
        `${failedSources} source(s) failed.`
    );

    return calendarEvents;

}

/* =========================================================
   NEXT EVENTS
   ========================================================= */

/*
 * Return all events occurring on the earliest upcoming date.
 *
 * Multiple events can legitimately share the same date.
 * The calendar therefore treats the date as the primary
 * "next" unit rather than selecting only one event.
 */
function getNextEvents() {
    const today =
        dateOnly(new Date());

    const nextEvent =
        calendarEvents.find(
            function(event) {
                return (
                    dateOnly(event.start) >=
                    today
                );
            }
        );

    if (!nextEvent) {
        return [];
    }

    const nextDateKey =
        dateKey(nextEvent.start);

    return calendarEvents.filter(
        function(event) {
            return (
                dateKey(event.start) ===
                nextDateKey
            );
        }
    );
}

/* =========================================================
   TODAY'S HOLIDAY
   ========================================================= */

function handleTodayHoliday() {
    const today =
        dateOnly(new Date());

    const todayEvents =
        calendarEvents.filter(
            function(event) {
                return (
                    event.start.getFullYear() ===
                        today.getFullYear() &&
                    event.start.getMonth() ===
                        today.getMonth() &&
                    event.start.getDate() ===
                        today.getDate()
                );
            }
        );

    if (
        todayEvents.length > 0
    ) {
        showHolidayNotification(
            todayEvents
        );
    }
}

/* =========================================================
   DISPLAY
   ========================================================= */

function formatEventDate(date) {
    if (!date) {
        return "";
    }

    return new Intl.DateTimeFormat(
        "en-GB",
        {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        }
    ).format(date);
}

function getRemainingDays(date) {
    if (!date) {
        return "";
    }

    const today =
        dateOnly(new Date());

    const eventDate =
        dateOnly(date);

    const difference =
        eventDate.getTime() -
        today.getTime();

    const days = Math.round(
        difference /
            (1000 * 60 * 60 * 24)
    );

    if (days < 0) {
        return "✓ Passed";
    }

    if (days === 0) {
        return "Today";
    }

    if (days === 1) {
        return "in 1 day";
    }

    return "in " + days + " days";
}

/* =========================================================
   GREETINGS
   ========================================================= */

function getHolidayIcon(event) {
    const title = event.title.toLowerCase();

    if (title.includes("valentine")) return "❤️";
    if (title.includes("mother")) return "🌷";
    if (title.includes("father")) return "👔";
    if (title.includes("st patrick")) return "☘️";
    if (title.includes("april fools")) return "🤡";
    if (title.includes("halloween")) return "🎃";
    if (title.includes("bonfire")) return "🧨";
    if (title.includes("christmas eve")) return "🎄";
    if (title.includes("christmas")) return "🎅";
    if (title.includes("new year's day")) return "🎆";
    if (title.includes("new year's eve")) return "🎇";
    if (title.includes("good friday")) return "✝️";
    if (title.includes("easter")) return "🐣";
    if (title.includes("ascension day")) return "☁️";
    if (title.includes("pentecost")) return "🔥";
    if (title.includes("boxing")) return "🎁";
    if (title.includes("diwali")) return "🪔";
    if (title.includes("holi")) return "🌈";
    if (title.includes("hanukkah")) return "🕎";
    if (title.includes("passover")) return "🍷";
    if (title.includes("eid al-fitr")) return "🕋";
    if (title.includes("eid al-adha")) return "🐑";
    if (title.includes("ramadan")) return "🌙";
    if (title.includes("ashura")) return "☪️";
    if (title.includes("mawlid")) return "🕌";
    if (title.includes("international women's day")) return "♀️";
    if (title.includes("international day of women and girls in science")) return "👩‍🔬";
    if (title.includes("international women in tech day")) return "👩‍💻";
    if (title.includes("cybersecurity awareness month")) return "🛡️";
    if (title.includes("stem day")) return "💻";
    if (title.includes("black friday")) return "🛒";
    if (title.includes("cyber monday")) return "🛍️";
    if (title.includes("remembrance day")) return "🌺";
    if (title.includes("international day of happiness")) return "🌞";
    if (title.includes("world mental health day")) return "🧘";
    if (title.includes("world environment day")) return "🌳";
    if (title.includes("international day of peace")) return "🕊️";
    if (title.includes("world teachers")) return "👩‍🏫";
    if (title.includes("world food")) return "🍎";
    if (title.includes("international literacy")) return "📖";
    if (title.includes("international volunteer")) return "🤝";
    if (title.includes("world tourism")) return "✈️";
    if (title.includes("data privacy")) return "📵";
    if (title.includes("mother language")) return "🗣️";
    if (title.includes("blood donor")) return "🩸";
    if (title.includes("abolition of slavery")) return "⛓️";
    if (title.includes("migrants")) return "🚶";
    if (title.includes("violence against women")) return "🙅‍♀️";
    if (title.includes("persons with disabilities")) return "♿";
    if (title.includes("men's day")) return "♂️";
    if (title.includes("bank holiday")) return "🇬🇧";
    
    return getRandomHolidayIcon();
    //return "🎉";
    
}


function getHolidayGreeting(event) {
    const title =
        event.title.toLowerCase();
    
    //const icon = getHolidayIcon(event);

    //if (title.includes("valentine")) return `${icon} Happy Valentine's Day!`;

    if (
        title.includes("valentine")
    ) {
        return "Happy Valentine's Day!";
    }

    if (
        title.includes("mother")
    ) {
        return "Happy Mother's Day!";
    }

    if (
        title.includes("father")
    ) {
        return "Happy Father's Day!";
    }

    if (
        title.includes("st patrick")
    ) {
        return "Happy St. Patrick's Day!";
    }

    if (
        title.includes("halloween")
    ) {
        return "Happy Halloween!";
    }

    if (
        title.includes("bonfire")
    ) {
        return "Happy Bonfire Night!";
    }

    if (
        title.includes("christmas eve")
    ) {
        return "Happy Christmas Eve!";
    }

    if (
        title.includes("christmas")
    ) {
        return "Merry Christmas!";
    }

    if (
        title.includes("new year's day")
    ) {
        return "Happy New Year!";
    }

    if (
        title.includes("new year's eve")
    ) {
        return "Happy New Year's Eve!";
    }

    if (
        title.includes("easter")
    ) {
        return "Happy Easter!";
    }

    if (
        title.includes("boxing")
    ) {
        return "Happy Boxing Day!";
    }

    if (
        title.includes("diwali")
    ) {
        return "Happy Diwali!";
    }

    if (
        title.includes("holi")
    ) {
        return "Happy Holi!";
    }

    if (
        title.includes("hanukkah")
    ) {
        return "Happy Hanukkah!";
    }

    if (
        title.includes("passover")
    ) {
        return "Happy Passover!";
    }

    if (
        title.includes("eid al-fitr")
    ) {
        return "Eid Mubarak!";
    }

    if (
        title.includes("eid al-adha")
    ) {
        return "Eid Mubarak!";
    }

    if (
        title.includes("ramadan")
    ) {
        return "Ramadan Mubarak!";
    }

    if (
        title.includes("ashura")
    ) {
        return "Ashura Mubarak!";
    }

    if (
        title.includes("mawlid")
    ) {
        return "Mawlid Mubarak!";
    }

    if (
        title.includes("international women's day")
    ) {
        return "Happy International Women's Day!";
    }

    if (
        title.includes("international day of women and girls in science")
    ) {
        return "Happy Women & Girls in Science Day!";
    }

    if (
        title.includes("international women in tech day")
    ) {
        return "Happy Women in Tech Day!";
    }

    if (
        title.includes("cybersecurity awareness month")
    ) {
        return "Happy Cybersecurity Awareness Month!";
    }

    if (
    title.includes("stem day")
    ) {
        return "Happy STEM Day!";
    }

    if (
        title.includes("black friday")
    ) {
        return "Happy Black Friday!";
    }

    if (
        title.includes("cyber monday")
    ) {
        return "Happy Cyber Monday!";
    }

    if (title.includes("remembrance day")) {
    return "Happy Remembrance Day!";
    }
    
    if (title.includes("international day of happiness")) {
        return "Happy International Day of Happiness!";
    }
    
    if (title.includes("world mental health day")) {
        return "Happy World Mental Health Day!";
    }
    
    if (title.includes("world environment day")) {
        return "Happy World Environment Day!";
    }
    
    if (title.includes("international day of peace")) {
        return "Happy International Day of Peace!";
    }

    if (title.includes("world teachers")) {
    return "Happy World Teachers' Day!";
    }
    
    if (title.includes("world food")) {
        return "Happy World Food Day!";
    }
    
    if (title.includes("international literacy")) {
        return "Happy International Literacy Day!";
    }
    
    if (title.includes("international volunteer")) {
        return "Happy International Volunteer Day!";
    }
    
    if (title.includes("world tourism")) {
        return "Happy World Tourism Day!";
    }

    if (title.includes("data privacy")) {
    return "Happy Data Privacy Day!";
    }
    
    if (title.includes("mother language")) {
        return "Happy International Mother Language Day!";
    }
    
    if (title.includes("blood donor")) {
        return "Happy World Blood Donor Day!";
    }
    
    if (title.includes("abolition of slavery")) {
        return "Happy World Free from Slavery!";
    }
    
    if (title.includes("migrants")) {
        return "Happy International Migrants Day!";
    }
    
    if (title.includes("violence against women")) {
        return "Happy World Free from Violence Against Women!";
    }
    
    if (title.includes("persons with disabilities")) {
        return "Happy International Day of Diversity and Inclusion!";
    }
    
    if (title.includes("men's day")) {
        return "Happy International Men's Day!";
    }

    if (
        title.includes("bank holiday")
    ) {
        return "Happy Bank Holiday!";
    }

    return (
        "Happy " +
        event.title +
        "!"
    );
}

/* =========================================================
   NOTIFICATION
   ========================================================= */

function getHolidayDescription(event) {
    const title = event.title.toLowerCase();

    const descriptions = {
        "eid al-fitr":
            "Eid al-Fitr marks the end of Ramadan and is traditionally celebrated through prayer, charity, family gatherings, and festive meals.",
    
        "eid al-adha":
            "Eid al-Adha commemorates Prophet Ibrahim's willingness to sacrifice in obedience to God and is traditionally marked by prayer, charity, and family gatherings.",
    
        "ramadan":
            "Ramadan is the ninth month of the Islamic calendar and is observed through fasting, prayer, reflection, and charity.",
    
        "ashura":
            "Ashura is observed on the 10th day of Muharram, with traditions including fasting, prayer, remembrance, and reflection across Muslim communities.",
    
        "mawlid al-nabi":
            "Mawlid al-Nabi commemorates the birth of Prophet Muhammad and may be observed through prayer, religious gatherings, charity, and remembrance.",
    
        "diwali":
            "Diwali is the Hindu festival of lights, symbolising light overcoming darkness and good overcoming evil through lamps, prayers, and celebrations.",
    
        "holi":
            "Holi is the Hindu festival of colours, traditionally celebrating spring through colourful festivities, music, gatherings, and the renewal of relationships.",
    
        "krishna janmashtami":
            "Krishna Janmashtami commemorates the birth of Krishna and is traditionally observed through fasting, prayer, devotional music, and religious ceremonies.",
    
        "maha shivaratri":
            "Maha Shivaratri is a major Hindu festival dedicated to Shiva, traditionally observed through prayer, fasting, meditation, and temple visits.",
    
        "navratri":
            "Navratri is a Hindu festival observed over nine nights through prayer, fasting, music, dance, and community gatherings.",
    
        "hanukkah":
            "Hanukkah is an eight-day Jewish festival commemorating the rededication of the Second Temple, traditionally observed by lighting the menorah and celebrating with family.",
    
        "passover":
            "Passover is a major Jewish festival commemorating the Exodus from Egypt and is traditionally observed with the Seder meal and retelling of the story.",
    
        "rosh hashana":
            "Rosh Hashanah is the Jewish New Year and marks the beginning of the High Holy Days, traditionally associated with prayer, reflection, and renewal.",
    
        "yom kippur":
            "Yom Kippur, the Day of Atonement, is the holiest day in the Jewish calendar and is observed through fasting, prayer, and reflection.",
    
        "sukkot":
            "Sukkot is a Jewish festival commemorating the Israelites' journey through the wilderness and is traditionally observed by spending time in a sukkah.",
    
        "good friday":
            "Good Friday commemorates the crucifixion of Jesus Christ and is observed by Christians as a solemn day of prayer and reflection.",
    
        "easter sunday":
            "Easter Sunday celebrates the resurrection of Jesus Christ and is one of the central observances of Christianity.",
    
        "ascension day":
            "Ascension Day commemorates the Christian belief that Jesus Christ ascended into heaven following his resurrection.",
    
        "pentecost":
            "Pentecost commemorates the descent of the Holy Spirit upon the apostles and marks an important event in the Christian tradition.",
    
        "christmas day":
            "Christmas commemorates the birth of Jesus Christ and is celebrated by Christians through worship, family gatherings, gift-giving, and festive traditions.",
    
        "valentine's day":
            "Valentine's Day is a cultural celebration associated with love and affection, influenced by traditions surrounding Saint Valentine and romantic relationships.",
    
        "st patrick's day":
            "St Patrick's Day commemorates Saint Patrick, the patron saint of Ireland, and is widely celebrated through Irish heritage, music, and parades.",
    
        "halloween":
            "Halloween has roots in Celtic and Christian traditions and is now widely associated with costumes, decorations, trick-or-treating, and festive gatherings.",
    
        "bonfire night":
            "Bonfire Night, or Guy Fawkes Night, commemorates the failed Gunpowder Plot of 1605 and is traditionally marked with bonfires and fireworks.",
    
        "mother's day":
            "Mother's Day in the UK, also known as Mothering Sunday, is a modern celebration honouring mothers, caregivers, and maternal figures.",
    
        "father's day":
            "Father's Day is a modern celebration honouring fathers and father figures and is commonly marked with family gatherings, cards, and gifts.",
    
        "early may bank holiday":
            "The Early May Bank Holiday is a UK public holiday held on the first Monday of May, providing a traditional spring break.",
    
        "spring bank holiday":
            "The Spring Bank Holiday is a UK public holiday held on the final Monday of May, providing a traditional late-spring break.",
    
        "summer bank holiday":
            "The Summer Bank Holiday is observed on the final Monday of August in England and Wales and provides a traditional summer break.",
    
        "international women's day":
            "International Women's Day is observed on 8 March to recognise women's achievements and highlight issues relating to equality and women's rights.",
    
        "international workers' day":
            "International Workers' Day, also known as May Day, recognises workers and the labour movement and is observed in many countries.",
    
        "april fools' day":
            "April Fools' Day is a cultural tradition observed on 1 April and is known for practical jokes, hoaxes, and playful deception.",
    
        "new year's day":
            "New Year's Day marks the beginning of a new calendar year and is celebrated worldwide through gatherings, traditions, and festivities.",
    
        "christmas eve":
            "Christmas Eve is the day before Christmas Day and is traditionally associated with family gatherings, religious services, and Christmas preparations.",
    
        "boxing day":
            "Boxing Day is observed on 26 December in the UK and several other countries and is traditionally associated with giving and family gatherings.",
    
        "new year's eve":
            "New Year's Eve marks the final day of the calendar year and is traditionally celebrated with gatherings, countdowns, and festivities.",
    
        "international day of women and girls in science":
            "The International Day of Women and Girls in Science recognises women's contributions to science and promotes their participation in scientific fields.",
    
        "international women in tech day":
            "International Women in Tech Day celebrates women's contributions to technology and promotes greater inclusion and opportunities across the tech sector.",
    
        "cybersecurity awareness month":
            "Cybersecurity Awareness Month promotes cybersecurity awareness, safer digital practices, and collective action to protect people, organisations, and digital systems.",

        "black friday":
            "Black Friday is a major annual shopping event featuring promotional offers and discounts across retailers, marking an important part of the Christmas shopping season.",

        "cyber monday":
            "Cyber Monday is an annual online shopping event held on the Monday after Black Friday, featuring special promotions and discounts from retailers worldwide.",
        
        "remembrance day":
            "Remembrance Day is observed on 11 November in the UK to honour members of the armed forces and civilians who lost their lives in conflicts.",
        
        "international day of happiness":
            "The International Day of Happiness celebrates the importance of happiness and well-being as universal aspirations and encourages positive action for a happier world.",
        
        "world mental health day":
            "World Mental Health Day raises awareness of mental health issues and promotes understanding, support, and access to mental health care worldwide.",
        
        "world environment day":
            "World Environment Day encourages global awareness and action to protect the environment and address pressing environmental challenges.",
        
        "international day of peace":
            "The International Day of Peace promotes peace, non-violence, and the strengthening of ideals of peace among nations and people.",

        "world teachers' day":
            "World Teachers' Day celebrates the dedication of teachers and their important role in educating, inspiring, and shaping future generations.",
        
        "world food day":
            "World Food Day raises awareness of global hunger, food security, and the importance of ensuring access to safe and nutritious food.",
        
        "international literacy day":
            "International Literacy Day highlights the importance of literacy as a fundamental human right and its role in promoting education and lifelong learning.",
        
        "international volunteer day":
            "International Volunteer Day celebrates the contributions of volunteers worldwide through community support, solidarity, and positive social change.",
        
        "world tourism day":
            "World Tourism Day highlights the importance of tourism in connecting cultures, promoting understanding, and supporting economic and sustainable development.",

        "data privacy day":
            "Data Protection Day raises awareness of privacy rights, personal data protection, and the importance of handling personal information responsibly in an increasingly digital world.",
        
        "international mother language day":
            "International Mother Language Day celebrates linguistic and cultural diversity, promoting multilingual education and the preservation of languages as an important part of cultural identity and heritage.",
        
        "world blood donor day":
            "World Blood Donor Day recognises voluntary blood donors and raises awareness of the ongoing need for safe blood donations to support patients and strengthen healthcare systems worldwide.",
        
        "international day for the abolition of slavery":
            "The International Day for the Abolition of Slavery raises awareness of modern forms of slavery, including human trafficking, forced labour, and exploitation, while promoting freedom and human dignity.",
        
        "international migrants day":
            "International Migrants Day recognises the contributions of migrants to societies worldwide and promotes the protection of their human rights, dignity, inclusion, and equal opportunities.",
        
        "international day for the elimination of violence against women":
            "The International Day for the Elimination of Violence Against Women raises awareness of gender-based violence and promotes global action to protect women and girls and advance equality.",
        
        "international day of persons with disabilities":
            "The International Day of Persons with Disabilities promotes the rights, dignity, and inclusion of persons with disabilities while raising awareness of accessibility and equal opportunities for everyone.",
        
        "international men's day":
            "International Men's Day recognises the positive contributions of men to society, promotes men's health and wellbeing, and raises awareness of issues affecting men and boys.",
                
        "stem day":
            "STEM Day celebrates science, technology, engineering, and mathematics and promotes education, innovation, and engagement in these fields."
    };

    return descriptions[title] ||
        "This observance reflects a cultural, religious, historical, or social tradition. How it is observed can vary between communities, countries, and traditions.";
}


function getRandomHolidayIcon() {
    const icons = [
        "🎉",
        "🎊",
        "🌟",
        "🎈",
        "🔔",
        "🥳",
        "✨"
    ];

    return icons[
        Math.floor(
            Math.random() * icons.length
        )
    ];
}


function showHolidayNotification(events) {
    let notification =
        document.getElementById(
            "holidayNotification"
        );

    if (!notification) {
        notification =
            document.createElement(
                "div"
            );

        notification.id =
            "holidayNotification";

        notification.className =
            "holiday-notification";

        document.body.appendChild(
            notification
        );
    }

    /*
     * Store the events and current position on
     * the notification element itself.
     */
    notification._holidayEvents =
        events;

    notification._holidayIndex = 0;

    function renderHoliday() {
        const holidayEvents =
            notification._holidayEvents;

        const index =
            notification._holidayIndex;

        const event =
            holidayEvents[index];

        const multipleEvents =
            holidayEvents.length > 1;

        notification.innerHTML = `
            <button
                class="holiday-notification-close"
                aria-label="Close notification"
            >
                ×
            </button>

            <div class="holiday-notification-icon">
                ${getHolidayIcon(event)}
            </div>

            <div class="holiday-notification-content">

                <strong>
                    ${getHolidayGreeting(event)}
                </strong>
                
                <!--
                <span>
                    ${event.title}
                </span>
                -->
                
                <p class="holiday-notification-description">
                    ${getHolidayDescription(event)}
                </p>

                ${
                    multipleEvents
                        ? `
                            <div class="holiday-notification-navigation">

                                <button
                                    type="button"
                                    class="holiday-notification-prev"
                                    aria-label="Previous holiday"
                                >
                                    ‹
                                </button>

                                <span class="holiday-notification-counter">
                                    ${index + 1} / ${holidayEvents.length}
                                </span>

                                <button
                                    type="button"
                                    class="holiday-notification-next"
                                    aria-label="Next holiday"
                                >
                                    ›
                                </button>

                            </div>
                        `
                        : ""
                }

            </div>
        `;

        /*
         * Previous holiday
         */
        const previous =
            notification.querySelector(
                ".holiday-notification-prev"
            );

        if (previous) {
            previous.addEventListener(
                "click",
                function() {
                    notification._holidayIndex =
                        (
                            notification._holidayIndex -
                            1 +
                            notification._holidayEvents.length
                        ) %
                        notification._holidayEvents.length;

                    renderHoliday();
                    startHolidayRotation();
                }
            );
        }

        /*
         * Next holiday
         */
        const next =
            notification.querySelector(
                ".holiday-notification-next"
            );

        if (next) {
            next.addEventListener(
                "click",
                function() {
                    notification._holidayIndex =
                        (
                            notification._holidayIndex +
                            1
                        ) %
                        notification._holidayEvents.length;

                    renderHoliday();
                    startHolidayRotation();
                }
            );
        }

        /*
         * Close notification
         */
        const close =
            notification.querySelector(
                ".holiday-notification-close"
            );

        if (close) {
            close.addEventListener(
                "click",
                function() {
                    clearInterval(
                        notification._ringInterval
                    );

                    notification._ringInterval =
                        null;

                    clearInterval(
                        notification._rotationInterval
                    );

                    notification._rotationInterval = 
                        null;

                    notification.classList.remove(
                        "show"
                    );
                }
            );
        }
    }


    /*
     * Automatically rotate between holiday events every 7 seconds.
     */
    function startHolidayRotation() {
    
        clearInterval(notification._rotationInterval);
    
        if (notification._holidayEvents.length > 1) {
    
            notification._rotationInterval =
                setInterval(function() {
    
                    notification._holidayIndex =
                        (
                            notification._holidayIndex + 1
                        ) % notification._holidayEvents.length;
    
                    renderHoliday();
    
                }, 7000);
        }
    }

    /*
     * Render the first holiday.
     */
    renderHoliday();
    /*
     * Start holiday rotation.
     */
    startHolidayRotation();

    /*
     * Reset existing timers.
     */
    if (
        notification._ringInterval
    ) {
        clearInterval(
            notification._ringInterval
        );
    }

    if (
        notification._hideTimeout
    ) {
        clearTimeout(
            notification._hideTimeout
        );
    }

    /*
     * Show notification.
     */
    notification.classList.add(
        "show"
    );

    notification.classList.add(
        "ringing"
    );

    /*
     * Repeat the ringing animation.
     */
    notification._ringInterval =
        setInterval(
            function() {
                notification.classList.remove(
                    "ringing"
                );

                void notification.offsetWidth;

                notification.classList.add(
                    "ringing"
                );
            },
            5000
        );

    /*
     * Automatically hide after 30 seconds.
     */
    notification._hideTimeout =
        setTimeout(
            function() {
                clearInterval(
                    notification._ringInterval
                );

                notification._ringInterval =
                    null;

                
                clearInterval(
                    notification._rotationInterval
                );

                notification._rotationInterval = 
                    null;

                notification.classList.remove(
                    "show"
                );
            },
            30000
        );
}


/* SHORT CATEGORY LABELS FOR EVENT DISPLAY */

const categoryLabels = {
    "UK bank holidays": "UK Bank Holiday",
    "International and cultural holidays": "International",
    "Christian observances": "Christian",
    "Muslim observances": "Muslim",
    "Jewish observances": "Jewish",
    "Hindu observances": "Hindu"
};


/* =========================================================
   SEARCH HELPER
========================================================= */
function matchesCalendarSearch(event, query) {
    if (!query) return true;

    const eventDate = new Date(event.start);

    const searchableText = [
        event.title,
        event.category,
        categoryLabels[event.category],
        getHolidayDescription(event),
        formatEventDate(event.start),
        eventDate.getFullYear(),
        eventDate.toLocaleDateString("en-GB", {
            month: "long"
        }),
        eventDate.toLocaleDateString("en-GB", {
            month: "short"
        })
    ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("en-GB");

    return searchableText.includes(query);
}


/* =========================================================
   STATUS SEARCH HELPER
========================================================= */

function updateCalendarSearchStatus(query) {
    const status = document.getElementById("calendarSearchStatus");
    const clearButton = document.getElementById("calendarSearchClear");

    if (clearButton) {
        clearButton.hidden = !query;
    }

    if (!status) return;

    if (!query) {
        status.textContent = "";
        status.hidden = true;
        return;
    }

    const nextEvents = getNextEvents();
    const nextEventIds = new Set(nextEvents.map(event => event.id));

    const matchingNextEvents = nextEvents.filter(event =>
        matchesCalendarSearch(event, query)
    );

    const upcomingEvents = calendarEvents.filter(event =>
        dateOnly(event.start) >= dateOnly(new Date()) &&
        !nextEventIds.has(event.id)
    );

    const matchingUpcomingEvents = upcomingEvents.filter(event =>
        matchesCalendarSearch(event, query)
    );

    const totalFound =
        matchingNextEvents.length + matchingUpcomingEvents.length;

    status.textContent = totalFound === 1
        ? "1 event found"
        : `${totalFound} events found`;

    status.hidden = false;
}




/* =========================================================
   NEXT EVENT DISPLAY
========================================================= */

let nextEventIndex = 0;

function displayNextEvent(step = 0) {
    const container = document.getElementById("calendarNextEvent");

    if (!container) return;

    // Get all upcoming events in chronological order.
    //const nextEvents = getNextEvents();

    const searchInput = document.getElementById("calendarSearch");

    const query = (searchInput?.value || "")
        .trim()
        .toLocaleLowerCase("en-GB");
   
    //update the search status
    updateCalendarSearchStatus(query);
    
    // Get the next events and filter them using the search query.
    const allNextEvents = getNextEvents();
    
    const nextEvents = allNextEvents.filter(event =>
        matchesCalendarSearch(event, query)
    );
    
    // Reset the selected event when searching.
    if (query && step === 0) {
        nextEventIndex = 0;
    }

    if (!nextEvents || nextEvents.length === 0) {
        container.innerHTML = `
            <div class="calendar-next-empty">
                <strong>No upcoming events</strong>
            </div>
        `;
        return;
    }

    // Keep the selected index within the available range.
    nextEventIndex = Math.max(
        0,
        Math.min(nextEventIndex + step, nextEvents.length - 1)
    );

    const event = nextEvents[nextEventIndex];
    const eventDate = new Date(event.start);

    const month = eventDate.toLocaleDateString("en-GB", {
        month: "short"
    });

    const day = eventDate.toLocaleDateString("en-GB", {
        day: "numeric"
    });

    const category = categoryLabels[event.category]
        || event.category
        || "Observance";

    const description = getHolidayDescription(event);

    //const icon = getHolidayIcon(event);

    container.innerHTML = `
        <div class="calendar-next-event-heading">
            <svg class="calendar-next-event-heading-icon"
                 xmlns="http://www.w3.org/2000/svg"
                 width="21"
                 height="21"
                 viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="2"
                 stroke-linecap="round"
                 stroke-linejoin="round"
                 aria-hidden="true">
                <rect x="3" y="5" width="18" height="16" rx="2"/>
                <path d="M16 3v4M8 3v4M3 11h18"/>
                <path d="m9 16 2 2 4-4"/>
            </svg>

            <strong>
                ${nextEvents.length > 1 ? "Next Events" : "Next Event"}
            </strong>
        </div>

        <div class="calendar-next-event-content">

            <div class="calendar-next-event-date-tile"
                 aria-label="${formatEventDate(event.start)}">

                <svg class="calendar-next-event-icon"
                     xmlns="http://www.w3.org/2000/svg"
                     width="20"
                     height="20"
                     viewBox="0 0 24 24"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="2"
                     stroke-linecap="round"
                     stroke-linejoin="round"
                     aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2"/>
                    <path d="M16 3v4M8 3v4M3 11h18"/>
                </svg>

                <span class="calendar-next-event-month">${month}</span>
                <span class="calendar-next-event-day">${day}</span>

            </div>

            <div class="calendar-next-event-details">

                <div class="calendar-next-event-item-title">
                    <span class="calendar-next-event-name">
                        ${getRemainingDays(event.start) === "Today" ? getHolidayIcon(event) + " " : ""}${event.title}
                    </span>

                    <span class="calendar-next-event-category">
                        ${category}
                    </span>
                </div>

                <p class="calendar-next-event-description">
                    ${description}
                </p>

            </div>

        </div>

        <div class="calendar-next-event-meta">

            <span class="calendar-next-event-full-date">
                <svg xmlns="http://www.w3.org/2000/svg"
                     width="15"
                     height="15"
                     viewBox="0 0 24 24"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="2"
                     stroke-linecap="round"
                     stroke-linejoin="round"
                     aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2"/>
                    <path d="M16 3v4M8 3v4M3 11h18"/>
                </svg>
                ${formatEventDate(event.start)}
            </span>

            <span class="calendar-next-event-countdown">
                <svg xmlns="http://www.w3.org/2000/svg"
                     width="15"
                     height="15"
                     viewBox="0 0 24 24"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="2"
                     stroke-linecap="round"
                     stroke-linejoin="round"
                     aria-hidden="true">
                    <circle cx="12" cy="13" r="8"/>
                    <path d="M12 9v4l2 2M9 2h6M12 2v3"/>
                </svg>
                ${getRemainingDays(event.start)}
            </span>

        </div>

        
        ${nextEvents.length > 1 ? `
            <div class="calendar-next-event-navigation">
        
                <button type="button"
                        class="calendar-event-nav-button"
                        id="previousNextEvent"
                        ${nextEventIndex === 0 ? "disabled" : ""}
                        aria-label="Previous event"
                        title="Previous event">
                    <svg xmlns="http://www.w3.org/2000/svg"
                         width="30" height="30"
                         viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="3"
                         stroke-linecap="round"
                         stroke-linejoin="round"
                         aria-hidden="true">
                        <path d="m15 18-6-6 6-6"/>
                    </svg>
                </button>
        
                <span class="calendar-next-event-position">
                    ${nextEventIndex + 1} of ${nextEvents.length}
                </span>
        
                <button type="button"
                        class="calendar-event-nav-button"
                        id="nextNextEvent"
                        ${nextEventIndex === nextEvents.length - 1 ? "disabled" : ""}
                        aria-label="Next event"
                        title="Next event">
                    <svg xmlns="http://www.w3.org/2000/svg"
                         width="30" height="30"
                         viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="3"
                         stroke-linecap="round"
                         stroke-linejoin="round"
                         aria-hidden="true">
                        <path d="m9 18 6-6-6-6"/>
                    </svg>
                </button>
        
            </div>
        ` : ""}
    `;

    document.getElementById("previousNextEvent")
        ?.addEventListener("click", () => displayNextEvent(-1));

    document.getElementById("nextNextEvent")
        ?.addEventListener("click", () => displayNextEvent(1));
}



/* =========================================================
   EVENT LIST
========================================================= */


function displayCalendarEvents() {
    const container = document.getElementById("calendarEvents");
    const searchInput = document.getElementById("calendarSearch");
    const clearButton = document.getElementById("calendarSearchClear");

    if (!container) return;

    const today = dateOnly(new Date());
    const nextEvents = getNextEvents();

    const nextEventIds = new Set(
        nextEvents.map(event => event.id)
    );

    const upcomingEvents = calendarEvents.filter(event =>
        dateOnly(event.start) >= today &&
        !nextEventIds.has(event.id)
    );
    
    // Preserve the current search when the list is re-rendered.
    const query = (searchInput?.value || "")
        .trim()
        .toLocaleLowerCase("en-GB");
    
    //update the search status
    updateCalendarSearchStatus(query);
    
    const matchingEvents = upcomingEvents.filter(event =>
        matchesCalendarSearch(event, query)
    );

    if (clearButton) {
        clearButton.hidden = query.length === 0;
    }

    if (matchingEvents.length === 0) {
        container.innerHTML = `
            <p class="${query ? "calendar-search-empty" : "calendar-empty"}">
                ${query
                    ? "No events match your search."
                    : "No more events to display."}
            </p>
        `;
        return;
    }

    /* if (matchingEvents.length === 0) {
        container.innerHTML = `
            <p class="calendar-search-empty">
                No events found. Try another search.
            </p>
        `;
        return;
    }*/

    container.innerHTML = matchingEvents.map(event => {
        const eventDate = new Date(event.start);

        const month = eventDate.toLocaleDateString("en-GB", {
            month: "short"
        });

        const day = eventDate.toLocaleDateString("en-GB", {
            day: "numeric"
        });

        const description = getHolidayDescription(event);

        const category = categoryLabels[event.category]
            || event.category
            || "Observance";

        return `
            <article class="calendar-event">

                <div class="calendar-event-date-tile"
                     aria-label="${formatEventDate(event.start)}">

                    <svg class="calendar-event-icon"
                         xmlns="http://www.w3.org/2000/svg"
                         width="17"
                         height="17"
                         viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="2"
                         stroke-linecap="round"
                         stroke-linejoin="round"
                         aria-hidden="true">
                        <rect x="3" y="5" width="18" height="16" rx="2"/>
                        <path d="M16 3v4M8 3v4M3 11h18"/>
                    </svg>

                    <span class="calendar-event-month">${month}</span>

                    <strong class="calendar-event-day">${day}</strong>

                </div>

                <div class="calendar-event-content">

                    <div class="calendar-event-header">

                        <h3 class="calendar-event-name">
                            ${event.title}
                        </h3>

                        <span class="calendar-event-category">
                            ${category}
                        </span>

                    </div>

                    <p class="calendar-event-description">
                        ${description}
                    </p>

                    <div class="calendar-event-meta">
                        <span>${formatEventDate(event.start)}</span>
                        <span class="calendar-event-countdown">
                            ${getRemainingDays(event.start)}
                        </span>
                    </div>

                </div>

            </article>
        `;
    }).join("");
}



/* =========================================================
   TODAY DISPLAY
   ========================================================= */

function displayCalendarToday() {
    const container =
        document.getElementById(
            "calendarToday"
        );

    if (!container) {
        return;
    }

    container.textContent =
        new Intl.DateTimeFormat(
            "en-GB",
            {
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                /*second: "2-digit",*/
                hour12: false,
                timeZone: "Europe/London",
                timeZoneName: "short"
            }
        ).format(new Date());
}

/* ================= CALENDAR LIVE CLOCK ================= */

function initialiseCalendarClock() {

    if (calendarClockInterval !== null) {
        clearInterval(calendarClockInterval);
    }

    function updateClock() {
        displayCalendarToday();
        /*
        console.log(
            "Calendar updated:",
            new Date().toLocaleTimeString("en-GB")
        ); */
    }

    /* Update immediately */
    updateClock();

    /* Refresh every 30 seconds */
    calendarClockInterval = setInterval(
        updateClock,
        30_000
    );
}

/* =========================================================
   SESSION CACHE
   ========================================================= */

/*
 * Cache calendar events in localStorage for persistent caching.
 *
 * localStorage keeps the cache available across page refreshes,
 * browser tabs, and future sessions, while sessionStorage would
 * limit the cache to the current browser tab/session.
 *
 * The cache is still controlled by the timestamp and expiration
 * logic defined in CALENDAR_CONFIG.
 */

function cacheCalendarEvents(events) {
    try {
        const year = new Date().getFullYear();

        localStorage.setItem(
            "calendarEvents",
            JSON.stringify({
                timestamp: Date.now(),
                year: year,

                events: events.map(
                    function(event) {
                        return {
                            id: event.id,
                            title: event.title,
                            category: event.category,
                            start: event.start
                                ? event.start.toISOString()
                                : null,
                            end: event.end
                                ? event.end.toISOString()
                                : null
                        };
                    }
                )
            })
        );
    } catch (error) {
        console.warn(
            "Unable to cache calendar events:",
            error
        );
    }
}

function getCachedCalendarEvents() {
    try {
        const cached =
            localStorage.getItem(
                "calendarEvents"
            );

        if (!cached) {
            return null;
        }

        const data =
            JSON.parse(cached);

        if (
            !data ||
            !data.timestamp ||
            !data.year ||
            !Array.isArray(data.events)
        ) {
            localStorage.removeItem(
                "calendarEvents"
            );

            return null;
        }

        /*
         * IMPORTANT:
         * Do not use cached events from a different year.
         */
        const currentYear =
            new Date().getFullYear();

        if (data.year !== currentYear) {
            localStorage.removeItem(
                "calendarEvents"
            );

            console.log(
                "Calendar cache belongs to " +
                data.year +
                ". Loading fresh events for " +
                currentYear +
                "."
            );

            return null;
        }

        /*
         * Cache expiration
         */
        if (
            Date.now() -
                data.timestamp >
            CALENDAR_CONFIG.cacheDuration
        ) {
            localStorage.removeItem(
                "calendarEvents"
            );

            return null;
        }

        return data.events
            .map(function(event) {
                return {
                    ...event,
                    start: event.start
                        ? new Date(event.start)
                        : null,
                    end: event.end
                        ? new Date(event.end)
                        : null
                };
            })
            .filter(function(event) {
                return (
                    event.start &&
                    !isNaN(
                        event.start.getTime()
                    )
                );
            });

    } catch (error) {
        localStorage.removeItem(
            "calendarEvents"
        );

        return null;
    }
}

/* =========================================================
   CALENDAR SEARCH
   ========================================================= */

/*
function initialiseCalendarSearch() {
    const searchInput = document.getElementById("calendarSearch");
    const clearButton = document.getElementById("calendarSearchClear");

    if (!searchInput || !clearButton) return;
    if (searchInput.dataset.searchInitialised === "true") return;

    searchInput.dataset.searchInitialised = "true";

    searchInput.addEventListener("input", () => {
        displayNextEvent();
        displayCalendarEvents();
    });

    clearButton.addEventListener("click", () => {
        searchInput.value = "";
        displayNextEvent();
        displayCalendarEvents();
        searchInput.focus();
    });
}
*/

function initialiseCalendarSearch() {
    const searchContainer = document.getElementById("calendarSearchContainer");
    const searchInput = document.getElementById("calendarSearch");
    const searchToggle = document.getElementById("calendarSearchToggle");
    const clearButton = document.getElementById("calendarSearchClear");

    if (!searchContainer || !searchInput || !searchToggle || !clearButton) {
        return;
    }

    if (searchInput.dataset.searchInitialised === "true") return;

    searchInput.dataset.searchInitialised = "true";

    function getSearchQuery() {
        return searchInput.value.trim().toLocaleLowerCase("en-GB");
    }

    function refreshSearchResults() {
        const query = getSearchQuery();

        displayNextEvent();
        displayCalendarEvents();
        updateCalendarSearchStatus(query);
    }

    function openSearch() {
        searchContainer.classList.add("is-open");
        searchToggle.setAttribute("aria-expanded", "true");
        searchToggle.setAttribute("aria-label", "Close event search");
        searchInput.tabIndex = 0;
        searchInput.focus();
    }

    function closeSearch() {
        searchInput.value = "";

        searchContainer.classList.remove("is-open");
        searchToggle.setAttribute("aria-expanded", "false");
        searchToggle.setAttribute("aria-label", "Open event search");
        searchInput.tabIndex = -1;

        refreshSearchResults();
        searchToggle.focus();
    }

    searchToggle.addEventListener("click", () => {
        if (searchContainer.classList.contains("is-open")) {
            closeSearch();
        } else {
            openSearch();
        }
    });

    searchInput.addEventListener("input", refreshSearchResults);

    clearButton.addEventListener("click", closeSearch);
}



/* =========================================================
   CALENDAR UI
   ========================================================= */

function initialiseCalendar() {
    /*
     * Load the search input first
     */
    initialiseCalendarSearch();
    /*
     * Then load the data.
     *
     * This prevents a missing calendarToggle element
     * from stopping the entire calendar system.
     */
    loadCalendarEvents();

    /* Display the current date and time immediately */
    /* displayCalendarToday(); */
    initialiseCalendarClock();

    const toggle =
        document.getElementById(
            "calendarToggle"
        );

    const calendar =
        document.getElementById(
            "calendarModal"
        );

    const close =
        document.getElementById(
            "calendarClose"
        );

    const overlay =
        document.getElementById(
            "calendarOverlay"
        );

    if (!toggle) {
        console.warn(
            "Calendar UI: #calendarToggle was not found. " +
            "Calendar data loading will continue."
        );

        return;
    }

    if (!calendar) {
        console.warn(
            "Calendar UI: #calendarModal was not found."
        );

        return;
    }

    toggle.addEventListener(
        "click",
        function() {
            calendar.classList.add(
                "open"
            );

            calendar.setAttribute(
                "aria-hidden",
                "false"
            );

            displayNextEvent();
            displayCalendarEvents();
        }
    );

    function closeCalendar() {
        calendar.classList.remove(
            "open"
        );

        calendar.setAttribute(
            "aria-hidden",
            "true"
        );
    }

    if (close) {
        close.addEventListener(
            "click",
            closeCalendar
        );
    }

    if (overlay) {
        overlay.addEventListener(
            "click",
            closeCalendar
        );
    }

    document.addEventListener(
        "keydown",
        function(event) {
            if (
                event.key === "Escape" &&
                calendar.classList.contains(
                    "open"
                )
            ) {
                closeCalendar();
            }
        }
    );
}


/* Make calendar initialisation accessible to main.js */
window.initialiseCalendar = initialiseCalendar;

/* =========================================================
   SAFE STARTUP
   ========================================================= */

/* No need as the calendar is initialized in main.js


function startCalendar() {
    if (
        document.readyState ===
        "loading"
    ) {
        document.addEventListener(
            "DOMContentLoaded",
            initialiseCalendar,
            {
                once: true
            }
        );
    } else {
        initialiseCalendar();
    }
}

startCalendar();

*/
