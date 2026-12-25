package app.blackmoor.familyevents;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 2.6: his own event sources, before the page reads them. Some calendar feeds keep every event they ever had (years of them), so a
 * big one loses here its one-off events that ended before the day before yesterday. Repeating events stay whole, whatever their age,
 * and so does everything else in the file. Plain Java, so it can be checked without a phone.
 */
final class Feeds {
    private Feeds() { }

    static final int BIG = 1 << 20;   // trimmed only past a megabyte: most feeds go through as they came
    private static final Pattern START = Pattern.compile("(?m)^DTSTART[^:\\r\\n]*:(\\d{8})"), END = Pattern.compile("(?m)^DTEND[^:\\r\\n]*:(\\d{8})"),
        REPEATS = Pattern.compile("(?m)^(RRULE|RDATE)[;:]"), CALENDAR = Pattern.compile("^\\uFEFF?\\s*BEGIN:VCALENDAR", Pattern.CASE_INSENSITIVE);

    /** The day before yesterday in Lexington, as a feed writes a date (yyyyMMdd). */
    static String cutoff() { return LocalDate.now(ZoneId.of("America/New_York")).minusDays(2).format(DateTimeFormatter.BASIC_ISO_DATE); }

    static boolean isCalendar(String s) { return s != null && CALENDAR.matcher(s.length() > 200 ? s.substring(0, 200) : s).find(); }

    /** A feed without its one-off events that ended before `cutoff`; anything that isn't a big calendar feed comes back as it is. */
    static String trim(String s, String cutoff) {
        if (s == null || s.length() < BIG || !isCalendar(s)) return s;
        StringBuilder out = new StringBuilder(s.length() / 2);
        int i = 0;
        while (true) {
            int b = s.indexOf("BEGIN:VEVENT", i);
            if (b < 0) break;
            int e = s.indexOf("END:VEVENT", b);
            if (e < 0) break;
            e += "END:VEVENT".length();
            String gap = s.substring(i, b).trim(), ev = s.substring(b, e);   // the lines between events (the calendar's own), and the event
            if (!gap.isEmpty()) out.append(gap).append("\r\n");
            if (keep(ev, cutoff)) out.append(ev).append("\r\n");
            i = e;
        }
        out.append(s.substring(i).trim()).append("\r\n");
        return out.toString();
    }

    private static boolean keep(String ev, String cutoff) {
        if (REPEATS.matcher(ev).find()) return true;
        Matcher a = START.matcher(ev);
        if (!a.find()) return true;   // no date we can read: kept, the page decides
        Matcher z = END.matcher(ev);
        String last = z.find() ? z.group(1) : a.group(1);
        return last.compareTo(cutoff) >= 0;
    }
}
